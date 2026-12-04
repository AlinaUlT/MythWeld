import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionModule,
  fifthEditionSpells,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenC2024 } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import type { Ruleset } from '../src/import/frame.ts';
import { importedIndex } from './real.ts';

// CONT-31: the Sorcerer's levels 1 to 5 in both SRDs, on the real built entities. Every expected
// number is worked out by hand from the SRD text and the class table, never from a run.
// Scores (test data): STR 10, DEX 14, CON 12, INT 10, WIS 10, CHA 16, so the modifiers are
// 0, +2, +1, 0, 0, +3. The hit die is a d6: level 1 takes the die (6), each other level its
// average (4). Proficiency bonus is +2 to level 4 and +3 at level 5. No armor is worn.

const SCORES = { str: 10, dex: 14, con: 12, int: 10, wis: 10, cha: 16 };
const PACK = { '2014': 'srd-2014', '2024': 'srd-2024' } as const;
const FIRST = { '2014': goldenC2014, '2024': goldenC2024 } as const;
const SUBCLASS = { '2014': 'subclass/draconic', '2024': 'subclass/draconic-sorcery' } as const;

const built = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => {
    const result = buildEntities(ruleset);
    const replacing = Object.fromEntries(result.entities.map((entity) => [entity.id, entity]));
    return [ruleset, { result, index: importedIndex(ruleset, replacing).index }];
  }),
) as Record<Ruleset, { result: ReturnType<typeof buildEntities>; index: never }>;

interface Options {
  level?: number;
  draconic?: boolean;
  toggles?: Record<string, boolean>;
}

function sorcerer(ruleset: Ruleset, options: Options = {}) {
  const { level = 5, draconic = true, toggles = {} } = options;
  const pack = PACK[ruleset];
  const base = FIRST[ruleset];
  const opened = openFifthEditionCharacter({
    ...base,
    abilities: { base: SCORES },
    state: { ...base.state, toggles },
    systemData: {
      ...base.systemData,
      inventory: [],
      classes: [
        {
          id: `${pack}:class/sorcerer`,
          ...(draconic && { subclass: `${pack}:${SUBCLASS[ruleset]}` }),
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  const character = opened.value;
  const result: Computed<FifthEditionEntity> = compute(
    character,
    built[ruleset].index,
    fifthEditionModule,
  );
  return { character, result };
}

describe.each(['2014', '2024'] as const)('CONT-31 the Sorcerer in SRD %s', (ruleset) => {
  const font = ruleset === '2014' ? 'font-of-magic' : 'sorcerer-font-of-magic';
  const resilience =
    ruleset === '2014' ? 'draconic-resilience' : 'draconic-sorcery-draconic-resilience';

  it('builds with no problem, and Font of Magic and Draconic Resilience are mechanized', () => {
    expect(built[ruleset].result.problems).toEqual([]);
    expect(built[ruleset].result.mechanized).toEqual(
      expect.arrayContaining([
        `${PACK[ruleset]}:feature/${font}`,
        `${PACK[ruleset]}:feature/${resilience}`,
      ]),
    );
  });

  it('gives the sorcery points of the class table from level 2: 2, 3, 4, 5', () => {
    expect(
      sorcerer(ruleset, { level: 1 }).result.values['resources.sorceryPoints.max'],
    ).toBeUndefined();
    const maximums = [2, 3, 4, 5].map(
      (level) => sorcerer(ruleset, { level }).result.values['resources.sorceryPoints.max'],
    );
    expect(maximums).toEqual([2, 3, 4, 5]);
  });

  it('gives the sorcery points back on a long rest only', () => {
    const { result } = sorcerer(ruleset, { level: 5 });
    const points = result.resources.filter(({ key }) => key === 'sorceryPoints');
    expect(points).toHaveLength(1);
    expect(points[0]?.uses.recovery).toEqual([{ on: 'long', amount: 'all' }]);
  });

  it('adds one hit point a Sorcerer level through Draconic Resilience', () => {
    // Level 5: 6 + 4 × 4 = 22, CON +1 × 5 = 5, Draconic Resilience +5.
    expect(sorcerer(ruleset, { level: 5 }).result.values['hp.max']).toBe(32);
    // Without the subclass: 22 + 5.
    expect(sorcerer(ruleset, { level: 5, draconic: false }).result.values['hp.max']).toBe(27);
  });

  it('puts a base AC without armor on the Draconic scales', () => {
    const expected = ruleset === '2014' ? 13 + 2 : 10 + 2 + 3;
    expect(sorcerer(ruleset, { level: 5 }).result.values['ac.total']).toBe(expected);
    // No subclass: 10 + DEX +2.
    expect(sorcerer(ruleset, { level: 5, draconic: false }).result.values['ac.total']).toBe(12);
  });
});

describe('CONT-31 the Sorcerer of SRD 5.1 at level 1', () => {
  it('has the scales and the hit point from the first level: 6 + 1 + 1 = 8, AC 13 + 2', () => {
    const { result } = sorcerer('2014', { level: 1 });
    expect(result.values['hp.max']).toBe(8);
    expect(result.values['ac.total']).toBe(15);
  });
});

describe('CONT-31 the Sorcerer of SRD 5.2.1', () => {
  it('has no Draconic Resilience before level 3: AC 10 + 2, hit points 6 + 4 + 2', () => {
    const { result } = sorcerer('2024', { level: 2, draconic: false });
    expect(result.values['ac.total']).toBe(12);
    expect(result.values['hp.max']).toBe(12);
  });

  it('has the Draconic scales at level 3: AC 10 + 2 + 3, hit points 6 + 4 + 4 + 3 + 3', () => {
    const { result } = sorcerer('2024', { level: 3 });
    expect(result.values['ac.total']).toBe(15);
    expect(result.values['hp.max']).toBe(20);
  });

  it('has Innate Sorcery twice a long rest from level 1', () => {
    const { result } = sorcerer('2024', { level: 1, draconic: false });
    expect(result.values['resources.innateSorcery.max']).toBe(2);
    const own = result.resources.find(({ key }) => key === 'innateSorcery');
    expect(own?.uses.recovery).toEqual([{ on: 'long', amount: 'all' }]);
  });

  it('adds 1 to the spell save DC and gives advantage on spell attacks only while it is on', () => {
    const off = sorcerer('2024', { level: 5 }).result;
    // 8 + proficiency +3 + CHA +3.
    expect(off.values['classes.sorcerer.spell.dc']).toBe(14);
    expect(off.values['classes.sorcerer.spell.attackMode']).toBe(0);
    const on = sorcerer('2024', {
      level: 5,
      toggles: {
        'srd-2024:feature/sorcerer-innate-sorcery#save-dc': true,
        'srd-2024:feature/sorcerer-innate-sorcery#attack-advantage': true,
      },
    }).result;
    expect(on.values['classes.sorcerer.spell.dc']).toBe(15);
    // CONT-93: the file names the Sorcerer, so the advantage is the class's, not every spell's.
    expect(on.values['classes.sorcerer.spell.attackMode']).toBe(1);
    expect(on.values['spell.attackMode']).toBe(0);
  });

  it('has Sorcerous Restoration as one use from level 5, a long rest gives it back', () => {
    expect(
      sorcerer('2024', { level: 4 }).result.values['resources.sorcerousRestoration.max'],
    ).toBeUndefined();
    const { result } = sorcerer('2024', { level: 5 });
    expect(result.values['resources.sorcerousRestoration.max']).toBe(1);
  });

  it('always prepares the Draconic Spells: four at level 3, two more at level 5', () => {
    const preparedAt = (level: number) => {
      const { character, result } = sorcerer('2024', { level });
      return fifthEditionSpells(character, result)
        .granted.filter(({ alwaysPrepared }) => alwaysPrepared)
        .map(({ spell }) => spell.replace('srd-2024:spell/', ''));
    };
    expect(preparedAt(2)).toEqual([]);
    expect(preparedAt(3)).toEqual(['alter-self', 'chromatic-orb', 'command', 'dragons-breath']);
    expect(preparedAt(5)).toEqual([
      'alter-self',
      'chromatic-orb',
      'command',
      'dragons-breath',
      'fear',
      'fly',
    ]);
  });
});
