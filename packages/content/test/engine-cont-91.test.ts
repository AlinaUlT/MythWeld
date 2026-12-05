import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionModule,
  fifthEditionSituational,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenC2024 } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import type { Ruleset } from '../src/import/frame.ts';
import { importedIndex } from './real.ts';

// CONT-91 (builder from CONT-29's): the Ranger's levels 1 to 5 in both SRDs, on the real built entities (the import plus the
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

const fighter = () => {
  const base = goldenC2014;
  const opened = openFifthEditionCharacter({
    ...base,
    abilities: { base: { ...SCORES, str: 16, dex: 8 } },
    choices: {
      'srd-2014:feature/fighter-fighting-style#subfeatures': [
        'srd-2014:feature/fighter-fighting-style-two-weapon-fighting',
      ],
    },
    systemData: {
      ...base.systemData,
      classes: [{ id: 'srd-2014:class/fighter', level: 1, hp: ['max'] }],
      inventory: [],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, built['2014'].index, fifthEditionModule);
};

const amounts = (computed: Computed<FifthEditionEntity>, stat: 'str' | 'dex') =>
  fifthEditionSituational(computed, [], [], [`damage.weapon.stat.${stat}.bonus`]).map((each) =>
    'amount' in each ? each.amount : undefined,
  );

// Hand-worked: two-weapon fighting adds the ability modifier to the second attack's damage. STR 16
// is +3, DEX 8 is -1; a negative modifier is already applied, so it adds 0 (SRD 5.1, Fighting Style).
describe('CONT-91 Two-Weapon Fighting (SRD 5.1)', () => {
  it('offers the Strength modifier on a Strength attack and nothing negative on Dexterity', () => {
    const style = fighter();
    expect(amounts(style, 'str')).toEqual([3]);
    expect(amounts(style, 'dex')).toEqual([0]);
  });

  it('changes no number of the sheet', () => {
    expect(fighter().values['damage.weapon.stat.str.bonus'] ?? 0).toBe(0);
  });

  it('is offered to a Ranger who picked it, with the Dexterity modifier +2', () => {
    const picked = rangerOf('2014', {
      level: 2,
      choices: {
        'feature/ranger-fighting-style#subfeatures': [
          'srd-2014:feature/ranger-fighting-style-two-weapon-fighting',
        ],
      },
    }).computed;
    expect(amounts(picked, 'dex')).toEqual([2]);
    expect(amounts(rangerOf('2014', { level: 2 }).computed, 'dex')).toEqual([]);
  });

  it('builds with no problem and no manual mark on the three files', () => {
    expect(built['2014'].result.problems).toEqual([]);
    for (const slug of [
      'fighter-fighting-style-two-weapon-fighting',
      'ranger-fighting-style-two-weapon-fighting',
      'natural-explorer-1-terrain-type',
      'natural-explorer-2-terrain-types',
      'natural-explorer-3-terrain-types',
    ])
      expect(
        built['2014'].result.entities.find(({ id }) => id === `srd-2014:feature/${slug}`)?.meta
          ?.manual,
      ).toBeFalsy();
  });
});

// Hand-worked: the Ranger is proficient in Survival and Nature (the class's skill choice); the
// proficiency bonus is +2 at level 1. A doubled bonus adds +2 once, only to a skill the Ranger is
// proficient in (SRD 5.1, Natural Explorer).
describe('CONT-91 Natural Explorer (SRD 5.1)', () => {
  const at = rangerOf('2014', {
    level: 1,
    choices: { 'class/ranger#skills': ['survival', 'nature', 'perception'] },
  }).computed;
  const offer = (key: string) =>
    fifthEditionSituational(at, [], [`skills.${key}.bonus`]).map((each) =>
      'amount' in each ? each.amount : undefined,
    );

  it('adds the proficiency bonus again to a skill the Ranger is proficient in', () => {
    expect(at.values['skills.survival.prof']).toBe(1);
    expect(offer('survival')).toContain(2);
    expect(offer('nature')).toContain(2);
  });

  it('adds nothing to a skill without proficiency', () => {
    expect(at.values['skills.arcana.prof'] ?? 0).toBe(0);
    expect(offer('arcana')).not.toContain(2);
  });

  it('does not reach a Dexterity skill', () => {
    expect(offer('stealth')).toEqual([]);
  });
});
