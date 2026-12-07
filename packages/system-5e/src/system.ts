import {
  chooseEntitiesSchema,
  entityIdSchema,
  entityKeySchema,
  formulaSchema,
  grantBaseSchema,
  listWithUniqueIds,
  slugSchema,
  systemListsOf,
  systemSchemasOf,
  uniqueList,
  withFixedOrChoose,
} from '@grimoire/schema';
import { z } from 'zod';

// Fifth edition's lists and grant kinds, given to the core in ENG-24's steps. The values are
// SPEC §5.2, §5.3 and §5.5's; the bounds were measured in both SRDs (ENG-32 §8, ENG-33 §8).

/** Fifth edition's system id, which its packs and characters name (ADR 004 item 3). */
export const FIFTH_EDITION_SYSTEM = '5e';

/**
 * The stored shape of the module's part of a file: a pack's entities, a character's own entities
 * and its `systemData` (ENG-39). A change to it needs a step in each list of migrations.
 */
export const FIFTH_EDITION_SCHEMA_VERSION = 43;

/** The highest level a class or a character reaches, in both editions. */
export const MAX_LEVEL = 20;

/** The highest spell level; level 0 is a cantrip. */
export const MAX_SPELL_LEVEL = 9;

/** The sizes of a hit die: a class's `hitDie`, a character's spent hit dice. */
export const HIT_DIE_SIZES = [6, 8, 10, 12] as const;

/** The kinds of speed, in feet: a species' speeds, a character's `speed.<kind>` (ENG-14). */
export const SPEED_KINDS = ['walk', 'fly', 'swim', 'climb', 'burrow'] as const;

/** The senses, a range in feet: a character's `senses.<kind>` (CONT-103). */
export const SENSE_KINDS = ['darkvision', 'blindsight', 'tremorsense', 'truesight'] as const;

/**
 * The key of the module's own base AC calculation: the worn armor's, else 10 + DEX (ENG-14). A
 * character pins it, or an `ac.formulas` effect's part id, in `acCalc` (ENG-47).
 */
export const EQUIPMENT_AC_CALC = 'equipment';

/** The groups of armor: an armor's `group`, a character's `armor.<group>` (ENG-44). */
export const ARMOR_GROUPS = ['light', 'medium', 'heavy'] as const;

/**
 * What a spell's healing gives (ENG-53): hit points regained, or temporary hit points. ENG-20
 * changes each with its own action (`applyHealing`, `setTempHp`). CONT-05: `maxHp` raises the hit
 * point maximum and the current hit points by the same amount (Aid, both SRDs; Heroes' Feast,
 * SRD 5.1 and 5.2.1); CONT-76: `raiseMaxHp` stores it (`state.hp.raised`).
 */
export const HEALING_KINDS = ['hp', 'tempHp', 'maxHp'] as const;

/** The coins: a price's unit, a character's money. */
export const COINS = ['cp', 'sp', 'ep', 'gp', 'pp'] as const;

/**
 * Fifth edition's editions, proficiencies and recovery events. ENG-16: a `mastery` proficiency's
 * keys are kinds of weapons (a weapon's `key`) whose mastery property the character uses (2024).
 * ENG-66: `revive` is coming back to life (`revive`): SRD 5.2.1's exhaustion loses a level.
 */
export const fifthEditionLists = systemListsOf({
  editions: ['2014', '2024'],
  proficiencyCategories: ['skill', 'save', 'armor', 'weapon', 'tool', 'language', 'mastery'],
  proficiencyLevels: [0.5, 1, 2],
  recoveryEvents: ['short', 'long', 'dawn', 'turn', 'manual', 'revive'],
  swapEvents: ['long'],
});

/**
 * Spells an entity gives (SPEC §5.5). `ability` is the stat they are cast with; `uses`, their own
 * uses, cast through which they need no slot (ADR 014 item 7). ENG-57: `key` is the key of those
 * uses, a resource of the core (`spellUsesGrants`); the two come together.
 */
export const spellGrantSchema = withFixedOrChoose(
  grantBaseSchema.safeExtend({
    kind: z.literal('spell'),
    fixed: uniqueList(entityIdSchema).optional(),
    choose: chooseEntitiesSchema.optional(),
    ability: entityKeySchema.optional(),
    // CONT-05: the stats the person picks the casting stat from, when the grant does not name one
    // (SRD 5.2.1's elven lineage, gnomish lineage and Magic Initiate: Intelligence, Wisdom or
    // Charisma). CONT-63: one pick for all of an entity's grants that name one (`casting-pick.ts`);
    // `grantCastingStat` reads it, and while nothing is picked a grant with `abilityFrom` names
    // no stat.
    abilityFrom: uniqueList(entityKeySchema).min(2).optional(),
    alwaysPrepared: z.boolean().optional(),
    key: entityKeySchema.optional(),
    uses: fifthEditionLists.usesDefSchema.optional(),
    // CONT-87: how a cast of the grant's spell is paid. `atWill`: no slot and no uses (SRD 5.1's
    // Armor of Shadows). `pactSlot`: one Pact slot and one of the grant's own uses (SRD 5.1's
    // Thief of Five Fates). With neither, the cast spends the grant's uses, or a slot.
    cast: z.enum(['atWill', 'pactSlot']).optional(),
    // CONT-119: how many of the grant's uses one cast spends (a staff's charges); 1 when left out.
    cost: z.int().positive().optional(),
    // CONT-170: the cost grows with the level the spell is cast at: `cost` is for level `from` (the
    // spell's own level when left out), and each level above adds `perLevel` (1 when left out), up
    // to the level `max` (the highest spell level when left out).
    scaling: z
      .strictObject({
        from: z.int().min(1).max(MAX_SPELL_LEVEL).optional(),
        perLevel: z.int().positive().optional(),
        max: z.int().min(1).max(MAX_SPELL_LEVEL).optional(),
      })
      .refine(
        (scale) => scale.from === undefined || scale.max === undefined || scale.max >= scale.from,
        {
          message: '`max` is not below `from`.',
          path: ['max'],
        },
      )
      .optional(),
    // CONT-104: the pick of `choose` may be replaced after each rest of this kind (SRD 5.2.1's High
    // Elf: "whenever you finish a Long Rest, you can replace this cantrip"). The rest marks the pick
    // as swappable (`state.swapReady`); `swapChoice` then reopens the choice.
    swap: z.enum(['long']).optional(),
  }),
)
  .refine((grant) => grant.cost === undefined || grant.uses !== undefined, {
    message: 'Needs `uses` with `cost`.',
    path: ['uses'],
  })
  .refine((grant) => grant.scaling === undefined || grant.cost !== undefined, {
    message: 'Needs `cost` with `scaling`.',
    path: ['cost'],
  })
  .refine((grant) => grant.uses === undefined || grant.key !== undefined, {
    message: 'Needs `key` with `uses`.',
    path: ['key'],
  })
  .refine((grant) => grant.key === undefined || grant.uses !== undefined, {
    message: 'Needs `uses` with `key`.',
    path: ['uses'],
  })
  .refine((grant) => grant.swap === undefined || grant.choose !== undefined, {
    message: 'A pick that may be swapped needs `choose`.',
    path: ['swap'],
  })
  .refine((grant) => grant.cast !== 'atWill' || grant.uses === undefined, {
    message: 'A spell cast at will has no `uses`.',
    path: ['uses'],
  })
  .refine((grant) => grant.cast !== 'pactSlot' || grant.uses !== undefined, {
    message: 'A spell cast with a Pact slot needs `uses`.',
    path: ['uses'],
  })
  .refine((grant) => grant.ability === undefined || grant.abilityFrom === undefined, {
    message: 'Names `ability` or `abilityFrom`, not both.',
    path: ['abilityFrom'],
  })
  .meta({
    dependentRequired: {
      uses: ['key'],
      key: ['uses'],
      cost: ['uses'],
      scaling: ['cost'],
      swap: ['choose'],
    },
    not: { required: ['ability', 'abilityFrom'] },
    allOf: [
      {
        not: {
          required: ['cast', 'uses'],
          properties: { cast: { const: 'atWill' } },
        },
      },
      {
        not: {
          required: ['cast'],
          properties: { cast: { const: 'pactSlot' } },
          not: { required: ['uses'] },
        },
      },
    ],
  });

/** Items an entity gives, each with how many (SPEC §5.5). */
export const itemGrantSchema = withFixedOrChoose(
  grantBaseSchema.safeExtend({
    kind: z.literal('item'),
    fixed: listWithUniqueIds(z.strictObject({ id: entityIdSchema, qty: z.int().positive() }))
      .min(1)
      .optional(),
    choose: chooseEntitiesSchema.optional(),
  }),
);

/**
 * CONT-71: what a class or a background gives at the start, where a person chooses. A `slot` is one
 * choice, and an `option` is what one answer gives: items (`items`, each with how many), items the
 * person picks from a list (`any`: one pick of one item from `from`, with `qty` of it), an amount of
 * money (`gold`), or several of these (SRD 5.2.1: "Choose A or B: (A) items; or (B) 50 GP"; SRD
 * 5.1: "(a) a rapier or (b) a longsword"). A slot with one option is no choice. A package is no
 * fixed `item` grant, since that would give it to a person who takes the gold.
 */
const startingOptionSchema = z
  .strictObject({
    id: slugSchema,
    items: listWithUniqueIds(
      z.strictObject({
        id: entityIdSchema,
        qty: z.int().positive(),
        // CONT-129: the words the SRD prints after the item ("Book (prayers)").
        note: z.string().min(1).optional(),
      }),
    )
      .min(1)
      .optional(),
    any: z
      .array(z.strictObject({ from: uniqueList(entityIdSchema), qty: z.int().positive() }))
      .min(1)
      .optional(),
    gold: z.strictObject({ amount: z.number().positive(), unit: z.enum(COINS) }).optional(),
  })
  .refine(
    (option) => option.items !== undefined || option.any !== undefined || option.gold !== undefined,
    'Needs `items`, `any` or `gold`.',
  )
  .meta({ anyOf: [{ required: ['items'] }, { required: ['any'] }, { required: ['gold'] }] });

/** One choice of a `startingEquipment` grant. */
export const startingSlotSchema = z.strictObject({
  id: slugSchema,
  options: listWithUniqueIds(startingOptionSchema).min(1),
});

/** The starting equipment an entity gives, as choices (CONT-71). */
export const startingEquipmentGrantSchema = grantBaseSchema.safeExtend({
  kind: z.literal('startingEquipment'),
  slots: listWithUniqueIds(startingSlotSchema).min(1),
});

/**
 * Spells an entity adds to the list the person chooses from, and gives none (CONT-71): SRD 5.1's
 * Fiend patron's expanded spell list. `atLevel` is the class level that adds them.
 */
export const expandedSpellsGrantSchema = grantBaseSchema.safeExtend({
  kind: z.literal('expandedSpells'),
  fixed: uniqueList(entityIdSchema),
});

/**
 * CONT-80: a spell slot the person may spend, with no action, to regain one use of the resource
 * `resource` (a key some `resource` grant gives): SRD 5.2.1's Font of Inspiration. The grant gives
 * nothing itself; the sheet reads it (`slotRegainsOf`).
 */
export const slotRegainGrantSchema = grantBaseSchema.safeExtend({
  kind: z.literal('slotRegain'),
  resource: entityKeySchema,
});

/** The spell levels as record keys, `"1"` to `"9"`. */
const spellLevelKeys = Array.from({ length: MAX_SPELL_LEVEL }, (_, at) => `${at + 1}`) as [
  string,
  ...string[],
];

/**
 * CONT-92: a spell slot the person may spend to gain points of the resource `resource` equal to the
 * slot's level (SRD 5.1's Flexible Casting, SRD 5.2.1's Font of Magic). It gives nothing itself;
 * the sheet reads it (`slotToResourceOf`).
 */
export const slotToResourceGrantSchema = grantBaseSchema.safeExtend({
  kind: z.literal('slotToResource'),
  resource: entityKeySchema,
});

/**
 * CONT-92: points of `resource` the person may spend to create one spell slot of a level in
 * `slots`, each with its `cost` and, in SRD 5.2.1, the least level of the class `class` that can
 * create it (`minLevel`). The slot lasts to the next long rest. It gives nothing itself.
 */
export const resourceToSlotGrantSchema = grantBaseSchema.safeExtend({
  kind: z.literal('resourceToSlot'),
  resource: entityKeySchema,
  class: entityKeySchema.optional(),
  slots: z.partialRecord(
    z.enum(spellLevelKeys),
    z.strictObject({ cost: z.int().min(1), minLevel: z.int().min(1).max(MAX_LEVEL).optional() }),
  ),
});

/**
 * CONT-92: the person may regain spent points of `resource`, no more than the number `limit`
 * (a formula) gives, by spending one use of the resource `uses` (SRD 5.2.1's Sorcerous
 * Restoration). It gives nothing itself.
 */
export const resourceRestoreGrantSchema = grantBaseSchema.safeExtend({
  kind: z.literal('resourceRestore'),
  resource: entityKeySchema,
  uses: entityKeySchema,
  limit: formulaSchema,
});

/**
 * CONT-197: one use of the resource `resource` lets the person cast a spell of level 1 or more
 * without a spell slot, no more than once between the resource's recoveries: SRD 5.2.1's Natural
 * Recovery ("one of the level 1+ spells that you have prepared from your Circle Spells feature
 * without expending a spell slot"). `from` names the entities whose always-prepared `spell` grants
 * give the spells it may cast. It gives nothing itself; the cast panel reads it (`freeCastsOf`) and
 * `castSpell` spends the use.
 */
export const freeCastGrantSchema = grantBaseSchema.safeExtend({
  kind: z.literal('freeCast'),
  resource: entityKeySchema,
  from: uniqueList(entityIdSchema).min(1),
});

/**
 * CONT-223: after a Short Rest the person may choose spent spell slots to give back, their levels
 * added together no more than `budget` (a formula) and none above level `maxLevel`, by spending one
 * use of the resource `resource` (SRD 5.2.1's Natural Recovery and Arcane Recovery). It gives
 * nothing itself; the sheet reads it (`slotRecoveriesOf`) and `recoverSlots` runs it.
 */
export const slotRecoveryGrantSchema = grantBaseSchema.safeExtend({
  kind: z.literal('slotRecovery'),
  resource: entityKeySchema,
  budget: formulaSchema,
  maxLevel: z.int().min(1).max(MAX_SPELL_LEVEL),
});

/** Fifth edition's grants, prerequisites, entity base and core types. */
export const fifthEdition = systemSchemasOf(fifthEditionLists, [
  spellGrantSchema,
  itemGrantSchema,
  startingEquipmentGrantSchema,
  expandedSpellsGrantSchema,
  slotRegainGrantSchema,
  slotToResourceGrantSchema,
  resourceToSlotGrantSchema,
  resourceRestoreGrantSchema,
  freeCastGrantSchema,
  slotRecoveryGrantSchema,
]);
