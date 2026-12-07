import { type Computed, compute, finderOf } from '@grimoire/engine';
import {
  type FifthEditionCharacter,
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

// CONT-226: an ammunition's bonus makes the attack magical, and of several fitting ammunitions the
// best counts, whatever their order. Expected numbers by hand from Golden A (shortbow hit 2, damage
// 0) and Golden B (longbow and light crossbow hit 3, damage 1), and SRD 5.1 / 5.2.1 Ammunition
// +1, +2, +3 (one piece is fired per attack, so bonuses do not add up).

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

const madeFrom = new WeakMap<object, { ruleset: Ruleset; character: FifthEditionCharacter }>();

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
  const computed = compute(opened.value, indexes[ruleset] as never, fifthEditionModule);
  madeFrom.set(computed, { ruleset, character: opened.value });
  return computed;
}

const attack = (c: Computed<FifthEditionEntity>, key: string) => [
  c.values[`attacks.${key}.hit`],
  c.values[`attacks.${key}.damage`],
];

const shown = (c: Computed<FifthEditionEntity>, key: string) => {
  const from = madeFrom.get(c);
  if (from === undefined) throw new Error('not made by carrying()');
  const find = finderOf(from.character, indexes[from.ruleset] as never);
  return fifthEditionAttacks(c, from.character, find).find((each) => each.key === key);
};

describe('CONT-226 ammunition: magical attack and the best fitting one', () => {
  it('the attack is magical when the ammunition it fires has a bonus', () => {
    expect(shown(carrying('2014', [['shortbow']]), 'shortbow')?.magical).toBeUndefined();
    const c = carrying('2014', [['shortbow'], ['ammunition-1', 'arrow']]);
    expect(shown(c, 'shortbow')?.magical).toBe(true);
  });

  it('is not magical for a weapon that does not fire it', () => {
    const c = carrying('2024', [['longbow'], ['light-crossbow'], ['ammunition-2', 'bolts']]);
    expect(shown(c, 'longbow')?.magical).toBeUndefined();
    expect(shown(c, 'lightCrossbow')?.magical).toBe(true);
    const sword = carrying('2024', [['longsword'], ['ammunition-3', 'arrows']]);
    expect(shown(sword, 'longsword')?.magical).toBeUndefined();
  });

  it('with two fitting ammunitions, the higher bonus counts in either order', () => {
    for (const rows of [
      [['shortbow'], ['ammunition-1', 'arrow'], ['ammunition-3', 'arrow']],
      [['shortbow'], ['ammunition-3', 'arrow'], ['ammunition-1', 'arrow']],
    ] as const) {
      const c = carrying('2014', rows);
      expect([c.values['attacks.shortbow.hit'], c.values['attacks.shortbow.damage']]).toEqual([
        5, 3,
      ]);
    }
  });

  it('SRD 5.2.1: a higher bonus on the wrong base does not count', () => {
    const c = carrying('2024', [
      ['longbow'],
      ['ammunition-1', 'arrows'],
      ['ammunition-3', 'bolts'],
    ]);
    expect([c.values['attacks.longbow.hit'], c.values['attacks.longbow.damage']]).toEqual([4, 2]);
  });
});
