import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  longRest,
  openFifthEditionCharacter,
  openFifthEditionPack,
  swapChoice,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { done, frozen, refused, stamp, withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-175: SRD 5.2.1's Circle of the Land Spells: "Whenever you finish a Long Rest, you can change
// the land you chose." The land's grant is an `entity` grant with `swap: 'long'`; a long rest marks
// the pick, and `swapChoice` reopens it.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const feature = 'srd-2024:feature/land-circle-of-the-land-spells';
const PART = `${feature}#land`;
const arid = `${feature}-arid`;

function druid(): FifthEditionCharacter {
  const base = openFifthEditionCharacter({
    ...goldenB,
    choices: { ...goldenB.choices, [PART]: [arid] },
    systemData: {
      ...goldenB.systemData,
      classes: [
        {
          id: 'srd-2024:class/druid',
          subclass: 'srd-2024:subclass/circle-of-the-land',
          level: 3,
          hp: ['max', 'avg', 'avg'],
        },
      ],
    },
  } as never);
  if (!base.ok) throw new Error(base.message);
  return frozen(withTrackers(base.value, {}, {}));
}

const pending = (character: FifthEditionCharacter) =>
  compute(character, index, fifthEditionModule).pendingChoices.find((each) => each.part === PART);

describe('CONT-175 the land of the Circle of the Land Spells can be changed after a long rest', () => {
  it('builds with no problem; the land grant says swap: long', () => {
    expect(built.problems).toEqual([]);
    const grant = built.entities
      .find((each) => each.id === feature)
      ?.grants?.find((each) => each.id === 'land');
    expect(grant).toMatchObject({ kind: 'entity', choose: { count: 1 }, swap: 'long' });
  });

  it('refuses a swap before a rest, marks the pick at a long rest, then reopens the choice', () => {
    const character = druid();
    expect(pending(character)).toBeUndefined();
    expect(refused(swapChoice(character, PART, stamp))).toMatchObject({ code: 'notSwappable' });
    const rested = done(character, longRest(character, index, stamp));
    expect(rested.character.systemData.state.swapReady).toEqual([PART]);
    const swapped = done(rested.character, swapChoice(rested.character, PART, stamp));
    expect(swapped.character.choices[PART]).toBeUndefined();
    expect(pending(swapped.character)?.options).toContain(arid);
  });
});
