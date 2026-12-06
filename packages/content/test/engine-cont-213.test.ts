import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenB } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-213: a magic ammunition's bonus counts in the attack and damage of the weapon that fires it,
// on the real built entities. The expected numbers are worked out by hand from the SRD text and
// SPEC §6.7, never from a run. Golden A (2014 cleric 1): DEX 10 (+0), proficiency +2, trained with
// simple weapons: shortbow hit 0 + 2 = 2, damage 0. Golden B (2024 fighter 1): DEX 13 (+1),
// proficiency +2, trained with all weapons: longbow and light crossbow hit 1 + 2 = 3, damage 1.
// Ammunition +N adds N to both (SRD 5.1, SRD 5.2.1 Ammunition +1, +2, +3).

type Ruleset = '2014' | '2024';
const built = {
  '2014': buildEntities('2014'),
  '2024': buildEntities('2024'),
} as const;
const indexes = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => [
    ruleset,
    importedIndex(
      ruleset,
      Object.fromEntries(built[ruleset].entities.map((entity) => [entity.id, entity])),
    ).index,
  ]),
);
const golden = { '2014': goldenA, '2024': goldenB } as const;

type Carry = readonly [slug: string, base?: string];

function carrying(ruleset: Ruleset, rows: readonly Carry[]): Computed<FifthEditionEntity> {
  const character = golden[ruleset];
  const opened = openFifthEditionCharacter({
    ...character,
    systemData: {
      ...character.systemData,
      inventory: rows.map(([slug, base], index) => ({
        uid: `5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b${String(index).padStart(2, '0')}`,
        itemId: `srd-${ruleset}:item/${slug}`,
        qty: 1,
        equipped: true,
        attuned: false,
        ...(base !== undefined && { base: `srd-${ruleset}:item/${base}` }),
      })),
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, indexes[ruleset] as never, fifthEditionModule);
}

const attack = (c: Computed<FifthEditionEntity>, key: string) => [
  c.values[`attacks.${key}.hit`],
  c.values[`attacks.${key}.damage`],
];

describe('CONT-213 an ammunition +N in the attack that fires it', () => {
  it('SRD 5.1: any ammunition counts for a weapon with the Ammunition property', () => {
    expect(attack(carrying('2014', [['shortbow']]), 'shortbow')).toEqual([2, 0]);
    for (const n of [1, 2, 3]) {
      const c = carrying('2014', [['shortbow'], [`ammunition-${n}`, 'arrow']]);
      expect(attack(c, 'shortbow'), `+${n}`).toEqual([2 + n, n]);
    }
  });

  it('shows the ammunition in the attack’s breakdown', () => {
    const c = carrying('2014', [['shortbow'], ['ammunition-2', 'arrow']]);
    const steps = c.breakdown['attacks.shortbow.hit'] ?? [];
    expect(
      steps.some((s) => s.kind === 'entity' && s.source === 'srd-2014:item/ammunition-2'),
    ).toBe(true);
  });

  it('SRD 5.2.1: a weapon takes the ammunition on the base it names', () => {
    expect(attack(carrying('2024', [['longbow']]), 'longbow')).toEqual([3, 1]);
    expect(attack(carrying('2024', [['longbow'], ['ammunition-2', 'arrows']]), 'longbow')).toEqual([
      5, 3,
    ]);
    // Bolts are not what a longbow shoots; a light crossbow shoots them.
    const bolts = carrying('2024', [['longbow'], ['light-crossbow'], ['ammunition-2', 'bolts']]);
    expect(attack(bolts, 'longbow')).toEqual([3, 1]);
    expect(attack(bolts, 'lightCrossbow')).toEqual([5, 3]);
  });

  it('counts for no weapon without the property, and with no base picked', () => {
    const sword = carrying('2024', [['longsword'], ['ammunition-3', 'arrows']]);
    // Strength 15 + 2 from the background = 17 (+3): hit 3 + 2 = 5, damage 3, ammunition not in it.
    expect(attack(sword, 'longsword')).toEqual([5, 3]);
    const unpicked = carrying('2024', [['longbow'], ['ammunition-1']]);
    expect(attack(unpicked, 'longbow')).toEqual([3, 1]);
  });
});
