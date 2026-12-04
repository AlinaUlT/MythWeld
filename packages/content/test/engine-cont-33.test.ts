import { type Computed, compute, recoveryOf } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenC2024 } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import type { Ruleset } from '../src/import/frame.ts';
import { importedIndex } from './real.ts';

// CONT-33: the Wizard's levels 1 to 5 in both SRDs, on the real built entities (import plus the
// hand-written mechanics). Every expected number is worked out by hand from the SRD text and the
// class table (proficiency bonus +2 at levels 1 to 4, +3 at level 5), never from a run. The scores
// are test data: STR 10, DEX 14, CON 12, INT 16, WIS 10, CHA 10, so Intelligence is +3.

const SCORES = { str: 10, dex: 14, con: 12, int: 16, wis: 10, cha: 10 };

const PACK = { '2014': 'srd-2014', '2024': 'srd-2024' } as const;
const FIRST = { '2014': goldenC2014, '2024': goldenC2024 } as const;
const RECOVERY = { '2014': 'arcane-recovery', '2024': 'wizard-arcane-recovery' } as const;
const SUBCLASS = { '2014': 'subclass/evocation', '2024': 'subclass/evoker' } as const;

const built = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => {
    const result = buildEntities(ruleset);
    const replacing = Object.fromEntries(result.entities.map((entity) => [entity.id, entity]));
    return [ruleset, { result, index: importedIndex(ruleset, replacing).index }];
  }),
) as Record<Ruleset, { result: ReturnType<typeof buildEntities>; index: never }>;

interface Options {
  level?: number;
  skills?: string[];
  scholar?: string[];
}

/** A wizard of `level` (default 5), an Evoker from level 3, with these picks. */
function wizard(ruleset: Ruleset, options: Options = {}): Computed<FifthEditionEntity> {
  const { level = 5, skills = [], scholar = [] } = options;
  const pack = PACK[ruleset];
  const base = FIRST[ruleset];
  const choices: Record<string, string[]> = {};
  if (skills.length > 0) choices[`${pack}:class/wizard#skills`] = skills;
  if (scholar.length > 0) choices[`${pack}:feature/wizard-scholar#scholar`] = scholar;
  const opened = openFifthEditionCharacter({
    ...base,
    abilities: { base: SCORES },
    choices,
    systemData: {
      ...base.systemData,
      classes: [
        {
          id: `${pack}:class/wizard`,
          ...(level >= (ruleset === '2014' ? 2 : 3) && {
            subclass: `${pack}:${SUBCLASS[ruleset]}`,
          }),
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, built[ruleset].index, fifthEditionModule);
}

const SKILLS = ['arcana', 'history'];

describe.each(['2014', '2024'] as const)('CONT-33 the Wizard in SRD %s', (ruleset) => {
  it('builds with no problem, and Arcane Recovery is mechanized', () => {
    expect(built[ruleset].result.problems).toEqual([]);
    expect(built[ruleset].result.mechanized).toContain(
      `${PACK[ruleset]}:feature/${RECOVERY[ruleset]}`,
    );
  });

  describe('Arcane Recovery', () => {
    it('is one use, from level 1 to level 5', () => {
      for (const level of [1, 2, 4, 5]) {
        expect(wizard(ruleset, { level }).values['resources.arcaneRecovery.max']).toBe(1);
      }
    });

    it('comes back on a long rest only', () => {
      expect(recoveryOf(wizard(ruleset), 'arcaneRecovery')).toEqual([
        { on: 'long', amount: 'all' },
      ]);
    });

    it('does not depend on Intelligence', () => {
      const result = wizard(ruleset, { level: 1 });
      expect(result.values['abilities.int.mod']).toBe(3);
      expect(result.values['resources.arcaneRecovery.max']).toBe(1);
    });

    it('has no warning', () => {
      expect(wizard(ruleset, { skills: SKILLS }).warnings).toEqual([]);
    });
  });
});

describe('CONT-33 SRD 5.2.1 Scholar', () => {
  const pack = PACK['2024'];
  const part = `${pack}:feature/wizard-scholar#scholar`;

  it('doubles the bonus of the chosen skill: INT +3 and 2 × 3 gives 9', () => {
    const result = wizard('2024', { skills: SKILLS, scholar: ['arcana'] });
    expect(result.values['skills.arcana.prof']).toBe(2);
    expect(result.values['skills.arcana.total']).toBe(9);
  });

  it('leaves the other proficient skill at +3 + 3 = 6 and an unskilled one at 3', () => {
    const result = wizard('2024', { skills: SKILLS, scholar: ['arcana'] });
    expect(result.values['skills.history.total']).toBe(6);
    expect(result.values['skills.religion.total']).toBe(3);
  });

  it('uses +2 at level 4: 3 + 2 × 2 = 7', () => {
    const result = wizard('2024', { level: 4, skills: SKILLS, scholar: ['arcana'] });
    expect(result.values['skills.arcana.total']).toBe(7);
  });

  it('offers only the skills the character is proficient with', () => {
    const choice = wizard('2024', { skills: SKILLS }).pendingChoices.find((p) => p.part === part);
    expect([...(choice?.options ?? [])].sort()).toEqual(SKILLS);
    expect(choice?.grant).toMatchObject({ level: 2, choose: { count: 1 } });
  });

  it('offers only the six skills it names, never Stealth, even when proficient with it', () => {
    const picked = [...SKILLS, 'stealth'];
    const choice = wizard('2024', { skills: picked }).pendingChoices.find((p) => p.part === part);
    expect([...(choice?.options ?? [])].sort()).toEqual(SKILLS);
  });

  it('is not offered before level 2', () => {
    expect(wizard('2024', { level: 1 }).pendingChoices.map((p) => p.part)).not.toContain(part);
  });
});
