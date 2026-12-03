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

// CONT-23: the Bard's levels 1 to 5 in both SRDs, on the real built entities (import plus the
// hand-written mechanics). Every expected number is worked out by hand from the SRD text and the
// class table (proficiency bonus +3 at levels 5 to 8, +2 at levels 1 to 4), never from a run.
// The scores are test data: STR 10, DEX 14, CON 12, INT 10, WIS 10, CHA 16, so the modifiers are
// 0, +2, +1, 0, 0, +3.

const SCORES = { str: 10, dex: 14, con: 12, int: 10, wis: 10, cha: 16 };

const PACK = { '2014': 'srd-2014', '2024': 'srd-2024' } as const;
const FIRST = { '2014': goldenC2014, '2024': goldenC2024 } as const;
/** The expertise feature, the Lore bonus proficiencies and the subclass, each edition's own. */
const NAMES = {
  '2014': { expertise: 'bard-expertise-1', lore: 'bonus-proficiencies', college: 'subclass/lore' },
  '2024': {
    expertise: 'bard-expertise',
    lore: 'lore-bonus-proficiencies',
    college: 'subclass/college-of-lore',
  },
} as const;

const built = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => {
    const result = buildEntities(ruleset);
    const replacing = Object.fromEntries(result.entities.map((entity) => [entity.id, entity]));
    return [ruleset, { result, index: importedIndex(ruleset, replacing).index }];
  }),
) as Record<Ruleset, { result: ReturnType<typeof buildEntities>; index: never }>;

interface Options {
  level?: number;
  cha?: number;
  /** The picks of the class's three skills, of Expertise and of the College of Lore. */
  skills?: string[];
  expertise?: string[];
  lore?: string[];
}

/** A bard of `level` (default 5), a Lore bard from level 3, with these picks. */
function bard(ruleset: Ruleset, options: Options = {}): Computed<FifthEditionEntity> {
  const { level = 5, cha = 16, skills = [], expertise = [], lore = [] } = options;
  const pack = PACK[ruleset];
  const names = NAMES[ruleset];
  const base = FIRST[ruleset];
  const choices: Record<string, string[]> = {};
  if (skills.length > 0) choices[`${pack}:class/bard#skills`] = skills;
  if (expertise.length > 0) choices[`${pack}:feature/${names.expertise}#expertise`] = expertise;
  if (lore.length > 0) choices[`${pack}:feature/${names.lore}#skills`] = lore;
  const opened = openFifthEditionCharacter({
    ...base,
    abilities: { base: { ...SCORES, cha } },
    choices,
    systemData: {
      ...base.systemData,
      classes: [
        {
          id: `${pack}:class/bard`,
          ...(level >= 3 && { subclass: `${pack}:${names.college}` }),
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, built[ruleset].index, fifthEditionModule);
}

const PICKS = {
  skills: ['insight', 'performance', 'persuasion'],
  expertise: ['persuasion', 'performance'],
  lore: ['athletics', 'deception', 'stealth'],
};

describe.each(['2014', '2024'] as const)('CONT-23 the Bard in SRD %s', (ruleset) => {
  const pack = PACK[ruleset];
  const names = NAMES[ruleset];

  it('builds with no problem, and the new mechanics are on the five features', () => {
    expect(built[ruleset].result.problems).toEqual([]);
    const mechanized = built[ruleset].result.mechanized.filter((id) =>
      [
        ...(ruleset === '2014'
          ? ['bardic-inspiration-d6', 'font-of-inspiration', 'jack-of-all-trades']
          : ['bard-bardic-inspiration', 'bard-font-of-inspiration', 'bard-jack-of-all-trades']),
        names.expertise,
        names.lore,
      ].includes(id.split('/')[1] ?? ''),
    );
    expect(mechanized).toHaveLength(5);
  });

  describe('Jack of All Trades and Expertise at proficiency bonus +3 (level 5)', () => {
    const result = bard(ruleset, PICKS);
    const total = (key: string) => result.values[`skills.${key}.total`];

    it('keeps the doubled bonus of a skill with Expertise: +3 + 2 × 3 = 9, not more', () => {
      expect(total('persuasion')).toBe(9);
      expect(total('performance')).toBe(9);
    });

    it('keeps the full bonus of a skill with proficiency: Insight 0 + 3, Deception 3 + 3', () => {
      expect(total('insight')).toBe(3);
      expect(total('deception')).toBe(6);
      expect(total('athletics')).toBe(3);
      expect(total('stealth')).toBe(5);
    });

    it('adds half the bonus, rounded down, to a skill without proficiency: ⌊3 / 2⌋ = 1', () => {
      expect(total('arcana')).toBe(1);
      expect(total('history')).toBe(1);
      expect(total('acrobatics')).toBe(3);
      expect(total('sleightOfHand')).toBe(3);
      expect(total('perception')).toBe(1);
    });

    it('shows the half proficiency in the breakdown as a proficiency part of 0.5', () => {
      expect(result.values['skills.arcana.prof']).toBe(0.5);
      expect(result.values['skills.persuasion.prof']).toBe(2);
      expect(result.values['skills.insight.prof']).toBe(1);
    });

    it('has no warning', () => {
      expect(result.warnings).toEqual([]);
    });
  });

  it('adds nothing before level 2: no Jack of All Trades at level 1', () => {
    const result = bard(ruleset, { level: 1, skills: PICKS.skills });
    expect(result.values['skills.arcana.total']).toBe(0);
    expect(result.values['skills.persuasion.total']).toBe(5);
  });

  it('halves the bonus at level 4: proficiency +2 gives +1 to an unskilled skill', () => {
    const result = bard(ruleset, { level: 4, skills: PICKS.skills, expertise: PICKS.expertise });
    expect(result.values['skills.arcana.total']).toBe(1);
    expect(result.values['skills.persuasion.total']).toBe(3 + 2 * 2);
    expect(result.values['skills.insight.total']).toBe(2);
  });

  it('offers Expertise only the skills the character is proficient with', () => {
    const result = bard(ruleset, { skills: PICKS.skills });
    const choice = result.pendingChoices.find(
      ({ part }) => part === `${pack}:feature/${names.expertise}#expertise`,
    );
    expect([...(choice?.options ?? [])].sort()).toEqual(['insight', 'performance', 'persuasion']);
    expect(choice?.grant).toMatchObject({ level: 2, choose: { count: 2 } });
  });

  it("offers Expertise a skill the College of Lore's pick gave, once it is picked", () => {
    const result = bard(ruleset, { skills: PICKS.skills, lore: PICKS.lore });
    const choice = result.pendingChoices.find(
      ({ part }) => part === `${pack}:feature/${names.expertise}#expertise`,
    );
    expect([...(choice?.options ?? [])].sort()).toEqual([...PICKS.skills, ...PICKS.lore].sort());
  });

  it('gives the College of Lore three skills of any kind at level 3', () => {
    const none = bard(ruleset, { level: 3 });
    const choice = none.pendingChoices.find(
      ({ part }) => part === `${pack}:feature/${names.lore}#skills`,
    );
    expect(choice?.grant).toMatchObject({ choose: { count: 3 } });
    expect(choice?.options).toHaveLength(18);
    expect(bard(ruleset, { level: 2 }).pendingChoices.map(({ part }) => part)).not.toContain(
      `${pack}:feature/${names.lore}#skills`,
    );
  });

  describe('Bardic Inspiration', () => {
    it('has Charisma-modifier uses: +3 at CHA 16', () => {
      expect(bard(ruleset).values['resources.bardicInspiration.max']).toBe(3);
    });

    it('has at least one use: CHA 8 (−1) and CHA 10 (0) both give 1', () => {
      expect(bard(ruleset, { cha: 8 }).values['resources.bardicInspiration.max']).toBe(1);
      expect(bard(ruleset, { cha: 10 }).values['resources.bardicInspiration.max']).toBe(1);
    });

    it('comes back on a long rest only, up to level 4', () => {
      expect(recoveryOf(bard(ruleset, { level: 4 }), 'bardicInspiration')).toEqual([
        { on: 'long', amount: 'all' },
      ]);
      expect(recoveryOf(bard(ruleset, { level: 1 }), 'bardicInspiration')).toEqual([
        { on: 'long', amount: 'all' },
      ]);
    });

    it('comes back on a short rest too, from level 5 (Font of Inspiration)', () => {
      const events = recoveryOf(bard(ruleset), 'bardicInspiration').map(({ on }) => on);
      expect(events.sort()).toEqual(['long', 'short']);
      expect(recoveryOf(bard(ruleset), 'bardicInspiration')).toEqual(
        expect.arrayContaining([
          { on: 'short', amount: 'all' },
          { on: 'long', amount: 'all' },
        ]),
      );
    });

    it('is one resource at level 5, two sources named in its breakdown', () => {
      const result = bard(ruleset);
      expect(result.resources.filter(({ key }) => key === 'bardicInspiration')).toHaveLength(2);
      expect(result.values['resources.bardicInspiration.max']).toBe(3);
    });
  });
});

describe('CONT-23 SRD 5.1 Jack of All Trades on a check with no skill', () => {
  const result = bard('2014', PICKS);

  it('adds ⌊3 / 2⌋ = 1 to an ability check: Dexterity +2 gives +3, Strength 0 gives +1', () => {
    expect(result.values['checks.dex.total']).toBe(3);
    expect(result.values['checks.str.total']).toBe(1);
    expect(result.values['checks.cha.total']).toBe(4);
  });

  it('adds it to initiative: Dexterity +2 and half the bonus', () => {
    expect(result.values['init.total']).toBe(3);
  });

  it('adds it once: a skill check does not take the ability check part as well', () => {
    expect(result.values['skills.acrobatics.total']).toBe(3);
    expect(result.values['skills.stealth.total']).toBe(5);
  });

  it('adds nothing at level 1', () => {
    expect(bard('2014', { level: 1 }).values['checks.dex.total']).toBe(2);
  });
});

describe('CONT-23 SRD 5.2.1 Jack of All Trades is for a check that uses a skill', () => {
  it('leaves an ability check with no skill and initiative as they were', () => {
    const result = bard('2024', PICKS);
    expect(result.values['checks.dex.total']).toBe(2);
    expect(result.values['checks.str.total']).toBe(0);
    expect(result.values['init.total']).toBe(2);
  });
});
