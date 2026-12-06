import { compute, finderOf } from '@grimoire/engine';
import type { EntityPartId } from '@grimoire/schema';
import {
  type FifthEditionCharacter,
  fifthEditionModule,
  itemSwitches,
  longRest,
  openFifthEditionCharacter,
  setItemSwitch,
  shortRest,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { done, refused, stamp } from '../../system-5e/test/action-checks.ts';
import { goldenA } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenB } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-179: the kinds of SRD 5.2.1's Potion of Giant Strength and Potion of Resistance as items,
// and the mechanics of both potions in both rulesets: the effect is a switch, off until the potion
// is drunk, and a rest (at least an hour) ends it. Expected numbers are worked out by hand from the
// SRD text and SPEC §6.7: golden B (2024 fighter 1) STR 17, maximum 20; golden A (2014 hill dwarf
// cleric 1) STR 13, and a dwarf resists poison already.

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
const GIANTS = { hill: 21, frost: 23, stone: 23, fire: 25, cloud: 27, storm: 29 } as const;
const TYPES = [
  'acid',
  'cold',
  'fire',
  'force',
  'lightning',
  'necrotic',
  'poison',
  'psychic',
  'radiant',
  'thunder',
] as const;

const entity = (ruleset: Ruleset, slug: string) =>
  built[ruleset].entities.find((e) => e.id === `srd-${ruleset}:item/${slug}`);
const part = (ruleset: Ruleset, slug: string, effect: string) =>
  `srd-${ruleset}:item/${slug}#${effect}`;

/** The golden character carrying `slugs` (not worn), with `on` the switches that are on. */
function carrying(
  ruleset: Ruleset,
  slugs: readonly string[],
  on: readonly string[] = [],
  extra: Partial<FifthEditionCharacter['systemData']['inventory'][number]> = {},
) {
  const character = golden[ruleset];
  const opened = openFifthEditionCharacter({
    ...character,
    state: { ...character.state, toggles: Object.fromEntries(on.map((id) => [id, true])) },
    systemData: {
      ...character.systemData,
      inventory: slugs.map((slug, index) => ({
        uid: `5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b${String(index).padStart(2, '0')}`,
        itemId: `srd-${ruleset}:item/${slug}`,
        qty: 1,
        equipped: false,
        attuned: false,
        ...extra,
      })),
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return opened.value;
}
const computedOf = (ruleset: Ruleset, character: FifthEditionCharacter) =>
  compute(character, indexes[ruleset] as never, fifthEditionModule);

describe('CONT-179 the build', () => {
  it('has no problem in either ruleset', () => {
    expect(built['2014'].problems).toEqual([]);
    expect(built['2024'].problems).toEqual([]);
  });

  it('makes an item of each kind of the two 2024 potions, and keeps the entity', () => {
    const kinds = (parent: string) =>
      built['2024'].entities.filter(
        (e) => e.type === 'item' && e.meta?.variantOf === `srd-2024:item/${parent}`,
      );
    // The table of the giants has five rows and one is two giants (6); the table of the damage
    // types has ten rows.
    expect(kinds('potion-of-giant-strength')).toHaveLength(6);
    expect(kinds('potion-of-resistance')).toHaveLength(10);
    for (const parent of ['potion-of-giant-strength', 'potion-of-resistance']) {
      expect(entity('2024', parent)?.meta?.manual, parent).toBe(true);
    }
  });

  it('names a kind and its rarity from SRD 5.2.1, with no attunement', () => {
    const hill = entity('2024', 'potion-of-giant-strength-hill');
    expect(hill?.name.en).toBe('Potion of Giant Strength (Hill)');
    expect(hill?.type === 'item' && hill.magic).toEqual({ rarity: 'uncommon' });
    const storm = entity('2024', 'potion-of-giant-strength-storm');
    expect(storm?.type === 'item' && storm.magic?.rarity).toBe('legendary');
    const cloud = entity('2024', 'potion-of-giant-strength-cloud');
    expect(cloud?.type === 'item' && cloud.magic?.rarity).toBe('veryRare');
    const acid = entity('2024', 'potion-of-resistance-acid');
    expect(acid?.name.en).toBe('Potion of Resistance (Acid)');
    expect(acid?.type === 'item' && acid.magic?.rarity).toBe('uncommon');
    expect(entity('2024', 'potion-of-resistance-acid')?.text?.en).not.toContain('Thunder');
  });
});

describe.each(['2014', '2024'] as const)(
  'CONT-179 the potions of giant strength, %s',
  (ruleset) => {
    it('put STR at the score and raise the maximum only while drunk', () => {
      // Golden B: STR 17, maximum 20. Golden A: STR 13, the same maximum.
      const before = ruleset === '2024' ? 17 : 13;
      for (const [giant, score] of Object.entries(GIANTS)) {
        const slug = `potion-of-giant-strength-${giant}`;
        const drunk = computedOf(ruleset, carrying(ruleset, [slug], [part(ruleset, slug, 'str')]));
        expect(drunk.values['abilities.str.score'], giant).toBe(score);
        expect(drunk.values['abilities.str.max'], giant).toBe(score);
        const kept = computedOf(ruleset, carrying(ruleset, [slug]));
        expect(kept.values['abilities.str.score'], `${giant} not drunk`).toBe(before);
        expect(kept.values['abilities.str.max'], `${giant} not drunk`).toBe(20);
      }
    });

    it('raise a Strength of 20, and two potions give the larger', () => {
      const hill = 'potion-of-giant-strength-hill';
      const cloud = 'potion-of-giant-strength-cloud';
      // A 20 is below the hill potion's 21 and goes up; the maximum goes up with it.
      const high = carrying(ruleset, [hill], [part(ruleset, hill, 'str')]);
      const strong = { ...high, abilities: { base: { ...high.abilities.base, str: 20 } } };
      expect(computedOf(ruleset, strong).values['abilities.str.score']).toBe(21);
      const both = carrying(
        ruleset,
        [hill, cloud],
        [part(ruleset, hill, 'str'), part(ruleset, cloud, 'str')],
      );
      expect(computedOf(ruleset, both).values['abilities.str.score']).toBe(27);
    });
  },
);

describe.each(['2014', '2024'] as const)('CONT-179 the potions of resistance, %s', (ruleset) => {
  it('give resistance to their one damage type only while drunk', () => {
    // A hill dwarf resists poison already (Dwarven Resilience), so a type is told from the
    // character's own resistances: the potion adds its one type and no other.
    const own = (damage: string) =>
      computedOf(ruleset, carrying(ruleset, [])).values[`defenses.resist.${damage}`] ?? 0;
    for (const type of TYPES) {
      const slug = `potion-of-resistance-${type}`;
      const drunk = computedOf(
        ruleset,
        carrying(ruleset, [slug], [part(ruleset, slug, 'resistance')]),
      );
      expect(drunk.values[`defenses.resist.${type}`], type).toBe(1);
      for (const other of TYPES.filter((each) => each !== type)) {
        expect(drunk.values[`defenses.resist.${other}`] ?? 0, `${type} ${other}`).toBe(own(other));
      }
      const kept = computedOf(ruleset, carrying(ruleset, [slug]));
      expect(kept.values[`defenses.resist.${type}`] ?? 0, `${type} not drunk`).toBe(own(type));
    }
    expect(own('acid')).toBe(0);
  });
});

describe('CONT-179 how a drunk potion ends', () => {
  const slug = 'potion-of-giant-strength-fire';
  const switchOf = (ruleset: Ruleset) => part(ruleset, slug, 'str');
  const find = (ruleset: Ruleset, character: FifthEditionCharacter) =>
    finderOf(character, indexes[ruleset] as never);

  it('lists the switch of a carried potion, off until it is drunk', () => {
    const character = carrying('2024', [slug]);
    const [only, ...rest] = itemSwitches(character, find('2024', character));
    expect(rest).toEqual([]);
    expect(only).toMatchObject({ id: `srd-2024:item/${slug}`, part: switchOf('2024'), on: false });
  });

  it('drinks it with one entry, and ends it by hand with another', () => {
    const character = carrying('2024', [slug]);
    const drunk = done(
      character,
      setItemSwitch(
        character,
        find('2024', character),
        { part: switchOf('2024'), on: true },
        stamp,
      ),
    );
    expect(drunk.entry.changes).toHaveLength(1);
    expect(computedOf('2024', drunk.character).values['abilities.str.score']).toBe(25);
    const again = setItemSwitch(
      drunk.character,
      find('2024', drunk.character),
      { part: switchOf('2024'), on: true },
      stamp,
    );
    expect(refused(again)).toMatchObject({ code: 'unchanged' });
    const ended = done(
      drunk.character,
      setItemSwitch(
        drunk.character,
        find('2024', drunk.character),
        { part: switchOf('2024'), on: false },
        stamp,
      ),
    );
    expect(computedOf('2024', ended.character).values['abilities.str.score']).toBe(17);
  });

  it('refuses a switch no carried item has', () => {
    const character = carrying('2024', []);
    const result = setItemSwitch(
      character,
      find('2024', character),
      { part: switchOf('2024'), on: true },
      stamp,
    );
    expect(refused(result)).toMatchObject({ code: 'noItemSwitch' });
  });

  it.each(['2014', '2024'] as const)('a short rest and a long rest end it, %s', (ruleset) => {
    const drunk = carrying(ruleset, [slug], [switchOf(ruleset)]);
    expect(computedOf(ruleset, drunk).values['abilities.str.score']).toBe(25);
    const index = indexes[ruleset] as never;
    for (const rested of [
      done(drunk, shortRest(drunk, index, {}, stamp)),
      done(drunk, longRest(drunk, index, stamp)),
    ]) {
      expect(rested.character.state.toggles[switchOf(ruleset) as EntityPartId]).toBe(false);
      expect(computedOf(ruleset, rested.character).values['abilities.str.score']).toBe(
        ruleset === '2024' ? 17 : 13,
      );
    }
  });

  it('shows the switch of a worn potion too, and names it once', () => {
    const worn = carrying('2024', [slug], [switchOf('2024')], { equipped: true });
    expect(computedOf('2024', worn).values['abilities.str.score']).toBe(25);
    expect(itemSwitches(worn, find('2024', worn))).toHaveLength(1);
  });
});
