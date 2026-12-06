import { compute } from '@grimoire/engine';
import {
  castSpell,
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenB } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-170: the Staff of Healing's cure wounds costs 1 charge per spell level, up to 4th level
// (cost 1 at level 1, so 1, 2, 3, 4); the Staff of Power's fireball and lightning bolt are "the
// 5th-level version" and cost 5, one more for each level above (5, 6, 7, 8, 9).

type Ruleset = '2014' | '2024';
const stamp = {
  id: '3f2b8c1d-9e4a-4b7c-8d6e-5a1f0c2b3d4e',
  at: '2026-12-06T12:00:00.000Z',
  by: { role: 'player' as const, name: 'Wren' },
};
const indexes = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => [
    ruleset,
    importedIndex(
      ruleset,
      Object.fromEntries(buildEntities(ruleset).entities.map((e: FifthEditionEntity) => [e.id, e])),
    ).index,
  ]),
);
const golden = { '2014': goldenA, '2024': goldenB } as const;

function holding(ruleset: Ruleset, slug: string, key: string, spent = 0) {
  const base = golden[ruleset];
  const opened = openFifthEditionCharacter({
    ...base,
    state: { ...base.state, resources: spent === 0 ? {} : { [key]: spent } },
    systemData: {
      ...base.systemData,
      inventory: [
        {
          uid: '5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b00',
          itemId: `srd-${ruleset}:item/${slug}`,
          qty: 1,
          equipped: true,
          attuned: true,
        },
      ],
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  const character = opened.value;
  const computed = compute(character, indexes[ruleset] as never, fifthEditionModule);
  return { character, computed };
}

function cast(held: ReturnType<typeof holding>, ruleset: Ruleset, spell: string, level?: number) {
  const id = `srd-${ruleset}:spell/${spell}` as const;
  const found = held.computed.grants.find(
    (each) =>
      each.part.startsWith(`srd-${ruleset}:item/`) &&
      each.grant.kind === 'spell' &&
      (each.grant.fixed ?? []).includes(id),
  );
  if (found === undefined) throw new Error(`no grant gives ${spell}`);
  return castSpell(
    held.character,
    indexes[ruleset] as never,
    { spell: id, grant: found.part, ...(level === undefined ? {} : { level }) },
    stamp,
  );
}

const spentOf = (character: { state: { resources: unknown } }, key: string) =>
  (character.state.resources as Record<string, number>)[key] ?? 0;

describe('CONT-170 a cost that follows the level cast', () => {
  it('has no build problem', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      expect(buildEntities(ruleset).problems, ruleset).toEqual([]);
    }
  });

  it('spends 1, 2, 3 and 4 charges for cure wounds at levels 1 to 4, and 1 with no level', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      const held = holding(ruleset, 'staff-of-healing', 'staffOfHealing');
      for (const [level, cost] of [
        [undefined, 1],
        [1, 1],
        [2, 2],
        [3, 3],
        [4, 4],
      ] as const) {
        const result = cast(held, ruleset, 'cure-wounds', level);
        if (!result.ok) throw new Error(result.message);
        expect(spentOf(result.character, 'staffOfHealing'), `${ruleset} ${level}`).toBe(cost);
      }
    }
  });

  it('refuses cure wounds above level 4 or below 1, and spends nothing', () => {
    const held = holding('2014', 'staff-of-healing', 'staffOfHealing');
    expect(cast(held, '2014', 'cure-wounds', 5)).toMatchObject({
      ok: false,
      code: 'badCostLevel',
      level: 5,
      from: 1,
      max: 4,
    });
    expect(cast(held, '2014', 'cure-wounds', 0)).toMatchObject({ ok: false, code: 'badCostLevel' });
  });

  it('spends 5 to 9 charges for fireball and lightning bolt at levels 5 to 9', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      for (const spell of ['fireball', 'lightning-bolt']) {
        const held = holding(ruleset, 'staff-of-power', 'staffOfPower');
        for (const [level, cost] of [
          [undefined, 5],
          [5, 5],
          [6, 6],
          [9, 9],
        ] as const) {
          const result = cast(held, ruleset, spell, level);
          if (!result.ok) throw new Error(result.message);
          expect(spentOf(result.character, 'staffOfPower'), `${ruleset} ${spell} ${level}`).toBe(
            cost,
          );
        }
        expect(cast(held, ruleset, spell, 4)).toMatchObject({ ok: false, code: 'badCostLevel' });
      }
    }
  });

  it('refuses an upcast that costs more than the charges left', () => {
    // 20 charges, 14 spent: 6 left. Level 6 costs 6 and passes; level 7 costs 7 and does not.
    const held = holding('2014', 'staff-of-power', 'staffOfPower', 14);
    expect(cast(held, '2014', 'fireball', 6).ok).toBe(true);
    expect(cast(held, '2014', 'fireball', 7)).toMatchObject({
      ok: false,
      code: 'noUseLeft',
      spent: 14,
      cost: 7,
    });
  });

  it('leaves the other staff spells at their one cost, and ignores a level', () => {
    const held = holding('2014', 'staff-of-power', 'staffOfPower');
    const result = cast(held, '2014', 'levitate', 7);
    if (!result.ok) throw new Error(result.message);
    expect(spentOf(result.character, 'staffOfPower')).toBe(2);
  });
});
