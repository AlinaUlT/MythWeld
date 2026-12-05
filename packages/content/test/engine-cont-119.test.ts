import { compute, recoveredOn, recoveryOf, regainByRoll } from '@grimoire/engine';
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

// CONT-119: the staffs of Fire, Healing and Power on the real built entities. Every number is worked
// out by hand from the item text of both SRDs: Fire and Healing have 10 charges and regain
// 1d6 + 4 at dawn (the dice make 1 to 6, so the total is 5 to 10, the average 3.5 + 4 = 7.5); Power
// has 20 and regains 2d8 + 4 (6 to 20, the average 9 + 4 = 13). Costs: Fire burning hands 1,
// fireball 3, wall of fire 4; Healing cure wounds 1 (its first level), lesser restoration 2, mass
// cure wounds 5; Power magic missile 1, levitate 2, cone of cold 5, globe of invulnerability 6.

type Ruleset = '2014' | '2024';
const stamp = {
  id: '3f2b8c1d-9e4a-4b7c-8d6e-5a1f0c2b3d4e',
  at: '2026-12-05T12:00:00.000Z',
  by: { role: 'player' as const, name: 'Wren' },
};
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

/** The golden character of `ruleset` carrying the staff `slug`, attuned, with `spent` charges spent. */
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

type Holding = ReturnType<typeof holding>;

/** The part of the grant that gives `spell`, which a cast through its own uses names. */
function partOf({ computed }: Holding, ruleset: Ruleset, spell: string): string {
  const id = `srd-${ruleset}:spell/${spell}`;
  const found = computed.grants.find(
    (each) =>
      each.part.startsWith(`srd-${ruleset}:item/`) &&
      each.grant.kind === 'spell' &&
      (each.grant.fixed ?? []).some((fixed) => fixed === id),
  );
  if (found === undefined) throw new Error(`no grant gives ${spell}`);
  return found.part;
}

function cast(held: Holding, ruleset: Ruleset, spell: string) {
  return castSpell(
    held.character,
    indexes[ruleset] as never,
    {
      spell: `srd-${ruleset}:spell/${spell}`,
      grant: partOf(held, ruleset, spell),
    },
    stamp,
  );
}

const spentOf = (character: Holding['character'], key: string) =>
  (character.state.resources as Record<string, number>)[key] ?? 0;

describe('CONT-119 the build', () => {
  it('has no problem, and the three staffs are no longer manual, in both rulesets', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      expect(built[ruleset].problems, ruleset).toEqual([]);
      for (const slug of ['staff-of-fire', 'staff-of-healing', 'staff-of-power']) {
        const staff = built[ruleset].entities.find((e) => e.id === `srd-${ruleset}:item/${slug}`);
        expect(staff?.meta?.manual, `${ruleset} ${slug}`).toBeUndefined();
      }
    }
  });
});

describe('CONT-119 the charges and their recovery', () => {
  it('gives each staff its maximum and a dawn recovery that is a roll', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      const cases = [
        ['staff-of-fire', 'staffOfFire', 10, '1d6 + 4', 7.5],
        ['staff-of-healing', 'staffOfHealing', 10, '1d6 + 4', 7.5],
        ['staff-of-power', 'staffOfPower', 20, '2d8 + 4', 13],
      ] as const;
      for (const [slug, key, max, roll, average] of cases) {
        const { computed } = holding(ruleset, slug, key);
        expect(computed.values[`resources.${key}.max`], `${ruleset} ${slug}`).toBe(max);
        expect(computed.values[`resources.${key}.recovery.dawn`], `${ruleset} ${slug}`).toBe(
          average,
        );
        expect(recoveryOf(computed, key)).toEqual([
          {
            on: 'dawn',
            amount: Math.floor(average),
            path: `resources.${key}.recovery.dawn`,
            roll,
          },
        ]);
        expect(computed.warnings.filter((w) => w.code === 'recoveryFormula')).toEqual([]);
      }
    }
  });

  it('gives nothing while the staff is not attuned', () => {
    const base = golden['2014'];
    const opened = openFifthEditionCharacter({
      ...base,
      systemData: {
        ...base.systemData,
        inventory: [
          {
            uid: '5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b00',
            itemId: 'srd-2014:item/staff-of-fire',
            qty: 1,
            equipped: true,
            attuned: false,
          },
        ],
      },
    });
    if (!opened.ok) throw new Error(opened.message);
    const { values } = compute(opened.value, indexes['2014'] as never, fifthEditionModule);
    expect(values['resources.staffOfFire.max']).toBeUndefined();
  });

  it('is not given back by a rest: a roll is the person’s to make', () => {
    const held = holding('2014', 'staff-of-fire', 'staffOfFire', 7);
    for (const events of [['short'], ['long', 'short'], ['dawn']]) {
      const { changes } = recoveredOn(held.character, held.computed, events);
      // 'dawn' is a roll, so a rest that named it would still give nothing.
      expect(changes, events.join()).toEqual([]);
    }
  });
});

describe('CONT-119 a spell costs several charges', () => {
  it('spends the cost of each Staff of Fire spell, 1, 3 and 4, in one entry', () => {
    let held = holding('2014', 'staff-of-fire', 'staffOfFire');
    let spent = 0;
    for (const [spell, cost] of [
      ['burning-hands', 1],
      ['fireball', 3],
      ['wall-of-fire', 4],
    ] as const) {
      const result = cast(held, '2014', spell);
      if (!result.ok) throw new Error(result.message);
      spent += cost;
      expect(spentOf(result.character, 'staffOfFire'), spell).toBe(spent);
      held = {
        character: result.character,
        computed: compute(result.character, indexes['2014'] as never, fifthEditionModule),
      };
    }
    expect(spent).toBe(8);
  });

  it('refuses a cast that costs more than the charges left, and spends nothing', () => {
    // 10 charges, 7 spent: 3 left. Wall of fire costs 4; fireball costs 3.
    const held = holding('2014', 'staff-of-fire', 'staffOfFire', 7);
    const refused = cast(held, '2014', 'wall-of-fire');
    expect(refused).toMatchObject({
      ok: false,
      code: 'noUseLeft',
      key: 'staffOfFire',
      max: 10,
      spent: 7,
      cost: 4,
    });
    const allowed = cast(held, '2014', 'fireball');
    if (!allowed.ok) throw new Error(allowed.message);
    expect(spentOf(allowed.character, 'staffOfFire')).toBe(10);
  });

  it('costs 1, 2, 5 and 6 charges of the Staff of Power of 20, in both rulesets', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      for (const [spell, cost] of [
        ['magic-missile', 1],
        ['levitate', 2],
        ['cone-of-cold', 5],
        ['globe-of-invulnerability', 6],
      ] as const) {
        const result = cast(holding(ruleset, 'staff-of-power', 'staffOfPower'), ruleset, spell);
        if (!result.ok) throw new Error(result.message);
        expect(spentOf(result.character, 'staffOfPower'), `${ruleset} ${spell}`).toBe(cost);
      }
    }
  });

  it('costs 1, 2 and 5 charges of the Staff of Healing, in both rulesets', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      for (const [spell, cost] of [
        ['cure-wounds', 1],
        ['lesser-restoration', 2],
        ['mass-cure-wounds', 5],
      ] as const) {
        const result = cast(holding(ruleset, 'staff-of-healing', 'staffOfHealing'), ruleset, spell);
        if (!result.ok) throw new Error(result.message);
        expect(spentOf(result.character, 'staffOfHealing'), `${ruleset} ${spell}`).toBe(cost);
      }
    }
  });
});

describe('CONT-119 the charges that come back by a roll', () => {
  const stampOf = stamp;
  const regain = (held: Holding, key: string, on: string, roll: number) =>
    regainByRoll(held.character, held.computed, { key, on, roll }, stampOf);

  it('gives back the rolled total, which the dice can make: 5 to 10 for 1d6 + 4', () => {
    const held = holding('2014', 'staff-of-fire', 'staffOfFire', 8);
    const result = regain(held, 'staffOfFire', 'dawn', 6);
    if (!result.ok) throw new Error(result.message);
    expect(spentOf(result.character, 'staffOfFire')).toBe(2);
    expect(result.entry.changes).toHaveLength(1);
  });

  it('never goes below 0 spent', () => {
    const held = holding('2014', 'staff-of-fire', 'staffOfFire', 3);
    const result = regain(held, 'staffOfFire', 'dawn', 10);
    if (!result.ok) throw new Error(result.message);
    expect(spentOf(result.character, 'staffOfFire')).toBe(0);
  });

  it('refuses a total the dice cannot make, with the bounds', () => {
    const held = holding('2014', 'staff-of-fire', 'staffOfFire', 8);
    expect(regain(held, 'staffOfFire', 'dawn', 4)).toMatchObject({
      ok: false,
      code: 'badRoll',
      min: 5,
      max: 10,
    });
    expect(regain(held, 'staffOfFire', 'dawn', 11)).toMatchObject({
      code: 'badRoll',
    });
    expect(regain(held, 'staffOfFire', 'dawn', 6.5)).toMatchObject({
      code: 'badRoll',
    });
  });

  it('knows the bounds of 2d8 + 4: 6 to 20', () => {
    const held = holding('2024', 'staff-of-power', 'staffOfPower', 20);
    expect(regain(held, 'staffOfPower', 'dawn', 5)).toMatchObject({
      code: 'badRoll',
      min: 6,
      max: 20,
    });
    const result = regain(held, 'staffOfPower', 'dawn', 14);
    if (!result.ok) throw new Error(result.message);
    expect(spentOf(result.character, 'staffOfPower')).toBe(6);
  });

  it('refuses an event with no roll, a key no grant gives, and a staff with nothing spent', () => {
    const held = holding('2014', 'staff-of-fire', 'staffOfFire', 8);
    expect(regain(held, 'staffOfFire', 'long', 6)).toMatchObject({
      ok: false,
      code: 'notARoll',
    });
    expect(regain(held, 'nothing', 'dawn', 6)).toMatchObject({
      ok: false,
      code: 'notARoll',
    });
    const full = holding('2014', 'staff-of-fire', 'staffOfFire');
    expect(regain(full, 'staffOfFire', 'dawn', 6)).toMatchObject({
      ok: false,
      code: 'unchanged',
    });
  });
});

describe('CONT-119 the Staff of Fire’s other words', () => {
  it('resists fire while held and attuned', () => {
    const { computed } = holding('2014', 'staff-of-fire', 'staffOfFire');
    expect(computed.values['defenses.resist.fire']).toBe(1);
  });
});

export type { FifthEditionEntity };
