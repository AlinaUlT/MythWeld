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

// CONT-122: the kinds of SRD 5.2.1's Belt of Giant Strength, Ioun Stone and Dragon Scale Mail (one
// entity each, the kinds in a table or in paragraphs) as items of their own, and SRD 5.1's ten
// Dragon Scale Mail colors, with their mechanics, on the real built entities. Expected numbers are
// worked out by hand from the SRD text and SPEC §6.7, never from a run. Golden A (2014 hill dwarf
// cleric 1): STR 13, DEX 10, CON 16, INT 8, WIS 16, CHA 12. Golden B (2024 fighter 1): STR 17,
// DEX 13, CON 15, INT 8, WIS 12, CHA 10, and the Defense style (+1 in armor). Scale mail is 14
// plus Dexterity, at most 2 (SRD armor table); the shield is +2.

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

type Carry = readonly [slug: string, attuned?: boolean];

/** The golden character of `ruleset` carrying exactly `rows`, all equipped, computed. */
function carrying(
  ruleset: Ruleset,
  rows: readonly Carry[],
  base: Record<string, number> = {},
): Computed<FifthEditionEntity> {
  const character = golden[ruleset];
  const opened = openFifthEditionCharacter({
    ...character,
    abilities: { base: { ...character.abilities.base, ...base } },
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

const BELTS = { hill: 21, stone: 23, frost: 23, fire: 25, cloud: 27, storm: 29 } as const;
const STONES = ['absorption', 'agility', 'awareness', 'fortitude', 'greater-absorption'] as const;
const DRAGONS = {
  black: 'acid',
  blue: 'lightning',
  brass: 'fire',
  bronze: 'lightning',
  copper: 'acid',
  gold: 'fire',
  green: 'poison',
  red: 'fire',
  silver: 'cold',
  white: 'cold',
} as const;

describe('CONT-122 the build', () => {
  it('has no problem in either ruleset', () => {
    expect(built['2014'].problems).toEqual([]);
    expect(built['2024'].problems).toEqual([]);
  });

  it('makes an item of each kind of the three 2024 entities, and keeps the entity', () => {
    const kinds = built['2024'].entities.filter(
      (e) =>
        e.type === 'item' &&
        [
          'srd-2024:item/belt-of-giant-strength',
          'srd-2024:item/ioun-stone',
          'srd-2024:item/dragon-scale-mail',
        ].includes(String(e.meta?.variantOf)),
    );
    // The table of the belt has five rows and one is two giants (6); the paragraphs of the Ioun
    // Stone name fourteen stones (Absorption to Sustenance); the table of the mail has ten rows.
    expect(kinds).toHaveLength(6 + 14 + 10);
    for (const parent of ['belt-of-giant-strength', 'ioun-stone', 'dragon-scale-mail']) {
      expect(entity('2024', parent)?.meta?.manual, parent).toBe(true);
    }
    expect(built['2014'].entities.some((e) => e.id === 'srd-2014:item/ioun-stone-of-agility')).toBe(
      true,
    );
  });

  it('names a kind, its rarity and its attunement from SRD 5.2.1', () => {
    const hill = entity('2024', 'belt-of-giant-strength-hill');
    expect(hill?.name.en).toBe('Belt of Giant Strength (Hill)');
    expect(hill?.type === 'item' && hill.magic).toEqual({ rarity: 'rare', attunement: true });
    const storm = entity('2024', 'belt-of-giant-strength-storm');
    expect(storm?.type === 'item' && storm.magic?.rarity).toBe('legendary');
    const frost = entity('2024', 'belt-of-giant-strength-frost');
    expect(frost?.type === 'item' && frost.magic?.rarity).toBe('veryRare');
    const mastery = entity('2024', 'ioun-stone-of-mastery');
    expect(mastery?.type === 'item' && mastery.magic?.rarity).toBe('legendary');
    expect(entity('2024', 'ioun-stone-of-awareness')?.type === 'item').toBe(true);
    expect(entity('2024', 'dragon-scale-mail-black')?.name.en).toBe('Dragon Scale Mail (Black)');
    // Every kind points at its entity, and words only its own kind.
    expect(entity('2024', 'ioun-stone-of-agility')?.meta?.variantOf).toBe(
      'srd-2024:item/ioun-stone',
    );
    expect(entity('2024', 'ioun-stone-of-agility')?.text?.en).not.toContain('Awareness');
  });

  it('leaves the stones whose words the engine cannot carry manual', () => {
    // CONT-178 gave Awareness a mechanic; Absorption and Greater Absorption stay manual.
    for (const slug of ['absorption', 'greater-absorption']) {
      expect(entity('2024', `ioun-stone-of-${slug}`)?.meta?.manual, slug).toBe(true);
    }
    expect(entity('2024', 'ioun-stone-of-agility')?.meta?.manual).toBeUndefined();
  });
});

describe('CONT-122 the belts of giant strength, SRD 5.2.1', () => {
  it('put STR at the score and raise the maximum, attuned only', () => {
    for (const [giant, score] of Object.entries(BELTS)) {
      const slug = `belt-of-giant-strength-${giant}`;
      const worn = carrying('2024', [[slug, true]]);
      expect(worn.values['abilities.str.score'], giant).toBe(score);
      expect(worn.values['abilities.str.max'], giant).toBe(score);
      // Golden B's STR 17 and maximum 20 stay when it is not attuned.
      const loose = carrying('2024', [[slug]]);
      expect(loose.values['abilities.str.score'], giant).toBe(17);
      expect(loose.values['abilities.str.max'], giant).toBe(20);
    }
  });

  it('has no effect on a Strength that is already at least the score', () => {
    // A 20 is below the hill belt's 21 and goes up; two belts give the larger, never the sum.
    const low = carrying('2024', [['belt-of-giant-strength-hill', true]], { str: 20 });
    expect(low.values['abilities.str.score']).toBe(21);
    const two = carrying('2024', [
      ['belt-of-giant-strength-hill', true],
      ['belt-of-giant-strength-cloud', true],
    ]);
    expect(two.values['abilities.str.score']).toBe(27);
  });
});

describe('CONT-122 the ioun stones, SRD 5.2.1', () => {
  it.each([
    ['agility', 'dex', 13],
    ['fortitude', 'con', 15],
    ['insight', 'wis', 12],
    ['intellect', 'int', 8],
    ['leadership', 'cha', 10],
    ['strength', 'str', 17],
  ] as const)('the stone of %s adds 2 to %s (golden B %i), attuned only', (name, stat, before) => {
    const slug = `ioun-stone-of-${name}`;
    expect(carrying('2024', []).values[`abilities.${stat}.score`], 'control').toBe(before);
    expect(carrying('2024', [[slug, true]]).values[`abilities.${stat}.score`]).toBe(before + 2);
    expect(carrying('2024', [[slug]]).values[`abilities.${stat}.score`]).toBe(before);
  });

  it('stops at 20: a score of 19 becomes 20, and a 20 stays 20', () => {
    const slug = 'ioun-stone-of-fortitude';
    expect(carrying('2024', [[slug, true]], { con: 19 }).values['abilities.con.score']).toBe(20);
    expect(carrying('2024', [[slug, true]], { con: 20 }).values['abilities.con.score']).toBe(20);
  });

  it('gives the stone of protection +1 Armor Class', () => {
    // Golden B in chain mail: 16 + the Defense style 1 = 17; the stone makes it 18.
    expect(carrying('2024', [['chain-mail']]).values['ac.total']).toBe(17);
    expect(
      carrying('2024', [['chain-mail'], ['ioun-stone-of-protection', true]]).values['ac.total'],
    ).toBe(18);
    expect(
      carrying('2024', [['chain-mail'], ['ioun-stone-of-protection']]).values['ac.total'],
    ).toBe(17);
  });
});

describe('CONT-122 Dragon Scale Mail', () => {
  it.each(['2014', '2024'] as const)('has the resistance of each color, %s', (ruleset) => {
    // The golden dwarf of 2014 resists poison already (Dwarven Resilience), so a color is told
    // from the character's own resistances: it adds its one damage type and no other.
    const own = (damage: string) => carrying(ruleset, []).values[`defenses.resist.${damage}`] ?? 0;
    for (const [color, damage] of Object.entries(DRAGONS)) {
      const slug = `dragon-scale-mail-${color}`;
      const worn = carrying(ruleset, [[slug, true]]);
      expect(worn.values[`defenses.resist.${damage}`], `${color} ${damage}`).toBe(1);
      for (const other of new Set(Object.values(DRAGONS).filter((d) => d !== damage))) {
        expect(worn.values[`defenses.resist.${other}`] ?? 0, `${color} ${other}`).toBe(own(other));
      }
      const loose = carrying(ruleset, [[slug]]);
      expect(loose.values[`defenses.resist.${damage}`] ?? 0, `${color} unattuned`).toBe(
        own(damage),
      );
    }
    expect(own('acid')).toBe(0);
  });

  it('is scale mail with +1: AC 14 + DEX (at most 2) + 1', () => {
    // Golden A, DEX 10 (+0): 14 + 0 + 1 = 15; with a shield 17. Golden B, DEX 13 (+1): 14 + 1 + 1
    // plus the Defense style 1 = 17.
    expect(carrying('2014', [['dragon-scale-mail-black', true]]).values['ac.total']).toBe(15);
    expect(
      carrying('2014', [['shield'], ['dragon-scale-mail-black', true]]).values['ac.total'],
    ).toBe(17);
    expect(carrying('2024', [['dragon-scale-mail-black', true]]).values['ac.total']).toBe(17);
    // The Dexterity bonus stops at 2: DEX 18 (+4) in golden A gives 14 + 2 + 1 = 17.
    expect(
      carrying('2014', [['dragon-scale-mail-red', true]], { dex: 18 }).values['ac.total'],
    ).toBe(17);
  });

  it('does not give the +1 unattuned, but is still scale mail', () => {
    // Golden A: 14 + 0; golden B: 14 + 1 + the Defense style 1.
    expect(carrying('2014', [['dragon-scale-mail-gold']]).values['ac.total']).toBe(14);
    expect(carrying('2024', [['dragon-scale-mail-gold']]).values['ac.total']).toBe(16);
  });

  it('carries the advantage on saves against dragons as a situational effect', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      for (const color of Object.keys(DRAGONS)) {
        const item = entity(ruleset, `dragon-scale-mail-${color}`);
        expect(item?.effects, `${ruleset} ${color}`).toContainEqual(
          expect.objectContaining({
            target: 'roll.save.all',
            op: 'advantage',
            situational: expect.anything(),
          }),
        );
      }
    }
  });
});
