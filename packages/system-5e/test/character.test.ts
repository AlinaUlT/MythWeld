import { type CharacterCore, compute, loadContentIndex, type SystemModule } from '@grimoire/engine';
import { describe, expect, expectTypeOf, it } from 'vitest';
import type { z } from 'zod';
import {
  COINS,
  DEATH_SAVES,
  FIFTH_EDITION_CHARACTER_MIGRATIONS,
  FIFTH_EDITION_PACK_MIGRATIONS,
  FIFTH_EDITION_SCHEMA_VERSION,
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  type FifthEditionEntity,
  type FifthEditionPack,
  fifthEditionCharacterSchema,
  fifthEditionEntitySchema,
  fifthEditionPackSchema,
  HIT_DIE_SIZES,
  type HouseRules,
  openFifthEditionCharacter,
  openFifthEditionPack,
} from '../src/index.ts';

// Every entity, roll and value below is made up for this test (pack `hb-test`): no name, number or
// text of a real book, so no rules fact is asserted. The shape is SPEC §5.8's, changed as ENG-33
// §4 says.

const source = { pack: 'hb-test' };

const SATCHEL = '1c2d3e4f-5a6b-4c7d-8e9f-a0b1c2d3e4f5';
const FLOWER = '2d3e4f5a-6b7c-4d8e-9fa0-b1c2d3e4f5a6';
const LANTERN = '3e4f5a6b-7c8d-4e9f-a0b1-c2d3e4f5a6b7';

/** A roll a score method made, as ENG-26 records it. */
const roll = {
  id: '4f5a6b7c-8d9e-4fa0-b1c2-d3e4f5a6b7c8',
  rolledAt: '2026-10-01T09:00:00.000Z',
  by: { role: 'player', name: 'A. Player' },
  label: 'Scores',
  visibility: 'public',
  total: 13,
  breakdown: [
    {
      label: 'Three dice, best two',
      formula: '3d8kh2',
      value: 13,
      dice: [
        {
          at: 0,
          text: '3d8kh2',
          count: 3,
          faces: 8,
          keep: { which: 'highest', count: 2 },
          results: [7, 2, 6],
          kept: [true, false, true],
          total: 13,
        },
      ],
      own: false,
    },
  ],
};

/** A feat of the character's own. */
const luckyFind = {
  id: 'character:feat/lucky-find',
  type: 'feat',
  ruleset: 'any',
  name: { en: 'Lucky Find' },
  source: { pack: 'character' },
};

const systemData = {
  houseRules: {
    hitPointMethods: ['roll', 'avg'],
    abilityMax: 22,
    feats: 'ownAndOtherOptional',
    multiclass: true,
    encumbrance: 'simple',
    skillAbilitySwap: false,
    inspirationMax: 2,
  },
  abilities: { method: 'threeOfEight', rolls: [roll], bonusSource: 'both' },
  languageSource: 'background',
  advancement: { mode: 'xp', xp: 450 },
  species: { id: 'hb-test:species/lantern-folk', size: 'small' },
  background: { id: 'hb-test:background/lamplighter' },
  acCalc: 'hb-test:class/warden#ward',
  classes: [
    {
      id: 'hb-test:class/warden',
      subclass: 'hb-test:subclass/night-watch',
      level: 3,
      hp: ['max', 'avg', 7],
    },
    { id: 'hb-test:class/scholar', level: 1, hp: ['avg'] },
  ],
  feats: [
    { id: 'hb-test:feat/steady-hand', replaces: 'hb-test:class/warden#improvement' },
    { id: 'character:feat/lucky-find' },
  ],
  spells: {
    'hb-test:class/scholar': {
      known: ['hb-test:spell/spark', 'hb-test:spell/mend'],
      prepared: ['hb-test:spell/mend'],
    },
    'hb-test:subclass/night-watch': { prepared: ['hb-test:spell/lantern-light'] },
  },
  inventory: [
    { uid: SATCHEL, itemId: 'hb-test:item/satchel', qty: 1, equipped: true, attuned: false },
    {
      uid: FLOWER,
      custom: { name: 'Pressed flower', weight: 0.5 },
      qty: 1,
      equipped: false,
      attuned: false,
      container: SATCHEL,
      note: 'From home.',
    },
    {
      uid: LANTERN,
      itemId: 'hb-test:item/lantern',
      qty: 0,
      equipped: false,
      attuned: true,
      container: SATCHEL,
    },
  ],
  currency: { cp: 12, sp: 0, ep: 0, gp: 3, pp: 0 },
  state: {
    hp: { current: 10, temp: 2 },
    hitDiceSpent: { d8: 1, d6: 0 },
    slotsSpent: { '1': 1, '2': 0 },
    pactSlotsSpent: 0,
    deathSaves: { success: 1, failure: 2, stable: false },
    concentration: 'hb-test:spell/lantern-light',
    inspiration: 2,
    knockedOut: 'interrupted',
  },
};

/** Every field a fifth-edition character can have. */
const character = {
  id: '5b0c1d2e-3f4a-4b5c-8d6e-7f8091a2b3c4',
  schemaVersion: 3,
  rev: 2,
  createdAt: '2026-10-01T09:00:00.000Z',
  updatedAt: '2026-10-01T09:30:00.000Z',
  system: '5e',
  systemSchemaVersion: 44,
  ruleset: '2024',
  allowMixedRulesets: true,
  kind: 'pc',
  mode: 'guided',
  name: 'Tamsin',
  player: 'A. Player',
  packs: ['hb-test'],
  abilities: { base: { san: 12 } },
  choices: { 'hb-test:species/lantern-folk#lineage': ['hb-test:lineage/ember'] },
  state: { resources: {}, conditions: [], toggles: {} },
  overrides: [],
  localEntities: [luckyFind],
  notes: { backstory: 'Made up for the tests.' },
  sections: [
    {
      id: '9f0a1b2c-3d4e-4f5a-8b6c-7d8e9f0a1b2c',
      name: 'Familiars',
      entries: [
        { id: '0a1b2c3d-4e5f-4a6b-9c7d-8e9f0a1b2c3d', name: 'Toad', text: 'Speed 20, 1 hit point' },
      ],
    },
  ],
  systemData,
};

type Data = typeof systemData;

/** `character` with `change` applied to its `systemData`. */
function withData(change: Record<string, unknown>) {
  return { ...character, systemData: { ...systemData, ...change } };
}

/** The paths of every issue when `value` is parsed as a character, or `[]` when it passes. */
function issuePaths(value: unknown): string[] {
  const result = fifthEditionCharacterSchema.safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
}

/** The paths refused when `systemData` takes `change`. */
function refused(change: Record<string, unknown>): string[] {
  return issuePaths(withData(change));
}

const [warden, scholar] = systemData.classes;
const state = systemData.state;

/** `data` as a file of version 3 stores it: no `languageSource` (ENG-56). */
function version3<D extends { languageSource?: unknown }>(data: D) {
  const { languageSource: _, ...older } = data;
  return older;
}

/** `data` as a file of version 2 stores it: also death saves without `stable` (ENG-58). */
function version2<D extends { state: Data['state']; languageSource?: unknown }>(data: D) {
  const { stable: _, ...counts } = data.state.deathSaves;
  return { ...version3(data), state: { ...data.state, deathSaves: counts } };
}

describe('ENG-33 fifth-edition character', () => {
  it('parses a full character to an equal object', () => {
    expect(fifthEditionCharacterSchema.parse(character)).toEqual(character);
    expect(FIFTH_EDITION_SCHEMA_VERSION).toBe(44);
    expect(FIFTH_EDITION_CHARACTER_MIGRATIONS).toHaveLength(43);
    expect(FIFTH_EDITION_PACK_MIGRATIONS).toHaveLength(43);
    expect(HIT_DIE_SIZES).toEqual([6, 8, 10, 12]);
    expect(COINS).toEqual(['cp', 'sp', 'ep', 'gp', 'pp']);
    expect(DEATH_SAVES).toBe(3);
  });

  it('needs every field but the species, the background and the AC pin; lists may be empty', () => {
    for (const field of Object.keys(systemData)) {
      const { [field as keyof Data]: _left, ...without } = systemData;
      const optional = ['species', 'background', 'acCalc'];
      const expected = optional.includes(field) ? [] : [`systemData.${field}`];
      expect(issuePaths({ ...character, systemData: without }), field).toEqual(expected);
    }
    const bare = withData({
      abilities: { method: 'manual', bonusSource: 'species' },
      languageSource: 'species',
      advancement: { mode: 'milestone', xp: 0 },
      species: { id: 'hb-test:species/lantern-folk' },
      classes: [],
      feats: [],
      spells: {},
      inventory: [],
      state: { ...state, hitDiceSpent: {}, slotsSpent: {}, concentration: undefined },
    });
    expect(issuePaths(bare)).toEqual([]);
    expect(refused({ hitch: true })).toEqual(['systemData']);
  });

  it("keeps the house rules to their lists, and inspiration to the rules' maximum", () => {
    const rules = (change: Record<string, unknown>) =>
      refused({ houseRules: { ...systemData.houseRules, ...change } });
    expect(rules({ hitPointMethods: ['max'] })).toEqual([]);
    expect(rules({ hitPointMethods: [] })).toEqual(['systemData.houseRules.hitPointMethods']);
    expect(rules({ hitPointMethods: ['roll', 'roll'] })).toEqual([
      'systemData.houseRules.hitPointMethods',
    ]);
    expect(rules({ hitPointMethods: ['best'] })).toEqual([
      'systemData.houseRules.hitPointMethods.0',
    ]);
    for (const feats of ['none', 'own', 'all']) expect(rules({ feats })).toEqual([]);
    expect(rules({ feats: 'some' })).toEqual(['systemData.houseRules.feats']);
    expect(rules({ encumbrance: 'variant' })).toEqual([]);
    expect(rules({ encumbrance: 'heavy' })).toEqual(['systemData.houseRules.encumbrance']);
    expect(rules({ abilityMax: 0 })).toEqual(['systemData.houseRules.abilityMax']);
    // A maximum of 0 is refused, and puts the count of 2 above it too.
    expect(rules({ inspirationMax: 0 })).toEqual([
      'systemData.houseRules.inspirationMax',
      'systemData.state.inspiration',
    ]);
    expect(rules({ multiclass: 'yes' })).toEqual(['systemData.houseRules.multiclass']);
    expect(rules({ pointBuyBudget: 27 })).toEqual(['systemData.houseRules']);
    expect(refused({ state: { ...state, inspiration: 3 } })).toEqual([
      'systemData.state.inspiration',
    ]);
  });

  it("keeps the score method's key and rolls, the bonus source and the advancement", () => {
    const abilities = (change: Record<string, unknown>) =>
      refused({ abilities: { ...systemData.abilities, ...change } });
    for (const bonusSource of ['species', 'background']) {
      expect(abilities({ bonusSource })).toEqual([]);
    }
    expect(abilities({ bonusSource: 'race' })).toEqual(['systemData.abilities.bonusSource']);
    expect(abilities({ method: 'point buy' })).toEqual(['systemData.abilities.method']);
    expect(abilities({ rolls: [] })).toEqual(['systemData.abilities.rolls']);
    expect(abilities({ rolls: [{ ...roll, total: 12 }] })).toEqual([
      'systemData.abilities.rolls.0.total',
    ]);
    expect(refused({ advancement: { mode: 'milestone', xp: 450 } })).toEqual([]);
    expect(refused({ advancement: { mode: 'story', xp: 0 } })).toEqual([
      'systemData.advancement.mode',
    ]);
    expect(refused({ advancement: { mode: 'xp' } })).toEqual(['systemData.advancement.xp']);
    expect(refused({ advancement: { mode: 'xp', xp: -1 } })).toEqual(['systemData.advancement.xp']);
    expect(refused({ species: { id: 'hb-test:species/lantern-folk', lineage: 'x' } })).toEqual([
      'systemData.species',
    ]);
  });

  it('keeps classes to their levels, one hit points entry per level', () => {
    const classes = (...list: unknown[]) => refused({ classes: list });
    expect(classes(warden, warden)).toEqual(['systemData.classes.1.id']);
    expect(classes({ ...scholar, level: 0, hp: [] })).toEqual(['systemData.classes.0.level']);
    expect(classes({ ...scholar, level: 21, hp: Array(21).fill('avg') })).toEqual([
      'systemData.classes.0.level',
      'systemData.classes',
    ]);
    expect(classes({ ...warden, hp: ['max', 'avg'] })).toEqual(['systemData.classes.0.hp']);
    expect(classes({ ...scholar, hp: [12] })).toEqual([]);
    for (const entry of [0, 13, 2.5, 'roll']) {
      expect(classes({ ...scholar, hp: [entry] }), String(entry)).toEqual([
        'systemData.classes.0.hp.0',
      ]);
    }
    const twenty = { ...warden, level: 17, hp: Array(17).fill('avg') };
    expect(classes(twenty, { ...scholar, level: 3, hp: Array(3).fill('avg') })).toEqual([]);
    expect(classes(twenty, { ...scholar, level: 4, hp: Array(4).fill('avg') })).toEqual([
      'systemData.classes',
    ]);
  });

  it('keeps feats and spells once each', () => {
    const [steady, lucky] = systemData.feats;
    expect(refused({ feats: [steady, { id: steady?.id }] })).toEqual(['systemData.feats.1.id']);
    expect(refused({ feats: [steady, { ...lucky, replaces: steady?.replaces }] })).toEqual([
      'systemData.feats.1.replaces',
    ]);
    expect(refused({ feats: [{ ...steady, replaces: 'hb-test:class/warden' }] })).toEqual([
      'systemData.feats.0.replaces',
    ]);
    expect(refused({ feats: [{ ...lucky, via: 'bonus' }] })).toEqual(['systemData.feats.0']);

    const spells = (entry: unknown) => refused({ spells: { 'hb-test:class/scholar': entry } });
    expect(spells({ known: ['hb-test:spell/spark'] })).toEqual([]);
    const at = 'systemData.spells.hb-test:class/scholar';
    expect(spells({})).toEqual([at]);
    expect(spells({ known: [] })).toEqual([`${at}.known`]);
    expect(spells({ prepared: ['hb-test:spell/mend', 'hb-test:spell/mend'] })).toEqual([
      `${at}.prepared`,
    ]);
    expect(refused({ spells: { scholar: { known: ['hb-test:spell/spark'] } } })).toEqual([
      'systemData.spells.scholar',
    ]);
  });

  it("keeps the inventory's rows and containers whole", () => {
    const [satchel, flower, lantern] = systemData.inventory;
    const rows = (...list: unknown[]) => refused({ inventory: list });
    expect(rows({ ...satchel, custom: flower?.custom })).toEqual(['systemData.inventory.0']);
    expect(rows({ ...flower, custom: undefined, container: undefined })).toEqual([
      'systemData.inventory.0',
    ]);
    expect(rows(satchel, { ...lantern, uid: SATCHEL })).toEqual([
      'systemData.inventory.1.uid',
      'systemData.inventory.1.container',
    ]);
    expect(rows(satchel, { ...lantern, uid: 'lantern' })).toEqual(['systemData.inventory.1.uid']);
    expect(rows({ ...lantern, qty: -1, container: undefined })).toEqual([
      'systemData.inventory.0.qty',
    ]);
    expect(rows({ ...satchel, equipped: undefined })).toEqual(['systemData.inventory.0.equipped']);
    expect(rows({ ...flower, custom: { name: ' ' }, container: undefined })).toEqual([
      'systemData.inventory.0.custom.name',
    ]);
    expect(rows(satchel, flower, { ...lantern, container: FLOWER })).toEqual([]);
    expect(rows(flower)).toEqual(['systemData.inventory.0.container']);
    expect(rows({ ...satchel, container: SATCHEL })).toEqual(['systemData.inventory.0.container']);
    expect(rows({ ...satchel, container: FLOWER }, flower)).toEqual([
      'systemData.inventory.0.container',
      'systemData.inventory.1.container',
    ]);
    // The lantern leads into the loop of the other two, but is not part of it.
    expect(rows({ ...satchel, container: FLOWER }, flower, lantern)).toEqual([
      'systemData.inventory.0.container',
      'systemData.inventory.1.container',
    ]);
  });

  it('keeps money and the trackers to their bounds', () => {
    const { ep: _left, ...noElectrum } = systemData.currency;
    expect(refused({ currency: noElectrum })).toEqual(['systemData.currency.ep']);
    expect(refused({ currency: { ...systemData.currency, gc: 1 } })).toEqual([
      'systemData.currency',
    ]);
    expect(refused({ currency: { ...systemData.currency, gp: 1.5 } })).toEqual([
      'systemData.currency.gp',
    ]);
    const trackers = (change: Record<string, unknown>) =>
      refused({ state: { ...state, ...change } });
    expect(trackers({ hitDiceSpent: { d6: 1, d8: 1, d10: 1, d12: 1 } })).toEqual([]);
    expect(trackers({ hitDiceSpent: { d20: 1 } })).toEqual(['systemData.state.hitDiceSpent.d20']);
    expect(trackers({ hitDiceSpent: { d8: -1 } })).toEqual(['systemData.state.hitDiceSpent.d8']);
    expect(trackers({ slotsSpent: { '9': 1 } })).toEqual([]);
    for (const level of ['0', '10']) {
      expect(trackers({ slotsSpent: { [level]: 1 } }), level).toEqual([
        'systemData.state.slotsSpent',
      ]);
    }
    expect(trackers({ hp: { current: -1, temp: 0 } })).toEqual(['systemData.state.hp.current']);
    expect(trackers({ pactSlotsSpent: -1 })).toEqual(['systemData.state.pactSlotsSpent']);
    expect(trackers({ deathSaves: { success: 3, failure: 3, stable: false } })).toEqual([]);
    expect(trackers({ deathSaves: { success: 0, failure: 4, stable: false } })).toEqual([
      'systemData.state.deathSaves.failure',
    ]);
    expect(trackers({ concentration: 'lantern-light' })).toEqual([
      'systemData.state.concentration',
    ]);
    expect(trackers({ inspiration: -1 })).toEqual(['systemData.state.inspiration']);
    expect(trackers({ exhaustion: 1 })).toEqual(['systemData.state']);
  });

  it("is fifth edition's: its editions, its version, its entities", () => {
    expect(issuePaths({ ...character, ruleset: '2014' })).toEqual([]);
    expect(issuePaths({ ...character, ruleset: 'any' })).toEqual(['ruleset']);
    expect(issuePaths({ ...character, system: 'tales' })).toEqual(['system']);
    expect(issuePaths({ ...character, systemSchemaVersion: 1 })).toEqual(['systemSchemaVersion']);
    expect(issuePaths({ ...character, localEntities: [{ ...luckyFind, type: 'talent' }] })).toEqual(
      ['localEntities.0.type'],
    );
  });

  it('is read by the core: the species, background, classes and feats are gathered', () => {
    expectTypeOf<FifthEditionCharacter>().toExtend<CharacterCore<FifthEditionEntity>>();
    const entities = [
      {
        id: 'hb-test:ability/san',
        type: 'ability',
        key: 'san',
        ruleset: 'any',
        name: { en: 'Sanity' },
        abbr: { en: 'SAN' },
        order: 1,
        source,
      },
      {
        id: 'hb-test:species/lantern-folk',
        type: 'species',
        ruleset: '2024',
        name: { en: 'Lantern Folk' },
        size: ['small', 'medium'],
        speed: { walk: 30 },
        source,
        grants: [
          {
            id: 'lineage',
            kind: 'entity',
            choose: { count: 1, from: ['hb-test:lineage/ember', 'hb-test:lineage/frost'] },
          },
        ],
      },
      {
        id: 'hb-test:lineage/ember',
        type: 'lineage',
        ruleset: '2024',
        name: { en: 'Ember' },
        source,
      },
      {
        id: 'hb-test:lineage/frost',
        type: 'lineage',
        ruleset: '2024',
        name: { en: 'Frost' },
        source,
      },
      {
        id: 'hb-test:background/lamplighter',
        type: 'background',
        ruleset: '2024',
        name: { en: 'Lamplighter' },
        source,
      },
      ...['warden', 'scholar'].map((key) => ({
        id: `hb-test:class/${key}`,
        type: 'class',
        key,
        ruleset: '2024',
        name: { en: key },
        hitDie: 8,
        saves: ['san'],
        subclassLevel: 3,
        source,
      })),
      {
        id: 'hb-test:subclass/night-watch',
        type: 'subclass',
        key: 'nightWatch',
        classKey: 'warden',
        ruleset: '2024',
        name: { en: 'Night Watch' },
        source,
      },
      {
        id: 'hb-test:feat/steady-hand',
        type: 'feat',
        ruleset: '2024',
        name: { en: 'Steady Hand' },
        source,
      },
    ].map((entity) => fifthEditionEntitySchema.parse(entity));
    const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [
      { id: 'hb-test', version: '1.0.0', system: FIFTH_EDITION_SYSTEM, entities },
    ]);
    // Only gathering is under test: a module that reads `systemData`, with no values of its own.
    const system: SystemModule<FifthEditionCharacter, FifthEditionEntity> = {
      level: (one) => one.systemData.classes.reduce((sum, entry) => sum + entry.level, 0),
      entities: ({ systemData: data }) => [
        ...[data.species, data.background].flatMap((entry) => (entry ? [{ id: entry.id }] : [])),
        ...data.classes.flatMap((entry) => [
          { id: entry.id, level: entry.level },
          ...(entry.subclass === undefined ? [] : [{ id: entry.subclass, level: entry.level }]),
        ]),
        ...data.feats.map((feat) => ({ id: feat.id })),
      ],
      statDefaults: () => ({ defaultMax: 30, modFormula: '0', hasSave: false }),
      derive: () => ({}),
    };

    const computed = compute(fifthEditionCharacterSchema.parse(character), index, system);
    expect(computed.entities.map((had) => [had.entity.id, had.level])).toEqual([
      ['hb-test:species/lantern-folk', 4],
      ['hb-test:lineage/ember', 4],
      ['hb-test:background/lamplighter', 4],
      ['hb-test:class/warden', 3],
      ['hb-test:subclass/night-watch', 3],
      ['hb-test:class/scholar', 1],
      ['hb-test:feat/steady-hand', 4],
      ['character:feat/lucky-find', 4],
    ]);
    expect(computed.values.level).toBe(4);
    expect(computed.pendingChoices).toEqual([]);
    expect(computed.warnings).toEqual([]);
  });

  it('types its fields by its lists', () => {
    type Character = z.infer<typeof fifthEditionCharacterSchema>;
    expectTypeOf<Character>().toEqualTypeOf<FifthEditionCharacter>();
    expectTypeOf<Character['ruleset']>().toEqualTypeOf<'2014' | '2024'>();
    expectTypeOf<Character['systemSchemaVersion']>().toEqualTypeOf<44>();
    type Part = Character['systemData'];
    expectTypeOf<Part['classes'][number]['hp'][number]>().toEqualTypeOf<number | 'avg' | 'max'>();
    expectTypeOf<Part['currency']>().toEqualTypeOf<
      Record<'cp' | 'sp' | 'ep' | 'gp' | 'pp', number>
    >();
    expectTypeOf<keyof Part['state']['hitDiceSpent']>().toEqualTypeOf<
      'd6' | 'd8' | 'd10' | 'd12'
    >();
    expectTypeOf<Part['abilities']['bonusSource']>().toEqualTypeOf<
      'species' | 'background' | 'both' | 'neither'
    >();
    expectTypeOf<Part['languageSource']>().toEqualTypeOf<'species' | 'background'>();
    expectTypeOf<HouseRules['feats']>().toEqualTypeOf<
      'none' | 'own' | 'ownAndOtherOptional' | 'all'
    >();
    expectTypeOf<FifthEditionPack['ruleset']>().toEqualTypeOf<'2014' | '2024' | 'any'>();
  });
});

/** A fifth-edition pack with one entity. */
const pack = {
  id: 'hb-test',
  version: '1.0.0',
  schemaVersion: 2,
  system: '5e',
  systemSchemaVersion: 44,
  title: { en: 'Test pack' },
  ruleset: 'any',
  license: { name: 'Made up for the tests', redistributable: false },
  entities: [luckyFind].map((entity) => ({ ...entity, id: 'hb-test:feat/lucky-find', source })),
};

describe('ENG-33 fifth-edition files open through both chains', () => {
  it('opens a current character and refuses a newer one', () => {
    expect(openFifthEditionCharacter(character)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 44 },
    });
    expect(openFifthEditionCharacter({ ...character, systemSchemaVersion: 45 })).toMatchObject({
      ok: false,
      code: 'newer',
      field: 'systemSchemaVersion',
      found: 45,
      current: 44,
    });
  });

  it("opens a current pack of fifth edition's entities and refuses a newer one", () => {
    expect(fifthEditionPackSchema.parse(pack)).toEqual(pack);
    expect(openFifthEditionPack(pack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 44 },
    });
    expect(openFifthEditionPack({ ...pack, systemSchemaVersion: 45 })).toMatchObject({
      ok: false,
      code: 'newer',
      field: 'systemSchemaVersion',
      found: 45,
      current: 44,
    });
    const talent = { ...pack.entities[0], id: 'hb-test:talent/lucky-find', type: 'talent' };
    const opened = openFifthEditionPack({ ...pack, entities: [talent] });
    expect(opened.ok).toBe(false);
    expect(opened.ok === false && opened.code).toBe('invalid');
    expect(
      fifthEditionPackSchema.safeParse({ ...pack, entities: [talent] }).error?.issues[0]?.path,
    ).toEqual(['entities', 0, 'type']);
  });
});

describe('ENG-47 the pinned AC calculation is stored', () => {
  it("takes the module's own calculation or an effect's part, and nothing else", () => {
    expect(refused({ acCalc: 'equipment' })).toEqual([]);
    expect(refused({ acCalc: 'hb-test:feat/steady-hand#plates' })).toEqual([]);
    expect(refused({ acCalc: 'armored' })).toEqual(['systemData.acCalc']);
    expect(refused({ acCalc: 'hb-test:feat/steady-hand' })).toEqual(['systemData.acCalc']);
    expect(refused({ acCalc: '' })).toEqual(['systemData.acCalc']);
    expectTypeOf<FifthEditionCharacter['systemData']['acCalc']>().toEqualTypeOf<
      'equipment' | `${string}:${string}/${string}#${string}` | undefined
    >();
  });

  it('opens a character of version 1 as version 2, with no pin, then at the current version', () => {
    const { acCalc: _, ...unpinned } = systemData;
    const old = { ...character, systemSchemaVersion: 1, systemData: version2(unpinned) };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: { ...character, systemSchemaVersion: 44, systemData: unpinned },
      from: { schemaVersion: 3, systemSchemaVersion: 1 },
    });
    const [step] = FIFTH_EDITION_CHARACTER_MIGRATIONS;
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 1 as version 2, as it is, then at the current version', () => {
    const old = { ...pack, systemSchemaVersion: 1 };
    expect(openFifthEditionPack(old)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 1 },
    });
    const [step] = FIFTH_EDITION_PACK_MIGRATIONS;
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(frozen).toEqual(old);
  });
});

describe('ENG-58 stable is stored', () => {
  it('needs `stable`, a yes or no, in the death saves', () => {
    const deathSaves = (saves: Record<string, unknown>) =>
      refused({ state: { ...state, deathSaves: saves } });
    expect(deathSaves({ success: 0, failure: 0, stable: true })).toEqual([]);
    expect(deathSaves({ success: 0, failure: 0 })).toEqual(['systemData.state.deathSaves.stable']);
    expect(deathSaves({ success: 0, failure: 0, stable: 1 })).toEqual([
      'systemData.state.deathSaves.stable',
    ]);
  });

  it('opens a character of version 2 not stable, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 2, systemData: version2(systemData) };
    expect(old.systemData.state.deathSaves).toEqual({ success: 1, failure: 2 });
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 2 },
    });
    expect(character.systemData.state.deathSaves).toEqual({
      success: 1,
      failure: 2,
      stable: false,
    });
    const [, step] = FIFTH_EDITION_CHARACTER_MIGRATIONS;
    const ice = JSON.parse(JSON.stringify(old));
    const freeze = (each: unknown) => {
      if (typeof each !== 'object' || each === null) return;
      Object.freeze(each);
      for (const inner of Object.values(each)) freeze(inner);
    };
    freeze(ice);
    expect(step?.(ice)).toEqual({
      ...character,
      systemSchemaVersion: 2,
      systemData: version3(systemData),
    });
    expect(ice).toEqual(old);
  });

  it('returns a version 2 file without death saves as it is, for the schema to refuse', () => {
    const [, step] = FIFTH_EDITION_CHARACTER_MIGRATIONS;
    const { deathSaves: _, ...noSaves } = state;
    for (const file of [
      { ...character, systemSchemaVersion: 2, systemData: { ...systemData, state: noSaves } },
      { ...character, systemSchemaVersion: 2, systemData: { ...systemData, state: [] } },
      { ...character, systemSchemaVersion: 2, systemData: 'none' },
    ]) {
      expect(step?.(file)).toEqual(file);
      expect(openFifthEditionCharacter(file)).toMatchObject({ ok: false, code: 'invalid' });
    }
  });

  it('opens a pack of version 2 as it is, then at the current version', () => {
    const old = { ...pack, systemSchemaVersion: 2 };
    expect(openFifthEditionPack(old)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 2 },
    });
    const [, step] = FIFTH_EDITION_PACK_MIGRATIONS;
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(frozen).toEqual(old);
  });
});

describe("ENG-56 the starting languages' place is stored", () => {
  it('takes the species or the background, and nothing else', () => {
    expect(refused({ languageSource: 'species' })).toEqual([]);
    expect(refused({ languageSource: 'background' })).toEqual([]);
    for (const value of ['both', 'race', '']) {
      expect(refused({ languageSource: value })).toEqual(['systemData.languageSource']);
    }
  });

  it("opens a character of version 3 with its rules base's place", () => {
    const unplaced = version3(systemData);
    for (const [ruleset, place] of [
      ['2014', 'species'],
      ['2024', 'background'],
    ]) {
      const old = { ...character, ruleset, systemSchemaVersion: 3, systemData: unplaced };
      expect(openFifthEditionCharacter(old)).toEqual({
        ok: true,
        value: {
          ...old,
          systemSchemaVersion: 44,
          systemData: { ...unplaced, languageSource: place },
        },
        from: { schemaVersion: 3, systemSchemaVersion: 3 },
      });
    }
    const [, , step] = FIFTH_EDITION_CHARACTER_MIGRATIONS;
    const old = { ...character, systemSchemaVersion: 3, systemData: unplaced };
    const frozen = Object.freeze({ ...old, systemData: Object.freeze({ ...unplaced }) });
    expect(step?.(frozen)).toEqual({ ...old, systemData });
    expect(frozen).toEqual(old);
  });

  it('returns a file with no edition or no data object as it is, for the schema to refuse', () => {
    const [, , step] = FIFTH_EDITION_CHARACTER_MIGRATIONS;
    const unplaced = version3(systemData);
    const files = [
      { ...character, ruleset: 'any', systemData: unplaced },
      { ...character, ruleset: 'toString', systemData: unplaced },
      { ...character, ruleset: 2024, systemData: unplaced },
      { ...character, systemData: null },
      { ...character, systemData: [unplaced] },
      { ...character, systemData: 'none' },
    ];
    for (const file of files) {
      expect(step?.(file)).toEqual(file);
      const opened = openFifthEditionCharacter({ ...file, systemSchemaVersion: 3 });
      expect(opened).toMatchObject({ ok: false, code: 'invalid' });
    }
  });

  it('opens a pack of version 3 as it is', () => {
    const old = { ...pack, systemSchemaVersion: 3 };
    expect(openFifthEditionPack(old)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 3 },
    });
    const [, , step] = FIFTH_EDITION_PACK_MIGRATIONS;
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });
});

describe("ENG-57 a spell grant's uses are keyed", () => {
  const uses = { max: '1', recovery: [{ on: 'long', amount: 'all' }] };
  const spell = 'hb-test:spell/spark';
  /** A spell grant with uses, as version 4 stores it: no `key`. */
  const unkeyed = (id: string) => ({ id, kind: 'spell', fixed: [spell], uses });
  const feat = (id: string, grants: unknown[]) => ({
    id,
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Made up' },
    source,
    grants,
  });
  const charges = {
    id: 'charges',
    kind: 'resource',
    key: 'usesSpark2',
    label: { en: 'Charges' },
    uses,
  };
  const keyed = { id: 'keyed', kind: 'spell', fixed: [spell], key: 'ownKey', uses };
  const plain = { id: 'plain', kind: 'spell', fixed: [spell] };
  const klass = {
    id: 'hb-test:class/warden',
    type: 'class',
    key: 'warden',
    ruleset: 'any',
    name: { en: 'Warden' },
    source,
    hitDie: 8,
    saves: ['wis', 'san'],
    subclassLevel: 3,
    multiclass: { grants: [unkeyed('spark')] },
  };
  /** The entities of a version 4 file, in this order, and as version 5 keys them. */
  const older = [
    feat('hb-test:feat/one', [unkeyed('spark'), keyed, plain, unkeyed('3rd-level')]),
    feat('hb-test:feat/two', [charges]),
    klass,
  ];
  const newer = [
    feat('hb-test:feat/one', [
      { ...unkeyed('spark'), key: 'usesSpark' },
      keyed,
      plain,
      { ...unkeyed('3rd-level'), key: 'uses3rdLevel' },
    ]),
    feat('hb-test:feat/two', [charges]),
    { ...klass, multiclass: { grants: [{ ...unkeyed('spark'), key: 'usesSpark3' }] } },
  ];

  /** A deep-frozen JSON copy of `value`. */
  function iced<T>(value: T): T {
    const copy = JSON.parse(JSON.stringify(value)) as T;
    const freeze = (each: unknown) => {
      if (typeof each !== 'object' || each === null) return;
      Object.freeze(each);
      for (const inner of Object.values(each)) freeze(inner);
    };
    freeze(copy);
    return copy;
  }

  it('needs `key` with `uses`, and `uses` with `key`', () => {
    const grantPaths = (grant: object) =>
      issuePaths({ ...character, localEntities: [{ ...luckyFind, grants: [grant] }] });
    const own = { ...unkeyed('spark'), key: 'luckySpark' };
    expect(grantPaths(own)).toEqual([]);
    expect(grantPaths(unkeyed('spark'))).toEqual(['localEntities.0.grants.0.key']);
    const { uses: _, ...noUses } = own;
    expect(grantPaths(noUses)).toEqual(['localEntities.0.grants.0.uses']);
    expect(grantPaths({ ...own, key: 'Spark' })).toEqual(['localEntities.0.grants.0.key']);
  });

  it('opens a pack of version 4 with a key on each spell grant that has uses', () => {
    const old = { ...pack, systemSchemaVersion: 4, entities: older };
    expect(openFifthEditionPack(old)).toEqual({
      ok: true,
      value: { ...pack, entities: newer },
      from: { schemaVersion: 2, systemSchemaVersion: 4 },
    });
    const [, , , step] = FIFTH_EDITION_PACK_MIGRATIONS;
    const ice = iced(old);
    expect(step?.(ice)).toEqual({ ...old, entities: newer });
    expect(ice).toEqual(old);
  });

  it("opens a character of version 4 with a key on its own entities' spell grants", () => {
    const own = feat('character:feat/gifted', [unkeyed('spark'), unkeyed('spark-2')]);
    const old = { ...character, systemSchemaVersion: 4, localEntities: [luckyFind, own] };
    const keyedOwn = feat('character:feat/gifted', [
      { ...unkeyed('spark'), key: 'usesSpark' },
      { ...unkeyed('spark-2'), key: 'usesSpark2' },
    ]);
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: { ...character, localEntities: [luckyFind, keyedOwn] },
      from: { schemaVersion: 3, systemSchemaVersion: 4 },
    });
    const [, , , step] = FIFTH_EDITION_CHARACTER_MIGRATIONS;
    const ice = iced(old);
    expect(step?.(ice)).toEqual({ ...old, localEntities: [luckyFind, keyedOwn] });
    expect(ice).toEqual(old);
  });

  it('opens a file of version 4 without such a grant as it is', () => {
    const [, , , packStep] = FIFTH_EDITION_PACK_MIGRATIONS;
    const [, , , characterStep] = FIFTH_EDITION_CHARACTER_MIGRATIONS;
    const oldPack = { ...pack, systemSchemaVersion: 4 };
    expect(openFifthEditionPack(oldPack)).toMatchObject({ ok: true, value: pack });
    expect(packStep?.(oldPack)).toEqual(oldPack);
    const oldCharacter = { ...character, systemSchemaVersion: 4 };
    expect(openFifthEditionCharacter(oldCharacter)).toMatchObject({ ok: true, value: character });
    expect(characterStep?.(oldCharacter)).toEqual(oldCharacter);
  });

  it('returns parts that are not lists or objects as they are, for the schema to refuse', () => {
    const [, , , packStep] = FIFTH_EDITION_PACK_MIGRATIONS;
    const [, , , characterStep] = FIFTH_EDITION_CHARACTER_MIGRATIONS;
    const odd = [
      'none',
      null,
      [null, 'feat', feat('hb-test:feat/one', [null, { ...unkeyed('spark'), id: 3 }])],
      [{ ...feat('hb-test:feat/one', []), grants: 'none', multiclass: [] }],
    ];
    for (const entities of odd) {
      const file = { ...pack, systemSchemaVersion: 4, entities };
      expect(packStep?.(file)).toEqual(file);
      expect(openFifthEditionPack(file)).toMatchObject({ ok: false, code: 'invalid' });
      const own = { ...character, systemSchemaVersion: 4, localEntities: entities };
      expect(characterStep?.(own)).toEqual(own);
      expect(openFifthEditionCharacter(own)).toMatchObject({ ok: false, code: 'invalid' });
    }
    const { entities: _, ...noEntities } = { ...pack, systemSchemaVersion: 4 };
    expect(packStep?.(noEntities)).toEqual(noEntities);
    const { localEntities: __, ...noOwn } = { ...character, systemSchemaVersion: 4 };
    expect(characterStep?.(noOwn)).toEqual(noOwn);
  });
});

describe('ENG-65 the knock-out is stored', () => {
  /** `state` as a file of version 5 stores it: no `knockedOut`. */
  const { knockedOut: _, ...unmarked } = state;
  const old = {
    ...character,
    systemSchemaVersion: 5,
    systemData: { ...systemData, state: unmarked },
  };

  it('takes `resting`, `interrupted` or nothing, and nothing else', () => {
    const marked = (change: Record<string, unknown>) =>
      refused({ state: { ...unmarked, ...change } });
    expect(marked({})).toEqual([]);
    expect(marked({ knockedOut: 'resting' })).toEqual([]);
    expect(marked({ knockedOut: 'interrupted' })).toEqual([]);
    for (const value of ['out', true, '']) {
      expect(marked({ knockedOut: value }), String(value)).toEqual(['systemData.state.knockedOut']);
    }
    expectTypeOf<FifthEditionCharacter['systemData']['state']['knockedOut']>().toEqualTypeOf<
      'resting' | 'interrupted' | undefined
    >();
  });

  it('opens a character of version 5 not knocked out, then at the current version', () => {
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: { ...old, systemSchemaVersion: 44 },
      from: { schemaVersion: 3, systemSchemaVersion: 5 },
    });
    const [, , , , step] = FIFTH_EDITION_CHARACTER_MIGRATIONS;
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 5 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 5 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 5 },
    });
    const [, , , , step] = FIFTH_EDITION_PACK_MIGRATIONS;
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('ENG-68 neither side of the ability increases is stored', () => {
  /** The character with another bonus source. */
  const sourced = (bonusSource: unknown) =>
    refused({ abilities: { ...systemData.abilities, bonusSource } });

  it('takes `species`, `background`, `both` or `neither`, and nothing else', () => {
    for (const value of ['species', 'background', 'both', 'neither']) {
      expect(sourced(value), value).toEqual([]);
    }
    for (const value of ['none', 'race', '', true]) {
      expect(sourced(value), String(value)).toEqual(['systemData.abilities.bonusSource']);
    }
  });

  it('opens a character of version 6 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 6 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 6 },
    });
    const [, , , , , step] = FIFTH_EDITION_CHARACTER_MIGRATIONS;
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 6 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 6 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 6 },
    });
    const [, , , , , step] = FIFTH_EDITION_PACK_MIGRATIONS;
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('ENG-66 the revival event is stored', () => {
  it('opens a character of version 7 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 7 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 7 },
    });
    const [, , , , , , step] = FIFTH_EDITION_CHARACTER_MIGRATIONS;
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 7 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 7 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 7 },
    });
    const [, , , , , , step] = FIFTH_EDITION_PACK_MIGRATIONS;
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('SHEET-08 the simple types that name keys are stored', () => {
  it('opens a character of version 8 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 8 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 8 },
    });
    const [, , , , , , , step] = FIFTH_EDITION_CHARACTER_MIGRATIONS;
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 8 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 8 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 8 },
    });
    const [, , , , , , , step] = FIFTH_EDITION_PACK_MIGRATIONS;
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-06 a monster is an entity type', () => {
  it('opens a character of version 10 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 10 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 10 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[9];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 10 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 10 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 10 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[9];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-70 an item holds the equipment values the import left out', () => {
  it('opens a character of version 11 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 11 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 11 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[10];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 11 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 11 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 11 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[10];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-71 the schemas hold the class and background values the imports left out', () => {
  it('opens a character of version 12 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 12 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 12 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[11];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 12 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 12 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 12 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[11];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-82 a weapon names its ammunition and a bundle its container', () => {
  it('opens a character of version 13 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 13 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 13 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[12];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 13 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 13 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 13 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[12];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-80 a slot can give a use of a resource back', () => {
  it('opens a character of version 14 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 14 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 14 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[13];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 14 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 14 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 14 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[13];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-92 sorcery points and slots turn into each other', () => {
  it('opens a character of version 15 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 15 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 15 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[14];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 15 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 15 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 15 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[14];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });

  it('keeps the slots a character made, and refuses a count of 0', () => {
    const made = (slotsCreated: Record<string, number>) => ({
      ...character,
      systemData: {
        ...character.systemData,
        state: { ...character.systemData.state, slotsCreated },
      },
    });
    expect(openFifthEditionCharacter(made({ '2': 1 })).ok).toBe(true);
    expect(openFifthEditionCharacter(made({ '2': 0 })).ok).toBe(false);
    expect(openFifthEditionCharacter(made({ '10': 1 })).ok).toBe(false);
  });
});

describe('SHEET-76 a feat says when it is used', () => {
  it('opens a character of version 9 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 9 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 9 },
    });
    const [, , , , , , , , step] = FIFTH_EDITION_CHARACTER_MIGRATIONS;
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 9 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 9 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 9 },
    });
    const [, , , , , , , , step] = FIFTH_EDITION_PACK_MIGRATIONS;
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });

  it('takes `activation` on a feat and a feature, `oncePerTurn` among its values, and no other', () => {
    const packFeat = { ...luckyFind, id: 'hb-test:feat/lucky-find', source };
    const feat = { ...packFeat, activation: 'oncePerTurn' };
    expect(fifthEditionPackSchema.safeParse({ ...pack, entities: [feat] }).success).toBe(true);
    const feature = {
      id: 'hb-test:feature/steady',
      type: 'feature',
      ruleset: 'any',
      name: { en: 'Steady' },
      source,
      activation: 'oncePerTurn',
    };
    expect(fifthEditionPackSchema.safeParse({ ...pack, entities: [feature] }).success).toBe(true);
    for (const value of ['twicePerTurn', 'once-per-turn', '']) {
      const bad = fifthEditionPackSchema.safeParse({
        ...pack,
        entities: [{ ...packFeat, activation: value }],
      });
      expect(bad.success, value).toBe(false);
      expect(bad.error?.issues[0]?.path).toEqual(['entities', 0, 'activation']);
    }
  });
});

describe('CONT-116 a monster keeps its gear and the spells its spellcasting names', () => {
  it('opens a character of version 16 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 16 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 16 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[15];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 16 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 16 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 16 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[15];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-146 an effect may follow the switch of another effect inverted', () => {
  it('opens a character of version 17 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 17 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 17 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[16];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 17 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 17 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 17 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[16];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-78 a spell may hold damage that is one of several or comes later', () => {
  it('opens a character of version 18 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 18 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 18 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[17];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 18 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 18 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 18 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[17];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-125 a spell may name the subclasses that have it', () => {
  it('opens a character of version 19 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 19 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 19 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[18];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 19 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 19 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 19 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[18];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-87 a spell grant may say how its cast is paid', () => {
  it('opens a character of version 20 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 20 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 20 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[19];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 20 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 20 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 20 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[19];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-107 a choice filter may say where its class list comes from', () => {
  it('opens a character of version 21 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 21 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 21 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[20];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 21 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 21 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 21 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[20];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-119 a spell grant may say what one cast costs', () => {
  it('opens a character of version 22 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 22 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 22 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[21];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 22 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 22 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 22 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[21];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-104 a spell grant may say its pick can be swapped after a rest', () => {
  it('opens a character of version 23 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 23 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 23 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[22];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 23 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 23 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 23 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[22];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-76 a character may store the hit points a spell added to its maximum', () => {
  it('opens a character of version 24 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 24 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 24 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[23];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 24 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 24 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 24 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[23];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-121 an inventory row may name the base of a magic weapon or armor', () => {
  const row = (base: unknown) => ({ ...systemData.inventory[0], base });

  it('holds an item id, and refuses anything else', () => {
    expect(refused({ inventory: [row('hb-test:item/lantern-pole')] })).toEqual([]);
    expect(refused({ inventory: [row('lantern-pole')] })).toEqual(['systemData.inventory.0.base']);
    expect(refused({ inventory: [row(7)] })).toEqual(['systemData.inventory.0.base']);
  });

  it('opens a character of version 26 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 26 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 26 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[25];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 26 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 26 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 26 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[25];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-88 a choice may count by a table column', () => {
  it('opens a character of version 27 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 27 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 27 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[26];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 27 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 27 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 27 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[26];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-129 an item of a starting-equipment option may carry a note', () => {
  it('opens a character of version 28 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 28 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 28 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[27];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 28 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 28 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 28 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[27];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-152 an effect may follow a switch and say what its hit does', () => {
  it('opens a character of version 29 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 29 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 29 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[28];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 29 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 29 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 29 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[28];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-166 a choice may leave out the list an earlier take settled on', () => {
  it('opens a character of version 33 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 33 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 33 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[32];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 33 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 33 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 33 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[32];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-195 a magic base may be a shield or an ammunition', () => {
  it('opens a character of version 34 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 34 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 34 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[33];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 34 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 34 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 34 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[33];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-196 a magic base may clear fields of the armor it is made of', () => {
  it('opens a character of version 35 as it is, then at the current version', () => {
    const old = { ...character, systemSchemaVersion: 35 };
    expect(openFifthEditionCharacter(old)).toEqual({
      ok: true,
      value: character,
      from: { schemaVersion: 3, systemSchemaVersion: 35 },
    });
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[34];
    const frozen = Object.freeze({ ...old });
    expect(step?.(frozen)).toEqual(old);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(old);
  });

  it('opens a pack of version 35 as it is, then at the current version', () => {
    const oldPack = { ...pack, systemSchemaVersion: 35 };
    expect(openFifthEditionPack(oldPack)).toEqual({
      ok: true,
      value: pack,
      from: { schemaVersion: 2, systemSchemaVersion: 35 },
    });
    const step = FIFTH_EDITION_PACK_MIGRATIONS[34];
    const frozen = Object.freeze({ ...oldPack });
    expect(step?.(frozen)).toEqual(oldPack);
    expect(step?.(frozen)).not.toBe(frozen);
    expect(frozen).toEqual(oldPack);
  });
});

describe('CONT-210 the step from version 36 to 37', () => {
  it('keeps a file as it is, in both lists, and the version is 37', () => {
    for (const steps of [FIFTH_EDITION_CHARACTER_MIGRATIONS, FIFTH_EDITION_PACK_MIGRATIONS]) {
      const step = steps[35];
      const file = Object.freeze({ systemSchemaVersion: 36, entities: [] });
      expect(step?.(file)).toEqual(file);
      expect(step?.(file)).not.toBe(file);
    }
    expect(FIFTH_EDITION_SCHEMA_VERSION).toBeGreaterThanOrEqual(42);
  });
});

describe('CONT-231 the step from version 43 to 44', () => {
  it('keeps a file as it is, in both lists, and the version is 44', () => {
    for (const steps of [FIFTH_EDITION_CHARACTER_MIGRATIONS, FIFTH_EDITION_PACK_MIGRATIONS]) {
      const step = steps[42];
      const file = Object.freeze({ systemSchemaVersion: 43, entities: [] });
      expect(step?.(file)).toEqual(file);
      expect(step?.(file)).not.toBe(file);
    }
    expect(FIFTH_EDITION_SCHEMA_VERSION).toBe(44);
  });
});

describe('CONT-225 the step from version 42 to 43', () => {
  it('keeps a file as it is, in both lists, and the version is not below 43', () => {
    for (const steps of [FIFTH_EDITION_CHARACTER_MIGRATIONS, FIFTH_EDITION_PACK_MIGRATIONS]) {
      const step = steps[41];
      const file = Object.freeze({ systemSchemaVersion: 42, entities: [] });
      expect(step?.(file)).toEqual(file);
      expect(step?.(file)).not.toBe(file);
    }
    expect(FIFTH_EDITION_SCHEMA_VERSION).toBe(44);
  });
});

describe('CONT-206 the step from version 37 to 38', () => {
  it('keeps a file as it is, in both lists, and the version is 38', () => {
    for (const steps of [FIFTH_EDITION_CHARACTER_MIGRATIONS, FIFTH_EDITION_PACK_MIGRATIONS]) {
      const step = steps[36];
      const file = Object.freeze({ systemSchemaVersion: 37, entities: [] });
      expect(step?.(file)).toEqual(file);
      expect(step?.(file)).not.toBe(file);
    }
    expect(FIFTH_EDITION_SCHEMA_VERSION).toBe(44);
  });

  it('accepts a stored depleted mark and refuses another word', () => {
    const state = { ...character.state, depleted: { staffOfFire: 'destroyed' } };
    expect(fifthEditionCharacterSchema.parse({ ...character, state }).state.depleted).toEqual({
      staffOfFire: 'destroyed',
    });
    const bad = { ...character, state: { ...character.state, depleted: { staffOfFire: 'gone' } } };
    expect(fifthEditionCharacterSchema.safeParse(bad).success).toBe(false);
  });
});

describe('CONT-215 the step from version 38 to 39', () => {
  it('keeps a file as it is, in both lists, and the version is 39', () => {
    for (const steps of [FIFTH_EDITION_CHARACTER_MIGRATIONS, FIFTH_EDITION_PACK_MIGRATIONS]) {
      const step = steps[37];
      const file = Object.freeze({ systemSchemaVersion: 38, entities: [] });
      expect(step?.(file)).toEqual(file);
      expect(step?.(file)).not.toBe(file);
    }
    expect(FIFTH_EDITION_SCHEMA_VERSION).toBe(44);
  });

  it('accepts a stored end time and refuses a number in its place', () => {
    const ends = { 'hb-test:feature/x#a': '2026-12-06T10:00:00.000Z' };
    const state = { ...character.state, toggleEnds: ends };
    expect(fifthEditionCharacterSchema.parse({ ...character, state }).state.toggleEnds).toEqual(
      ends,
    );
    const bad = {
      ...character,
      state: { ...character.state, toggleEnds: { 'hb-test:feature/x#a': 5 } },
    };
    expect(fifthEditionCharacterSchema.safeParse(bad).success).toBe(false);
  });
});

describe('CONT-197 the step from version 39 to 40', () => {
  it('keeps a file as it is, in both lists, and the version is 40', () => {
    for (const steps of [FIFTH_EDITION_CHARACTER_MIGRATIONS, FIFTH_EDITION_PACK_MIGRATIONS]) {
      const step = steps[38];
      const file = Object.freeze({ systemSchemaVersion: 39, entities: [] });
      expect(step?.(file)).toEqual(file);
      expect(step?.(file)).not.toBe(file);
    }
    expect(FIFTH_EDITION_SCHEMA_VERSION).toBe(44);
  });
});

describe('CONT-219 the step from version 40 to 41', () => {
  it('keeps a file as it is, in both lists, and the version is 41', () => {
    for (const steps of [FIFTH_EDITION_CHARACTER_MIGRATIONS, FIFTH_EDITION_PACK_MIGRATIONS]) {
      const step = steps[39];
      const file = Object.freeze({ systemSchemaVersion: 40, entities: [] });
      expect(step?.(file)).toEqual(file);
      expect(step?.(file)).not.toBe(file);
    }
    expect(FIFTH_EDITION_SCHEMA_VERSION).toBe(44);
  });

  it('accepts a stored pact weapon key and refuses an empty one', () => {
    const withBond = (pactWeapon: string) => ({
      ...character,
      systemData: { ...character.systemData, pactWeapon },
    });
    expect(fifthEditionCharacterSchema.parse(withBond('greatsword')).systemData.pactWeapon).toBe(
      'greatsword',
    );
    expect(fifthEditionCharacterSchema.safeParse(withBond('')).success).toBe(false);
    expect(fifthEditionCharacterSchema.parse(character).systemData.pactWeapon).toBeUndefined();
  });
});

describe('CONT-223 the step from version 41 to 42', () => {
  it('keeps a file as it is, in both lists, and the version is not below 42', () => {
    for (const steps of [FIFTH_EDITION_CHARACTER_MIGRATIONS, FIFTH_EDITION_PACK_MIGRATIONS]) {
      const step = steps[40];
      const file = Object.freeze({ systemSchemaVersion: 41, entities: [] });
      expect(step?.(file)).toEqual(file);
      expect(step?.(file)).not.toBe(file);
    }
    expect(FIFTH_EDITION_SCHEMA_VERSION).toBe(44);
  });
});
