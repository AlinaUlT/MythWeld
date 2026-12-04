import { type Computed, compute, loadContentIndex } from '@grimoire/engine';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import {
  expandedSpellsOf,
  FIFTH_EDITION_SYSTEM,
  type FifthEditionEntity,
  type fifthEditionCharacterSchema,
  fifthEditionEntitySchema,
  fifthEditionModule,
  openFifthEditionCharacter,
  openFifthEditionPack,
  ruledGrants,
  startingGoldOf,
} from '../src/index.ts';
import { opened } from './golden/checks.ts';
import { goldenA, goldenC2014, srd2014 } from './golden/index.ts';

// CONT-71: the starting equipment as choices, an expanded spell list, a subclass's table and a
// prerequisite that names a class. Every entity is made up (pack `character`, ids below). The
// numbers are counted by hand from the entities written here; golden A (SPEC §6.7) is a cleric of
// level 1, and nothing of it changes but what a test adds.

type CharacterInput = z.input<typeof fifthEditionCharacterSchema>;
type EntityInput = CharacterInput['localEntities'][number];

const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened(openFifthEditionPack(srd2014))]);

const [dagger, lute, flute] = ['dagger', 'lute', 'flute'].map((slug) => `character:item/${slug}`);

/** Slot `kit`: A is a dagger and 5 gp, B is a pick of an instrument, C is only gold. */
const KIT = {
  id: 'kit',
  options: [
    { id: 'a', items: [{ id: dagger, qty: 1 }], gold: { amount: 5, unit: 'gp' } },
    { id: 'b', any: [{ from: [lute, flute], qty: 1 }] },
    { id: 'c', gold: { amount: 50, unit: 'gp' } },
  ],
} as const;
/** A slot with one option: no choice. */
const PURSE = { id: 'purse', options: [{ id: 'a', gold: { amount: 15, unit: 'gp' } }] } as const;

const PART = 'character:background/packed#start';

function having(entity: Record<string, unknown>, choices: Record<string, string[]> = {}) {
  return {
    ...goldenA,
    choices: { ...goldenA.choices, ...choices },
    localEntities: [entity as EntityInput],
    systemData: {
      ...goldenA.systemData,
      background: { id: entity.id as string },
    },
  } as CharacterInput;
}

const packed = (slots: readonly unknown[]) => ({
  id: 'character:background/packed',
  type: 'background',
  ruleset: 'any',
  name: { en: 'Packed' },
  source: { pack: 'character' },
  grants: [{ id: 'start', kind: 'startingEquipment', slots }],
});

function computed(character: CharacterInput): Computed<FifthEditionEntity> {
  const result = compute(
    opened(openFifthEditionCharacter(character)),
    index.index,
    fifthEditionModule,
  );
  for (const [path, steps] of Object.entries(result.breakdown)) {
    expect(
      steps.reduce((total, step) => total + step.change, 0),
      path,
    ).toBe(result.values[path]);
  }
  return result;
}

// An `item` grant's items are looked up, not had (ENG-49): no pack here has these, so each one the
// answers name is a `missing` warning, which is how a test sees which are named.
const itemsHad = (result: Computed<FifthEditionEntity>) =>
  result.warnings.flatMap((warning) => (warning.code === 'missing' ? [warning.id] : []));
const pendingOf = (result: Computed<FifthEditionEntity>, part: string) =>
  result.pendingChoices.filter((pending) => pending.part === part);
const rules = (result: Computed<FifthEditionEntity>) =>
  result.warnings.flatMap((warning) =>
    warning.code === 'characterRule' ? [{ rule: warning.rule, data: warning.data }] : [],
  );

describe('CONT-71 the schema', () => {
  it('takes a slot of options, each with items, a pick, gold or all of them', () => {
    expect(fifthEditionEntitySchema.safeParse(packed([KIT, PURSE])).success).toBe(true);
  });

  it('refuses a grant with no slot, a slot with no option and an option that gives nothing', () => {
    for (const slots of [
      [],
      [{ id: 'kit', options: [] }],
      [{ id: 'kit', options: [{ id: 'a' }] }],
    ]) {
      expect(fifthEditionEntitySchema.safeParse(packed(slots)).success, JSON.stringify(slots)).toBe(
        false,
      );
    }
  });

  it('refuses a slot id twice, an option id twice, a quantity of 0 and an unknown coin', () => {
    const bad = [
      [KIT, KIT],
      [{ id: 'kit', options: [KIT.options[0], KIT.options[0]] }],
      [{ id: 'kit', options: [{ id: 'a', items: [{ id: dagger, qty: 0 }] }] }],
      [{ id: 'kit', options: [{ id: 'a', gold: { amount: 1, unit: 'gold' } }] }],
    ];
    for (const slots of bad) {
      expect(fifthEditionEntitySchema.safeParse(packed(slots)).success, JSON.stringify(slots)).toBe(
        false,
      );
    }
  });

  it('takes `levels` on a subclass and `class` on a level prerequisite', () => {
    const subclass = {
      id: 'character:subclass/lore',
      type: 'subclass',
      ruleset: 'any',
      name: { en: 'Lore' },
      source: { pack: 'character' },
      key: 'lore',
      classKey: 'bard',
      levels: [{ level: 3, table: { secrets: 0 } }],
      prerequisites: [{ kind: 'level', min: 5, class: 'warlock' }],
    };
    expect(fifthEditionEntitySchema.safeParse(subclass).success).toBe(true);
    expect(
      fifthEditionEntitySchema.safeParse({
        ...subclass,
        prerequisites: [{ kind: 'level', min: 5, class: 'Warlock!' }],
      }).success,
    ).toBe(false);
  });
});

describe('CONT-71 starting equipment answers', () => {
  it('asks for the option of a slot with several, and none of a slot with one', () => {
    const result = computed(having(packed([KIT, PURSE])));
    expect(pendingOf(result, `${PART}-kit`)).toHaveLength(1);
    expect(pendingOf(result, `${PART}-kit`)[0]?.options).toEqual(['a', 'b', 'c']);
    expect(pendingOf(result, `${PART}-purse`)).toEqual([]);
    expect(itemsHad(result)).toEqual([]);
  });

  it('gives the items of the option stored, and asks nothing more for option A', () => {
    const result = computed(having(packed([KIT]), { [`${PART}-kit`]: ['a'] }));
    expect(itemsHad(result)).toEqual([dagger]);
    expect(pendingOf(result, `${PART}-kit`)).toEqual([]);
    expect(rules(result)).toEqual([]);
  });

  it('asks for the pick of option B, then gives the item picked', () => {
    const asked = computed(having(packed([KIT]), { [`${PART}-kit`]: ['b'] }));
    expect(pendingOf(asked, `${PART}-kit`)[0]?.options).toEqual([lute, flute]);
    expect(itemsHad(asked)).toEqual([]);
    const picked = computed(having(packed([KIT]), { [`${PART}-kit`]: ['b', flute as string] }));
    expect(pendingOf(picked, `${PART}-kit`)).toEqual([]);
    expect(itemsHad(picked)).toEqual([flute]);
  });

  it('gives no item for the gold option, and the gold is read apart', () => {
    const character = having(packed([KIT, PURSE]), { [`${PART}-kit`]: ['c'] });
    const result = computed(character);
    expect(itemsHad(result)).toEqual([]);
    expect(pendingOf(result, `${PART}-kit`)).toEqual([]);
    const choices = opened(openFifthEditionCharacter(character)).choices;
    expect(startingGoldOf({ choices }, result.grants)).toEqual({ gp: 65 });
    const withA = { ...choices, [`${PART}-kit`]: ['a'] };
    expect(startingGoldOf({ choices: withA }, result.grants)).toEqual({ gp: 20 });
    expect(startingGoldOf({ choices: {} }, result.grants)).toEqual({ gp: 15 });
  });

  it('adds up the items of two slots that name one item', () => {
    const second = { id: 'extra', options: [{ id: 'a', items: [{ id: dagger, qty: 2 }] }] };
    const result = computed(having(packed([KIT, second]), { [`${PART}-kit`]: ['a'] }));
    const given = result.grants.find(({ grant }) => grant.kind === 'item');
    expect(given?.grant).toMatchObject({ id: 'start-chosen', fixed: [{ id: dagger, qty: 3 }] });
  });

  it('warns of an option the slot does not have, and of a pick it does not offer', () => {
    const noOption = computed(having(packed([KIT]), { [`${PART}-kit`]: ['z'] }));
    expect(rules(noOption)).toEqual([
      { rule: 'startingOptionNotOffered', data: { part: `${PART}-kit`, item: 'z' } },
    ]);
    expect(itemsHad(noOption)).toEqual([]);
    const rope = 'character:item/rope';
    const notOffered = computed(having(packed([KIT]), { [`${PART}-kit`]: ['b', rope] }));
    expect(rules(notOffered)).toEqual([
      { rule: 'startingPickNotOffered', data: { part: `${PART}-kit`, item: rope } },
    ]);
    expect(itemsHad(notOffered)).toEqual([rope]);
  });

  it('is a starting grant: a class taken after the first gives none', () => {
    const klass = (id: string) =>
      fifthEditionEntitySchema.parse({
        id,
        type: 'class',
        ruleset: 'any',
        name: { en: 'Made up' },
        source: { pack: 'character' },
        key: 'madeUp',
        hitDie: 8,
        saves: ['str'],
        subclassLevel: 3,
        grants: [{ id: 'start', kind: 'startingEquipment', slots: [KIT] }],
      });
    const character = opened(openFifthEditionCharacter(goldenC2014));
    const [first, second] = character.systemData.classes.map(({ id }) => id);
    expect(ruledGrants(character, klass(first as string)).map((g) => g.id)).toEqual(['start']);
    expect(ruledGrants(character, klass(second as string))).toEqual([]);
  });
});

describe('CONT-71 an expanded spell list', () => {
  const feat = (grants: unknown[]) =>
    ({
      id: 'character:feat/patron',
      type: 'feat',
      ruleset: 'any',
      name: { en: 'Patron' },
      source: { pack: 'character' },
      grants,
    }) as EntityInput;

  it('lists the spells and the level that adds them, and gives none', () => {
    const grants = [
      { id: 'list-1', kind: 'expandedSpells', atLevel: 1, fixed: ['character:spell/a'] },
      {
        id: 'list-3',
        kind: 'expandedSpells',
        atLevel: 3,
        fixed: ['character:spell/b', 'character:spell/a'],
      },
      { id: 'list-any', kind: 'expandedSpells', fixed: ['character:spell/c'] },
    ];
    const character = {
      ...goldenA,
      localEntities: [feat(grants)],
      systemData: { ...goldenA.systemData, feats: [{ id: 'character:feat/patron' }] },
    } as CharacterInput;
    // Golden A is level 1: the grant at level 3 is not reached yet.
    const result = computed(character);
    expect(expandedSpellsOf(result.grants)).toEqual([
      { spell: 'character:spell/a', source: 'character:feat/patron', level: 1 },
      { spell: 'character:spell/c', source: 'character:feat/patron', level: 1 },
    ]);
    // Golden C is wizard 3 and paladin 3: level 6, so the level 3 grant adds its other spell.
    const later = computed({
      ...goldenC2014,
      localEntities: [feat(grants)],
      systemData: { ...goldenC2014.systemData, feats: [{ id: 'character:feat/patron' }] },
    } as CharacterInput);
    expect(expandedSpellsOf(later.grants).map(({ spell }) => spell)).toEqual([
      'character:spell/a',
      'character:spell/b',
      'character:spell/c',
    ]);
    // None is looked up: gathering warns of no missing spell.
    expect(result.warnings.filter((warning) => warning.code === 'missing')).toEqual([]);
  });
});

describe('CONT-71 a subclass table and a prerequisite of a class level', () => {
  const lore = (levels: unknown[]) =>
    ({
      id: 'character:subclass/lore',
      type: 'subclass',
      ruleset: 'any',
      name: { en: 'Lore' },
      source: { pack: 'character' },
      key: 'lore',
      classKey: 'cleric',
      levels,
    }) as EntityInput;

  function withSubclass(levels: unknown[]): CharacterInput {
    const [first] = goldenA.systemData.classes;
    return {
      ...goldenA,
      localEntities: [lore(levels)],
      systemData: {
        ...goldenA.systemData,
        classes: [{ ...first, subclass: 'character:subclass/lore' }],
      },
    } as CharacterInput;
  }

  it('reads the number of the subclass at the class level as `classes.<key>.subclass.table.<column>`', () => {
    const result = computed(
      withSubclass([
        { level: 1, table: { aura: 10, note: 'text' } },
        { level: 2, table: { aura: 30 } },
      ]),
    );
    expect(result.values['classes.cleric.subclass.table.aura']).toBe(10);
    expect(result.breakdown['classes.cleric.subclass.table.aura']).toMatchObject([
      { kind: 'entity', source: 'character:subclass/lore', value: 10, change: 10 },
    ]);
    // A text is no number: it has no path.
    expect(result.values['classes.cleric.subclass.table.note']).toBeUndefined();
  });

  it('has no path for a level the subclass has no row for', () => {
    const result = computed(withSubclass([{ level: 3, table: { aura: 10 } }]));
    expect(result.values['classes.cleric.subclass.table.aura']).toBeUndefined();
  });

  const unmet = (min: number, key: string | undefined) => {
    const prerequisite = { kind: 'level', min, ...(key !== undefined && { class: key }) };
    const asking = {
      id: 'character:feat/asking',
      type: 'feat',
      ruleset: 'any',
      name: { en: 'Asking' },
      source: { pack: 'character' },
      prerequisites: [prerequisite],
    } as EntityInput;
    const result = computed({
      ...goldenA,
      localEntities: [asking],
      systemData: { ...goldenA.systemData, feats: [{ id: 'character:feat/asking' }] },
    } as CharacterInput);
    return result.warnings.filter((warning) => warning.code === 'unmetPrerequisite').length;
  };

  it('checks a `level` prerequisite with a class against that class’s level, not the character’s', () => {
    // Golden A is a cleric of level 1 (and a character of level 1).
    expect(unmet(1, 'cleric')).toBe(0);
    expect(unmet(2, 'cleric')).toBe(1);
    expect(unmet(1, 'warlock')).toBe(1);
    expect(unmet(1, undefined)).toBe(0);
    expect(unmet(2, undefined)).toBe(1);
  });
});

describe('CONT-71 a known spell counts for an `entity` prerequisite', () => {
  const asking = (id: string): CharacterInput =>
    ({
      ...goldenA,
      localEntities: [
        {
          id: 'character:feat/asking',
          type: 'feat',
          ruleset: 'any',
          name: { en: 'Asking' },
          source: { pack: 'character' },
          prerequisites: [{ kind: 'entity', id }],
        },
      ],
      systemData: {
        ...goldenA.systemData,
        feats: [{ id: 'character:feat/asking' }],
        spells: {
          'srd-2014:class/cleric': {
            known: ['srd-2014:spell/sacred-flame'],
            prepared: ['srd-2014:spell/bless'],
          },
        },
      },
    }) as CharacterInput;
  const unmet = (id: string) =>
    computed(asking(id)).warnings.filter((warning) => warning.code === 'unmetPrerequisite').length;

  it('is met by a spell the character knows or has prepared, and not by another', () => {
    for (const id of ['srd-2014:spell/sacred-flame', 'srd-2014:spell/bless']) {
      expect(unmet(id), id).toBe(0);
    }
    expect(unmet('srd-2014:spell/eldritch-blast')).toBe(1);
  });
});
