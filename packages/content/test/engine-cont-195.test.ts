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

// CONT-195: a magic shield or ammunition whose base the person picks, on the real built entities.
// The expected numbers are worked out by hand from the SRD text and SPEC §6.7, never from a run.
// Golden B (2024 fighter 1): DEX 13 (+1), unarmored AC 10 + 1 = 11, trained with all shields; the
// Defense style adds to armor only. Golden A (2014 hill dwarf cleric 1): DEX 10 (+0), unarmored AC
// 10, trained with shields. The Shield is +2 AC (SRD 5.1 and SRD 5.2.1, Armor table).

type Ruleset = '2014' | '2024';
const built = { '2014': buildEntities('2014'), '2024': buildEntities('2024') } as const;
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

type Carry = readonly [slug: string, attuned?: boolean, base?: string];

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

const needed = (c: Computed<FifthEditionEntity>) =>
  c.warnings.flatMap((warning) =>
    (warning.code === 'characterRule' || warning.code === 'stepRule') &&
    warning.rule === 'baseNeeded'
      ? [warning.data]
      : [],
  );

const entity = (ruleset: Ruleset, slug: string) =>
  built[ruleset].entities.find((e) => e.id === `srd-${ruleset}:item/${slug}`);

describe('CONT-195 the build', () => {
  it('has no problem, and the files are merged', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      expect(built[ruleset].problems, ruleset).toEqual([]);
      for (const slug of ['ammunition-1', 'ammunition-2', 'ammunition-3']) {
        expect(entity(ruleset, slug)?.meta?.manual, `${ruleset} ${slug}`).toBeUndefined();
      }
    }
    for (const slug of ['shield-1', 'shield-2', 'shield-3']) {
      expect(entity('2024', slug)?.meta?.manual, slug).toBeUndefined();
    }
    // Resistance to ranged weapon damage and the curse have no effect to give: still manual.
    expect(entity('2014', 'shield-of-missile-attraction')?.meta?.manual).toBe(true);
    expect(entity('2024', 'shield-of-missile-attraction')?.meta?.manual).toBe(true);
  });
});

describe('CONT-195 a shield +N takes the shield picked', () => {
  it('adds its bonus to the shield’s own 2: golden B, 11 + 2 + N', () => {
    expect(carrying('2024', [['shield']]).values['ac.total']).toBe(13);
    expect(carrying('2024', [['shield-1', false, 'shield']]).values['ac.total']).toBe(14);
    expect(carrying('2024', [['shield-2', false, 'shield']]).values['ac.total']).toBe(15);
    expect(carrying('2024', [['shield-3', false, 'shield']]).values['ac.total']).toBe(16);
  });

  it('keeps one shield at a time', () => {
    // The first shield in the inventory counts: shield +1 on a shield, then a plain shield.
    const both = carrying('2024', [['shield-1', false, 'shield'], ['shield']]);
    expect(both.values['ac.total']).toBe(14);
  });

  it('gives a shield of missile attraction the shield’s 2 with or without attunement: golden A', () => {
    // 10 + 0 + 2; the item has no bonus of its own.
    expect(
      carrying('2014', [['shield-of-missile-attraction', false, 'shield']]).values['ac.total'],
    ).toBe(12);
    expect(
      carrying('2014', [['shield-of-missile-attraction', true, 'shield']]).values['ac.total'],
    ).toBe(12);
  });

  it('is plain gear, and a warning, until a base fits', () => {
    const none = carrying('2024', [['shield-1']]);
    expect(none.values['ac.total']).toBe(11);
    expect(needed(none)).toEqual([{ item: 'srd-2024:item/shield-1', reason: 'unpicked' }]);
    // Armor is not a shield.
    const armor = carrying('2024', [['shield-1', false, 'chain-mail']]);
    expect(armor.values['ac.total']).toBe(11);
    expect(needed(armor)).toEqual([
      expect.objectContaining({ reason: 'notAFit', base: 'srd-2024:item/chain-mail' }),
    ]);
  });
});

describe('CONT-195 an ammunition +N takes the ammunition picked', () => {
  it('has no warning with an arrow or a bolt, and one without', () => {
    expect(needed(carrying('2014', [['ammunition-1', false, 'arrow']]))).toEqual([]);
    expect(needed(carrying('2024', [['ammunition-3', false, 'arrows']]))).toEqual([]);
    expect(needed(carrying('2024', [['ammunition-2']]))).toEqual([
      { item: 'srd-2024:item/ammunition-2', reason: 'unpicked' },
    ]);
    expect(needed(carrying('2014', [['ammunition-1', false, 'shield']]))).toHaveLength(1);
  });
});
