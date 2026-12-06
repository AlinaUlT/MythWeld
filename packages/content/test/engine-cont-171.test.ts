import {
  compute,
  depletionOf,
  depletionOutcome,
  regainByDepletion,
  regainByRoll,
} from '@grimoire/engine';
import { fifthEditionModule, openFifthEditionCharacter } from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenB } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-171: what a staff does when its last charge goes, on the real built entities. Read from the
// item text of both SRDs: Fire and Healing, "roll a d20, on a 1 the staff is destroyed" (Healing: lost
// forever); Power, on a 1 it keeps only its +2 bonus to attack and damage, on a 20 it regains 1d8 + 2
// charges (the dice make 1 to 8, so the total is 3 to 10). Power has 20 charges.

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

const spentOf = (character: Holding['character'], key: string) =>
  (character.state.resources as Record<string, number>)[key] ?? 0;

const staffs = [
  ['staff-of-fire', 'staffOfFire', 10, [{ on: 1, effect: 'destroyed' }]],
  ['staff-of-healing', 'staffOfHealing', 10, [{ on: 1, effect: 'destroyed' }]],
  [
    'staff-of-power',
    'staffOfPower',
    20,
    [
      { on: 1, effect: 'stripped' },
      { on: 20, effect: 'regain', regain: '1d8 + 2' },
    ],
  ],
] as const;

describe('CONT-171 the d20 when the last charge goes', () => {
  it('has no build problem, and each staff says its outcomes, in both rulesets', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      expect(built[ruleset].problems, ruleset).toEqual([]);
      for (const [slug, key, , outcomes] of staffs) {
        const held = holding(ruleset, slug, key);
        expect(depletionOf(held.computed, key), `${ruleset} ${slug}`).toEqual({
          die: 20,
          outcomes,
        });
      }
    }
  });

  it('finds the outcome of a face, and none for a face that does nothing', () => {
    const power = depletionOf(
      holding('2014', 'staff-of-power', 'staffOfPower').computed,
      'staffOfPower',
    );
    if (power === undefined) throw new Error('no depletion');
    expect(depletionOutcome(power, 1)?.effect).toBe('stripped');
    expect(depletionOutcome(power, 20)?.effect).toBe('regain');
    expect(depletionOutcome(power, 10)).toBeUndefined();
  });

  it('gives back the 1d8 + 2 a 20 rolled on the Staff of Power, 3 to 10', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      const held = holding(ruleset, 'staff-of-power', 'staffOfPower', 20);
      const result = regainByDepletion(
        held.character,
        held.computed,
        { key: 'staffOfPower', face: 20, roll: 7 },
        stamp,
      );
      if (!result.ok) throw new Error(result.message);
      expect(spentOf(result.character, 'staffOfPower'), ruleset).toBe(13);
    }
  });

  it('refuses a total the dice cannot make, with the bounds 3 and 10', () => {
    const held = holding('2014', 'staff-of-power', 'staffOfPower', 20);
    const ask = (roll: number) =>
      regainByDepletion(
        held.character,
        held.computed,
        { key: 'staffOfPower', face: 20, roll },
        stamp,
      );
    expect(ask(2)).toMatchObject({ ok: false, code: 'badRoll', min: 3, max: 10 });
    expect(ask(11)).toMatchObject({ ok: false, code: 'badRoll', min: 3, max: 10 });
  });

  it('regains nothing on a face that destroys, or does nothing, or on a staff without a roll', () => {
    const power = holding('2014', 'staff-of-power', 'staffOfPower', 20);
    for (const face of [1, 10]) {
      expect(
        regainByDepletion(
          power.character,
          power.computed,
          { key: 'staffOfPower', face, roll: 5 },
          stamp,
        ),
      ).toMatchObject({ ok: false, code: 'notARoll' });
    }
    const fire = holding('2014', 'staff-of-fire', 'staffOfFire', 10);
    expect(
      regainByDepletion(
        fire.character,
        fire.computed,
        { key: 'staffOfFire', face: 20, roll: 5 },
        stamp,
      ),
    ).toMatchObject({ ok: false, code: 'notARoll' });
  });

  it('leaves the dawn roll as it was: 5 to 10 for 1d6 + 4', () => {
    const held = holding('2014', 'staff-of-fire', 'staffOfFire', 10);
    const result = regainByRoll(
      held.character,
      held.computed,
      { key: 'staffOfFire', on: 'dawn', roll: 10 },
      stamp,
    );
    if (!result.ok) throw new Error(result.message);
    expect(spentOf(result.character, 'staffOfFire')).toBe(0);
    expect(result.entry.action).toBe('regainByRoll');
  });
});
