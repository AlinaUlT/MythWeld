import { type Computed, compute, finderOf } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionAttacks,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenB } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-196: Mithral Armor on the real built entities. The
// expected numbers are worked out by hand from the SRD text and SPEC §6.7, never from a run.
// Golden A (2014 hill dwarf cleric 1): STR 13 (+1), DEX 10 (+0), proficiency +2, simple weapons and
// the dwarf's warhammer (not the longsword, not martial weapons), medium armor and shields.
// Golden B (2024 fighter 1): STR 17 (+3), DEX 13 (+1), proficiency +2, simple and martial weapons,
// all armor, the Defense style (+1 in armor). `attacks.<key>.hit` is proficiency + stat + bonus and
// `.damage` is stat + bonus (the die is not in it).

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

/** One row: the item, whether it is attuned, and the base picked for it (a slug of the same pack). */
type Carry = readonly [slug: string, attuned?: boolean, base?: string];

/** The golden character of `ruleset` carrying exactly `rows`, all equipped, computed. */
function carrying(ruleset: Ruleset, rows: readonly Carry[]): Computed<FifthEditionEntity> {
  const character = golden[ruleset];
  const opened = openFifthEditionCharacter({
    ...character,
    systemData: {
      ...character.systemData,
      inventory: rows.map(([slug, attuned = false, base], index) => ({
        uid: `5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b${String(index).padStart(2, '0')}`,
        itemId: `srd-${ruleset}:item/${slug}`,
        qty: 1,
        equipped: true,
        attuned,
        ...(base !== undefined && { base: `srd-${ruleset}:item/${base}` }),
      })),
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, indexes[ruleset] as never, fifthEditionModule);
}

const entity = (ruleset: Ruleset, slug: string) =>
  built[ruleset].entities.find((e) => e.id === `srd-${ruleset}:item/${slug}`);

const hit = (c: Computed<FifthEditionEntity>, key: string) => [
  c.values[`attacks.${key}.prof`],
  c.values[`attacks.${key}.hit`],
  c.values[`attacks.${key}.damage`],
];

/** The `baseNeeded` warnings of a computed character: what they name. */
const needed = (c: Computed<FifthEditionEntity>) =>
  c.warnings.flatMap((warning) =>
    (warning.code === 'characterRule' || warning.code === 'stepRule') &&
    warning.rule === 'baseNeeded'
      ? [warning.data]
      : [],
  );

const base = (ruleset: Ruleset, slug: string) => {
  const item = entity(ruleset, slug);
  return item?.type === 'item' ? item.magic?.base : undefined;
};

/** Golden B with Strength lowered to 10 by hand, so plate's requirement of 15 is not met. */
function weak(rows: readonly Carry[]): Computed<FifthEditionEntity> {
  const character = golden['2024'];
  const opened = openFifthEditionCharacter({
    ...character,
    overrides: [{ path: 'abilities.str.score', value: 10 }],
    systemData: {
      ...character.systemData,
      inventory: rows.map(([slug, attuned = false, base], index) => ({
        uid: `5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b${String(index).padStart(2, '0')}`,
        itemId: `srd-2024:item/${slug}`,
        qty: 1,
        equipped: true,
        attuned,
        ...(base !== undefined && { base: `srd-2024:item/${base}` }),
      })),
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, indexes['2024'] as never, fifthEditionModule);
}

describe('CONT-196 Mithral Armor', () => {
  it('builds in both rulesets, with the eight armors of the SRD words and its two clears', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      expect(built[ruleset].problems).toEqual([]);
      const item = entity(ruleset, 'mithral-armor');
      expect(item?.meta?.manual, ruleset).toBeUndefined();
      expect(item).toMatchObject({
        category: 'gear',
        magic: { rarity: 'uncommon' },
      });
      expect(item?.type === 'item' ? item.magic?.base : undefined, ruleset).toEqual({
        category: 'armor',
        of: [
          'chainShirt',
          'scaleMail',
          'breastplate',
          'halfPlateArmor',
          'ringMail',
          'chainMail',
          'splintArmor',
          'plateArmor',
        ],
        clears: ['strRequirement', 'stealthDisadvantage'],
      });
    }
  });

  it('keeps the base armor as it is: its own numbers stay in the SRD', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      const plate = entity(ruleset, 'plate-armor');
      expect(plate?.type === 'item' ? plate.armor : undefined, ruleset).toMatchObject({
        baseAC: 18,
        strRequirement: 15,
        stealthDisadvantage: true,
      });
    }
  });

  it('plate alone: Strength 10 costs 10 feet of speed and Stealth has disadvantage', () => {
    const plate = weak([['plate-armor']]);
    expect(plate.values['speed.walk']).toBe(20);
    expect(plate.values['skills.stealth.mode']).toBe(-1);
    expect(plate.values['ac.total']).toBe(19);
  });

  it('mithral plate: the same armor class, no speed lost, no disadvantage', () => {
    const mithral = weak([['mithral-armor', false, 'plate-armor']]);
    expect(mithral.values['speed.walk']).toBe(30);
    expect(mithral.values['skills.stealth.mode'] ?? 0).toBe(0);
    expect(mithral.values['ac.total']).toBe(19);
    expect(needed(mithral)).toEqual([]);
  });

  it('a chain shirt of mithral has no requirement to clear and gives its own 13 + 1', () => {
    const shirt = carrying('2024', [['mithral-armor', false, 'chain-shirt']]);
    const plain = carrying('2024', [['chain-shirt']]);
    expect(shirt.values['ac.total']).toBe(plain.values['ac.total']);
    expect(shirt.values['skills.stealth.mode'] ?? 0).toBe(0);
  });

  it('with no base, or hide armor, it warns and gives nothing', () => {
    expect(needed(carrying('2014', [['mithral-armor']]))).toEqual([
      { item: 'srd-2014:item/mithral-armor', reason: 'unpicked' },
    ]);
    const hide = carrying('2014', [['mithral-armor', false, 'hide-armor']]);
    expect(needed(hide)).toEqual([
      {
        item: 'srd-2014:item/mithral-armor',
        reason: 'notAFit',
        base: 'srd-2014:item/hide-armor',
      },
    ]);
  });
});
