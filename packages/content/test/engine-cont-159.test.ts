import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  openFifthEditionPack,
  spellDice,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenA, goldenC2024 } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-159: Elemental Affinity in the real built packs. SRD 5.1: Charisma to one damage roll of a
// spell of the type of the Draconic sorcerer's ancestor, from level 6. SRD 5.2.1: the same for one
// of five chosen types, with resistance to it. Golden A has Charisma 12 (+1); golden C 2024 has
// Charisma 14 before its background's bonus (+2 or more), as SPEC section 6.7 lists it.

function indexOf(ruleset: '2014' | '2024') {
  const built = buildEntities(ruleset);
  expect(built.problems).toEqual([]);
  const { entities: _mini, ...header } = ruleset === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({ ...header, entities: built.entities });
  if (!opened.ok) throw new Error(opened.message);
  return { built, index: loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index };
}

const old = indexOf('2014');
const recent = indexOf('2024');

const hitPoints = (level: number): (number | 'max')[] => [
  'max',
  ...Array.from({ length: level - 1 }, () => 4),
];

function sorcerer2014(level: number, ancestor?: string): FifthEditionCharacter {
  return withTrackers(
    goldenA,
    {},
    {
      choices: {
        ...goldenA.choices,
        ...(ancestor !== undefined && {
          'srd-2014:feature/dragon-ancestor#subfeatures': [`srd-2014:feature/${ancestor}`],
        }),
      },
      systemData: {
        ...goldenA.systemData,
        classes: [
          {
            id: 'srd-2014:class/sorcerer',
            subclass: 'srd-2014:subclass/draconic',
            level,
            hp: hitPoints(level),
          },
        ],
      },
    },
  );
}

function sorcerer2024(level: number, type?: string): FifthEditionCharacter {
  return withTrackers(
    goldenC2024,
    {},
    {
      choices: {
        ...goldenC2024.choices,
        ...(type !== undefined && {
          'srd-2024:feature/draconic-sorcery-elemental-affinity#type': [
            `srd-2024:feature/draconic-sorcery-elemental-affinity-${type}`,
          ],
        }),
      },
      systemData: {
        ...goldenC2024.systemData,
        classes: [
          {
            id: 'srd-2024:class/sorcerer',
            subclass: 'srd-2024:subclass/draconic-sorcery',
            level,
            hp: hitPoints(level),
          },
        ],
      },
    },
  );
}

const TYPES = ['acid', 'cold', 'fire', 'lightning', 'poison'];
const bonuses = (values: Record<string, unknown>) =>
  Object.fromEntries(TYPES.map((type) => [type, values[`damage.spell.type.${type}.bonus`] ?? 0]));

describe('CONT-159 Elemental Affinity of SRD 5.1', () => {
  const run = (level: number, ancestor?: string) =>
    compute(sorcerer2014(level, ancestor), old.index, fifthEditionModule);

  it.each([
    ['dragon-ancestor-black-acid-damage', 'acid'],
    ['dragon-ancestor-blue-lightning-damage', 'lightning'],
    ['dragon-ancestor-brass-fire-damage', 'fire'],
    ['dragon-ancestor-bronze-lightning-damage', 'lightning'],
    ['dragon-ancestor-copper-acid-damage', 'acid'],
    ['dragon-ancestor-gold-fire-damage', 'fire'],
    ['dragon-ancestor-green-poison-damage', 'poison'],
    ['dragon-ancestor-red-fire-damage', 'fire'],
    ['dragon-ancestor-silver-cold-damage', 'cold'],
    ['dragon-ancestor-white-cold-damage', 'cold'],
  ])(
    'adds Charisma (+1) to the type of the %s ancestor from level 6, and to no other',
    (slug, type) => {
      const result = run(6, slug);
      expect(bonuses(result.values)).toEqual(
        Object.fromEntries(TYPES.map((each) => [each, each === type ? 1 : 0])),
      );
    },
  );

  it('adds nothing at level 5, and nothing before an ancestor is picked', () => {
    expect(bonuses(run(5, 'dragon-ancestor-red-fire-damage').values)).toEqual(bonuses({}));
    expect(bonuses(run(6).values)).toEqual(bonuses({}));
  });

  it('puts the bonus in Fireball’s first fire damage', () => {
    const { values } = run(6, 'dragon-ancestor-red-fire-damage');
    const ball = old.built.entities.find((each) => each.id === 'srd-2014:spell/fireball');
    if (ball?.type !== 'spell') throw new Error('no fireball');
    expect(spellDice(ball, values, { slot: 3 }).damage[0]?.formula).toBe(
      '8d6 + @damage.spell.type.fire.bonus',
    );
  });

  // CONT-204: the resistance is a switch (1 sorcery point, 1 hour), off until the person turns it on.
  it('gives resistance to the ancestor’s type only while the switch is on, from level 6', () => {
    const part = 'srd-2014:feature/dragon-ancestor-red-fire-damage#elemental-affinity-resistance';
    const on = (level: number) => {
      const character = sorcerer2014(level, 'dragon-ancestor-red-fire-damage');
      return compute(
        { ...character, state: { ...character.state, toggles: { [part]: true } } },
        old.index,
        fifthEditionModule,
      );
    };
    expect(run(6, 'dragon-ancestor-red-fire-damage').values['defenses.resist.fire'] ?? 0).toBe(0);
    expect(on(6).values['defenses.resist.fire']).toBe(1);
    expect(on(6).values['defenses.resist.cold'] ?? 0).toBe(0);
    expect(on(5).values['defenses.resist.fire'] ?? 0).toBe(0);
  });

  it('mechanizes the ten ancestors', () => {
    expect(
      old.built.mechanized.filter((id) => id.includes('feature/dragon-ancestor-')),
    ).toHaveLength(10);
  });
});

describe('CONT-159 Elemental Affinity of SRD 5.2.1', () => {
  const run = (level: number, type?: string) =>
    compute(sorcerer2024(level, type), recent.index, fifthEditionModule);

  it('offers the five types as entities, one pick', () => {
    const feature = recent.built.entities.find(
      (each) => each.id === 'srd-2024:feature/draconic-sorcery-elemental-affinity',
    );
    expect(feature?.type === 'feature' && feature.grants).toMatchObject([
      {
        id: 'type',
        kind: 'entity',
        choose: {
          count: 1,
          from: TYPES.map((type) => `srd-2024:feature/draconic-sorcery-elemental-affinity-${type}`),
        },
      },
    ]);
  });

  it.each(TYPES)('with %s picked adds Charisma and resistance to that type only', (type) => {
    const result = run(6, type);
    const charisma = result.values['abilities.cha.mod'] as number;
    expect(charisma).toBeGreaterThanOrEqual(2);
    expect(bonuses(result.values)).toEqual(
      Object.fromEntries(TYPES.map((each) => [each, each === type ? charisma : 0])),
    );
    for (const each of TYPES) {
      expect(result.values[`defenses.resist.${each}`] ?? 0, each).toBe(each === type ? 1 : 0);
    }
  });

  it('adds nothing before a type is picked', () => {
    expect(bonuses(run(6).values)).toEqual(bonuses({}));
  });

  it('writes the type into the option’s words', () => {
    const option = recent.built.entities.find(
      (each) => each.id === 'srd-2024:feature/draconic-sorcery-elemental-affinity-cold',
    );
    expect(option?.text?.en).toBe(
      'You have Resistance to cold damage, and when you cast a spell that deals cold damage, you can add your Charisma modifier to one damage roll of that spell.',
    );
  });
});
