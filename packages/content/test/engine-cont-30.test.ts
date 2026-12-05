import { type Computed, compute } from '@grimoire/engine';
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

// CONT-30: the Rogue's levels 1 to 5 in both SRDs, on the real built entities (import plus the
// hand-written mechanics). Every expected number is worked out by hand from the SRD text and the
// class table, never from a run. The scores are test data: STR 10, DEX 14, CON 12, INT 10, WIS 10,
// CHA 10, so the modifiers are 0, +2, +1, 0, 0, 0; the proficiency bonus is +2 at levels 1 to 4
// and +3 at level 5.

const SCORES = { str: 10, dex: 14, con: 12, int: 10, wis: 10, cha: 10 };

const PACK = { '2014': 'srd-2014', '2024': 'srd-2024' } as const;
const FIRST = { '2014': goldenC2014, '2024': goldenC2024 } as const;
/** Each edition's own ids for the features this ticket writes. */
const NAMES = {
  '2014': {
    expertise: 'rogue-expertise-1',
    sneak: 'sneak-attack',
    cunning: 'cunning-action',
    uncanny: 'uncanny-dodge',
  },
  '2024': {
    expertise: 'rogue-expertise',
    sneak: 'rogue-sneak-attack',
    cunning: 'rogue-cunning-action',
    uncanny: 'rogue-uncanny-dodge',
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
  /** The picks of the class's four skills and of the features' choices, by part id. */
  skills?: string[];
  picks?: Record<string, string[]>;
  toggles?: Record<string, boolean>;
  /** A dagger worn, so that a weapon attack has a mode to read. */
  dagger?: boolean;
}

/** A rogue of `level` (default 5) of one edition, with these picks. */
function rogue(ruleset: Ruleset, options: Options = {}): Computed<FifthEditionEntity> {
  const { level = 5, skills = [], picks = {}, toggles = {}, dagger = false } = options;
  const pack = PACK[ruleset];
  const base = FIRST[ruleset];
  const choices: Record<string, string[]> = { ...picks };
  if (skills.length > 0) choices[`${pack}:class/rogue#skills`] = skills;
  const opened = openFifthEditionCharacter({
    ...base,
    abilities: { base: SCORES },
    choices,
    systemData: {
      ...base.systemData,
      classes: [
        {
          id: `${pack}:class/rogue`,
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
      inventory: dagger
        ? [
            {
              uid: '7a8b9c0d-1e2f-4a3b-8c4d-5e6f7a8b9c0d',
              itemId: `${pack}:item/dagger`,
              qty: 1,
              equipped: true,
              attuned: false,
            },
          ]
        : [],
    },
    state: { ...base.state, toggles },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, built[ruleset].index, fifthEditionModule);
}

const PICKS = {
  skills: ['stealth', 'sleightOfHand', 'perception', 'acrobatics'],
  expertise: ['stealth', 'sleightOfHand'],
};

const activationOf = (ruleset: Ruleset, id: string) => {
  const entity = built[ruleset].result.entities.find(
    (each) => each.id === `${PACK[ruleset]}:feature/${id}`,
  );
  return entity?.type === 'feature' ? entity.activation : undefined;
};

describe.each(['2014', '2024'] as const)('CONT-30 the Rogue in SRD %s', (ruleset) => {
  const pack = PACK[ruleset];
  const names = NAMES[ruleset];
  const expertisePart = `${pack}:feature/${names.expertise}#expertise`;

  it('builds with no problem, and the new mechanics are on their features', () => {
    expect(built[ruleset].result.problems).toEqual([]);
    const own =
      ruleset === '2014'
        ? ['rogue-expertise-1', 'sneak-attack', 'cunning-action', 'uncanny-dodge']
        : [
            'rogue-expertise',
            'rogue-sneak-attack',
            'rogue-thieves-cant',
            'rogue-weapon-mastery',
            'rogue-cunning-action',
            'rogue-steady-aim',
            'rogue-uncanny-dodge',
          ];
    const mechanized = built[ruleset].result.mechanized.filter((id) =>
      own.includes(id.split('/')[1] ?? ''),
    );
    expect(mechanized).toHaveLength(own.length);
  });

  describe('Expertise at level 1 (+2) and level 5 (+3)', () => {
    const total = (level: number, key: string) =>
      rogue(ruleset, { level, ...PICKS, picks: { [expertisePart]: PICKS.expertise } }).values[
        `skills.${key}.total`
      ];

    it('doubles the bonus of the two chosen skills: Stealth 2 + 2 × 2 = 6, then 2 + 2 × 3 = 8', () => {
      expect(total(1, 'stealth')).toBe(6);
      expect(total(1, 'sleightOfHand')).toBe(6);
      expect(total(5, 'stealth')).toBe(8);
      expect(total(5, 'sleightOfHand')).toBe(8);
    });

    it('keeps the plain bonus of the other skills: Acrobatics 2 + 2 = 4, Perception 0 + 2 = 2', () => {
      expect(total(1, 'acrobatics')).toBe(4);
      expect(total(1, 'perception')).toBe(2);
      expect(total(5, 'perception')).toBe(3);
    });

    it('shows the doubled proficiency as 2 in the breakdown', () => {
      const result = rogue(ruleset, {
        ...PICKS,
        picks: { [expertisePart]: PICKS.expertise },
      });
      expect(result.values['skills.stealth.prof']).toBe(2);
      expect(result.values['skills.perception.prof']).toBe(1);
    });
  });

  it('offers Expertise only the skills the character is proficient with', () => {
    const choice = rogue(ruleset, { level: 1, skills: PICKS.skills }).pendingChoices.find(
      ({ part }) => part === expertisePart,
    );
    // CONT-111: SRD 5.1's Expertise also offers the proficiency with Thieves' Tools.
    const offered = ruleset === '2014' ? [...PICKS.skills, 'thievesTools'] : PICKS.skills;
    expect([...(choice?.options ?? [])].sort()).toEqual([...offered].sort());
    expect(choice?.grant).toMatchObject({ level: 2, choose: { count: 2 } });
  });

  it('keeps the activations: Sneak Attack once a turn, Cunning Action a bonus action, Uncanny Dodge a reaction', () => {
    expect(activationOf(ruleset, names.sneak)).toBe('oncePerTurn');
    expect(activationOf(ruleset, names.cunning)).toBe('bonus');
    expect(activationOf(ruleset, names.uncanny)).toBe('reaction');
  });
});

describe('CONT-30 the Rogue of SRD 5.2.1 only', () => {
  it("gives Thieves' Cant and one language of the person's choice", () => {
    const result = rogue('2024', { level: 1 });
    expect(
      result.proficiencies.some((p) => p.category === 'language' && p.key === 'thievesCant'),
    ).toBe(true);
    const part = 'srd-2024:feature/rogue-thieves-cant#language';
    const choice = result.pendingChoices.find((each) => each.part === part);
    expect(choice?.grant).toMatchObject({ choose: { count: 1 } });
    const picked = rogue('2024', { level: 1, picks: { [part]: ['common'] } });
    expect(picked.pendingChoices.some((each) => each.part === part)).toBe(false);
    expect(picked.proficiencies.some((p) => p.category === 'language' && p.key === 'common')).toBe(
      true,
    );
  });

  it('offers two weapon masteries from the weapons the Rogue is proficient with', () => {
    const part = 'srd-2024:feature/rogue-weapon-mastery#kinds';
    const choice = rogue('2024', { level: 1 }).pendingChoices.find((each) => each.part === part);
    expect(choice?.grant).toMatchObject({ choose: { count: 2 } });
    // 14 Simple weapons (10 melee, 4 ranged) and the 5 Martial ones the class lists: the hand
    // crossbow, the rapier, the scimitar, the shortsword and the whip.
    expect(choice?.options).toHaveLength(19);
    expect(choice?.options).toContain('dagger');
    expect(choice?.options).toContain('shortbow');
    expect(choice?.options).toContain('rapier');
    expect(choice?.options).not.toContain('greataxe');
    expect(choice?.options).not.toContain('longsword');
    const picked = rogue('2024', { level: 1, picks: { [part]: ['dagger', 'shortbow'] } });
    expect(picked.pendingChoices.some((each) => each.part === part)).toBe(false);
    expect(
      picked.proficiencies.filter(({ category }) => category === 'mastery').map(({ key }) => key),
    ).toEqual(['dagger', 'shortbow']);
  });

  it('keeps the count at two at level 5: the Rogue has no later mastery grant', () => {
    const choices = rogue('2024', { level: 5 }).pendingChoices.filter((each) =>
      each.part.startsWith('srd-2024:feature/rogue-weapon-mastery#'),
    );
    expect(choices).toHaveLength(1);
  });

  it('has Steady Aim from level 3: advantage on the next attack behind a switch, off at first', () => {
    const toggles = { 'srd-2024:feature/rogue-steady-aim#attack': true };
    expect(rogue('2024', { level: 3, dagger: true }).values['attacks.dagger.mode'] ?? 0).toBe(0);
    expect(rogue('2024', { level: 3, dagger: true, toggles }).values['attacks.dagger.mode']).toBe(
      1,
    );
    expect(
      rogue('2024', { level: 2, dagger: true, toggles }).values['attacks.dagger.mode'] ?? 0,
    ).toBe(0);
    expect(activationOf('2024', 'rogue-steady-aim')).toBe('bonus');
  });
});
