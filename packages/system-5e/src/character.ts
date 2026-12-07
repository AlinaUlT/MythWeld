import {
  characterOpenerOf,
  characterSchemaOf,
  entityIdSchema,
  entityKeySchema,
  entityPartIdSchema,
  listWithUnique,
  listWithUniqueIds,
  type Migration,
  rollRecordSchema,
  uniqueList,
  uuidSchema,
  visibleTextSchema,
} from '@grimoire/schema';
import { z } from 'zod';
import { fifthEditionEntitySchema, levelSchema } from './entity-types';
import { EDITION_RULES } from './rulesets';
import { fieldsOf, keyedSpellUses } from './stored';
import {
  COINS,
  EQUIPMENT_AC_CALC,
  FIFTH_EDITION_SCHEMA_VERSION,
  FIFTH_EDITION_SYSTEM,
  fifthEditionLists,
  HIT_DIE_SIZES,
  MAX_LEVEL,
  MAX_SPELL_LEVEL,
} from './system';

// ENG-33: fifth edition's part of a character, the core's `systemData` (ENG-06): SPEC §5.8's
// fifth-edition fields, with ADR 014 item 8's. What a grant gives is the core's `choices`, never a
// field here: a lineage, and a feat a background, species or class gives (ENG-32 §11). Fields are
// checked against each other only inside this file; an id naming nothing in a pack is valid here
// (missing is not broken).

/** The steps to `FIFTH_EDITION_SCHEMA_VERSION` for a character: step N takes N + 1 to N + 2. */
export const FIFTH_EDITION_CHARACTER_MIGRATIONS: readonly Migration[] = [
  // 1 → 2 (ENG-47): `acCalc` is new and optional, and a character of version 1 pinned nothing.
  (file) => ({ ...file }),
  // 2 → 3 (ENG-58): `deathSaves.stable` is new and needed. Nothing in version 2 made a character
  // stable, so it was not. A file without those fields is returned as it is, for the schema.
  (file) => {
    const data = fieldsOf(file.systemData);
    const state = fieldsOf(data?.state);
    const deathSaves = fieldsOf(state?.deathSaves);
    if (data === undefined || state === undefined || deathSaves === undefined) return { ...file };
    return {
      ...file,
      systemData: { ...data, state: { ...state, deathSaves: { ...deathSaves, stable: false } } },
    };
  },
  // 3 → 4 (ENG-56): `languageSource` is new and needed; a character takes its rules base's. A
  // file with no edition or no `systemData` object is returned as it is, for the schema.
  (file) => {
    const { ruleset } = file;
    const data = fieldsOf(file.systemData);
    if (typeof ruleset !== 'string' || !Object.hasOwn(EDITION_RULES, ruleset)) return { ...file };
    if (data === undefined) return { ...file };
    const { languageSource } = EDITION_RULES[ruleset as keyof typeof EDITION_RULES];
    return { ...file, systemData: { ...data, languageSource } };
  },
  // 4 → 5 (ENG-57): a `spell` grant with `uses` needs `key`; the character's own entities get one.
  (file) =>
    file.localEntities === undefined
      ? { ...file }
      : { ...file, localEntities: keyedSpellUses(file.localEntities) },
  // 5 → 6 (ENG-65): `state.knockedOut` is new and optional, and nothing in version 5 knocked out.
  (file) => ({ ...file }),
  // 6 → 7 (ENG-68): `abilities.bonusSource` takes `neither`, which no version 6 file stores.
  (file) => ({ ...file }),
  // 7 → 8 (ENG-66): an own entity's recovery may name `revive`, which no version 7 file names.
  (file) => ({ ...file }),
  // 8 → 9 (SHEET-08): seven simple entity types are new, and no version 8 file has one.
  (file) => ({ ...file }),
  // 9 → 10 (SHEET-76): an own feat may say `activation`, and `oncePerTurn` is a new timing; no
  // version 9 file has either, so its own entities are kept as they are.
  (file) => ({ ...file }),
  // 10 → 11 (CONT-06): `monster` is a new entity type, and no version 10 file has one.
  (file) => ({ ...file }),
  // 11 → 12 (CONT-70): an item may say `throwRange`, `quantity`, `tool` and `transport`, and an
  // armor `donMinutes` and `doffMinutes`; all are optional, so a version 11 item is kept as it is.
  (file) => ({ ...file }),
  // 12 → 13 (CONT-71): `startingEquipment` and `expandedSpells` are new grant kinds, a subclass may
  // say `levels`, and a `level` prerequisite may say `class`; no version 12 file has any, so its
  // own entities are kept as they are.
  (file) => ({ ...file }),
  // 13 → 14 (CONT-82): a weapon may say `ammunition` and an item `storage`; both are optional, so a
  // version 13 item is kept as it is.
  (file) => ({ ...file }),
  // 14 → 15 (CONT-80): `slotRegain` is a new grant kind, and no version 14 file has one, so its own
  // entities are kept as they are.
  (file) => ({ ...file }),
  // 15 → 16 (CONT-92): `state.slotsCreated` is new and optional, and three grant kinds are new
  // (`slotToResource`, `resourceToSlot`, `resourceRestore`); no version 15 file has any, so it is
  // kept as it is.
  (file) => ({ ...file }),
  // 16 → 17 (CONT-116): a monster may say `gear` and an ability `spellcasting`; both are optional, so
  // a version 16 file is kept as it is.
  (file) => ({ ...file }),
  // 17 → 18 (CONT-146): an effect may say `unless`; it is optional, so a version 17 file is kept as
  // it is.
  (file) => ({ ...file }),
  // 18 → 19 (CONT-78): a spell may say `damageOptions` and `laterDamage`; a character's own data
  // holds no spell fields that change, so a version 18 file is kept as it is.
  (file) => ({ ...file }),
  // 19 → 20 (CONT-125): a spell may say `subclasses`; a character's own data holds no spell fields
  // that change, so a version 19 file is kept as it is.
  (file) => ({ ...file }),
  // 20 → 21 (CONT-87): a spell grant may say `cast`; a character's own data holds no grant that
  // changes, so a version 20 file is kept as it is.
  (file) => ({ ...file }),
  // 21 → 22 (CONT-107): a choice filter may say `classListFrom`; a character's own data holds no
  // grant that changes, so a version 21 file is kept as it is.
  (file) => ({ ...file }),
  // 22 → 23 (CONT-119): a spell grant may say `cost`; a character's own data holds no grant that
  // changes, so a version 22 file is kept as it is.
  (file) => ({ ...file }),
  // 23 → 24 (CONT-104): a spell grant may say `swap`, and `state.swapReady` is new and optional; a
  // file of version 23 has no pick marked, so it is kept as it is.
  (file) => ({ ...file }),
  // 24 → 25 (CONT-76): `state.hp.raised` is new and optional; a file of version 24 has no raised
  // maximum, so it is kept as it is.
  (file) => ({ ...file }),
  // 25 → 26 (CONT-151): a situational effect's `damageType` and `spendsSlot` are new and optional,
  // in a character's own entities; a file of version 25 has neither, so it is kept as it is.
  (file) => ({ ...file }),
  // 26 → 27 (CONT-121): an inventory row's `base` is new and optional; a file of version 26 has no
  // picked base, so it is kept as it is.
  (file) => ({ ...file }),
  // 27 → 28 (CONT-88): a choice's `count` may name a table column, in a character's own entities;
  // a file of version 27 has only numbers, so it is kept as it is.
  (file) => ({ ...file }),
  // 28 → 29 (CONT-129): an item of a starting-equipment option may say `note`; it is optional, so a
  // version 28 file is kept as it is.
  (file) => ({ ...file }),
  // 29 → 30 (CONT-152): an effect may say `with` and `onHit`; both are optional, so a version 29 file
  // is kept as it is.
  (file) => ({ ...file }),
  // 30 → 31 (CONT-175): an `entity` grant may say `swap`, in a character's own entities; it is
  // optional, so a version 30 file is kept as it is.
  (file) => ({ ...file }),
  // 31 → 32 (CONT-170): a spell grant may say `scaling`; it is optional, so a version 31 file is kept
  // as it is.
  (file) => ({ ...file }),
  // 32 → 33 (CONT-171): a resource's uses may say `depletion`; it is optional, so a version 32 file
  // is kept as it is.
  (file) => ({ ...file }),
  // 33 → 34 (CONT-166): a choice filter may say `classListNew`; a character's own data holds no
  // grant that changes, so a file of version 33 is kept as it is.
  (file) => ({ ...file }),
  // 34 → 35 (CONT-195): `magic.base.category` may name a shield or an ammunition, in a character's
  // own entities; a file of version 34 names a weapon or armor, so it is kept as it is.
  (file) => ({ ...file }),
  // 35 → 36 (CONT-196): `magic.base.clears` is optional, in a character's own entities; a file of
  // version 35 has none, so it is kept as it is.
  (file) => ({ ...file }),
  // 36 → 37 (CONT-210): a feature may say `repeatable`, in a character's own entities; a file of
  // version 36 has none, so it is kept as it is.
  (file) => ({ ...file }),
  // 37 → 38 (CONT-206): `state.depleted` is new and optional; a file of version 37 has none, so it
  // is kept as it is.
  (file) => ({ ...file }),
  // 38 → 39 (CONT-215): `state.toggleEnds` is new and optional, and a switch may say `spends` and
  // `lasts`, in a character's own entities; a file of version 38 has none, so it is kept as it is.
  (file) => ({ ...file }),
  // 39 → 40 (CONT-197): `freeCast` is a new grant kind, and no version 39 file has one, so its own
  // entities are kept as they are.
  (file) => ({ ...file }),
  // 40 → 41 (CONT-219): `pactWeapon` is new and optional; a file of version 40 has none, so it is
  // kept as it is.
  (file) => ({ ...file }),
  // 41 → 42 (CONT-223): `slotRecovery` is a new grant kind, and no version 41 file has one, so its
  // own entities are kept as they are.
  (file) => ({ ...file }),
  // 42 → 43 (CONT-225): `spendsPact` and `spendsHitDie` are new and optional on an effect, so a
  // file of version 42 has none and its own entities are kept as they are.
  (file) => ({ ...file }),
  // 43 → 44 (CONT-231): `meta.tableRule` is new and optional, so a file of version 43 has none and
  // its own entities are kept as they are.
  (file) => ({ ...file }),
];

/** The successes, or the failures, that end a run of death saves (ENG-33 §8). */
export const DEATH_SAVES = 3;

/** A table's house rules (SPEC §8.4). Their defaults are `DEFAULT_HOUSE_RULES`. */
export const houseRulesSchema = z.strictObject({
  /** How a level's hit points may be taken: rolled, the die's average, or its maximum. */
  hitPointMethods: uniqueList(z.enum(['roll', 'avg', 'max'])),
  /** The highest score a stat reaches. */
  abilityMax: z.int().positive(),
  /** Which feats may be taken: none, the rules base's, also the other edition's optional ones, any. */
  feats: z.enum(['none', 'own', 'ownAndOtherOptional', 'all']),
  multiclass: z.boolean(),
  encumbrance: z.enum(['none', 'simple', 'variant']),
  /** A skill may be rolled with another stat than its own. */
  skillAbilitySwap: z.boolean(),
  /** The most inspiration a character holds (ADR 009 item 5). */
  inspirationMax: z.int().positive(),
});
export type HouseRules = z.infer<typeof houseRulesSchema>;

/**
 * ENG-19: the house rules a new character is written with, "by the SRD" (SPEC §8.4): one value for
 * both editions, measured equal in SRD 5.1 and SRD 5.2.1 (ENG-19 §8). Inspiration's maximum is the
 * owner's 3 (ADR 009 item 5); the edition's own is `rulesOf(...).inspiration.max`.
 */
export const DEFAULT_HOUSE_RULES: HouseRules = {
  hitPointMethods: ['roll', 'avg'],
  abilityMax: 20,
  feats: 'own',
  multiclass: true,
  encumbrance: 'simple',
  skillAbilitySwap: false,
  inspirationMax: 3,
};

/** How the base scores were made: the method's key, and the rolls it made (ADR 014 item 8). */
const abilitiesSchema = z.strictObject({
  method: entityKeySchema,
  rolls: z.array(rollRecordSchema).min(1).optional(),
  /**
   * Whose ability score increases apply when both sides give some (ADR 014 item 1, ADR 017): one
   * side, both or neither. Such a mix warns whatever is stored; it never blocks.
   */
  bonusSource: z.enum(['species', 'background', 'both', 'neither']),
});

/** The most a hit die rolls: the largest one's faces. */
const MAX_HIT_DIE_ROLL = Math.max(...HIT_DIE_SIZES);

/** A level's hit points: a number rolled, the die's average, or its maximum (dnd5e's values). */
const levelHitPointsSchema = z.union([
  z.int().min(1).max(MAX_HIT_DIE_ROLL),
  z.enum(['avg', 'max']),
]);

/** A class the character has, with one hit points entry per level. */
const classEntrySchema = z
  .strictObject({
    id: entityIdSchema,
    subclass: entityIdSchema.optional(),
    level: levelSchema,
    hp: z.array(levelHitPointsSchema),
  })
  .refine((entry) => entry.hp.length === entry.level, {
    message: 'Needs one hit points entry per level.',
    path: ['hp'],
  });

/** The classes in the order taken: the first is the first class. Their levels add up to 20. */
const classesSchema = listWithUniqueIds(classEntrySchema).superRefine((classes, ctx) => {
  const total = classes.reduce((sum, entry) => sum + entry.level, 0);
  if (total > MAX_LEVEL) {
    ctx.addIssue({
      code: 'custom',
      message: `The levels add up to ${total}; a character reaches ${MAX_LEVEL} at most.`,
    });
  }
});

/**
 * Feats no grant gives. `replaces` names the grant whose ability score improvement the feat is
 * taken in place of; a feat without it was given by hand.
 */
const featsSchema = listWithUniqueIds(
  z.strictObject({ id: entityIdSchema, replaces: entityPartIdSchema.optional() }),
).superRefine((feats, ctx) => {
  const replaced = new Set<string>();
  for (const [index, feat] of feats.entries()) {
    if (feat.replaces === undefined) continue;
    if (replaced.has(feat.replaces)) {
      ctx.addIssue({
        code: 'custom',
        path: [index, 'replaces'],
        message: `The grant "${feat.replaces}" is replaced twice.`,
      });
    }
    replaced.add(feat.replaces);
  }
});

/** The spells one class or subclass knows and has prepared; at least one of the two lists. */
const castingSchema = z
  .strictObject({
    known: uniqueList(entityIdSchema).optional(),
    prepared: uniqueList(entityIdSchema).optional(),
  })
  .refine(
    (casting) => casting.known !== undefined || casting.prepared !== undefined,
    'Needs `known`, `prepared` or both.',
  );

/** One row of the inventory: an item of a pack, or a custom one written on the sheet. */
const inventoryRowSchema = z
  .strictObject({
    uid: uuidSchema,
    itemId: entityIdSchema.optional(),
    custom: z
      .strictObject({ name: visibleTextSchema, weight: z.number().positive().optional() })
      .optional(),
    qty: z.int().nonnegative(),
    equipped: z.boolean(),
    attuned: z.boolean(),
    /** The `uid` of the row this one is inside. */
    container: uuidSchema.optional(),
    /**
     * CONT-121: the item picked as the base of a magic weapon or armor whose `magic.base` leaves
     * it to the person ("any sword", "Chain Mail or Chain Shirt"): an item id of its category.
     */
    base: entityIdSchema.optional(),
    note: visibleTextSchema.optional(),
  })
  .refine(
    (row) => (row.itemId === undefined) !== (row.custom === undefined),
    'Needs `itemId` or `custom`, not both.',
  );

/** The inventory: no `uid` twice; a container is another row, and no row ends up inside itself. */
const inventorySchema = listWithUnique(inventoryRowSchema, 'uid').superRefine((rows, ctx) => {
  const containerOf = new Map(rows.map((row) => [row.uid as string, row.container]));
  for (const [index, row] of rows.entries()) {
    if (row.container === undefined) continue;
    if (!containerOf.has(row.container)) {
      ctx.addIssue({
        code: 'custom',
        path: [index, 'container'],
        message: `No row has the uid "${row.container}".`,
      });
      continue;
    }
    const passed = new Set<string>();
    let at: string | undefined = row.container;
    while (at !== undefined && at !== row.uid && !passed.has(at)) {
      passed.add(at);
      at = containerOf.get(at);
    }
    if (at === row.uid) {
      ctx.addIssue({
        code: 'custom',
        path: [index, 'container'],
        message: 'The row ends up inside itself.',
      });
    }
  }
});

/** A count of death saves: 0 to 3. */
const deathSaveCountSchema = z.int().min(0).max(DEATH_SAVES);

/** The spell levels that have slots, as record keys: `1` to `9`. */
const slotLevels = Array.from({ length: MAX_SPELL_LEVEL }, (_, index) => `${index + 1}`);

/** Fifth edition's trackers; the core's (resources, conditions, toggles) are in the core's `state`. */
const trackersSchema = z.strictObject({
  hp: z.strictObject({
    current: z.int().nonnegative(),
    temp: z.int().nonnegative(),
    /**
     * CONT-76: hit points a spell added to the maximum (Aid, Heroes' Feast), until a long rest or
     * `endMaxRaise` takes them away. Absent when none is.
     */
    raised: z.int().positive().optional(),
  }),
  /** Hit dice spent, by die: `{ d10: 1 }`. */
  hitDiceSpent: z.partialRecord(
    z.templateLiteral(['d', z.literal(HIT_DIE_SIZES)]),
    z.int().nonnegative(),
  ),
  /** Slots spent, by spell level. */
  slotsSpent: z.partialRecord(z.enum(slotLevels as [string, ...string[]]), z.int().nonnegative()),
  /**
   * CONT-92: slots made from sorcery points, by spell level; they are slots beyond the class's
   * table, and a long rest takes them back. Absent when none is made.
   */
  slotsCreated: z
    .partialRecord(z.enum(slotLevels as [string, ...string[]]), z.int().positive())
    .optional(),
  /**
   * CONT-104: the parts of grants whose pick a rest has made swappable (a grant's `swap`), until
   * `swapChoice` reopens it. Absent when none is.
   */
  swapReady: uniqueList(entityPartIdSchema).optional(),
  /** Pact magic slots spent: all of them are of one level. */
  pactSlotsSpent: z.int().nonnegative(),
  /**
   * The death saves of the run at 0 hit points; `stable` once the third success, or first aid,
   * ends the run with the character alive (ENG-58).
   */
  deathSaves: z.strictObject({
    success: deathSaveCountSchema,
    failure: deathSaveCountSchema,
    stable: z.boolean(),
  }),
  /** The spell the character concentrates on. */
  concentration: entityIdSchema.optional(),
  inspiration: z.int().nonnegative(),
  /**
   * ENG-65: knocked out at 1 hit point (2024), until the end of the short rest it started
   * (`resting`), or, once damage interrupted that rest, until hit points or first aid
   * (`interrupted`). Absent when it is not.
   */
  knockedOut: z.enum(['resting', 'interrupted']).optional(),
});

/** Fifth edition's part of a character (SPEC §5.8, ADR 014 item 8). */
export const fifthEditionDataSchema = z
  .strictObject({
    houseRules: houseRulesSchema,
    abilities: abilitiesSchema,
    /**
     * ENG-56: the side whose starting languages count when both give some (ADR 005 item 3.4);
     * no `both`, since a bonus of one kind counts once (ADR 014 item 1).
     */
    languageSource: z.enum(['species', 'background']),
    /** How levels are gained (ADR 010 item 7); the XP total is kept in both modes. */
    advancement: z.strictObject({ mode: z.enum(['xp', 'milestone']), xp: z.int().nonnegative() }),
    /** The species, with the size chosen from its list when it offers more than one. */
    species: z.strictObject({ id: entityIdSchema, size: entityKeySchema.optional() }).optional(),
    background: z.strictObject({ id: entityIdSchema }).optional(),
    /**
     * The base AC calculation the person picked (ENG-47): the module's own, or an `ac.formulas`
     * effect's part. Without it, the highest counts.
     */
    acCalc: z.union([z.literal(EQUIPMENT_AC_CALC), entityPartIdSchema]).optional(),
    classes: classesSchema,
    feats: featsSchema,
    /** Class or subclass id → the spells it knows and has prepared. */
    spells: z.record(entityIdSchema, castingSchema),
    inventory: inventorySchema,
    /**
     * CONT-219: the key of the weapon the character is bonded with (SRD 5.2.1's Pact of the Blade),
     * the weapon's `attacks.<key>` key. It names no item row: a weapon that is not equipped has no
     * attack, so the bond waits. Without it, no weapon is bonded.
     */
    pactWeapon: entityKeySchema.optional(),
    currency: z.record(z.enum(COINS), z.int().nonnegative()),
    state: trackersSchema,
  })
  .superRefine((data, ctx) => {
    const max = data.houseRules.inspirationMax;
    if (data.state.inspiration > max) {
      ctx.addIssue({
        code: 'custom',
        path: ['state', 'inspiration'],
        message: `${data.state.inspiration} is above the house rules' maximum of ${max}.`,
      });
    }
  });
export type FifthEditionData = z.infer<typeof fifthEditionDataSchema>;

/** A fifth-edition character: the core's part, fifth edition's entities and its `systemData`. */
export const fifthEditionCharacterSchema = characterSchemaOf({
  system: FIFTH_EDITION_SYSTEM,
  systemSchemaVersion: FIFTH_EDITION_SCHEMA_VERSION,
  edition: fifthEditionLists.editionSchema,
  entity: fifthEditionEntitySchema,
  systemData: fifthEditionDataSchema,
});
export type FifthEditionCharacter = z.infer<typeof fifthEditionCharacterSchema>;

/** Opens a fifth-edition character as the app opens a file: through the migration frame. */
export const openFifthEditionCharacter = characterOpenerOf(
  fifthEditionCharacterSchema,
  FIFTH_EDITION_CHARACTER_MIGRATIONS,
);
