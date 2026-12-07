import { z } from 'zod';
import { formulaSchema } from './formula';
import {
  computedPathSchema,
  effectTargetSchema,
  entityKeySchema,
  isWildcardTarget,
  slugSchema,
} from './ids';
import { l10nSchema, visibleTextSchema } from './text';

/** When an effect applies (SPEC §6.1): with stat scores, with derived values, or last. */
export const effectPhaseSchema = z.enum(['base', 'derived', 'final']);
export type EffectPhase = z.infer<typeof effectPhaseSchema>;

/** What an effect does to its target (SPEC §5.4). What a roll does with `advantage` is a module's. */
export const effectOpSchema = z.enum([
  'add',
  'mul',
  'set',
  'max',
  'min',
  'append',
  'advantage',
  'disadvantage',
  'note',
]);
export type EffectOp = z.infer<typeof effectOpSchema>;

const numberOrFormulaSchema = z.union([z.number(), formulaSchema]);

/** The fields of an effect, whatever its op. */
const effectFields = {
  id: slugSchema,
  target: effectTargetSchema,
  phase: effectPhaseSchema.optional(),
  priority: z.int().optional(),
  when: formulaSchema.optional(),
  situational: l10nSchema.optional(),
  toggle: z
    .strictObject({
      label: l10nSchema,
      default: z.boolean(),
      /**
       * CONT-215: what turning the switch on spends: `count` uses of the resource `resource`
       * (Elemental Affinity's 1 sorcery point). Turning it on is refused when fewer are left;
       * turning it off gives nothing back.
       */
      spends: z.strictObject({ resource: entityKeySchema, count: z.int().min(1) }).optional(),
      /**
       * CONT-215: how long the switch stays on, in minutes (Elemental Affinity's 1 hour is 60).
       * The sheet stores the end time when the switch is turned on and turns it off after it.
       */
      lasts: z.strictObject({ minutes: z.int().min(1) }).optional(),
    })
    .optional(),
  /**
   * The id of another effect of the same entity that has a `toggle`: this effect applies while that
   * switch is off (CONT-146). One switch then turns one effect on and another off.
   */
  unless: slugSchema.optional(),
  /**
   * CONT-152: the id of another effect of the same entity that has a `toggle`: this effect applies
   * while that switch is on (Steady Aim's Speed 0 follows its advantage). The opposite of `unless`.
   */
  with: slugSchema.optional(),
  /**
   * CONT-152: of a situational effect that adds dice to a hit, what the hit does to its target
   * besides the damage (Cunning Strike): a saving throw the target makes against a DC the sheet
   * computes, the condition a failed save gives, and the effect's own words.
   */
  onHit: z
    .strictObject({
      save: z.strictObject({ ability: entityKeySchema, dc: computedPathSchema }).optional(),
      condition: entityKeySchema.optional(),
      text: l10nSchema.optional(),
    })
    .optional(),
  label: l10nSchema.optional(),
  /**
   * CONT-151: of a situational effect that adds dice to a hit, the key of the damage type the dice
   * deal (`radiant`); the roll dialog names it. Absent: the weapon's own type.
   */
  damageType: slugSchema.optional(),
  /**
   * CONT-151: of a situational effect, the level of the spell slot the roll spends when the
   * person switches the effect on (Divine Smite's 1st to 5th); the dialog spends it with the roll.
   */
  spendsSlot: z.int().min(1).max(9).optional(),
  /**
   * CONT-225: of a situational effect, `true` when the roll spends one Pact Magic slot when the
   * person switches the effect on (Eldritch Smite); the Pact slot has its own level, so no level
   * is named. The dialog spends it with the roll.
   */
  spendsPact: z.literal(true).optional(),
  /**
   * CONT-225: of a situational effect, `true` when the roll spends one Hit Point Die when the
   * person switches the effect on, and the character regains its roll plus the Constitution
   * modifier (Lifedrinker). The dialog rolls the die and spends it with the damage roll.
   */
  spendsHitDie: z.literal(true).optional(),
};

/** Passive mechanics of an entity (SPEC §5.4). `value` is checked against `op`. */
export const effectSchema = z
  .discriminatedUnion('op', [
    z.strictObject({
      ...effectFields,
      op: effectOpSchema.extract(['add', 'mul', 'max', 'min']),
      value: numberOrFormulaSchema,
    }),
    z.strictObject({
      ...effectFields,
      op: z.literal('set'),
      value: z.union([z.number(), z.boolean(), visibleTextSchema]),
    }),
    z.strictObject({ ...effectFields, op: z.literal('append'), value: visibleTextSchema }),
    z.strictObject({
      ...effectFields,
      op: effectOpSchema.extract(['advantage', 'disadvantage']),
      value: z.literal(true),
    }),
    z.strictObject({ ...effectFields, op: z.literal('note'), value: l10nSchema }),
  ])
  .refine(
    ({ op, target }) =>
      !isWildcardTarget(target) || ['add', 'mul', 'max', 'min', 'set'].includes(op),
    {
      message:
        'A "*" target takes a number or a key (add, mul, max, min, set), not a list, a roll or a note.',
      path: ['target'],
    },
  )
  .refine(
    ({ situational, damageType, spendsSlot, spendsPact, spendsHitDie }) =>
      situational !== undefined ||
      (damageType === undefined &&
        spendsSlot === undefined &&
        spendsPact === undefined &&
        spendsHitDie === undefined),
    {
      message:
        'A damage type or a spent slot, Pact slot or Hit Die belongs to a situational effect.',
      path: ['situational'],
    },
  )
  .refine(
    ({ toggle, unless, with: along }) =>
      toggle === undefined || (unless === undefined && along === undefined),
    {
      message:
        'An effect has its own switch (toggle) or follows another one (unless, with), not both.',
      path: ['unless'],
    },
  )
  .refine(({ unless, with: along }) => unless === undefined || along === undefined, {
    message: 'An effect follows another switch inverted (unless) or as it is (with), not both.',
    path: ['with'],
  })
  .refine(({ situational, onHit }) => situational !== undefined || onHit === undefined, {
    message: 'What a hit does (onHit) belongs to a situational effect.',
    path: ['onHit'],
  });
export type Effect = z.infer<typeof effectSchema>;
