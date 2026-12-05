import { type Computed, compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionModule,
  longRest,
  openFifthEditionPack,
  shortRest,
  swapChoice,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { done, frozen, refused, stamp, withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-104: SRD 5.2.1's High Elf "knows the Prestidigitation cantrip. Whenever you finish a Long
// Rest, you can replace this cantrip with a different cantrip from the Wizard spell list." The
// lineage's grant is a choice from the Wizard's cantrips with `swap: 'long'`; a long rest marks
// the pick, and `swapChoice` reopens it. The cantrips named below are on the SRD 5.2.1 Wizard list.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const PART = 'srd-2024:lineage/elven-lineage-high-elf#cantrip';
const SPECIES_PART = 'srd-2024:species/elf#lineage';
const spell = (slug: string) => `srd-2024:spell/${slug}`;

/** Golden B as a level 1 High Elf, with `picks` for the cantrip. */
function highElf(picks: string[]): FifthEditionCharacter {
  return withTrackers(
    goldenB,
    {},
    {
      choices: {
        ...goldenB.choices,
        [SPECIES_PART]: ['srd-2024:lineage/elven-lineage-high-elf'],
        ...(picks.length > 0 && { [PART]: picks }),
      },
      systemData: {
        ...goldenB.systemData,
        species: { id: 'srd-2024:species/elf' },
        classes: [{ id: 'srd-2024:class/fighter', level: 1, hp: ['max'] }],
      },
    },
  );
}

const run = (character: FifthEditionCharacter): Computed<FifthEditionEntity> =>
  compute(character, index, fifthEditionModule);
const pending = (character: FifthEditionCharacter) =>
  run(character).pendingChoices.find((choice) => choice.part === PART);

describe('CONT-104 a cantrip a trait gives can be replaced after a long rest', () => {
  it('builds with no problem; the grant is a choice from the Wizard cantrips that may be swapped', () => {
    expect(built.problems).toEqual([]);
    const lineage = built.entities.find(
      (each) => each.id === 'srd-2024:lineage/elven-lineage-high-elf',
    );
    const grant = lineage?.grants?.find((each) => each.id === 'cantrip');
    expect(grant).toMatchObject({
      id: 'cantrip',
      kind: 'spell',
      choose: { count: 1, from: { type: 'spell', classList: 'wizard', level: 0 } },
      swap: 'long',
    });
    expect(grant).not.toHaveProperty('fixed');
  });

  it('offers the Wizard cantrips, and no other spell, while nothing is picked', () => {
    const options = pending(highElf([]))?.options ?? [];
    for (const slug of ['prestidigitation', 'light', 'mage-hand', 'fire-bolt']) {
      expect(options).toContain(spell(slug));
    }
    expect(options).not.toContain(spell('fireball'));
    expect(options).not.toContain(spell('guidance'));
  });

  it('has no pending choice once a cantrip is picked, and a short rest marks nothing', () => {
    const elf = highElf([spell('prestidigitation')]);
    expect(pending(elf)).toBeUndefined();
    expect(refused(shortRest(elf, index, {}, stamp))).toMatchObject({ code: 'unchanged' });
  });

  it('refuses a swap before a long rest has marked the pick', () => {
    const elf = highElf([spell('prestidigitation')]);
    expect(refused(swapChoice(elf, PART, stamp))).toMatchObject({
      code: 'notSwappable',
      part: PART,
    });
  });

  it('marks the pick at a long rest; the swap then reopens the choice, in one entry', () => {
    const elf = frozen(highElf([spell('prestidigitation')]));
    const rested = done(elf, longRest(elf, index, stamp));
    expect(rested.entry.changes).toContainEqual({
      path: ['systemData', 'state', 'swapReady'],
      after: [PART],
    });
    expect(rested.character.systemData.state.swapReady).toEqual([PART]);

    const swapped = done(rested.character, swapChoice(rested.character, PART, stamp));
    expect(swapped.entry.changes).toEqual([
      { path: ['choices', PART], before: [spell('prestidigitation')] },
      { path: ['systemData', 'state', 'swapReady'], before: [PART] },
    ]);
    expect(swapped.character.choices[PART]).toBeUndefined();
    expect(swapped.character.systemData.state.swapReady).toBeUndefined();
    expect(pending(swapped.character)?.options).toContain(spell('light'));
  });

  it('takes the new pick, and refuses a second swap until the next long rest', () => {
    const elf = highElf([spell('prestidigitation')]);
    const marked = done(elf, longRest(elf, index, stamp)).character;
    const open = done(marked, swapChoice(marked, PART, stamp)).character;
    const again = { ...open, choices: { ...open.choices, [PART]: [spell('light')] } };
    expect(pending(again)).toBeUndefined();
    expect(refused(swapChoice(again, PART, stamp))).toMatchObject({ code: 'notSwappable' });
    const next = done(again, longRest(again, index, stamp)).character;
    expect(next.systemData.state.swapReady).toEqual([PART]);
  });

  it('marks nothing at a long rest while the cantrip is not picked', () => {
    const elf = highElf([]);
    // Nothing is spent and nothing is marked, so the rest changes nothing.
    expect(refused(longRest(elf, index, stamp))).toMatchObject({ code: 'unchanged' });
  });
});
