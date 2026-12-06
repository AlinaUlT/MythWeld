import { type Computed, compute, recoveryOf } from '@grimoire/engine';
import {
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionModule,
  fifthEditionSituational,
  fifthEditionSpells,
  openFifthEditionCharacter,
  ROLL_TARGETS,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenC2024 } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import type { Ruleset } from '../src/import/frame.ts';
import { importedIndex } from './real.ts';

// CONT-29: the Ranger's levels 1 to 5 in both SRDs, on the real built entities (the import plus the
// hand-written mechanics). Every expected number is worked out by hand from the SRD text and the
// class table (proficiency bonus +2 at levels 1 to 4, +3 at level 5; Favored Enemy 2 uses, 3 from
// level 5), never from a run. Test scores: STR 10, DEX 14, CON 12, INT 10, WIS 16, CHA 10, so the
// modifiers are 0, +2, +1, 0, +3, 0.

const SCORES = { str: 10, dex: 14, con: 12, int: 10, wis: 16, cha: 10 };
const PACK = { '2014': 'srd-2014', '2024': 'srd-2024' } as const;
const FIRST = { '2014': goldenC2014, '2024': goldenC2024 } as const;
const ARMOR = { '2014': 'leather-armor', '2024': 'studded-leather-armor' } as const;

const built = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => {
    const result = buildEntities(ruleset);
    const replacing = Object.fromEntries(result.entities.map((entity) => [entity.id, entity]));
    return [ruleset, { result, index: importedIndex(ruleset, replacing).index }];
  }),
) as Record<Ruleset, { result: ReturnType<typeof buildEntities>; index: never }>;

const uid = (n: number) => `0000000${n}-0000-4000-8000-000000000000`;

interface Options {
  level?: number;
  /** The picks, by the part id's tail after the pack and the entity: `<slug>#<grant>`. */
  choices?: Record<string, string[]>;
  armor?: boolean;
}

/** A ranger of `level` (default 5) with the Hunter archetype from level 3, a longbow, maybe armor. */
function rangerOf(ruleset: Ruleset, options: Options = {}) {
  const { level = 5, choices = {}, armor = false } = options;
  const pack = PACK[ruleset];
  const base = FIRST[ruleset];
  const opened = openFifthEditionCharacter({
    ...base,
    abilities: { base: SCORES },
    choices: Object.fromEntries(
      Object.entries(choices).map(([tail, picked]) => [`${pack}:${tail}`, picked]),
    ),
    systemData: {
      ...base.systemData,
      classes: [
        {
          id: `${pack}:class/ranger`,
          ...(level >= 3 && { subclass: `${pack}:subclass/hunter` }),
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
      inventory: [
        { uid: uid(1), itemId: `${pack}:item/longbow`, qty: 1, equipped: true, attuned: false },
        ...(armor
          ? [
              {
                uid: uid(2),
                itemId: `${pack}:item/${ARMOR[ruleset]}`,
                qty: 1,
                equipped: true,
                attuned: false,
              },
            ]
          : []),
      ],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return {
    character: opened.value as FifthEditionCharacter,
    computed: compute(opened.value, built[ruleset].index, fifthEditionModule),
  };
}

const ranger = (ruleset: Ruleset, options: Options = {}): Computed<FifthEditionEntity> =>
  rangerOf(ruleset, options).computed;

const SKILLS = ['animalHandling', 'perception', 'stealth'];
const tail = (computed: Computed<FifthEditionEntity>, part: string) =>
  computed.pendingChoices.find((choice) => choice.part === part);
const entityOf = (ruleset: Ruleset, slug: string) =>
  built[ruleset].result.entities.find((entity) => entity.id === `${PACK[ruleset]}:feature/${slug}`);

describe('CONT-29 the Ranger in SRD 5.1', () => {
  it('builds with no problem, and the new mechanics are on eight features', () => {
    expect(built['2014'].result.problems).toEqual([]);
    const slugs = [
      'favored-enemy-1-type',
      'ranger-fighting-style-archery',
      'ranger-fighting-style-defense',
      'ranger-fighting-style-dueling',
      'primeval-awareness',
      'hunters-prey-colossus-slayer',
      'hunters-prey-giant-killer',
      'hunters-prey-horde-breaker',
    ];
    expect(built['2014'].result.mechanized).toEqual(
      expect.arrayContaining(slugs.map((slug) => `srd-2014:feature/${slug}`)),
    );
  });

  describe('Favored Enemy', () => {
    const result = ranger('2014', { level: 1 });

    it('asks for one language of any kind', () => {
      const choice = tail(result, 'srd-2014:feature/favored-enemy-1-type#language');
      expect(choice?.grant).toMatchObject({ choose: { count: 1 } });
      expect(choice?.options.length).toBeGreaterThan(10);
    });

    it('gives advantage to a Survival check and an Intelligence check, each situational', () => {
      const found = (targets: string[]) =>
        fifthEditionSituational(result, targets).map(({ situation }) => situation.en);
      expect(found(ROLL_TARGETS.skill('survival', 'wis'))).toEqual([
        'to track your favored enemies',
      ]);
      expect(found(ROLL_TARGETS.skill('arcana', 'int'))).toEqual([
        'to recall information about your favored enemies',
      ]);
      expect(found(ROLL_TARGETS.skill('stealth', 'dex'))).toEqual([]);
    });
  });

  describe('the Fighting Style options, from level 2', () => {
    const choice = tail(
      ranger('2014', { level: 2 }),
      'srd-2014:feature/ranger-fighting-style#subfeatures',
    );

    it('offers the four styles of the class', () => {
      expect(choice?.options.map((id) => id.split('/')[1]).sort()).toEqual([
        'ranger-fighting-style-archery',
        'ranger-fighting-style-defense',
        'ranger-fighting-style-dueling',
        'ranger-fighting-style-two-weapon-fighting',
      ]);
    });

    const style = (slug: string, options: Options = {}) =>
      ranger('2014', {
        level: 2,
        choices: {
          'feature/ranger-fighting-style#subfeatures': [
            `srd-2014:feature/ranger-fighting-style-${slug}`,
          ],
        },
        ...options,
      });

    it('Archery: +2 to ranged attacks, a longbow at DEX +2 and proficiency +2 hits at +6, not +4', () => {
      expect(style('archery').values['attack.weapon.ranged.bonus']).toBe(2);
      expect(style('archery').values['attacks.longbow.hit']).toBe(2 + 2 + 2);
      expect(ranger('2014', { level: 2 }).values['attacks.longbow.hit']).toBe(2 + 2);
    });

    it('has no Archery before the style is picked or on a melee attack', () => {
      expect(ranger('2014', { level: 2 }).values['attack.weapon.ranged.bonus'] ?? 0).toBe(0);
      expect(style('archery').values['attack.weapon.melee.bonus'] ?? 0).toBe(0);
    });

    it('Defense: +1 to Armor Class only in armor, leather 11 + DEX 2 = 13, 14 with it', () => {
      expect(style('defense', { armor: true }).values['ac.total']).toBe(11 + 2 + 1);
      expect(style('archery', { armor: true }).values['ac.total']).toBe(11 + 2);
      expect(style('defense').values['ac.total']).toBe(10 + 2);
    });

    it('Dueling: its +2 damage is situational, so the damage bonus stays 0', () => {
      const result = style('dueling');
      expect(result.values['damage.weapon.melee.bonus'] ?? 0).toBe(0);
      const effect = result.entities
        .flatMap(({ entity }) => entity.effects ?? [])
        .find(({ target }) => target === 'damage.weapon.melee.bonus');
      expect(effect).toMatchObject({ op: 'add', value: 2 });
      expect(effect?.situational?.en).toContain('one hand');
    });

    it('has no warning', () => {
      expect(style('archery', { armor: true }).warnings).toEqual([]);
    });
  });

  it('gives Primeval Awareness an action and each Hunter option its own timing', () => {
    expect(entityOf('2014', 'primeval-awareness')).toMatchObject({ activation: 'action' });
    expect(entityOf('2014', 'hunters-prey-colossus-slayer')).toMatchObject({
      activation: 'oncePerTurn',
    });
    expect(entityOf('2014', 'hunters-prey-giant-killer')).toMatchObject({ activation: 'reaction' });
    expect(entityOf('2014', 'hunters-prey-horde-breaker')).toMatchObject({
      activation: 'oncePerTurn',
    });
  });
});

describe('CONT-29 the Ranger in SRD 5.2.1', () => {
  it('builds with no problem, and the new mechanics are on four features', () => {
    expect(built['2024'].result.problems).toEqual([]);
    expect(built['2024'].result.mechanized).toEqual(
      expect.arrayContaining(
        ['favored-enemy', 'weapon-mastery', 'deft-explorer', 'fighting-style'].map(
          (slug) => `srd-2024:feature/ranger-${slug}`,
        ),
      ),
    );
  });

  describe('Favored Enemy: Hunter’s Mark without a slot', () => {
    const mark = (level: number) => {
      const { character, computed } = rangerOf('2024', { level });
      return fifthEditionSpells(character, computed)
        .granted.filter(({ alwaysPrepared }) => alwaysPrepared)
        .map(({ spell, key }) => [spell, key]);
    };

    it('always prepares Hunter’s Mark, cast through the uses of one resource', () => {
      expect(mark(1)).toEqual([['srd-2024:spell/hunters-mark', 'favoredEnemy']]);
      expect(mark(5)).toEqual([['srd-2024:spell/hunters-mark', 'favoredEnemy']]);
    });

    it('has the class table’s uses: 2 at levels 1 to 4, 3 at level 5', () => {
      for (const level of [1, 2, 3, 4])
        expect(ranger('2024', { level }).values['resources.favoredEnemy.max']).toBe(2);
      expect(ranger('2024').values['resources.favoredEnemy.max']).toBe(3);
    });

    it('comes back on a long rest only', () => {
      expect(recoveryOf(ranger('2024'), 'favoredEnemy')).toEqual([{ on: 'long', amount: 'all' }]);
    });
  });

  describe('Weapon Mastery', () => {
    const part = 'srd-2024:feature/ranger-weapon-mastery#kinds';

    it('asks for two kinds of weapon the character is proficient with', () => {
      const choice = tail(ranger('2024', { level: 1 }), part);
      expect(choice?.grant).toMatchObject({ category: 'mastery', choose: { count: 2 } });
      expect(choice?.options).toEqual(
        expect.arrayContaining(['longbow', 'shortsword', 'scimitar']),
      );
    });

    it('uses the mastery of a kind picked and no other: a longbow 1, a shortsword 0', () => {
      const result = ranger('2024', {
        level: 1,
        choices: { 'feature/ranger-weapon-mastery#kinds': ['longbow', 'shortsword'] },
      });
      expect(result.values['attacks.longbow.mastery']).toBe(1);
      expect(ranger('2024', { level: 1 }).values['attacks.longbow.mastery'] ?? 0).toBe(0);
    });
  });

  describe('Deft Explorer, from level 2', () => {
    const expertise = 'srd-2024:feature/ranger-deft-explorer#expertise';
    const picks = { 'class/ranger#skills': SKILLS };

    it('is not there at level 1', () => {
      expect(tail(ranger('2024', { level: 1, choices: picks }), expertise)).toBeUndefined();
    });

    it('offers Expertise only the three skills the character is proficient with', () => {
      const choice = tail(ranger('2024', { level: 2, choices: picks }), expertise);
      expect([...(choice?.options ?? [])].sort()).toEqual([...SKILLS].sort());
      expect(choice?.grant).toMatchObject({ level: 2, choose: { count: 1 } });
    });

    it('doubles the pick: Stealth is DEX 2 + 2 × 2 = 6, Perception WIS 3 + 2 = 5', () => {
      const result = ranger('2024', {
        level: 2,
        choices: { ...picks, 'feature/ranger-deft-explorer#expertise': ['stealth'] },
      });
      expect(result.values['skills.stealth.total']).toBe(2 + 2 * 2);
      expect(result.values['skills.perception.total']).toBe(3 + 2);
    });

    it('CONT-157: keeps its own Expertise pick without a warning', () => {
      const result = ranger('2024', {
        level: 2,
        choices: { ...picks, 'feature/ranger-deft-explorer#expertise': ['stealth'] },
      });
      expect(result.warnings.filter((each) => 'part' in each && each.part === expertise)).toEqual(
        [],
      );
      expect(tail(result, expertise)).toBeUndefined();
    });

    it('asks for two languages', () => {
      const choice = tail(
        ranger('2024', { level: 2 }),
        'srd-2024:feature/ranger-deft-explorer#languages',
      );
      expect(choice?.grant).toMatchObject({ category: 'language', choose: { count: 2 } });
    });
  });

  describe('Fighting Style, from level 2', () => {
    it('offers the four Fighting Style feats of SRD 5.2.1, and none at level 1', () => {
      const part = 'srd-2024:feature/ranger-fighting-style#style';
      const choice = tail(ranger('2024', { level: 2 }), part);
      expect(choice?.options.map((id) => id.split('/')[1]).sort()).toEqual([
        'archery',
        'defense',
        'great-weapon-fighting',
        'two-weapon-fighting',
      ]);
      expect(choice?.grant).toMatchObject({ choose: { count: 1 } });
      expect(tail(ranger('2024', { level: 1 }), part)).toBeUndefined();
    });
  });
});
