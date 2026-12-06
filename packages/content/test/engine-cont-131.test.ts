import { type Computed, compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenA, goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-131: a jump distance, and a speed the load does not reduce. The numbers are the SRDs':
// SRD 5.1 "Jumping" (a long jump up to the Strength score, a high jump 3 + the Strength
// modifier), the Jump spell ("tripled"), Boots of Striding and Springing (tripled in SRD 5.1; in
// SRD 5.2.1 30 feet for 10 feet of movement), and "Variant: Encumbrance" (more than 5 times the
// Strength score in pounds takes 10 feet of speed, more than 10 times takes 20). A SRD 5.1 Human
// has +1 to every score; a SRD 5.2.1 Human has none (the background gives them).

function open(ruleset: '2014' | '2024') {
  const built = buildEntities(ruleset);
  expect(built.problems).toEqual([]);
  const { entities: _mini, ...header } = ruleset === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({ ...header, entities: built.entities });
  if (!opened.ok) throw new Error(opened.message);
  return loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;
}
const index = { '2014': open('2014'), '2024': open('2024') } as const;

type Row = readonly [slug: string, attuned?: boolean, qty?: number];

/** A level 1 character of `species` (and lineage) carrying exactly `rows`, all equipped, computed. */
function carrying(
  ruleset: '2014' | '2024',
  species: string,
  rows: readonly Row[],
  { lineage, str, variant }: { lineage?: string; str?: number; variant?: boolean } = {},
): Computed<FifthEditionEntity> {
  const golden = ruleset === '2014' ? goldenA : goldenB;
  const klass = ruleset === '2014' ? 'srd-2014:class/cleric' : 'srd-2024:class/fighter';
  const choices: Record<string, string[]> = { ...golden.choices };
  const prefix = `srd-${ruleset}:species/${species}`;
  if (lineage !== undefined) {
    choices[`${prefix}#${ruleset === '2014' ? 'subrace' : 'lineage'}`] = [
      `srd-${ruleset}:lineage/${lineage}`,
    ];
  }
  const character: FifthEditionCharacter = withTrackers(
    golden,
    { resources: {} },
    {
      choices,
      abilities: { base: { ...golden.abilities.base, ...(str !== undefined && { str }) } },
      systemData: {
        ...golden.systemData,
        ...(variant === true && {
          houseRules: { ...golden.systemData.houseRules, encumbrance: 'variant' as const },
        }),
        species: {
          id: prefix as `${string}:${string}/${string}`,
          ...(ruleset === '2024' && { size: 'medium' as const }),
        },
        classes: [
          {
            id: klass,
            ...(ruleset === '2014' && { subclass: 'srd-2014:subclass/life' }),
            level: 1,
            hp: ['max'],
          },
        ],
        inventory: rows.map(([slug, attuned = false, qty = 1], at) => ({
          uid: `5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b${String(at).padStart(2, '0')}`,
          itemId: `srd-${ruleset}:item/${slug}`,
          qty,
          equipped: true,
          attuned,
        })),
      },
    },
  );
  return compute(character, index[ruleset], fifthEditionModule);
}

const boots: Row = ['boots-of-striding-and-springing', true];
const rope = (qty: number): Row => ['rope-hempen-50-feet', false, qty];
const speedOf = (rows: Row[], variant = true) =>
  carrying('2014', 'human', rows, { str: 10, variant }).values['speed.walk'];

describe('CONT-131 jump distances', () => {
  it('is the Strength score long and 3 + the modifier high', () => {
    // The 2024 background adds to the score, so the score is read from the run; the rule is the SRD's.
    for (const str of [10, 18, 3]) {
      const run = carrying('2024', 'human', [], { str });
      const score = Number(run.values['abilities.str.score']);
      const mod = Math.floor((score - 10) / 2);
      expect(run.values['jump.long']).toBe(score);
      expect(run.values['jump.high']).toBe(Math.max(0, 3 + mod));
    }
    expect(carrying('2024', 'human', [], { str: 10 }).values['jump.leap']).toBe(0);
  });

  it('is tripled by the SRD 5.1 Boots, attuned', () => {
    const plain = carrying('2014', 'human', [], { str: 10 });
    expect(plain.values['abilities.str.score']).toBe(11);
    expect([plain.values['jump.long'], plain.values['jump.high']]).toEqual([11, 3]);
    const worn = carrying('2014', 'human', [boots], { str: 10 });
    expect([worn.values['jump.long'], worn.values['jump.high']]).toEqual([33, 9]);
    const loose = carrying('2014', 'human', [['boots-of-striding-and-springing']], { str: 10 });
    expect(loose.values['jump.long']).toBe(11);
    const steps = worn.breakdown['jump.long'] ?? [];
    expect(steps.some((step) => step.kind === 'path' && step.path === 'jump.mul')).toBe(true);
  });

  it('gives the SRD 5.2.1 Boots a leap of 30 feet for 10 feet of movement', () => {
    const worn = carrying('2024', 'human', [['boots-of-striding-and-springing', true]]);
    expect([worn.values['jump.leap'], worn.values['jump.leap.cost']]).toEqual([30, 10]);
    expect(worn.values['jump.long']).toBe(worn.values['abilities.str.score']);
  });

  it("is doubled by the SRD 5.1 Monk's Step of the Wind, a switch", () => {
    const feature = buildEntities('2014').entities.find(
      ({ id }) => id === 'srd-2014:feature/step-of-the-wind',
    );
    const [effect] = feature?.effects ?? [];
    expect([effect?.target, effect?.op, effect?.value]).toEqual(['jump.mul', 'mul', 2]);
    expect(effect?.toggle?.default).toBe(false);
  });

  it('is changed by the Jump spell when it is on', () => {
    const entity = (ruleset: '2014' | '2024') =>
      buildEntities(ruleset).entities.find(({ id }) => id === `srd-${ruleset}:spell/jump`);
    expect(entity('2014')?.effects?.[0]?.target).toBe('jump.mul');
    expect(entity('2024')?.effects?.map(({ target }) => target)).toEqual([
      'jump.leap',
      'jump.leap.cost',
    ]);
  });
});

describe('CONT-131 a load that does not reduce the speed', () => {
  it('takes 10 feet above 5 times Strength and 20 above 10 times (Strength 11 here)', () => {
    // A SRD 5.1 Human with 10 has 11: 5 x 11 = 55 and 10 x 11 = 110 pounds. A rope is 10 pounds.
    expect(speedOf([rope(5)])).toBe(30); // 50: not above 55
    expect(speedOf([rope(6)])).toBe(20); // 60: above 55
    expect(speedOf([rope(11)])).toBe(20); // 110: not above 110
    expect(speedOf([rope(12)])).toBe(10); // 120: above 110
  });

  it('takes nothing under the simple rule or none', () => {
    expect(speedOf([rope(12)], false)).toBe(30);
  });

  it('is not applied to a character with the Boots, attuned', () => {
    expect(speedOf([boots, rope(12)])).toBe(30);
    expect(speedOf([['boots-of-striding-and-springing'], rope(12)])).toBe(10);
  });

  it('ignores the armor Strength column under the variant, as the SRD says', () => {
    // Plate needs 15; a SRD 5.1 Human with 12 has 13 and carries 65 pounds, exactly 5 x 13.
    const plate: Row = ['plate-armor'];
    const speed = (variant: boolean) =>
      carrying('2014', 'human', [plate], { str: 12, variant }).values['speed.walk'];
    expect(speed(false)).toBe(20);
    expect(speed(true)).toBe(30);
  });

  it('names the load in the speed breakdown', () => {
    const run = carrying('2014', 'human', [rope(6)], { str: 10, variant: true });
    const steps = run.breakdown['speed.walk'] ?? [];
    expect(
      steps.some((s) => s.kind === 'path' && s.path === 'speed.loadReduction' && s.change === -10),
    ).toBe(true);
  });

  it('leaves a speed with no load without the step', () => {
    const run = carrying('2014', 'human', [], { str: 10, variant: true });
    const steps = run.breakdown['speed.walk'] ?? [];
    expect(steps.some((s) => s.kind === 'path' && s.path === 'speed.loadReduction')).toBe(false);
  });
});
