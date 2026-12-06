import {
  entityIdSchema,
  entityKeySchema,
  formulaSchema,
  l10nSchema,
  listWithUnique,
  listWithUniqueIds,
  systemEntitySchemaOf,
  uniqueList,
  visibleTextSchema,
} from '@grimoire/schema';
import { z } from 'zod';
import {
  ARMOR_GROUPS,
  COINS,
  fifthEdition,
  HEALING_KINDS,
  HIT_DIE_SIZES,
  MAX_LEVEL,
  MAX_SPELL_LEVEL,
  SPEED_KINDS,
} from './system';

// ENG-32: fifth edition's entity types (SPEC §5.3), each built on the system's base, so its
// editions, grant kinds and proficiencies are checked by fifth edition's lists. What an entity
// gives is its `grants`, the only place the core reads it (ENG-11): SPEC's fields that list given
// entities (a class's features, a species' traits, a background's feat, a feature's origin and
// uses) are written as grants instead (ENG-32 §4). Distances are feet and weights pounds.
// ENG-38: a check JSON Schema can say carries its JSON Schema form beside it, in `.meta()`, so the
// published file refuses what Zod refuses; the others are lines in its description (`pack.ts`).

const base = fifthEdition.entityBaseSchema;

/** A class level, or a character's: 1 to 20. */
export const levelSchema = z.int().min(1).max(MAX_LEVEL);

/** One whole number per class level, from level 1 at index 0. */
const levelColumnSchema = z.array(z.int().nonnegative()).length(MAX_LEVEL);

/** A price: an amount of one coin. */
const costSchema = z.strictObject({
  amount: z.number().positive(),
  unit: z.enum(COINS),
});

/** Damage of one type: a roll formula and the damage type's key. */
const damageSchema = z.strictObject({
  formula: formulaSchema,
  type: entityKeySchema,
});

/**
 * A spell's healing: a roll formula and what it gives (`HEALING_KINDS`). CONT-05: `hitDice` is the
 * most unexpended Hit Dice of the target that are rolled and added to the formula (SRD 5.2.1's
 * Arcane Vigor: one or two, so `2`; dnd5e `spells24`).
 */
const healingSchema = z.strictObject({
  formula: formulaSchema,
  kind: z.enum(HEALING_KINDS),
  hitDice: z.int().positive().optional(),
});

/** Speeds in feet, by kind; at least one. */
const speedSchema = z
  .partialRecord(z.enum(SPEED_KINDS), z.int().nonnegative())
  .refine((speed) => Object.keys(speed).length > 0, 'Needs at least one speed.')
  .meta({ minProperties: 1 });

/** A species: its sizes to choose from, its speeds, its creature type. */
export const speciesDefSchema = base.safeExtend({
  type: z.literal('species'),
  size: uniqueList(entityKeySchema),
  speed: speedSchema,
  creatureType: entityKeySchema.optional(),
});
export type SpeciesDef = z.infer<typeof speciesDefSchema>;

/** A lineage of a species: a species' fields, each only where the lineage has its own. */
export const lineageDefSchema = base.safeExtend({
  type: z.literal('lineage'),
  size: uniqueList(entityKeySchema).optional(),
  speed: speedSchema.optional(),
  creatureType: entityKeySchema.optional(),
});
export type LineageDef = z.infer<typeof lineageDefSchema>;

/** How a class or subclass casts spells (SPEC §5.3 `SpellcastingDef`). */
export const spellcastingDefSchema = z.strictObject({
  ability: entityKeySchema,
  progression: z.enum(['full', 'half', 'third', 'pact', 'none']),
  preparation: z.enum(['prepared', 'known', 'spellbook']),
  preparedCount: z.union([formulaSchema, levelColumnSchema]).optional(),
  cantripsKnown: levelColumnSchema.optional(),
  spellsKnown: levelColumnSchema.optional(),
  /** Per class level, the slots of spell levels 1 to 9; a pact magic row has them at one level. */
  slotsTable: z
    .array(z.array(z.int().nonnegative()).max(MAX_SPELL_LEVEL))
    .length(MAX_LEVEL)
    .optional(),
  spellList: z
    .strictObject({
      classKey: entityKeySchema.optional(),
      tag: visibleTextSchema.optional(),
    })
    .refine(
      (list) => list.classKey !== undefined || list.tag !== undefined,
      'Needs `classKey`, `tag` or both.',
    )
    .meta({ anyOf: [{ required: ['classKey'] }, { required: ['tag'] }] }),
  ritual: z.boolean().optional(),
});
export type SpellcastingDef = z.infer<typeof spellcastingDefSchema>;

/** One row of a class's table: its columns, read as `@classes.<key>.table.<column>`. */
const classLevelSchema = z.strictObject({
  level: levelSchema,
  table: z.record(entityKeySchema, z.union([z.number(), visibleTextSchema])).optional(),
  abilityScoreImprovement: z.boolean().optional(),
});

/** What a class asks of, and gives, a character who takes it as a later class. */
const multiclassSchema = z
  .strictObject({
    prerequisites: z.array(fifthEdition.prerequisiteSchema).min(1).optional(),
    grants: listWithUniqueIds(fifthEdition.grantSchema).min(1).optional(),
  })
  .refine(
    (multiclass) => multiclass.prerequisites !== undefined || multiclass.grants !== undefined,
    'Needs `prerequisites`, `grants` or both.',
  )
  .meta({ anyOf: [{ required: ['prerequisites'] }, { required: ['grants'] }] });

/** A class. Its features are its `entity` grants, each at its `atLevel`. */
export const classDefSchema = base
  .safeExtend({
    type: z.literal('class'),
    key: entityKeySchema,
    hitDie: z.literal(HIT_DIE_SIZES),
    primaryAbilities: uniqueList(entityKeySchema).optional(),
    saves: uniqueList(entityKeySchema),
    subclassLevel: levelSchema,
    levels: listWithUnique(classLevelSchema, 'level').min(1).optional(),
    spellcasting: spellcastingDefSchema.optional(),
    multiclass: multiclassSchema.optional(),
  })
  .superRefine((entity, ctx) => {
    // A choice is kept under `<entityId>#<grantId>`, so two grants of one class need two ids.
    const own = new Set((entity.grants ?? []).map((grant) => grant.id));
    for (const [index, grant] of (entity.multiclass?.grants ?? []).entries()) {
      if (own.has(grant.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['multiclass', 'grants', index, 'id'],
          message: `The id "${grant.id}" is also one of the class's own grants.`,
        });
      }
    }
  });
export type ClassDef = z.infer<typeof classDefSchema>;

/** A subclass of the class whose key is `classKey`. Its features are its grants. */
export const subclassDefSchema = base.safeExtend({
  type: z.literal('subclass'),
  key: entityKeySchema,
  classKey: entityKeySchema,
  spellcasting: spellcastingDefSchema.optional(),
  // CONT-71: the subclass's own table (SRD 5.1's Lore bard's secrets, Devotion paladin's aura),
  // read as `@classes.<classKey>.subclass.table.<column>` by the class level it is had at.
  levels: listWithUnique(classLevelSchema, 'level').min(1).optional(),
});
export type SubclassDef = z.infer<typeof subclassDefSchema>;

/** A background. Its stats, feat and proficiencies are its grants. */
export const backgroundDefSchema = base.safeExtend({
  type: z.literal('background'),
});
export type BackgroundDef = z.infer<typeof backgroundDefSchema>;

/**
 * When a feature or a feat is used (SPEC §5.2): the Turn tab groups by it. SHEET-76: `oncePerTurn`
 * is a timing of its own, for what may be done once on each turn, as a weapon hit's second roll.
 */
export const activationSchema = z.enum([
  'action',
  'bonus',
  'reaction',
  'free',
  'passive',
  'oncePerTurn',
  'special',
]);
export type Activation = z.infer<typeof activationSchema>;

/** A feat. SHEET-76: it may say when it is used, as a feature does. */
export const featDefSchema = base.safeExtend({
  type: z.literal('feat'),
  category: entityKeySchema.optional(),
  // SRD 5.2.1's Ability Score Improvement, Magic Initiate and Skilled are repeatable. CONT-66 gives
  // each take its own choices.
  repeatable: z.boolean().optional(),
  activation: activationSchema.optional(),
});
export type FeatDef = z.infer<typeof featDefSchema>;

/** A feature of a class, species, background, feat or item. Its uses are a `resource` grant. */
export const featureDefSchema = base.safeExtend({
  type: z.literal('feature'),
  // CONT-210: SRD 5.2.1's Agonizing Blast may be picked again, for another cantrip. A repeatable
  // feature picked twice from one choice is taken twice, each take with choices of its own.
  repeatable: z.boolean().optional(),
  activation: activationSchema.optional(),
});
export type FeatureDef = z.infer<typeof featureDefSchema>;

/**
 * A JSON Schema form: `needs` are required when `field` holds `value`, and refused when it holds
 * another.
 */
function onlyWhen(field: string, value: string, needs: readonly string[]) {
  return {
    anyOf: [
      { properties: { [field]: { const: value } }, required: [...needs] },
      {
        properties: {
          [field]: { not: { const: value } },
          ...Object.fromEntries(needs.map((need) => [need, false])),
        },
      },
    ],
  };
}

/** How far a spell reaches; a `distance` range alone has a distance. */
const spellRangeSchema = z
  .strictObject({
    kind: z.enum(['self', 'touch', 'distance', 'sight', 'unlimited', 'special']),
    distance: z.int().positive().optional(),
    area: z.strictObject({ shape: entityKeySchema, size: z.int().positive() }).optional(),
  })
  .refine((range) => (range.kind === 'distance') === (range.distance !== undefined), {
    message: 'A `distance` range needs `distance`; no other range has one.',
    path: ['distance'],
  })
  .meta(onlyWhen('kind', 'distance', ['distance']));

/** How long a spell lasts; a `timed` duration alone has a value and a unit. */
const spellDurationSchema = z
  .strictObject({
    // CONT-05: `untilDispelledOrTriggered` is SRD 5.2.1's "Until dispelled or triggered" (Glyph of
    // Warding, Symbol), which `untilDispelled` does not say.
    kind: z.enum(['instant', 'timed', 'untilDispelled', 'untilDispelledOrTriggered', 'special']),
    value: z.int().positive().optional(),
    unit: z.enum(['round', 'minute', 'hour', 'day']).optional(),
  })
  .refine(
    (duration) =>
      duration.kind === 'timed'
        ? duration.value !== undefined && duration.unit !== undefined
        : duration.value === undefined && duration.unit === undefined,
    'A `timed` duration needs `value` and `unit`; no other duration has them.',
  )
  .meta(onlyWhen('kind', 'timed', ['value', 'unit']));

/** A spell's components; a material's cost and whether it is used up need the material. */
const spellComponentsSchema = z
  .strictObject({
    v: z.boolean(),
    s: z.boolean(),
    m: l10nSchema.optional(),
    mCost: costSchema.optional(),
    mConsumed: z.boolean().optional(),
  })
  .refine(
    (components) =>
      components.m !== undefined ||
      (components.mCost === undefined && components.mConsumed === undefined),
    '`mCost` and `mConsumed` need `m`.',
  )
  .meta({ dependentRequired: { mCost: ['m'], mConsumed: ['m'] } });

/** A JSON Schema form: a `scaling` of this kind. */
function scalingKind(kind: string) {
  return { type: 'object', properties: { kind: { const: kind } } };
}

/**
 * How a spell's dice grow (ADR 014 item 6), the slot or character level above its own adding
 * `formula`. CONT-05: `every` is the step in slot levels when it is more than one (SRD 5.1's
 * Flame Blade and Spiritual Weapon: "for every two slot levels above 2nd", so `2`); `damageTypes`
 * names the damage that gains the dice, all of it when absent (Flame Strike's fire and radiant),
 * and `pickOne` says the caster picks one of them (SRD 5.1's Flame Strike: "fire damage or radiant
 * damage, your choice"; SRD 5.2.1's grows both).
 */
const spellScalingSchema = z
  .strictObject({
    kind: z.enum(['cantrip', 'slot']),
    formula: formulaSchema,
    every: z.int().min(2).optional(),
    damageTypes: uniqueList(entityKeySchema).optional(),
    pickOne: z.boolean().optional(),
  })
  .refine((scaling) => scaling.every === undefined || scaling.kind === 'slot', {
    message: '`every` is a step in slot levels; only `slot` scaling has it.',
    path: ['every'],
  })
  .refine((scaling) => scaling.pickOne !== true || (scaling.damageTypes?.length ?? 0) >= 2, {
    message: '`pickOne` needs `damageTypes` with two or more.',
    path: ['pickOne'],
  })
  .meta({
    allOf: [
      {
        anyOf: [{ not: { required: ['every'] } }, { properties: { kind: { const: 'slot' } } }],
      },
      {
        anyOf: [
          {
            not: {
              required: ['pickOne'],
              properties: { pickOne: { const: true } },
            },
          },
          {
            required: ['damageTypes'],
            properties: { damageTypes: { type: 'array', minItems: 2 } },
          },
        ],
      },
    ],
  });

/**
 * One step of a cantrip's growth that its `scaling` cannot hold (ENG-50, CONT-05). From
 * `atLevel` of the character, until a later step: `beams` is how many beams or missiles it makes
 * (SRD 5.2.1's Eldritch Blast: 2, 3, 4 at 5, 11, 17); `die` replaces its damage die (Shillelagh:
 * d10, d12, 2d6 at 5, 11, 17); `range` replaces its range, in feet (Spare the Dying: 30, 60, 120);
 * `extraDamage` adds a damage (True Strike's Radiant 1d6, 2d6, 3d6 at 5, 11, 17).
 */
const cantripUpgradeSchema = z
  .strictObject({
    atLevel: levelSchema,
    beams: z.int().positive().optional(),
    die: formulaSchema.optional(),
    range: z.int().positive().optional(),
    extraDamage: damageSchema.optional(),
  })
  .refine(
    (step) =>
      step.beams !== undefined ||
      step.die !== undefined ||
      step.range !== undefined ||
      step.extraDamage !== undefined,
    'Needs `beams`, `die`, `range` or `extraDamage`.',
  )
  .meta({
    anyOf: [
      { required: ['beams'] },
      { required: ['die'] },
      { required: ['range'] },
      { required: ['extraDamage'] },
    ],
  });

/**
 * CONT-78: a damage a spell does on a later occasion, beside the `damage` it does when it takes
 * effect. `when` says which: `nextTurn`, at the end of the target's next turn (Acid Arrow, Vitriolic
 * Sphere); `eachTurn`, on each of the target's turns while the spell lasts (Weird); `round`, on the
 * spell's own rounds `rounds.from` to `rounds.to` (Storm of Vengeance's rounds 2 to 10, Tsunami's
 * later rounds, which `reducedBy` takes from each round); `event`, whenever the words' event
 * happens again (Wall of Ice's sheet of frigid air). `growth` joins it once for each slot level
 * above the spell's own.
 */
const laterDamageSchema = z
  .strictObject({
    formula: formulaSchema,
    type: entityKeySchema,
    when: z.enum(['nextTurn', 'eachTurn', 'round', 'event']),
    rounds: z
      .strictObject({ from: z.int().min(2), to: z.int().min(2).optional() })
      .refine((rounds) => rounds.to === undefined || rounds.to >= rounds.from, {
        message: 'The last round is before the first.',
        path: ['to'],
      })
      .optional(),
    growth: formulaSchema.optional(),
    reducedBy: formulaSchema.optional(),
  })
  .refine((later) => (later.when === 'round') === (later.rounds !== undefined), {
    message: '`rounds` goes with `when: "round"`, and only with it.',
    path: ['rounds'],
  })
  .refine((later) => later.reducedBy === undefined || later.when === 'round', {
    message: '`reducedBy` is a drop from round to round; only `round` damage has it.',
    path: ['reducedBy'],
  })
  .meta({
    allOf: [
      {
        anyOf: [
          { required: ['rounds'], properties: { when: { const: 'round' } } },
          {
            not: { required: ['rounds'] },
            properties: { when: { not: { const: 'round' } } },
          },
        ],
      },
      {
        anyOf: [{ not: { required: ['reducedBy'] } }, { properties: { when: { const: 'round' } } }],
      },
    ],
  });
export type SpellLaterDamage = z.infer<typeof laterDamageSchema>;

/**
 * CONT-78: one option of a spell's `damageOptions`: the damage it does when it takes effect, what
 * joins that damage for each slot level above the spell's own (`growth`; Arcane Hand's Clenched
 * Fist 2d8, its Grasping Hand 2d6), and what it does later.
 */
const damageOptionSchema = z
  .strictObject({
    key: entityKeySchema,
    damage: z.array(damageSchema).min(1).optional(),
    growth: formulaSchema.optional(),
    laterDamage: z.array(laterDamageSchema).min(1).optional(),
  })
  .refine((option) => option.damage !== undefined || option.laterDamage !== undefined, {
    message: 'An option with no `damage` and no `laterDamage` has nothing to list.',
    path: ['damage'],
  })
  .refine((option) => option.growth === undefined || option.damage !== undefined, {
    message: "`growth` joins the option's `damage`; it needs one.",
    path: ['growth'],
  })
  .meta({
    allOf: [
      { anyOf: [{ required: ['damage'] }, { required: ['laterDamage'] }] },
      { anyOf: [{ not: { required: ['growth'] } }, { required: ['damage'] }] },
    ],
  });

/**
 * CONT-78: damage that is one of several. `pick` says who picks: the `caster` when the spell is
 * cast (Fire Shield's warm or chill shield, Arcane Hand's effect of the turn); `random`, a die the
 * words roll for each target (Prismatic Spray's color); `each`, every option in turn (Prismatic
 * Wall's layers). An option with no damage is not listed. The spell's `damage`, where it has one,
 * stays what the source lists, for a reader that does not know this field.
 */
const damageOptionsSchema = z
  .strictObject({
    pick: z.enum(['caster', 'random', 'each']),
    options: listWithUnique(damageOptionSchema, 'key').min(1),
  })
  .refine((options) => options.pick === 'caster' || options.options.length >= 2, {
    message: 'A random pick or a pass through each option needs two options or more.',
    path: ['options'],
  })
  .meta({
    anyOf: [
      { properties: { pick: { const: 'caster' } } },
      { properties: { options: { type: 'array', minItems: 2 } } },
    ],
  });

/**
 * A spell. Level 0 is a cantrip. `scaling` is how its dice grow (ADR 014 item 6): a cantrip's with
 * the character's level, another spell's with the slot it is cast with. `healing` is what it heals
 * (ENG-53). In its roll formulas, `@mod` is the modifier of the stat it is cast with.
 */
export const spellDefSchema = base
  .safeExtend({
    type: z.literal('spell'),
    level: z.int().min(0).max(MAX_SPELL_LEVEL),
    school: entityKeySchema,
    castingTime: z.strictObject({
      value: z.int().positive(),
      unit: z.enum(['action', 'bonus', 'reaction', 'minute', 'hour']),
      note: l10nSchema.optional(),
    }),
    range: spellRangeSchema,
    components: spellComponentsSchema,
    duration: spellDurationSchema,
    concentration: z.boolean(),
    ritual: z.boolean(),
    classes: uniqueList(entityKeySchema),
    // CONT-125: the subclasses that have the spell, as SRD 5.1 lists them (a subclass's `key`).
    subclasses: uniqueList(entityKeySchema).optional(),
    attack: z.enum(['melee', 'ranged']).optional(),
    save: entityKeySchema.optional(),
    damage: z.array(damageSchema).min(1).optional(),
    healing: healingSchema.optional(),
    // CONT-05: what it heals at the start of each of the target's turns (Heroism's temporary hit
    // points; Regenerate's 1 hit point, beside its `healing` of 4d8 + 15), and a cantrip's growth
    // that `scaling` cannot hold, by character level.
    healingEachTurn: healingSchema.optional(),
    // CONT-78: damage of a later turn or round, and damage that is one of several options.
    laterDamage: z.array(laterDamageSchema).min(1).optional(),
    damageOptions: damageOptionsSchema.optional(),
    scaling: spellScalingSchema.optional(),
    upgrades: listWithUnique(cantripUpgradeSchema, 'atLevel').min(1).optional(),
  })
  .refine(
    (spell) =>
      spell.scaling === undefined || (spell.scaling.kind === 'cantrip') === (spell.level === 0),
    {
      message: 'A cantrip scales by `cantrip`, a spell of level 1 or more by `slot`.',
      path: ['scaling', 'kind'],
    },
  )
  .refine((spell) => spell.upgrades === undefined || spell.level === 0, {
    message: 'Only a cantrip has `upgrades`.',
    path: ['upgrades'],
  })
  .meta({
    anyOf: [
      { properties: { level: { const: 0 }, scaling: scalingKind('cantrip') } },
      {
        properties: {
          level: { not: { const: 0 } },
          scaling: scalingKind('slot'),
          upgrades: false,
        },
      },
    ],
  });
export type SpellDef = z.infer<typeof spellDefSchema>;

/** A range in feet, the long one no shorter than the normal one. */
const rangeSchema = z
  .strictObject({
    normal: z.int().positive(),
    long: z.int().positive().optional(),
  })
  .refine((range) => range.long === undefined || range.long >= range.normal, {
    message: 'The long range is below the normal one.',
    path: ['long'],
  });

/** A weapon's numbers. */
const weaponSchema = z.strictObject({
  group: z.enum(['simple', 'martial']),
  kind: z.enum(['melee', 'ranged']),
  damage: damageSchema.optional(),
  versatile: formulaSchema.optional(),
  properties: uniqueList(entityKeySchema).optional(),
  range: rangeSchema.optional(),
  // CONT-70: the range a thrown weapon has when it is thrown (a dagger 20/60), beside its `range`
  // for the weapons that have one (a net's 5/15 stands alone).
  throwRange: rangeSchema.optional(),
  // CONT-82: the item a ranged weapon shoots (SRD 5.2.1's blowgun shoots needles), an item id.
  ammunition: entityIdSchema.optional(),
  mastery: entityKeySchema.optional(),
  // CONT-05: the kind of weapon a magic weapon is, a weapon's `key` ("Longsword, +1" has `longsword`;
  // dnd5e `type.baseItem`), so a proficiency or a mastery by that key still finds it. CONT-67: the
  // weapon's proficiency, its mastery and a filter's `proficient` read it (`weaponKeys`).
  baseKey: entityKeySchema.optional(),
});

/** Armor's numbers. `dexCap` is the most Dexterity adds: `null` for no cap, 0 for none. */
const armorSchema = z.strictObject({
  group: z.enum(ARMOR_GROUPS),
  baseAC: z.int().positive(),
  dexCap: z.int().nonnegative().nullable(),
  strRequirement: z.int().positive().optional(),
  stealthDisadvantage: z.boolean().optional(),
  // CONT-70: minutes to put the armor on and to take it off (SRD 5.2.1's armor table).
  donMinutes: z.int().positive().optional(),
  doffMinutes: z.int().positive().optional(),
});

/**
 * CONT-70: a mount's or vehicle's pace and load. `amount` is feet for the time named in `per`: a
 * mount's feet each round, a vehicle's feet each hour (SRD 5.1 gives it in miles an hour, and a
 * mile is 5,280 feet). `capacity` is the carrying capacity in pounds.
 */
const transportSchema = z.strictObject({
  speed: z.strictObject({
    amount: z.number().positive(),
    per: z.enum(['round', 'hour']),
  }),
  capacity: z.number().positive().optional(),
});

/**
 * CONT-70: what a tool does in SRD 5.2.1. `ability` is the stat its checks use (a key);
 * `craft` the items it makes; `utilize` the actions it is used for, each with the DC of its check.
 */
const toolSchema = z.strictObject({
  ability: entityKeySchema,
  craft: uniqueList(entityIdSchema).optional(),
  utilize: z
    .array(z.strictObject({ name: l10nSchema, dc: z.int().positive() }))
    .min(1)
    .optional(),
});

/** CONT-196: the fields of an armor's block a magic item made of it may clear. */
const ARMOR_CLEARABLE = ['strRequirement', 'stealthDisadvantage'] as const;

/**
 * CONT-121: a magic weapon or armor whose base item the person picks ("any sword"). It is an item of
 * the category `gear` until its inventory row names a `base` that fits: an item of `category`, with
 * one of the keys in `of` when it lists any, and of `kind` when it names one (weapons). The picked
 * item's block is the magic item's own block, and its `key` the base of the attack's key.
 */
const magicBaseSchema = z
  .strictObject({
    // CONT-195: a shield (Shield +1 to +3, Shield of Missile Attraction) or an ammunition (+1 to +3).
    category: z.enum(['weapon', 'armor', 'shield', 'ammunition']),
    of: uniqueList(entityKeySchema).optional(),
    kind: z.enum(['melee', 'ranged']).optional(),
    // CONT-196: the numbers of the picked armor the magic item takes away (Mithral Armor has no
    // Strength requirement and no stealth disadvantage, whatever armor it is made of).
    clears: uniqueList(z.enum(ARMOR_CLEARABLE)).min(1).optional(),
  })
  .refine((base) => base.kind === undefined || base.category === 'weapon', {
    message: 'Only a weapon has a `kind`.',
    path: ['kind'],
  })
  .refine((base) => base.clears === undefined || base.category === 'armor', {
    message: 'Only an armor has `clears`.',
    path: ['clears'],
  });
export type MagicBase = z.infer<typeof magicBaseSchema>;

/** Which block each category needs; no other category has it. */
const ITEM_BLOCKS = [
  {
    block: 'weapon',
    category: 'weapon',
    needs: 'A weapon needs its `weapon` block.',
  },
  {
    block: 'armor',
    category: 'armor',
    needs: 'Armor needs its `armor` block.',
  },
] as const;

/** An item. A shield is the category `shield` with an effect on `ac.bonus` (SPEC §5.3). */
export const itemDefSchema = base
  .safeExtend({
    type: z.literal('item'),
    category: z.enum([
      'weapon',
      'armor',
      'shield',
      'gear',
      'tool',
      'consumable',
      'ammunition',
      'focus',
      'pack',
      'treasure',
      // CONT-05: mounts and other animals, tack, harness and drawn vehicles, waterborne vehicles:
      // SRD 5.1's equipment category `mounts-and-vehicles` (40 entries).
      'transport',
    ]),
    weight: z.number().positive().optional(),
    cost: costSchema.optional(),
    // CONT-70: how many pieces one item is: a bundle of 20 arrows is one item with `quantity` 20.
    quantity: z.int().positive().optional(),
    // CONT-82: the item a bundle is kept in (SRD 5.2.1's arrows in a quiver), an item id.
    storage: entityIdSchema.optional(),
    weapon: weaponSchema.optional(),
    armor: armorSchema.optional(),
    // CONT-70: no category rule, since SRD 5.2.1's disguise kit is gear with a tool's checks.
    tool: toolSchema.optional(),
    transport: transportSchema.optional(),
    magic: z
      .strictObject({
        rarity: entityKeySchema,
        attunement: z.union([z.boolean(), l10nSchema]).optional(),
        bonus: z.int().optional(),
        base: magicBaseSchema.optional(),
      })
      .optional(),
  })
  .superRefine((item, ctx) => {
    // CONT-195: the source's own category of a magic shield or ammunition is the base's, so it may
    // stay; a weapon or armor of a base the person picks is `gear`.
    const own = item.magic?.base?.category;
    const keeps = (own === 'shield' || own === 'ammunition') && item.category === own;
    if (own !== undefined && item.category !== 'gear' && !keeps) {
      ctx.addIssue({
        code: 'custom',
        path: ['magic', 'base'],
        message:
          "An item whose base is picked is `gear`, or of the base's category; the picked base gives its category.",
      });
    }
    for (const { block, category, needs } of ITEM_BLOCKS) {
      const has = item[block] !== undefined;
      if (has === (item.category === category)) continue;
      ctx.addIssue({
        code: 'custom',
        path: [block],
        message: has ? `Only the category \`${category}\` has a \`${block}\` block.` : needs,
      });
    }
  })
  .meta({
    allOf: ITEM_BLOCKS.map(({ block, category }) => onlyWhen('category', category, [block])),
  });
export type ItemDef = z.infer<typeof itemDefSchema>;

// The simple types have no fields of their own; other entities name each one by its key.

/** A language, named by key in a `language` proficiency. */
export const languageDefSchema = base.safeExtend({
  type: z.literal('language'),
  key: entityKeySchema,
});
export type LanguageDef = z.infer<typeof languageDefSchema>;

/** A damage type, named by key in a damage's `type`. */
export const damageTypeDefSchema = base.safeExtend({
  type: z.literal('damageType'),
  key: entityKeySchema,
});
export type DamageTypeDef = z.infer<typeof damageTypeDefSchema>;

/** A weapon property, named by key in a weapon's `properties`. */
export const weaponPropertyDefSchema = base.safeExtend({
  type: z.literal('weaponProperty'),
  key: entityKeySchema,
});
export type WeaponPropertyDef = z.infer<typeof weaponPropertyDefSchema>;

/** A weapon mastery property, named by key in a weapon's `mastery`. */
export const weaponMasteryDefSchema = base.safeExtend({
  type: z.literal('weaponMastery'),
  key: entityKeySchema,
});
export type WeaponMasteryDef = z.infer<typeof weaponMasteryDefSchema>;

/** A kind of tool, named by key in a `tool` proficiency. */
export const toolKindDefSchema = base.safeExtend({
  type: z.literal('toolKind'),
  key: entityKeySchema,
});
export type ToolKindDef = z.infer<typeof toolKindDefSchema>;

// SHEET-08: the keys fields of other types name, given a simple type each so the screen shows the
// entry's name for the key. A rule's `icon` names a picture, which the skin draws (ADR 015).

/** A creature size, named by key in a species' or lineage's `size`. */
export const sizeDefSchema = base.safeExtend({
  type: z.literal('size'),
  key: entityKeySchema,
});
export type SizeDef = z.infer<typeof sizeDefSchema>;

/** A creature type, named by key in a species' or lineage's `creatureType`. */
export const creatureTypeDefSchema = base.safeExtend({
  type: z.literal('creatureType'),
  key: entityKeySchema,
});
export type CreatureTypeDef = z.infer<typeof creatureTypeDefSchema>;

/** A school of magic, named by key in a spell's `school`. */
export const spellSchoolDefSchema = base.safeExtend({
  type: z.literal('spellSchool'),
  key: entityKeySchema,
});
export type SpellSchoolDef = z.infer<typeof spellSchoolDefSchema>;

/** A magic item's rarity, named by key in an item's `magic.rarity`. */
export const itemRarityDefSchema = base.safeExtend({
  type: z.literal('itemRarity'),
  key: entityKeySchema,
});
export type ItemRarityDef = z.infer<typeof itemRarityDefSchema>;

/** The shape of an area of effect, named by key in a spell's `range.area.shape`. */
export const areaShapeDefSchema = base.safeExtend({
  type: z.literal('areaShape'),
  key: entityKeySchema,
});
export type AreaShapeDef = z.infer<typeof areaShapeDefSchema>;

/** A category of feats, named by key in a feat's `category` and in a choice's filter. */
export const featCategoryDefSchema = base.safeExtend({
  type: z.literal('featCategory'),
  key: entityKeySchema,
});
export type FeatCategoryDef = z.infer<typeof featCategoryDefSchema>;

/** A topic of Quick rules, named by key in a rule's `topic`. */
export const ruleTopicDefSchema = base.safeExtend({
  type: z.literal('ruleTopic'),
  key: entityKeySchema,
});
export type RuleTopicDef = z.infer<typeof ruleTopicDefSchema>;

/** A rule, shown in Quick rules under its topic, with an icon when it has one (ADR 014 item 5). */
export const ruleDefSchema = base.safeExtend({
  type: z.literal('rule'),
  topic: entityKeySchema,
  icon: entityKeySchema.optional(),
});
export type RuleDef = z.infer<typeof ruleDefSchema>;

/**
 * What limits a monster's use of an ability (CONT-06): a number of times a day (and in its lair), a
 * die that brings it back (`min` or more on `dice`), or a rest that brings it back.
 */
const monsterUsageSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('perDay'),
    times: z.int().positive(),
    inLair: z.int().positive().optional(),
  }),
  z.strictObject({
    kind: z.literal('recharge'),
    dice: formulaSchema,
    min: z.int().positive(),
  }),
  z.strictObject({
    kind: z.literal('rest'),
    rests: uniqueList(entityKeySchema),
  }),
]);

/**
 * A monster's spellcasting (CONT-116): the stat it casts with, the numbers the source gives (the DC,
 * the attack bonus, a caster's level, the class its list is from, the slots of each spell level) and
 * the spells it names, each an id of a `spell` entity. A spell is cast at will, a number of times a
 * day, or by the slots (no `usage`); `notes` is the source's words for it ("Self only").
 */
const monsterSpellSchema = z.strictObject({
  spell: entityIdSchema,
  level: z.int().nonnegative(),
  usage: z
    .discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('atWill') }),
      z.strictObject({ kind: z.literal('perDay'), times: z.int().positive() }),
    ])
    .optional(),
  notes: l10nSchema.optional(),
});

const monsterSpellcastingSchema = z.strictObject({
  ability: entityKeySchema,
  dc: z.int().positive().optional(),
  attackBonus: z.int().optional(),
  level: z.int().positive().optional(),
  school: entityKeySchema.optional(),
  components: uniqueList(entityKeySchema).optional(),
  slots: z.record(z.string().regex(/^[1-9]$/), z.int().positive()).optional(),
  spells: z.array(monsterSpellSchema).min(1),
});

/**
 * One trait, action, bonus action, reaction or legendary action of a monster: its name and words,
 * and the numbers a table rolls: the attack bonus, the damage, the save and its DC, the usage, the
 * spells it names (CONT-116).
 */
const monsterAbilitySchema = z.strictObject({
  name: l10nSchema,
  text: l10nSchema,
  attackBonus: z.int().optional(),
  damage: z.array(damageSchema).min(1).optional(),
  save: z
    .strictObject({
      ability: entityKeySchema,
      dc: z.int().positive().optional(),
    })
    .optional(),
  usage: monsterUsageSchema.optional(),
  spellcasting: monsterSpellcastingSchema.optional(),
});

/**
 * One piece of a monster's gear (CONT-116): its words as the source writes them ("Javelins (6)"),
 * how many when the words say so, and the `item` it is when the source names it exactly.
 */
const monsterGearSchema = z.strictObject({
  name: l10nSchema,
  quantity: z.int().positive().optional(),
  item: entityIdSchema.optional(),
});

/** A list of abilities that may be empty is absent instead, as elsewhere. */
const monsterAbilities = z.array(monsterAbilitySchema).min(1).optional();

/** A monster's armor class, one for each way it is worked out: a number, and in words how. */
const monsterArmorSchema = z.strictObject({
  value: z.int().positive(),
  kind: entityKeySchema.optional(),
  note: l10nSchema.optional(),
});

/**
 * A monster (CONT-06): the stat block of both SRDs. A number a table reads is a number, in feet and
 * hit points; what the SRDs give as a sentence ("bludgeoning from nonmagical attacks", languages) is
 * text. `scores` and the keys of `saves`, `skills` and `senses` are keys, so a custom stat works
 * as the six do (D3). `saves` and `skills` hold the monster's own bonus, not the proficiency.
 * `size` is a list for the SRD 5.2.1 monsters of "Medium or Small".
 */
export const monsterDefSchema = base.safeExtend({
  type: z.literal('monster'),
  size: uniqueList(entityKeySchema),
  creatureType: entityKeySchema,
  subtype: l10nSchema.optional(),
  alignment: l10nSchema.optional(),
  armorClass: z.array(monsterArmorSchema).min(1),
  hitPoints: z.strictObject({
    average: z.int().nonnegative(),
    formula: formulaSchema,
  }),
  speed: speedSchema,
  hover: z.boolean().optional(),
  scores: z
    .record(entityKeySchema, z.int().nonnegative())
    .refine((scores) => Object.keys(scores).length > 0, 'Needs at least one score.')
    .meta({ minProperties: 1 }),
  saves: z.record(entityKeySchema, z.int()).optional(),
  skills: z.record(entityKeySchema, z.int()).optional(),
  vulnerabilities: z.array(l10nSchema).min(1).optional(),
  resistances: z.array(l10nSchema).min(1).optional(),
  immunities: z.array(l10nSchema).min(1).optional(),
  conditionImmunities: uniqueList(entityKeySchema).optional(),
  senses: z.record(entityKeySchema, z.int().positive()).optional(),
  passivePerception: z.int().nonnegative().optional(),
  languages: l10nSchema.optional(),
  challengeRating: z.number().nonnegative(),
  proficiencyBonus: z.int().positive().optional(),
  xp: z.int().nonnegative().optional(),
  xpInLair: z.int().nonnegative().optional(),
  traits: monsterAbilities,
  actions: monsterAbilities,
  bonusActions: monsterAbilities,
  reactions: monsterAbilities,
  legendaryActions: monsterAbilities,
  gear: z.array(monsterGearSchema).min(1).optional(),
  forms: uniqueList(entityIdSchema).optional(),
});
export type MonsterDef = z.infer<typeof monsterDefSchema>;

/** Any fifth-edition entity, chosen by its `type`: the core's three types, then the module's. */
export const fifthEditionEntitySchema = systemEntitySchemaOf(fifthEdition, [
  speciesDefSchema,
  lineageDefSchema,
  classDefSchema,
  subclassDefSchema,
  backgroundDefSchema,
  featDefSchema,
  featureDefSchema,
  spellDefSchema,
  itemDefSchema,
  languageDefSchema,
  damageTypeDefSchema,
  weaponPropertyDefSchema,
  weaponMasteryDefSchema,
  toolKindDefSchema,
  sizeDefSchema,
  creatureTypeDefSchema,
  spellSchoolDefSchema,
  itemRarityDefSchema,
  areaShapeDefSchema,
  featCategoryDefSchema,
  ruleTopicDefSchema,
  ruleDefSchema,
  monsterDefSchema,
]);
export type FifthEditionEntity = z.infer<typeof fifthEditionEntitySchema>;
