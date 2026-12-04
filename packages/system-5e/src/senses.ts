import type { DerivedStep } from '@grimoire/engine';
import { SENSE_KINDS } from './system';

// CONT-103: what a trait gives a character beyond numbers on the sheet. `senses.<kind>` is a range
// in feet, 0 when the character lacks the sense; an effect gives it with `max`, so the best range
// wins (a drow's 120 over an elf's 60). `capacity.sizeUp` counts the sizes a trait raises the
// carrying capacity by (SRD 5.2.1 Powerful Build); `capacity.carry` is that capacity in pounds.

const zero: DerivedStep = () => ({ value: 0, steps: [] });

/** The carrying capacity per point of Strength, for a Small or Medium creature (SRD 5.1, SRD 5.2.1). */
export const CARRY_PER_STRENGTH = 15;

/** The stat the carrying capacity multiplies (SRD 5.1 Strength; SRD 5.2.1 Carrying Capacity). */
export const CARRY_STAT = 'str';

/** The path counting the sizes a trait counts the character as larger by, for carrying. */
export const CAPACITY_SIZE_UP = 'capacity.sizeUp';

/** The carrying capacity in pounds. */
export const CAPACITY_CARRY = 'capacity.carry';

/**
 * Each size's steps above Medium for carrying: Tiny halves the capacity, Small and Medium keep it,
 * each size above Medium doubles it (SRD 5.1 "Size and Strength", SRD 5.2.1's table).
 */
const SIZE_STEPS: Readonly<Record<string, number>> = {
  tiny: -1,
  small: 0,
  medium: 0,
  large: 1,
  huge: 2,
  gargantuan: 3,
};
const LARGEST_STEPS = 3;

/** The steps that give senses and the carrying capacity. */
export function senseSteps(): Record<string, DerivedStep> {
  const steps: Record<string, DerivedStep> = { [CAPACITY_SIZE_UP]: zero };
  for (const kind of SENSE_KINDS) steps[`senses.${kind}`] = zero;
  steps[CAPACITY_CARRY] = (read, _readBy, readKey) => {
    const score = read(`abilities.${CARRY_STAT}.score`);
    const size = readKey('size');
    const sizeUp = read(CAPACITY_SIZE_UP);
    const own = size === undefined ? 0 : (SIZE_STEPS[size] ?? 0);
    // A size a trait counts as larger shifts Tiny to Small before it doubles anything.
    const counted = Math.min(own + sizeUp, LARGEST_STEPS);
    const factor = counted < 0 ? 0.5 : 2 ** counted;
    const total = score * CARRY_PER_STRENGTH * factor;
    return {
      value: total,
      steps: [
        { kind: 'path', path: `abilities.${CARRY_STAT}.score`, value: score, change: score },
        {
          kind: 'rule',
          rule: 'carryingCapacity',
          value: CARRY_PER_STRENGTH * factor,
          change: total - score,
        },
      ],
    };
  };
  return steps;
}
