import { type Computed, compute, finderOf } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionAttacks,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenB } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-121: a magic weapon or armor whose base the person picks, on the real built entities. The
// expected numbers are worked out by hand from the SRD text and SPEC §6.7, never from a run.
// Golden A (2014 hill dwarf cleric 1): STR 13 (+1), DEX 10 (+0), proficiency +2, simple weapons and
// the dwarf's warhammer (not the longsword, not martial weapons), medium armor and shields.
// Golden B (2024 fighter 1): STR 17 (+3), DEX 13 (+1), proficiency +2, simple and martial weapons,
// all armor, the Defense style (+1 in armor). `attacks.<key>.hit` is proficiency + stat + bonus and
// `.damage` is stat + bonus (the die is not in it).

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

/** One row: the item, whether it is attuned, and the base picked for it (a slug of the same pack). */
type Carry = readonly [slug: string, attuned?: boolean, base?: string];

/** The golden character of `ruleset` carrying exactly `rows`, all equipped, computed. */
function carrying(ruleset: Ruleset, rows: readonly Carry[]): Computed<FifthEditionEntity> {
  const character = golden[ruleset];
  const opened = openFifthEditionCharacter({
    ...character,
    systemData: {
      ...character.systemData,
      inventory: rows.map(([slug, attuned = false, base], index) => ({
        uid: `5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b${String(index).padStart(2, '0')}`,
        itemId: `srd-${ruleset}:item/${slug}`,
        qty: 1,
        equipped: true,
        attuned,
        ...(base !== undefined && { base: `srd-${ruleset}:item/${base}` }),
      })),
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, indexes[ruleset] as never, fifthEditionModule);
}

const entity = (ruleset: Ruleset, slug: string) =>
  built[ruleset].entities.find((e) => e.id === `srd-${ruleset}:item/${slug}`);

const hit = (c: Computed<FifthEditionEntity>, key: string) => [
  c.values[`attacks.${key}.prof`],
  c.values[`attacks.${key}.hit`],
  c.values[`attacks.${key}.damage`],
];

/** The `baseNeeded` warnings of a computed character: what they name. */
const needed = (c: Computed<FifthEditionEntity>) =>
  c.warnings.flatMap((warning) =>
    (warning.code === 'characterRule' || warning.code === 'stepRule') &&
    warning.rule === 'baseNeeded'
      ? [warning.data]
      : [],
  );

describe('CONT-121 the build', () => {
  it('has no problem, and the files are merged', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      expect(built[ruleset].problems, ruleset).toEqual([]);
      for (const slug of ['weapon-1', 'weapon-2', 'weapon-3', 'armor-1', 'armor-2', 'armor-3']) {
        expect(entity(ruleset, slug)?.meta?.manual, `${ruleset} ${slug}`).toBeUndefined();
      }
      expect(entity(ruleset, 'flame-tongue')).toMatchObject({
        category: 'gear',
        key: 'flameTongue',
      });
    }
    // The families' own rows, with no number to give, stay manual.
    expect(entity('2014', 'weapon')?.meta?.manual).toBe(true);
    expect(entity('2014', 'sword-of-sharpness')?.meta?.manual).toBe(true);
  });

  it('names what each item may be, from the words of the SRD', () => {
    const base = (ruleset: Ruleset, slug: string) => {
      const item = entity(ruleset, slug);
      return item?.type === 'item' ? item.magic?.base : undefined;
    };
    expect(base('2014', 'flame-tongue')?.of).toEqual([
      'greatsword',
      'longsword',
      'rapier',
      'scimitar',
      'shortsword',
    ]);
    expect(base('2014', 'vorpal-sword')?.of).toEqual(['greatsword', 'longsword', 'scimitar']);
    expect(base('2024', 'flame-tongue')).toEqual({ category: 'weapon', kind: 'melee' });
    expect(base('2024', 'vorpal-sword')?.of).toEqual([
      'glaive',
      'greatsword',
      'longsword',
      'scimitar',
    ]);
    expect(base('2024', 'frost-brand')?.of).toEqual([
      'glaive',
      'greatsword',
      'longsword',
      'rapier',
      'scimitar',
      'shortsword',
    ]);
    expect(base('2024', 'elven-chain')?.of).toEqual(['chainMail', 'chainShirt']);
    expect(base('2024', 'dwarven-plate')?.of).toEqual(['halfPlateArmor', 'plateArmor']);
    expect(base('2024', 'oathbow')?.of).toEqual(['longbow', 'shortbow']);
    expect(base('2024', 'hammer-of-thunderbolts')?.of).toEqual(['maul', 'warhammer']);
    expect(base('2014', 'weapon-1')).toEqual({ category: 'weapon' });
    expect(base('2014', 'armor-3')).toEqual({ category: 'armor' });
    // SRD 5.1's items that name one base keep their own block.
    expect(entity('2014', 'oathbow')).toMatchObject({ category: 'weapon' });
  });
});

describe('CONT-121 a weapon +N takes the base picked', () => {
  it('adds the bonus to the proficiency, the stat and the base: golden B', () => {
    // Longsword +1: 2 + 3 + 1; dagger +2 (finesse, STR +3 is higher): 2 + 3 + 2;
    // shortbow +3 (ranged, DEX +1): 2 + 1 + 3.
    expect(
      hit(carrying('2024', [['weapon-1', false, 'longsword']]), 'weaponPlusOneLongsword'),
    ).toEqual([1, 6, 4]);
    expect(hit(carrying('2024', [['weapon-2', false, 'dagger']]), 'weaponPlusTwoDagger')).toEqual([
      1, 7, 5,
    ]);
    expect(
      hit(carrying('2024', [['weapon-3', false, 'shortbow']]), 'weaponPlusThreeShortbow'),
    ).toEqual([1, 6, 4]);
  });

  it('keeps the proficiency of the base: golden A is not trained with the longsword', () => {
    // STR +1, proficiency 0, +1: hit 2, damage 2. The dwarf is trained with the warhammer: 2 + 1 + 1.
    expect(
      hit(carrying('2014', [['weapon-1', false, 'longsword']]), 'weaponPlusOneLongsword'),
    ).toEqual([0, 2, 2]);
    expect(
      hit(carrying('2014', [['weapon-1', false, 'warhammer']]), 'weaponPlusOneWarhammer'),
    ).toEqual([1, 4, 2]);
  });

  it('is one attack for each base: two rows of the same item', () => {
    const both = carrying('2024', [
      ['weapon-1', false, 'longsword'],
      ['weapon-1', false, 'dagger'],
    ]);
    expect(hit(both, 'weaponPlusOneLongsword')).toEqual([1, 6, 4]);
    expect(hit(both, 'weaponPlusOneDagger')).toEqual([1, 6, 4]);
  });

  it('has no attack, and a warning, until a base fits', () => {
    const none = carrying('2024', [['weapon-1']]);
    expect(none.values['attacks.weaponPlusOne.hit']).toBeUndefined();
    expect(needed(none)).toEqual([{ item: 'srd-2024:item/weapon-1', reason: 'unpicked' }]);
    // Armor in a weapon's place, a magic item, and an item no pack has.
    const armor = carrying('2024', [['weapon-1', false, 'chain-mail']]);
    expect(needed(armor)).toEqual([
      { item: 'srd-2024:item/weapon-1', reason: 'notAFit', base: 'srd-2024:item/chain-mail' },
    ]);
    const magic = carrying('2024', [['weapon-1', false, 'sun-blade']]);
    expect(needed(magic)[0]).toMatchObject({ reason: 'notAFit' });
    const gone = carrying('2024', [['weapon-1', false, 'no-such-item']]);
    expect(needed(gone)[0]).toMatchObject({ reason: 'missing' });
    // A fit raises none.
    expect(needed(carrying('2024', [['weapon-1', false, 'longsword']]))).toEqual([]);
  });
});

describe('CONT-121 an armor +N takes the base picked', () => {
  it('adds the bonus to the base armor class: golden B, DEX +1, Defense +1', () => {
    // Chain mail 16 + 1 + 1; leather 11 + DEX 1 + 1 + 1; plate 18 + 3 + 1 is not +1: armor +3 is 22.
    expect(carrying('2024', [['armor-1', false, 'chain-mail']]).values['ac.total']).toBe(18);
    expect(carrying('2024', [['armor-1', false, 'leather-armor']]).values['ac.total']).toBe(14);
    expect(carrying('2024', [['armor-3', false, 'plate-armor']]).values['ac.total']).toBe(22);
  });

  it('adds the bonus to the base armor class: golden A, DEX +0', () => {
    // Chain shirt 13 (DEX 0) + 1; half plate 15 + 2.
    expect(carrying('2014', [['armor-1', false, 'chain-shirt']]).values['ac.total']).toBe(14);
    expect(carrying('2014', [['armor-2', false, 'half-plate-armor']]).values['ac.total']).toBe(17);
  });

  it('is plain AC, and a warning, until a base fits', () => {
    const none = carrying('2024', [['armor-1']]);
    expect(none.values['ac.total']).toBe(11);
    expect(needed(none)).toHaveLength(1);
    // A shield is not armor; a weapon is not either.
    expect(needed(carrying('2024', [['armor-1', false, 'shield']]))).toHaveLength(1);
    expect(needed(carrying('2024', [['armor-1', false, 'longsword']]))).toHaveLength(1);
  });
});

describe('CONT-121 the named swords', () => {
  it('lets SRD 5.1 Flame Tongue, Frost Brand and Vorpal Sword be one of the swords', () => {
    // Golden A, STR +1, not trained with the scimitar: hit 1, damage 1; the vorpal sword +3.
    expect(
      hit(carrying('2014', [['flame-tongue', true, 'scimitar']]), 'flameTongueScimitar'),
    ).toEqual([0, 1, 1]);
    expect(
      hit(carrying('2014', [['vorpal-sword', true, 'longsword']]), 'vorpalSwordLongsword'),
    ).toEqual([0, 4, 4]);
    // A mace is no sword; a rapier is a sword that does not deal slashing damage.
    expect(needed(carrying('2014', [['flame-tongue', true, 'mace']]))).toHaveLength(1);
    expect(needed(carrying('2014', [['vorpal-sword', true, 'rapier']]))).toHaveLength(1);
    expect(needed(carrying('2014', [['frost-brand', true, 'rapier']]))).toEqual([]);
  });

  it('lets SRD 5.2.1 Vorpal Sword and Frost Brand take their lists, and Flame Tongue any melee weapon', () => {
    // Golden B, STR +3, proficiency +2: greatsword with +3 is hit 8, damage 6.
    expect(
      hit(carrying('2024', [['vorpal-sword', true, 'greatsword']]), 'vorpalSwordGreatsword'),
    ).toEqual([1, 8, 6]);
    expect(needed(carrying('2024', [['vorpal-sword', true, 'rapier']]))).toHaveLength(1);
    expect(needed(carrying('2024', [['frost-brand', true, 'glaive']]))).toEqual([]);
    expect(needed(carrying('2024', [['frost-brand', true, 'dagger']]))).toHaveLength(1);
    // A longsword and a handaxe are melee, a longbow is not.
    expect(needed(carrying('2024', [['flame-tongue', true, 'handaxe']]))).toEqual([]);
    expect(needed(carrying('2024', [['flame-tongue', true, 'longbow']]))).toHaveLength(1);
  });

  it('gives Frost Brand its resistance to fire only when attuned', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      const worn = carrying(ruleset, [['frost-brand', true, 'longsword']]);
      expect(worn.values['defenses.resist.fire'], ruleset).toBe(1);
      const loose = carrying(ruleset, [['frost-brand', false, 'longsword']]);
      expect(loose.values['defenses.resist.fire'] ?? 0, ruleset).toBe(0);
    }
  });
});

describe('CONT-121 the items of SRD 5.2.1 that name two bases', () => {
  it('has Elven Chain and Dwarven Plate give their bonus to the base picked: golden B', () => {
    // Chain mail 16 + 1 + Defense 1; chain shirt 13 + DEX 1 + 1 + 1.
    expect(carrying('2024', [['elven-chain', false, 'chain-mail']]).values['ac.total']).toBe(18);
    expect(carrying('2024', [['elven-chain', false, 'chain-shirt']]).values['ac.total']).toBe(16);
    // Half plate 15 + DEX 1 + 2 + 1; plate 18 + 2 + 1.
    expect(
      carrying('2024', [['dwarven-plate', false, 'half-plate-armor']]).values['ac.total'],
    ).toBe(19);
    expect(carrying('2024', [['dwarven-plate', false, 'plate-armor']]).values['ac.total']).toBe(21);
    // Neither is any other armor.
    expect(needed(carrying('2024', [['elven-chain', false, 'plate-armor']]))).toHaveLength(1);
    expect(needed(carrying('2024', [['dwarven-plate', false, 'chain-mail']]))).toHaveLength(1);
  });

  it('makes the Elven Chain its own training, on the base picked', () => {
    const wizard = (slug: string, base?: string) => {
      const opened = openFifthEditionCharacter({
        ...goldenB,
        systemData: {
          ...goldenB.systemData,
          classes: [{ id: 'srd-2024:class/wizard', level: 1, hp: ['max'] }],
          inventory: [
            {
              uid: '5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b00',
              itemId: `srd-2024:item/${slug}`,
              qty: 1,
              equipped: true,
              attuned: false,
              ...(base !== undefined && { base: `srd-2024:item/${base}` }),
            },
          ],
        },
      });
      if (!opened.ok) throw new Error(opened.message);
      return compute(opened.value, indexes['2024'] as never, fifthEditionModule);
    };
    expect(wizard('chain-mail').values['armor.untrained']).toBe(1);
    expect(wizard('elven-chain', 'chain-mail').values['armor.untrained']).toBe(0);
    expect(wizard('elven-chain', 'chain-shirt').values['armor.untrained']).toBe(0);
  });

  it('has Oathbow and the Hammer of Thunderbolts take the weapon picked: golden B', () => {
    // The shortbow is simple, DEX +1: 2 + 1; no bonus. The hammer: +1 only attuned (STR +3).
    expect(hit(carrying('2024', [['oathbow', true, 'shortbow']]), 'oathbowShortbow')).toEqual([
      1, 3, 1,
    ]);
    expect(hit(carrying('2024', [['oathbow', true, 'longbow']]), 'oathbowLongbow')).toEqual([
      1, 3, 1,
    ]);
    expect(
      hit(
        carrying('2024', [['hammer-of-thunderbolts', true, 'warhammer']]),
        'hammerOfThunderboltsWarhammer',
      ),
    ).toEqual([1, 6, 4]);
    expect(
      hit(
        carrying('2024', [['hammer-of-thunderbolts', false, 'maul']]),
        'hammerOfThunderboltsMaul',
      ),
    ).toEqual([1, 5, 3]);
    expect(needed(carrying('2024', [['oathbow', true, 'crossbow-light']]))).toHaveLength(1);
    expect(needed(carrying('2024', [['hammer-of-thunderbolts', true, 'mace']]))).toHaveLength(1);
  });
});

describe('CONT-121 the Combat tab lists the weapon on its base', () => {
  it('lists a Weapon +1 on a longsword with the longsword dice and its attack path', () => {
    const character = openFifthEditionCharacter({
      ...goldenB,
      systemData: {
        ...goldenB.systemData,
        inventory: [
          {
            uid: '5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b00',
            itemId: 'srd-2024:item/weapon-1',
            base: 'srd-2024:item/longsword',
            qty: 1,
            equipped: true,
            attuned: false,
          },
        ],
      },
    });
    if (!character.ok) throw new Error(character.message);
    const computed = compute(character.value, indexes['2024'] as never, fifthEditionModule);
    const find = finderOf(character.value, indexes['2024'] as never);
    const shown = fifthEditionAttacks(computed, character.value, find);
    expect(shown.map(({ key, item, kind }) => [key, item, kind])).toEqual([
      ['weaponPlusOneLongsword', 'srd-2024:item/weapon-1', 'melee'],
    ]);
    // The longsword's d8 (versatile, so not the d10 of both hands), by the SRD's equipment.
    expect(shown[0]?.damage?.type).toBe('slashing');
    expect(shown[0]?.damage?.dice).toBe('1d8');
    expect(shown[0]?.hit).toBe('attacks.weaponPlusOneLongsword.hit');
  });
});
