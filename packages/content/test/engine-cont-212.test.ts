import { compute } from '@grimoire/engine';
import {
  applyDamage,
  defendedDamage,
  defensesOf,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenB } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-212: a resistance that names the kind of attack it holds against, on the real built
// Shield of Missile Attraction. Both SRDs: "While holding this shield, you have resistance to
// damage from ranged weapon attacks." The numbers are halved and rounded down by hand: 9 -> 4,
// 10 -> 5, 10 -> 5 -> 10 with a vulnerability.

type Ruleset = '2014' | '2024';
const golden = { '2014': goldenA, '2024': goldenB } as const;
const indexes = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => [
    ruleset,
    importedIndex(
      ruleset,
      Object.fromEntries(buildEntities(ruleset).entities.map((entity) => [entity.id, entity])),
    ).index,
  ]),
);

function holding(ruleset: Ruleset, attuned: boolean) {
  const character = golden[ruleset];
  const opened = openFifthEditionCharacter({
    ...character,
    systemData: {
      ...character.systemData,
      inventory: [
        {
          uid: '5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b00',
          itemId: `srd-${ruleset}:item/shield-of-missile-attraction`,
          qty: 1,
          equipped: true,
          attuned,
          base: `srd-${ruleset}:item/shield`,
        },
      ],
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return opened.value;
}

import { stamp } from '../../system-5e/test/action-checks.ts';

function taken(ruleset: Ruleset, attuned: boolean, from?: string[]): number | undefined {
  const character = holding(ruleset, attuned);
  const result = applyDamage(
    character,
    indexes[ruleset] as never,
    { amount: 9, type: 'piercing', ...(from !== undefined && { from }) },
    stamp,
  );
  return result.ok ? result.outcome.defended?.amount : undefined;
}

describe('CONT-212 the Shield of Missile Attraction', () => {
  for (const ruleset of ['2014', '2024'] as const) {
    it(`halves damage from a ranged weapon attack, attuned: ${ruleset}`, () => {
      const computed = compute(
        holding(ruleset, true),
        indexes[ruleset] as never,
        fifthEditionModule,
      );
      expect(defensesOf(computed.values).resistFrom).toEqual(['rangedWeapon']);
      expect(taken(ruleset, true, ['rangedWeapon'])).toBe(4);
      expect(taken(ruleset, true)).toBe(9);
      expect(taken(ruleset, true, ['meleeWeapon'])).toBe(9);
    });

    it(`gives nothing before attunement: ${ruleset}`, () => {
      expect(taken(ruleset, false, ['rangedWeapon'])).toBe(9);
    });
  }
});

describe('CONT-212 defendedDamage with a kind of attack', () => {
  const none = { resist: [], immune: [], vuln: [], conditionImmune: [], resistFrom: [] };
  const ranged = { ...none, resistFrom: ['rangedWeapon'] };

  it('halves once when the type and the kind both resist', () => {
    const both = { ...ranged, resist: ['piercing'] };
    const result = defendedDamage(10, 'piercing', both, ['rangedWeapon']);
    expect(result.amount).toBe(5);
    expect(result.steps.map((step) => step.list)).toEqual(['resist']);
  });

  it('puts a vulnerability after the kind’s resistance', () => {
    const result = defendedDamage(10, 'fire', { ...ranged, vuln: ['fire'] }, ['rangedWeapon']);
    expect(result.amount).toBe(10);
    expect(result.steps.map((step) => [step.list, step.amount])).toEqual([
      ['resist', 5],
      ['vuln', 10],
    ]);
    expect(result.steps[0]?.path).toBe('defenses.resistFrom.rangedWeapon');
  });

  it('lets immunity take it all', () => {
    expect(
      defendedDamage(10, 'fire', { ...ranged, immune: ['fire'] }, ['rangedWeapon']).amount,
    ).toBe(0);
  });
});
