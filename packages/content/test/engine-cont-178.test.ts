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

// CONT-178: the Ioun Stone of Awareness (SRD 5.2.1: Advantage on Initiative rolls and Wisdom
// (Perception) checks) and of Mastery (both SRDs: the Proficiency Bonus rises by 1). Golden A and
// golden B are level 1, so the Proficiency Bonus is +2 (SRD table) and +3 with the stone. A mode
// is advantage 1, disadvantage -1, neither 0.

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

function carrying(
  ruleset: Ruleset,
  rows: readonly (readonly [string, boolean?])[],
): Computed<FifthEditionEntity> {
  const character = golden[ruleset];
  const opened = openFifthEditionCharacter({
    ...character,
    systemData: {
      ...character.systemData,
      inventory: rows.map(([slug, attuned = false], index) => ({
        uid: `5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b${String(index).padStart(2, '0')}`,
        itemId: `srd-${ruleset}:item/${slug}`,
        qty: 1,
        equipped: true,
        attuned,
      })),
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, indexes[ruleset] as never, fifthEditionModule);
}

const entity = (ruleset: Ruleset, slug: string) =>
  built[ruleset].entities.find((e) => e.id === `srd-${ruleset}:item/${slug}`);

describe('CONT-178 the build', () => {
  it('has no problem in either ruleset', () => {
    expect(built['2014'].problems).toEqual([]);
    expect(built['2024'].problems).toEqual([]);
  });

  it('has Awareness 2024 and Mastery in both rulesets as mechanics, 2014 Awareness manual', () => {
    expect(entity('2024', 'ioun-stone-of-awareness')?.meta?.manual).toBeUndefined();
    for (const ruleset of ['2014', '2024'] as const) {
      expect(entity(ruleset, 'ioun-stone-of-mastery')?.meta?.manual, ruleset).toBeUndefined();
    }
    // 2014's Awareness is "You can't be surprised": no path says so, so it stays manual.
    expect(entity('2014', 'ioun-stone-of-awareness')?.meta?.manual).toBe(true);
  });
});

describe('CONT-178 the Ioun Stone of Mastery', () => {
  it.each(['2014', '2024'] as const)('raises the Proficiency Bonus by 1, attuned only, %s', (r) => {
    expect(carrying(r, []).values.prof, 'control').toBe(2);
    expect(carrying(r, [['ioun-stone-of-mastery', true]]).values.prof).toBe(3);
    expect(carrying(r, [['ioun-stone-of-mastery']]).values.prof).toBe(2);
  });
});

describe('CONT-178 the Ioun Stone of Awareness, SRD 5.2.1', () => {
  it('gives Advantage on Initiative and Perception, attuned only', () => {
    const control = carrying('2024', []);
    expect(control.values['init.mode'] ?? 0).toBe(0);
    expect(control.values['skills.perception.mode'] ?? 0).toBe(0);
    const worn = carrying('2024', [['ioun-stone-of-awareness', true]]);
    expect(worn.values['init.mode']).toBe(1);
    expect(worn.values['skills.perception.mode']).toBe(1);
    expect(worn.values['skills.stealth.mode'] ?? 0).toBe(
      control.values['skills.stealth.mode'] ?? 0,
    );
    const loose = carrying('2024', [['ioun-stone-of-awareness']]);
    expect(loose.values['init.mode'] ?? 0).toBe(0);
    expect(loose.values['skills.perception.mode'] ?? 0).toBe(0);
  });
});
