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

// CONT-182: a magic weapon or armor whose base the person picks, on the real built entities. The
// expected numbers are worked out by hand from the SRD text and SPEC §6.7, never from a run.
// Golden A (2014 hill dwarf cleric 1): STR 13 (+1), DEX 10 (+0), proficiency +2, simple weapons and
// the dwarf's warhammer (not the longsword, not martial weapons), medium armor and shields.
// Golden B (2024 fighter 1): STR 17 (+3), DEX 13 (+1), proficiency +2, simple and martial weapons,
// all armor, the Defense style (+1 in armor). `attacks.<key>.hit` is proficiency + stat + bonus and
// `.damage` is stat + bonus (the die is not in it).

type Ruleset = '2014' | '2024';
const built = {
  '2014': buildEntities('2014'),
  '2024': buildEntities('2024'),
} as const;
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

const base = (ruleset: Ruleset, slug: string) => {
  const item = entity(ruleset, slug);
  return item?.type === 'item' ? item.magic?.base : undefined;
};

const sword14 = ['greatsword', 'longsword', 'rapier', 'scimitar', 'shortsword'];
const six24 = ['glaive', 'greatsword', 'longsword', 'rapier', 'scimitar', 'shortsword'];
const mediumHeavy = [
  'chainShirt',
  'scaleMail',
  'breastplate',
  'halfPlateArmor',
  'ringMail',
  'chainMail',
  'splintArmor',
  'plateArmor',
];

describe('CONT-182 the build', () => {
  it('has no problem, and the files are merged', () => {
    const slugs14 = [
      'dancing-sword',
      'defender',
      'dragon-slayer',
      'giant-slayer',
      'holy-avenger',
      'luck-blade',
      'nine-lives-stealer',
      'sword-of-life-stealing',
      'sword-of-sharpness',
      'sword-of-wounding',
      'berserker-axe',
      'vicious-weapon',
      'adamantine-armor',
      'armor-of-resistance',
      'armor-of-vulnerability',
      'armor-of-invulnerability',
      'demon-armor',
      'plate-armor-of-etherealness',
    ];
    const slugs24 = [
      ...slugs14.filter((slug) => slug !== 'dragon-slayer' || true),
      'weapon-of-warning',
    ];
    for (const slug of slugs14) {
      expect(built['2014'].problems).toEqual([]);
      expect(entity('2014', slug), slug).toMatchObject({ category: 'gear' });
      expect(entity('2014', slug)?.meta?.manual, slug).toBeUndefined();
    }
    for (const slug of slugs24) {
      expect(built['2024'].problems).toEqual([]);
      expect(entity('2024', slug), slug).toMatchObject({ category: 'gear' });
      expect(entity('2024', slug)?.meta?.manual, slug).toBeUndefined();
    }
    // What has no number or no base to give stays manual.
    for (const ruleset of ['2014', '2024'] as const) {
      expect(entity(ruleset, 'mithral-armor')?.meta?.manual, ruleset).toBe(true);
      expect(entity(ruleset, 'weapon')?.meta?.manual, ruleset).toBe(true);
      expect(entity(ruleset, 'ammunition-1')?.meta?.manual, ruleset).toBe(true);
    }
  });

  it('names what each item may be, from the words of the SRD', () => {
    expect(base('2014', 'dancing-sword')).toEqual({
      category: 'weapon',
      of: sword14,
    });
    expect(base('2014', 'holy-avenger')?.of).toEqual(sword14);
    expect(base('2014', 'giant-slayer')?.of).toEqual([
      'battleaxe',
      'greataxe',
      'handaxe',
      ...sword14,
    ]);
    expect(base('2014', 'berserker-axe')?.of).toEqual(['battleaxe', 'greataxe', 'handaxe']);
    expect(base('2014', 'sword-of-sharpness')?.of).toEqual(['greatsword', 'longsword', 'scimitar']);
    expect(base('2014', 'vicious-weapon')).toEqual({ category: 'weapon' });
    expect(base('2014', 'adamantine-armor')).toEqual({
      category: 'armor',
      of: mediumHeavy,
    });
    expect(base('2014', 'armor-of-resistance')).toEqual({ category: 'armor' });
    expect(base('2014', 'armor-of-vulnerability')?.of).toEqual(['plateArmor']);
    expect(base('2014', 'plate-armor-of-etherealness')?.of).toEqual(['plateArmor']);
    expect(base('2024', 'berserker-axe')?.of).toEqual(['battleaxe', 'greataxe', 'halberd']);
    expect(base('2024', 'dancing-sword')?.of).toEqual(sword14);
    expect(base('2024', 'defender')).toEqual({
      category: 'weapon',
      kind: 'melee',
    });
    expect(base('2024', 'holy-avenger')).toEqual({ category: 'weapon' });
    expect(base('2024', 'luck-blade')?.of).toEqual([
      'glaive',
      'greatsword',
      'longsword',
      'rapier',
      'scimitar',
      'sickle',
      'shortsword',
    ]);
    expect(base('2024', 'sword-of-life-stealing')?.of).toEqual(six24);
    expect(base('2024', 'sword-of-wounding')?.of).toEqual(six24);
    expect(base('2024', 'sword-of-sharpness')?.of).toEqual([
      'glaive',
      'greatsword',
      'longsword',
      'scimitar',
    ]);
    expect(base('2024', 'armor-of-invulnerability')?.of).toEqual(['plateArmor']);
    expect(base('2024', 'armor-of-vulnerability')).toEqual({
      category: 'armor',
    });
    expect(base('2024', 'plate-armor-of-etherealness')?.of).toEqual([
      'halfPlateArmor',
      'plateArmor',
    ]);
    expect(base('2024', 'adamantine-armor')?.of).toEqual(mediumHeavy);
  });
});

describe('CONT-182 the weapons take the base picked, SRD 5.1: golden A', () => {
  // STR +1, DEX +0, proficiency +2; simple weapons and the warhammer, no martial weapon.
  it('gives each its bonus on a sword the cleric is not trained with', () => {
    expect(hit(carrying('2014', [['defender', true, 'longsword']]), 'defenderLongsword')).toEqual([
      0, 4, 4,
    ]);
    expect(
      hit(carrying('2014', [['holy-avenger', true, 'greatsword']]), 'holyAvengerGreatsword'),
    ).toEqual([0, 4, 4]);
    expect(
      hit(carrying('2014', [['nine-lives-stealer', true, 'rapier']]), 'nineLivesStealerRapier'),
    ).toEqual([0, 3, 3]);
    expect(
      hit(carrying('2014', [['dragon-slayer', false, 'scimitar']]), 'dragonSlayerScimitar'),
    ).toEqual([0, 2, 2]);
    expect(
      hit(carrying('2014', [['luck-blade', true, 'shortsword']]), 'luckBladeShortsword'),
    ).toEqual([0, 2, 2]);
    // No bonus of its own: STR +1 only.
    expect(
      hit(carrying('2014', [['dancing-sword', true, 'longsword']]), 'dancingSwordLongsword'),
    ).toEqual([0, 1, 1]);
    expect(
      hit(carrying('2014', [['sword-of-wounding', true, 'rapier']]), 'swordOfWoundingRapier'),
    ).toEqual([0, 1, 1]);
  });

  it('lets the Giant Slayer be an axe or a sword, and a Berserker Axe an axe', () => {
    // The handaxe is simple (trained): 2 + 1 + 1, damage 1 + 1.
    expect(
      hit(carrying('2014', [['giant-slayer', false, 'handaxe']]), 'giantSlayerHandaxe'),
    ).toEqual([1, 4, 2]);
    expect(
      hit(carrying('2014', [['giant-slayer', false, 'longsword']]), 'giantSlayerLongsword'),
    ).toEqual([0, 2, 2]);
    expect(needed(carrying('2014', [['giant-slayer', false, 'mace']]))).toHaveLength(1);
    expect(
      hit(carrying('2014', [['berserker-axe', true, 'greataxe']]), 'berserkerAxeGreataxe'),
    ).toEqual([0, 2, 2]);
    expect(needed(carrying('2014', [['berserker-axe', true, 'longsword']]))).toHaveLength(1);
  });

  it('lets the Sword of Sharpness be a slashing sword only, and the Vicious Weapon any weapon', () => {
    expect(needed(carrying('2014', [['sword-of-sharpness', true, 'longsword']]))).toEqual([]);
    expect(needed(carrying('2014', [['sword-of-sharpness', true, 'rapier']]))).toHaveLength(1);
    // The dagger is simple and finesse: 2 + 1, damage 1.
    expect(
      hit(carrying('2014', [['vicious-weapon', false, 'dagger']]), 'viciousWeaponDagger'),
    ).toEqual([1, 3, 1]);
    expect(needed(carrying('2014', [['vicious-weapon', false, 'chain-shirt']]))).toHaveLength(1);
  });
});

describe('CONT-182 the weapons take the base picked, SRD 5.2.1: golden B', () => {
  // STR +3, DEX +1, proficiency +2; simple and martial weapons.
  it('gives the bonus of each', () => {
    expect(hit(carrying('2024', [['defender', true, 'greatsword']]), 'defenderGreatsword')).toEqual(
      [1, 8, 6],
    );
    expect(
      hit(carrying('2024', [['holy-avenger', true, 'shortbow']]), 'holyAvengerShortbow'),
    ).toEqual([1, 6, 4]);
    expect(hit(carrying('2024', [['luck-blade', true, 'sickle']]), 'luckBladeSickle')).toEqual([
      1, 6, 4,
    ]);
    expect(
      hit(carrying('2024', [['berserker-axe', true, 'halberd']]), 'berserkerAxeHalberd'),
    ).toEqual([1, 6, 4]);
    expect(
      hit(carrying('2024', [['nine-lives-stealer', true, 'dagger']]), 'nineLivesStealerDagger'),
    ).toEqual([1, 7, 5]);
    expect(
      hit(carrying('2024', [['dragon-slayer', false, 'longsword']]), 'dragonSlayerLongsword'),
    ).toEqual([1, 6, 4]);
    expect(hit(carrying('2024', [['giant-slayer', false, 'maul']]), 'giantSlayerMaul')).toEqual([
      1, 6, 4,
    ]);
    // No bonus: proficiency + STR, damage STR.
    expect(
      hit(
        carrying('2024', [['weapon-of-warning', true, 'shortsword']]),
        'weaponOfWarningShortsword',
      ),
    ).toEqual([1, 5, 3]);
    expect(
      hit(carrying('2024', [['sword-of-wounding', false, 'glaive']]), 'swordOfWoundingGlaive'),
    ).toEqual([1, 5, 3]);
  });

  it('refuses a base the words of the SRD do not list', () => {
    // Defender: a melee weapon; Berserker Axe: three axes; Luck Blade and the Swords: their lists.
    expect(needed(carrying('2024', [['defender', true, 'longbow']]))).toHaveLength(1);
    expect(needed(carrying('2024', [['defender', true, 'dagger']]))).toEqual([]);
    expect(needed(carrying('2024', [['berserker-axe', true, 'handaxe']]))).toHaveLength(1);
    expect(needed(carrying('2024', [['luck-blade', true, 'dagger']]))).toHaveLength(1);
    expect(needed(carrying('2024', [['dancing-sword', true, 'glaive']]))).toHaveLength(1);
    expect(needed(carrying('2024', [['sword-of-sharpness', true, 'rapier']]))).toHaveLength(1);
    expect(needed(carrying('2024', [['sword-of-life-stealing', true, 'sickle']]))).toHaveLength(1);
    expect(needed(carrying('2024', [['dancing-sword', true]]))).toEqual([
      { item: 'srd-2024:item/dancing-sword', reason: 'unpicked' },
    ]);
  });
});

describe('CONT-182 the armors take the base picked', () => {
  it('gives Demon Armor +1 on any armor in SRD 5.2.1: golden B', () => {
    // Leather 11 + DEX 1 + Defense 1 + 1; plate 18 + Defense 1 + 1.
    expect(carrying('2024', [['demon-armor', true, 'leather-armor']]).values['ac.total']).toBe(14);
    expect(carrying('2024', [['demon-armor', true, 'plate-armor']]).values['ac.total']).toBe(20);
  });

  it('gives Demon Armor +1 on plate in SRD 5.1: golden A', () => {
    // Plate 18, no DEX, + 1.
    expect(carrying('2014', [['demon-armor', true, 'plate-armor']]).values['ac.total']).toBe(19);
    expect(needed(carrying('2014', [['demon-armor', true, 'chain-mail']]))).toHaveLength(1);
  });

  it('keeps the base armor class where the item has no bonus', () => {
    // Half plate 15 + DEX 1 (cap 2) + Defense 1; breastplate 14 + 1 + 1.
    expect(
      carrying('2024', [['plate-armor-of-etherealness', true, 'half-plate-armor']]).values[
        'ac.total'
      ],
    ).toBe(17);
    expect(carrying('2024', [['adamantine-armor', false, 'breastplate']]).values['ac.total']).toBe(
      16,
    );
    expect(
      carrying('2014', [['adamantine-armor', false, 'half-plate-armor']]).values['ac.total'],
    ).toBe(15);
    expect(
      carrying('2024', [['armor-of-resistance', true, 'leather-armor']]).values['ac.total'],
    ).toBe(13);
  });

  it('refuses a base the words of the SRD do not list', () => {
    expect(
      needed(carrying('2024', [['plate-armor-of-etherealness', true, 'chain-mail']])),
    ).toHaveLength(1);
    expect(needed(carrying('2024', [['adamantine-armor', false, 'hide-armor']]))).toHaveLength(1);
    expect(needed(carrying('2024', [['adamantine-armor', false, 'leather-armor']]))).toHaveLength(
      1,
    );
    expect(needed(carrying('2014', [['armor-of-vulnerability', true, 'chain-mail']]))).toHaveLength(
      1,
    );
    expect(needed(carrying('2014', [['armor-of-vulnerability', true, 'plate-armor']]))).toEqual([]);
    expect(needed(carrying('2024', [['armor-of-resistance', true, 'shield']]))).toHaveLength(1);
  });

  it("gives SRD 5.2.1's Armor of Invulnerability its three resistances", () => {
    const worn = carrying('2024', [['armor-of-invulnerability', true, 'plate-armor']]);
    for (const type of ['bludgeoning', 'piercing', 'slashing']) {
      expect(worn.values[`defenses.resist.${type}`], type).toBe(1);
    }
    expect(worn.values['defenses.resist.fire'] ?? 0).toBe(0);
    const loose = carrying('2024', [['armor-of-invulnerability', false, 'plate-armor']]);
    expect(loose.values['defenses.resist.slashing'] ?? 0).toBe(0);
  });
});
