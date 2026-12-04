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
import { mergeMechanics } from '../src/build/merge.ts';
import { importedEntity, importedIndex } from './real.ts';

// CONT-39: the magic items with effects, on the real built entities (import plus the hand-written
// mechanics). Expected numbers are worked out by hand from the SRD text and SPEC §6.7, never from a
// run. Golden A (2014 hill dwarf cleric 1): STR 13 (+1), DEX 10 (+0), CON 16, INT 8, WIS 16, CHA 12,
// proficiency +2, simple weapons and the dwarf's warhammer, chain mail and a shield (AC 18).
// Golden B (2024 fighter 1): STR 17 (+3), DEX 13 (+1), CON 15, INT 8, proficiency +2, simple and
// martial weapons, chain mail (16) and the Defense style (+1 in armor): AC 17.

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

/** One row of the inventory: the item, whether it is attuned. */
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

describe('CONT-39 the build', () => {
  it('has no problem, and the files are merged', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      expect(built[ruleset].problems, ruleset).toEqual([]);
    }
    expect(entity('2014', 'cloak-of-protection')?.meta?.manual).toBeUndefined();
    expect(entity('2014', 'bag-of-holding')?.meta?.manual).toBe(true);
    expect(entity('2024', 'belt-of-giant-strength')?.meta?.manual).toBe(true);
  });

  it('places an imported gear item by its file, and no other category', () => {
    const sword = importedEntity('2014', 'srd-2014:item/sun-blade');
    expect(sword.type === 'item' && sword.category).toBe('gear');
    const one = (id: string, category: string) =>
      mergeMechanics([importedEntity('2014', id)], [{ path: 'x', id, value: { category } }]);
    // The gear item takes the category, and then the schema asks of it the block that goes with it.
    const placed = one('srd-2014:item/sun-blade', 'weapon');
    expect(placed.problems.map((p) => p.message).join()).toContain('needs its `weapon` block');
    // The longsword is a weapon already: another category is a conflict, not a placement.
    const conflict = one('srd-2014:item/longsword', 'armor');
    expect(conflict.problems.map((p) => p.message).join()).toContain('category');
    expect(entity('2014', 'sun-blade')).toMatchObject({ category: 'weapon', key: 'sunBlade' });
  });
});

describe('CONT-39 the weapon kinds a choice offers', () => {
  it('offers no magic weapon to a mastery: the 2024 fighter keeps its 38 weapons', () => {
    const part = 'srd-2024:feature/fighter-weapon-mastery#kinds';
    const { [part]: _made, ...choices } = goldenB.choices;
    const opened = openFifthEditionCharacter({ ...goldenB, choices });
    if (!opened.ok) throw new Error(opened.message);
    const result = compute(opened.value, indexes['2024'] as never, fifthEditionModule);
    const options = result.pendingChoices.find((choice) => choice.part === part)?.options ?? [];
    expect(options).toHaveLength(38);
    expect(options).not.toContain('sunBlade');
    expect(options).not.toContain('daggerOfVenom');
    expect(options).toContain('dagger');
  });
});

describe('CONT-39 ability scores (ENG-12)', () => {
  const BELTS = { hill: 21, stone: 23, frost: 23, fire: 25, cloud: 27, storm: 29 } as const;

  it('puts the belts of giant strength above 20 and raises the maximum with them', () => {
    for (const [giant, score] of Object.entries(BELTS)) {
      const slug = `belt-of-giant-strength-${giant}`;
      const worn = carrying('2014', [[slug, true]]);
      expect(worn.values['abilities.str.score'], giant).toBe(score);
      expect(worn.values['abilities.str.max'], giant).toBe(score);
      // Not attuned, the belt gives nothing: STR 13, the maximum 20.
      const loose = carrying('2014', [[slug]]);
      expect(loose.values['abilities.str.score'], giant).toBe(13);
      expect(loose.values['abilities.str.max'], giant).toBe(20);
    }
  });

  it('never lowers a score the item does not beat', () => {
    // "No effect if your Strength is already equal to or greater": the item takes the larger.
    const gauntlets = carrying('2014', [['gauntlets-of-ogre-power', true]], { str: 20 });
    expect(gauntlets.values['abilities.str.score']).toBe(20);
    // A score at the old maximum of 20 still goes up with the hill belt.
    const hill = carrying('2014', [['belt-of-giant-strength-hill', true]], { str: 20 });
    expect(hill.values['abilities.str.score']).toBe(21);
  });

  it.each([
    ['gauntlets-of-ogre-power', 'str', 19, 13],
    ['headband-of-intellect', 'int', 19, 8],
    ['amulet-of-health', 'con', 19, 16],
  ])('%s sets %s to %i for both editions when attuned', (slug, stat, score, before) => {
    expect(carrying('2014', [[slug, true]]).values[`abilities.${stat}.score`]).toBe(score);
    expect(carrying('2014', [[slug]]).values[`abilities.${stat}.score`]).toBe(before);
    // Golden B: STR 17, INT 8, CON 15.
    const was2024: Record<string, number> = { str: 17, int: 8, con: 15 };
    expect(carrying('2024', [[slug, true]]).values[`abilities.${stat}.score`]).toBe(score);
    expect(carrying('2024', [[slug]]).values[`abilities.${stat}.score`]).toBe(was2024[stat]);
  });

  it('adds 2 for the ioun stones of an ability, to the maximum of 20', () => {
    const stones = {
      agility: ['dex', 12],
      fortitude: ['con', 18],
      insight: ['wis', 18],
      intellect: ['int', 10],
      leadership: ['cha', 14],
      strength: ['str', 15],
    } as const;
    for (const [name, [stat, score]] of Object.entries(stones)) {
      const worn = carrying('2014', [[`ioun-stone-of-${name}`, true]]);
      expect(worn.values[`abilities.${stat}.score`], name).toBe(score);
    }
    // CON 16 + 2 = 18 at most 20: a base of 19 stops at 20.
    expect(
      carrying('2014', [['ioun-stone-of-fortitude', true]], { con: 19 }).values[
        'abilities.con.score'
      ],
    ).toBe(20);
  });

  it('gives the belt of dwarvenkind +2 CON, poison resistance and Dwarvish', () => {
    const belt2014 = carrying('2014', [['belt-of-dwarvenkind', true]]);
    expect(belt2014.values['abilities.con.score']).toBe(18);
    expect(belt2014.values['defenses.resist.poison']).toBe(1);
    expect(
      belt2014.proficiencies.some((p) => p.category === 'language' && p.key === 'dwarvish'),
    ).toBe(true);
    const belt2024 = carrying('2024', [['belt-of-dwarvenkind', true]]);
    expect(belt2024.values['abilities.con.score']).toBe(17);
    expect(belt2024.values['defenses.resist.poison']).toBe(1);
    expect(carrying('2024', []).values['defenses.resist.poison'] ?? 0).toBe(0);
  });
});

describe('CONT-39 armor class and saves', () => {
  it('gives the cloak and the ring of protection +1 to AC and every save', () => {
    for (const slug of ['cloak-of-protection', 'ring-of-protection']) {
      const b = carrying('2024', [['chain-mail'], [slug, true]]);
      expect(b.values['ac.total'], slug).toBe(18);
      expect(b.values['saves.all.bonus'], slug).toBe(1);
      // Strength save: STR +3, proficiency +2, the ring's +1.
      expect(b.values['abilities.str.save'], slug).toBe(6);
      const a = carrying('2014', [['chain-mail'], ['shield'], [slug, true]]);
      expect(a.values['ac.total'], slug).toBe(19);
      expect(carrying('2014', [['chain-mail'], ['shield'], [slug]]).values['ac.total']).toBe(18);
    }
  });

  it('gives the bracers of defense +2 only with no armor and no shield', () => {
    // Golden B unarmored: 10 + DEX +1 = 11.
    expect(carrying('2024', [['bracers-of-defense', true]]).values['ac.total']).toBe(13);
    expect(
      carrying('2024', [['chain-mail'], ['bracers-of-defense', true]]).values['ac.total'],
    ).toBe(17);
    // Golden A unarmored: 10 + DEX +0 = 10, and a shield alone ends the bonus: 10 + 2.
    expect(carrying('2014', [['bracers-of-defense', true]]).values['ac.total']).toBe(12);
    expect(carrying('2014', [['shield'], ['bracers-of-defense', true]]).values['ac.total']).toBe(
      12,
    );
  });

  it('gives the ioun stone of protection +1 AC', () => {
    expect(
      carrying('2014', [['chain-mail'], ['ioun-stone-of-protection', true]]).values['ac.total'],
    ).toBe(17);
  });

  it('gives the staff of power +2 AC, saves and spell attacks', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      const staff = carrying(ruleset, [['chain-mail'], ['staff-of-power', true]]);
      expect(staff.values['saves.all.bonus'], ruleset).toBe(2);
      expect(staff.values['spell.attack.bonus'], ruleset).toBe(2);
    }
    expect(carrying('2024', [['chain-mail'], ['staff-of-power', true]]).values['ac.total']).toBe(
      19,
    );
    expect(carrying('2024', [['chain-mail'], ['staff-of-power']]).values['ac.total']).toBe(17);
  });
});

describe('CONT-39 defenses', () => {
  it.each(['2014', '2024'] as const)('resistances and immunities, %s', (ruleset) => {
    expect(carrying(ruleset, [['brooch-of-shielding', true]]).values['defenses.resist.force']).toBe(
      1,
    );
    expect(
      carrying(ruleset, [['boots-of-the-winterlands', true]]).values['defenses.resist.cold'],
    ).toBe(1);
    const periapt = carrying(ruleset, [['periapt-of-proof-against-poison', true]]);
    expect(periapt.values['defenses.immune.poison']).toBe(1);
    expect(periapt.values['defenses.conditionImmune.poisoned']).toBe(1);
    // Not attuned, the 2024 periapt (which needs it) gives nothing.
    if (ruleset === '2024') {
      const loose = carrying(ruleset, [['periapt-of-proof-against-poison']]);
      expect(loose.values['defenses.immune.poison'] ?? 0).toBe(0);
    }
  });
});

describe('CONT-39 weapons and armor with a block', () => {
  const hit = (c: Computed<FifthEditionEntity>, key: string) => [
    c.values[`attacks.${key}.prof`],
    c.values[`attacks.${key}.hit`],
    c.values[`attacks.${key}.damage`],
  ];

  it('adds the magic bonus of each weapon, golden B (STR +3, proficiency +2)', () => {
    const cases: [string, string, number][] = [
      ['dagger-of-venom', 'daggerOfVenom', 1],
      ['mace-of-smiting', 'maceOfSmiting', 1],
      ['scimitar-of-speed', 'scimitarOfSpeed', 2],
      ['sun-blade', 'sunBlade', 2],
      ['staff-of-striking', 'staffOfStriking', 3],
      ['staff-of-power', 'staffOfPower', 2],
      ['dwarven-thrower', 'dwarvenThrower', 3],
    ];
    for (const [slug, key, bonus] of cases) {
      expect(hit(carrying('2024', [[slug, true]]), key), slug).toEqual([1, 5 + bonus, 3 + bonus]);
    }
  });

  it('gives nothing of the magic to a weapon that needs attunement and is not attuned', () => {
    expect(hit(carrying('2024', [['scimitar-of-speed']]), 'scimitarOfSpeed')).toEqual([1, 5, 3]);
    // The dagger of venom needs none.
    expect(hit(carrying('2024', [['dagger-of-venom']]), 'daggerOfVenom')).toEqual([1, 6, 4]);
  });

  it('keeps the proficiency of the weapon it is, golden A (STR +1, proficiency +2)', () => {
    // The dwarf is trained with the warhammer, not the longsword.
    expect(hit(carrying('2014', [['dwarven-thrower', true]]), 'dwarvenThrower')).toEqual([1, 6, 4]);
    expect(hit(carrying('2014', [['sun-blade', true]]), 'sunBlade')).toEqual([0, 3, 3]);
  });

  it('makes the sun blade radiant and finesse, and the thrower thrown', () => {
    expect(entity('2024', 'sun-blade')).toMatchObject({
      weapon: { damage: { type: 'radiant' }, properties: ['versatile', 'finesse'] },
    });
    expect(entity('2014', 'dwarven-thrower')).toMatchObject({
      weapon: { throwRange: { normal: 20, long: 60 } },
    });
  });

  it('fixes the hammer of thunderbolts: SRD 5.1 words its attunement in a later line', () => {
    const hammer = entity('2014', 'hammer-of-thunderbolts');
    expect(hammer).toMatchObject({ category: 'weapon', magic: { attunement: true, bonus: 1 } });
    // Cleric, not trained with the maul: STR +1, the hammer's +1, only when attuned.
    expect(
      hit(carrying('2014', [['hammer-of-thunderbolts', true]]), 'hammerOfThunderbolts'),
    ).toEqual([0, 2, 2]);
    expect(hit(carrying('2014', [['hammer-of-thunderbolts']]), 'hammerOfThunderbolts')).toEqual([
      0, 1, 1,
    ]);
  });

  it('adds the magic bonus of the armor it names', () => {
    // Golden B: studded leather 12 + DEX +1 + 1, and Defense +1.
    expect(carrying('2024', [['glamoured-studded-leather']]).values['ac.total']).toBe(15);
    // Golden A: studded leather 12 + DEX +0 + 1; plate 18 (dexCap 0) + 2.
    expect(carrying('2014', [['glamoured-studded-leather-armor']]).values['ac.total']).toBe(13);
    expect(carrying('2014', [['dwarven-plate']]).values['ac.total']).toBe(20);
    expect(carrying('2014', [['elven-chain']]).values['ac.total']).toBe(14);
  });

  it('makes the elven chain its own training', () => {
    expect(entity('2014', 'elven-chain')).toMatchObject({
      key: 'elvenChain',
      grants: [{ kind: 'proficiency', category: 'armor', fixed: ['elvenChain'] }],
    });
    // A wizard has no armor training: a chain shirt worn is untrained, the elven chain is not.
    const wizard = (slug: string) => {
      const opened = openFifthEditionCharacter({
        ...goldenA,
        systemData: {
          ...goldenA.systemData,
          classes: [{ id: 'srd-2014:class/wizard', level: 1, hp: ['max'] }],
          inventory: [
            {
              uid: '5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b00',
              itemId: `srd-2014:item/${slug}`,
              qty: 1,
              equipped: true,
              attuned: false,
            },
          ],
        },
      });
      if (!opened.ok) throw new Error(opened.message);
      return compute(opened.value, indexes['2014'] as never, fifthEditionModule);
    };
    expect(wizard('chain-shirt').values['armor.untrained']).toBe(1);
    expect(wizard('elven-chain').values['armor.untrained']).toBe(0);
  });

  it('gives the bracers of archery both bows and +2 to damage as a hint', () => {
    const worn = carrying('2014', [['bracers-of-archery', true]]);
    const keys = worn.proficiencies.filter((p) => p.category === 'weapon').map((p) => p.key);
    expect(keys).toContain('longbow');
    expect(keys).toContain('shortbow');
    // A hint to pick in the roll dialog, not a number added to every ranged attack.
    expect(worn.values['damage.weapon.ranged.bonus'] ?? 0).toBe(0);
  });
});
