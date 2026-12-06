import { z } from 'zod';
import { formulaSchema } from './formula';
import { entityIdSchema, entityKeySchema, entityTypeNameSchema, slugSchema } from './ids';
import { l10nSchema, visibleTextSchema } from './text';

// ENG-04: the core's grant kinds name no game. SPEC §5.5's `feature` and `feat` kinds are one
// `entity` kind; `spell` and `item` carry fifth edition's fields and are its module's (ENG-32).
// Where a list of values is a system's (a proficiency's category and level, a recovery's event),
// only the shape is checked here; a system narrows it with its own list (`system.ts`).

/** A list with at least one item and no item twice. */
export function uniqueList<T extends z.ZodType>(item: T) {
  return z
    .array(item)
    .min(1)
    .refine((list) => new Set(list).size === list.length, 'Holds an item twice.')
    .meta({ uniqueItems: true });
}

/**
 * What comes back on a system's recovery events, checked by `recoveryEvent`: on each event, an
 * amount or `all`. A resource's uses (`UsesDef`); ENG-61: a condition's levels, which go.
 */
export function recoverySchemaOf<E extends z.ZodType<string>>(recoveryEvent: E) {
  return z
    .array(
      z.strictObject({
        on: recoveryEvent,
        amount: z.union([z.literal('all'), formulaSchema]),
      }),
    )
    .min(1);
}

/**
 * CONT-171: what a roll made when the last use is spent does. `die` is its faces; each outcome
 * names a face (`on`) and an `effect`: `destroyed` (the thing is lost), `stripped` (it keeps only
 * part of what it was) or `regain` (it gets back the uses `regain` rolls). Faces are not repeated.
 */
export const depletionSchema = z
  .strictObject({
    die: z.int().min(2).max(100),
    outcomes: z
      .array(
        z
          .strictObject({
            on: z.int().min(1).max(100),
            effect: z.enum(['destroyed', 'stripped', 'regain']),
            regain: formulaSchema.optional(),
          })
          .refine((o) => (o.effect === 'regain') === (o.regain !== undefined), {
            message: 'An outcome says `regain` when, and only when, its effect is `regain`.',
          }),
      )
      .min(1)
      .refine((list) => new Set(list.map((o) => o.on)).size === list.length, 'Holds a face twice.'),
  })
  .refine((d) => d.outcomes.every((o) => o.on <= d.die), {
    message: 'An outcome names a face the die does not have.',
  });
export type Depletion = z.infer<typeof depletionSchema>;

/** `UsesDef` whose recovery events are checked by `recoveryEvent`. */
export function usesDefSchemaOf<E extends z.ZodType<string>>(recoveryEvent: E) {
  return z.strictObject({
    max: formulaSchema,
    recovery: recoverySchemaOf(recoveryEvent),
    depletion: depletionSchema.optional(),
  });
}

/** How many times a thing can be used, and when uses come back (SPEC §5.3 `UsesDef`). */
export const usesDefSchema = usesDefSchemaOf(entityKeySchema);
export type UsesDef = z.infer<typeof usesDefSchema>;

/**
 * Picks entities by their fields instead of listing them. CONT-05: `proficient` keeps only those
 * the character is proficient with (SRD 5.2.1's weapon mastery choices of the paladin, ranger and
 * rogue). A tag such as `melee` says "Melee weapons" (the barbarian's choice), the import tagging
 * each weapon. CONT-64: gathering reads `proficient` through the module's `proficientWith`; a
 * system that gives none leaves the flag out of the match. CONT-85: `keys` keeps only the entries
 * with one of those keys, so a named list can be narrowed to what the character is proficient with
 * (SRD 5.2.1's Scholar: six skills "in which you have proficiency"). CONT-95: `classList` keeps
 * only the entries whose `classes` name that class (SRD 5.2.1's Blessed Warrior: Cleric spells),
 * and `level` only those of that `level` (a cantrip is level 0). Both are fields of a module's
 * type, read as `category` is; an entry without the field does not match. CONT-90: `expertise`
 * keeps only those the character has (`true`) or lacks (`false`) Expertise in (SRD 5.2.1's Deft
 * Explorer: a skill proficiency "with which you lack Expertise"). CONT-107: `classListFrom` is the
 * id of another grant of the same entity and take; it keeps only the entries whose `classes` name a
 * class that every item picked there names (SRD 5.2.1's Magic Initiate: the level 1 spell is from
 * the list the cantrips are from). CONT-111: `givesAs`, in a proficiency choice, is the category the
 * picks of this filter are given as, and `from` may be a list of filters, offering what any finds
 * (SRD 5.1's Expertise: skills, or Thieves' Tools of the `tool` category). Until that grant has a pick it narrows nothing. `classListAmong`
 * keeps only the entries on one of those classes' lists, and bounds the classes `classListFrom`
 * reads (the Cleric, Druid and Wizard lists, whatever other class the cantrips are also on).
 * CONT-166: `classListFrom` may name the filter's own grant, so each pick narrows the next to a
 * list they all share (the two cantrips of Magic Initiate); `classListNew: true` takes out the list
 * an earlier take of the same entity settled on (one class left once its picks are read), so a
 * repeated take names another list.
 */
const chooseFilterSchema = z
  .strictObject({
    type: entityTypeNameSchema.optional(),
    tag: visibleTextSchema.optional(),
    category: entityKeySchema.optional(),
    proficient: z.boolean().optional(),
    expertise: z.boolean().optional(),
    keys: uniqueList(entityKeySchema).optional(),
    classList: entityKeySchema.optional(),
    level: z.int().min(0).optional(),
    classListFrom: slugSchema.optional(),
    classListAmong: uniqueList(entityKeySchema).optional(),
    classListNew: z.boolean().optional(),
    givesAs: entityKeySchema.optional(),
  })
  .refine(
    (filter) =>
      filter.type !== undefined || filter.tag !== undefined || filter.category !== undefined,
    'Needs `type`, `tag` or `category`.',
  )
  .meta({
    anyOf: [{ required: ['type'] }, { required: ['tag'] }, { required: ['category'] }],
  });

/**
 * CONT-88: how many items a choice takes, read from a table column at the level the grant is
 * reached at. `of` is the key of the entity whose table it is (a class's), `column` the column.
 */
export const countFromTableSchema = z.strictObject({
  of: entityKeySchema,
  column: entityKeySchema,
});
export type CountFromTable = z.infer<typeof countFromTableSchema>;

/**
 * A choice a person makes: `count` items from a list or from what a filter finds. `count` is a
 * number, or (CONT-88) the column of a table, such as the invocations a warlock's table gives.
 */
/** CONT-111: several filters, offering what any one of them finds. */
const uniqueFilters = z.array(chooseFilterSchema).min(2).max(8);

function isFilterList(from: unknown): from is z.infer<typeof uniqueFilters> {
  return Array.isArray(from) && from.length > 0 && typeof from[0] === 'object';
}

function chooseOf<T extends z.ZodType>(item: T) {
  return z
    .strictObject({
      count: z.union([z.int().positive(), countFromTableSchema]),
      from: z.union([uniqueList(item), chooseFilterSchema, uniqueFilters]),
    })
    .refine(
      (choose) => {
        if (isFilterList(choose.from)) return true;
        const named = Array.isArray(choose.from) ? choose.from : choose.from.keys;
        return (
          named === undefined || typeof choose.count !== 'number' || choose.count <= named.length
        );
      },
      { message: 'Asks for more items than the list holds.', path: ['count'] },
    );
}

/** A choice among keys: skills, stats, a system's proficiencies. */
export const chooseKeysSchema = chooseOf(entityKeySchema);
export type ChooseKeys = z.infer<typeof chooseKeysSchema>;

/** A choice among entities. */
export const chooseEntitiesSchema = chooseOf(entityIdSchema);
export type ChooseEntities = z.infer<typeof chooseEntitiesSchema>;

/** The fields every grant has. Each kind, a module's included, extends this. */
export const grantBaseSchema = z.strictObject({
  id: slugSchema,
  atLevel: z.int().positive().optional(),
  // CONT-154: this grant is taken instead of the grant of the same entity with that id (SRD 5.2.1's
  // Blessed Warrior and Druidic Warrior: "Instead of choosing one of those feats"). A pick in
  // one sets the other aside; while neither has a pick, both are offered, as one choice.
  insteadOf: slugSchema.optional(),
});

function givesSomething(grant: { fixed?: unknown; choose?: unknown }): boolean {
  return grant.fixed !== undefined || grant.choose !== undefined;
}

/**
 * `grant`, refusing it when it has neither `fixed` nor `choose`: it would give nothing. Every kind
 * that gives by list or by choice uses it, a module's included.
 */
export function withFixedOrChoose<T extends z.ZodType<{ fixed?: unknown; choose?: unknown }>>(
  grant: T,
): T {
  return grant
    .refine(givesSomething, 'Needs `fixed`, `choose` or both.')
    .meta({ anyOf: [{ required: ['fixed'] }, { required: ['choose'] }] });
}

/**
 * Entities an entity gives. CONT-175: `swap` names the event after which the pick of `choose` may be
 * made again (the list is the system's `swapEvents`); it needs `choose`.
 */
function entityGrantSchemaOf<S extends z.ZodType<string, string>>(swapEvent: S) {
  return withFixedOrChoose(
    grantBaseSchema.safeExtend({
      kind: z.literal('entity'),
      fixed: uniqueList(entityIdSchema).optional(),
      choose: chooseEntitiesSchema.optional(),
      swap: swapEvent.optional(),
    }),
  )
    .refine((grant) => grant.swap === undefined || grant.choose !== undefined, {
      message: 'A pick that may be swapped needs `choose`.',
      path: ['swap'],
    })
    .meta({ dependentRequired: { swap: ['choose'] } });
}

const abilityScoreGrantSchema = z.discriminatedUnion('mode', [
  grantBaseSchema.safeExtend({
    kind: z.literal('abilityScore'),
    mode: z.literal('fixed'),
    values: z
      .record(
        entityKeySchema,
        z
          .int()
          .refine((change) => change !== 0, 'Must not be 0.')
          .meta({ not: { const: 0 } }),
      )
      .refine((values) => Object.keys(values).length > 0, 'Needs at least one stat.')
      .meta({ minProperties: 1 }),
  }),
  grantBaseSchema
    .safeExtend({
      kind: z.literal('abilityScore'),
      mode: z.literal('distribute'),
      from: uniqueList(entityKeySchema),
      patterns: z.array(z.array(z.int().positive()).min(1)).min(1),
      /**
       * CONT-106: "to a maximum of N". Each stat the pick names has its maximum raised to at
       * least this number, and no other stat's does. Left out, no maximum changes.
       */
      raisesMaxTo: z.int().positive().optional(),
    })
    .refine((grant) => grant.patterns.every((pattern) => pattern.length <= grant.from.length), {
      message: 'A pattern has more numbers than `from` has stats.',
      path: ['patterns'],
    }),
]);

/** The core's grant kinds, with a system's lists where a value is the system's. */
export function coreGrantSchemasOf<
  C extends z.ZodType<string>,
  L extends z.ZodType<number>,
  U extends z.ZodType<UsesDef>,
  S extends z.ZodType<string, string>,
>(lists: { proficiencyCategory: C; proficiencyLevel: L; usesDef: U; swapEvent: S }) {
  const proficiencyGrantSchema = withFixedOrChoose(
    grantBaseSchema.safeExtend({
      kind: z.literal('proficiency'),
      category: lists.proficiencyCategory,
      fixed: uniqueList(entityKeySchema).optional(),
      choose: chooseKeysSchema.optional(),
      level: lists.proficiencyLevel.optional(),
    }),
  );
  const resourceGrantSchema = grantBaseSchema.safeExtend({
    kind: z.literal('resource'),
    key: entityKeySchema,
    label: l10nSchema,
    uses: lists.usesDef,
  });
  return [
    entityGrantSchemaOf(lists.swapEvent),
    proficiencyGrantSchema,
    abilityScoreGrantSchema,
    resourceGrantSchema,
  ] as const;
}

/** What an entity gives, and the choices it asks for (SPEC §5.5). */
export const grantSchema = z.discriminatedUnion(
  'kind',
  coreGrantSchemasOf({
    proficiencyCategory: entityKeySchema,
    proficiencyLevel: z.number().positive(),
    usesDef: usesDefSchema,
    swapEvent: z.never(),
  }),
);
export type Grant = z.infer<typeof grantSchema>;
