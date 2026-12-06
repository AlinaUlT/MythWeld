import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenC2024 } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-210: SRD 5.2.1's Agonizing Blast may be picked again, for a different cantrip, and a cantrip
// the character does not know is a warning. Expected values come from the SRD text ("You can select
// this invocation more than once"; "Choose one of your known Warlock cantrips") and golden C 2024's
// Charisma (SPEC section 6.7), compared with the computed modifier.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;

const BLAST = 'srd-2024:feature/eldritch-invocation-agonizing-blast';
const INVOCATIONS = 'srd-2024:feature/warlock-eldritch-invocations#invocations';
const spell = (slug: string) => `srd-2024:spell/${slug}`;
const option = (slug: string) => `${BLAST}-${slug}`;

function warlock(
  invocations: string[],
  picks: Record<string, string[]>,
  known: string[],
): FifthEditionCharacter {
  const golden = goldenC2024;
  return withTrackers(
    golden,
    {},
    {
      choices: {
        ...golden.choices,
        [INVOCATIONS]: invocations,
        ...picks,
      } as FifthEditionCharacter['choices'],
      systemData: {
        ...golden.systemData,
        inventory: [],
        spells: { 'srd-2024:class/warlock': { known: known as `${string}:${string}/${string}`[] } },
        classes: [{ id: 'srd-2024:class/warlock', level: 5, hp: ['max', 4, 4, 4, 4] }],
      },
    },
  );
}
const run = (value: FifthEditionCharacter) => compute(value, index, fifthEditionModule);
const FIRST = `${BLAST}#cantrip`;
const SECOND = `${BLAST}#cantrip-take-2`;

describe('CONT-210 Agonizing Blast taken more than once', () => {
  const both = [spell('eldritch-blast'), spell('chill-touch')];

  it('is repeatable, and its bundles name the cantrip they need', () => {
    const feature = built.entities.find((each) => each.id === BLAST);
    expect(feature?.type === 'feature' && feature.repeatable).toBe(true);
    const bundle = built.entities.find((each) => each.id === option('chill-touch'));
    expect(bundle?.type === 'feature' && bundle.prerequisites).toEqual([
      { kind: 'entity', id: spell('chill-touch') },
    ]);
  });

  it('adds Charisma to two cantrips when it is taken twice', () => {
    const { values, warnings } = run(
      warlock(
        [BLAST, BLAST],
        { [FIRST]: [option('eldritch-blast')], [SECOND]: [option('chill-touch')] },
        both,
      ),
    );
    const charisma = values['abilities.cha.mod'] as number;
    expect(charisma).toBeGreaterThanOrEqual(2);
    expect(values['damage.spell.id.eldritchBlast.bonus']).toBe(charisma);
    expect(values['damage.spell.id.chillTouch.bonus']).toBe(charisma);
    expect(values['damage.spell.id.poisonSpray.bonus'] ?? 0).toBe(0);
    expect(warnings.filter((each) => each.code === 'unmetPrerequisite')).toEqual([]);
  });

  it('asks for the second cantrip, and offers the others, not the one already picked', () => {
    const { pendingChoices } = run(
      warlock([BLAST, BLAST], { [FIRST]: [option('eldritch-blast')] }, both),
    );
    const second = pendingChoices.find((each) => each.part === SECOND);
    expect([...(second?.options ?? [])].sort()).toEqual(
      [option('chill-touch'), option('poison-spray')].sort(),
    );
  });

  it('asks for one cantrip only when it is taken once', () => {
    const { pendingChoices } = run(warlock([BLAST], {}, both));
    expect(pendingChoices.filter((each) => each.part.startsWith(`${BLAST}#`))).toHaveLength(1);
  });

  it('offers the invocation again after it is picked once', () => {
    const { pendingChoices } = run(warlock([BLAST], {}, both));
    const own = pendingChoices.find((each) => each.part === INVOCATIONS);
    expect(own?.options).toContain(BLAST);
  });

  it('warns for a cantrip the character does not know, and still adds the bonus', () => {
    const { values, warnings } = run(
      warlock([BLAST], { [FIRST]: [option('poison-spray')] }, [spell('eldritch-blast')]),
    );
    expect(
      warnings.filter(
        (each) => each.code === 'unmetPrerequisite' && each.entity === option('poison-spray'),
      ),
    ).toHaveLength(1);
    expect(values['damage.spell.id.poisonSpray.bonus']).toBe(values['abilities.cha.mod']);
  });
});
