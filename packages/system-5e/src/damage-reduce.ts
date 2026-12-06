import { type Computed, diceOf, evaluateNumber, parseRoll } from '@grimoire/engine';
import type { L10n } from '@grimoire/schema';
import type { FifthEditionEntity } from './entity-types';

// CONT-186: a reaction or a feature takes a number off the damage the character takes (Deflect
// Missiles, Deflect Attacks, Slow Fall). The reduction is data: situational `add` effects on
// `damage.taken.reduce.<key>`, one `<key>` for each reduction a person chooses on its own. No sheet
// number reads these paths; the hit points pad reads them here, rolls the dice a reduction has
// (an effect with dice adds a die roll, any other adds a number read from the sheet), and hands the
// total to `applyDamage` as `ask.reduce`.

const PREFIX = 'damage.taken.reduce.';

/** The path of the effects of a reduction: `damage.taken.reduce.deflect`. */
export function reducePath(key: string): string {
  return `${PREFIX}${key}`;
}

/** One reduction the character can use: its dice, its fixed number, and what to call it. */
export interface DamageReduction {
  /** The last part of the path: what the person chooses and the pad remembers. */
  key: string;
  /** The dice, as the effects write them (`1d10`), in the entities' order. */
  dice: string[];
  /** The numbers the other effects add, summed (the Dexterity modifier and the Monk level). */
  bonus: number;
  /** The name of the first entity that gives it. */
  label: L10n;
}

/**
 * The reductions the character has, in the order its entities give them. A dormant entity's effect
 * is left out, as every effect of it is (ENG-44); a suppressed one is too (ENG-46).
 */
export function damageReductionsOf(computed: Computed<FifthEditionEntity>): DamageReduction[] {
  const found = new Map<string, DamageReduction>();
  for (const { entity, dormant, suppressed } of computed.entities) {
    for (const effect of entity.effects ?? []) {
      if (!effect.target.startsWith(PREFIX) || effect.op !== 'add') continue;
      const key = effect.target.slice(PREFIX.length);
      if (key === '') continue;
      if (dormant === true && effect.when === undefined) continue;
      if (suppressed?.includes(effect.id) === true) continue;
      const each = found.get(key) ?? { key, dice: [], bonus: 0, label: entity.name };
      const text = String(effect.value);
      const parsed = parseRoll(text);
      if (parsed.ok && diceOf(parsed.formula).length > 0) each.dice.push(text);
      else each.bonus += evaluateNumber(text, (at) => computed.values[at]).value;
      found.set(key, each);
    }
  }
  return [...found.values()];
}

/** A reduction as one formula: `1d10 + 5`, or `15` when it has no dice. */
export function reductionFormula(reduction: DamageReduction): string {
  const bonus = Math.trunc(reduction.bonus);
  const text = reduction.dice.join(' + ');
  if (text === '') return String(bonus);
  if (bonus === 0) return text;
  return `${text} ${bonus < 0 ? '-' : '+'} ${Math.abs(bonus)}`;
}

/** The damage left after a reduction of `by`, never below 0. */
export function reducedDamage(amount: number, by: number): number {
  return Math.max(0, amount - Math.max(0, Math.trunc(by)));
}
