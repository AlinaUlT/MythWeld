import type { DerivedStep, FormulaValue } from '@grimoire/engine';
import { whole } from './actions';
import { zeroStep } from './checks';

// CONT-79: a short rest may give one extra roll of hit points to a creature that spent a hit die:
// SRD 5.1's Song of Rest ("each of those creatures regains an extra 1d6 hit points", 1d8 at level
// 9, 1d10 at 13, 1d12 at 17). The faces of that die are `rest.shortBonusDie`, a target for effects
// every character has, 0 until one raises it (the same shape as ENG-64's `inspiration.longRest`).
// The rest asks for the roll the person made; the rest adds it once, whatever number of hit dice
// were spent.

/** The faces of the extra die a short rest gives to a creature that spent a hit die; 0 for none. */
export const SHORT_REST_BONUS_DIE_PATH = 'rest.shortBonusDie';

/** `rest.shortBonusDie`: 0 until an effect raises it. */
export function shortRestBonusSteps(): Record<string, DerivedStep> {
  return { [SHORT_REST_BONUS_DIE_PATH]: zeroStep };
}

/** The faces of the extra die, a whole number, 0 when none. */
export function shortRestBonusDie(value: FormulaValue | undefined): number {
  return whole(value);
}

/**
 * CONT-149: the faces a friendly Bard's Song of Rest die can have (SRD 5.1: 1d6, 1d8 at Bard level
 * 9, 1d10 at 13, 1d12 at 17). The screen offers these when the Bard is not on the sheet.
 */
export const PARTY_BONUS_DIE_FACES = [6, 8, 10, 12] as const;
