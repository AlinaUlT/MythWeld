import { z } from 'zod';
import { effectSchema } from './effect';
import { grantSchema } from './grant';
import {
  entityIdSchema,
  entityKeySchema,
  entityTypeNameSchema,
  packIdSchema,
  parseEntityId,
  rulesetIdSchema,
} from './ids';
import { prerequisiteSchema } from './prerequisite';
import { l10nSchema, visibleTextSchema } from './text';

/** Who translated the entity's texts (SPEC §5.2: four values, not the three of §3.3). */
export const translationSchema = z.enum(['official', 'community', 'machine', 'reviewed']);
export type Translation = z.infer<typeof translationSchema>;

/** A link a person opens themselves: http or https only, never `javascript:`. */
export const linkSchema = z
  .url({ protocol: /^https?$/, hostname: z.regexes.domain })
  .meta({ pattern: '^[hH][tT][tT][pP][sS]?://' });

/** Where an entity comes from (SPEC §5.2, widened by ADR 003 item A2). */
export const entitySourceSchema = z.strictObject({
  pack: packIdSchema,
  page: visibleTextSchema.optional(),
  book: visibleTextSchema.optional(),
  author: visibleTextSchema.optional(),
  license: visibleTextSchema.optional(),
  links: z.array(linkSchema).optional(),
});
export type EntitySource = z.infer<typeof entitySourceSchema>;

/** Notes about the entity. No other tool's fields: `foundry` moved out (ADR 003 item A1). */
export const entityMetaSchema = z.strictObject({
  translation: translationSchema.optional(),
  variantOf: entityIdSchema.optional(),
  manual: z.boolean().optional(),
  /**
   * CONT-231: the entity's rule is settled by the people at the table, not computed. It changes what
   * another creature does or what a person rules, so no number of the character can say it. It is
   * a finished entity, unlike `manual`, which says a rule is not built yet.
   */
  tableRule: z.boolean().optional(),
});
export type EntityMeta = z.infer<typeof entityMetaSchema>;

/** A list whose items differ in `field`; a repeat is reported on the later item's `field`. */
export function listWithUnique<K extends string, T extends z.ZodType<Record<K, string | number>>>(
  item: T,
  field: K,
) {
  return z.array(item).superRefine((list, ctx) => {
    const seen = new Set<string | number>();
    for (const [index, entry] of list.entries()) {
      const value = entry[field];
      if (seen.has(value)) {
        ctx.addIssue({
          code: 'custom',
          path: [index, field],
          message: `The ${field} "${value}" is used twice.`,
        });
      }
      seen.add(value);
    }
  });
}

/** A list whose items' ids differ; a repeat is reported on the later item's `id`. */
export function listWithUniqueIds<T extends z.ZodType<{ id: string }>>(item: T) {
  return listWithUnique(item, 'id');
}

/** The base of a system's entities: its editions, its grant kinds, its prerequisites. */
export function entityBaseSchemaOf<
  R extends z.ZodType<string>,
  G extends z.ZodType<{ id: string }>,
  P extends z.ZodType,
>(parts: { ruleset: R; grant: G; prerequisite: P }) {
  return z
    .strictObject({
      id: entityIdSchema,
      type: entityTypeNameSchema,
      key: entityKeySchema.optional(),
      ruleset: parts.ruleset,
      name: l10nSchema,
      aliases: z.array(l10nSchema).optional(),
      summary: l10nSchema.optional(),
      text: l10nSchema.optional(),
      tags: z.array(visibleTextSchema).optional(),
      source: entitySourceSchema,
      effects: listWithUniqueIds(effectSchema).optional(),
      grants: listWithUniqueIds(parts.grant).optional(),
      prerequisites: z.array(parts.prerequisite).optional(),
      meta: entityMetaSchema.optional(),
    })
    .superRefine((entity, ctx) => {
      const parts = parseEntityId(entity.id);
      if (parts !== undefined && parts.type !== entity.type) {
        ctx.addIssue({
          code: 'custom',
          path: ['id'],
          message: `The id names type "${parts.type}", but the entity's type is "${entity.type}".`,
        });
      }
    });
}

// ENG-02: the fields every entity has. Objects are strict, so an unknown field is refused rather
// than dropped; the id's type part must equal `type`. ENG-03 extends this; a system's base is
// built by `entityBaseSchemaOf` with its own lists (`system.ts`).
export const entityBaseSchema = entityBaseSchemaOf({
  ruleset: rulesetIdSchema,
  grant: grantSchema,
  prerequisite: prerequisiteSchema,
});
export type EntityBase = z.infer<typeof entityBaseSchema>;
