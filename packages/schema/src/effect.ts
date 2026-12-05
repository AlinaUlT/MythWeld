import { z } from 'zod';
import { formulaSchema } from './formula';
import { effectTargetSchema, isWildcardTarget, slugSchema } from './ids';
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
  toggle: z.strictObject({ label: l10nSchema, default: z.boolean() }).optional(),
  /**
   * The id of another effect of the same entity that has a `toggle`: this effect applies while that
   * switch is off (CONT-146). One switch then turns one effect on and another off.
   */
  unless: slugSchema.optional(),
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
    ({ situational, damageType, spendsSlot }) =>
      situational !== undefined || (damageType === undefined && spendsSlot === undefined),
    {
      message: 'A damage type or a spent slot belongs to a situational effect.',
      path: ['situational'],
    },
  )
  .refine(({ toggle, unless }) => toggle === undefined || unless === undefined, {
    message:
      'An effect has its own switch (toggle) or follows another one inverted (unless), not both.',
    path: ['unless'],
  });
export type Effect = z.infer<typeof effectSchema>;
