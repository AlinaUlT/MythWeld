import type { DerivedStep } from '@grimoire/engine';
import { CARRY_STAT } from './senses';

// CONT-131: how far a character jumps, one rule in both editions (SRD 5.1 "Jumping"; SRD 5.2.1
// "Long Jump" and "High Jump"). `jump.long` is the Strength score in feet and `jump.high` is
// 3 + the Strength modifier (at least 0), both with a running start of 10 feet; a standing jump is
// half of either, which the screen halves. `jump.mul` is what a trait multiplies both by (Jump,
// SRD 5.1: "tripled"; Boots of Striding and Springing). `jump.leap` is a distance a trait lets the
// character jump for `jump.leap.cost` feet of movement (SRD 5.2.1 Jump and the Boots: 30 feet for
// 10); 0 when the character has none.

/** The path a trait multiplies both jump distances by. */
export const JUMP_MUL_PATH = 'jump.mul';
export const JUMP_LONG_PATH = 'jump.long';
export const JUMP_HIGH_PATH = 'jump.high';
/** The distance a trait lets the character jump at a set cost of movement; 0 for none. */
export const JUMP_LEAP_PATH = 'jump.leap';
/** The feet of movement that leap costs. */
export const JUMP_LEAP_COST_PATH = 'jump.leap.cost';

/** The most the high jump base is cut to: "minimum of 0 feet" (SRD 5.2.1 High Jump). */
const HIGH_JUMP_BASE = 3;

const zero: DerivedStep = () => ({ value: 0, steps: [] });

/** The paths of the jump distances. */
export function jumpSteps(): Record<string, DerivedStep> {
  const score = `abilities.${CARRY_STAT}.score`;
  const mod = `abilities.${CARRY_STAT}.mod`;
  return {
    [JUMP_MUL_PATH]: () => ({
      value: 1,
      steps: [{ kind: 'rule', rule: 'jumpMultiplier', value: 1, change: 1 }],
    }),
    [JUMP_LEAP_PATH]: zero,
    [JUMP_LEAP_COST_PATH]: zero,
    [JUMP_LONG_PATH]: (read) => {
      const base = Math.max(0, read(score));
      const mul = read(JUMP_MUL_PATH);
      const value = Math.max(0, Math.floor(base * mul));
      return {
        value,
        steps: [
          { kind: 'path', path: score, value: base, change: base },
          { kind: 'path', path: JUMP_MUL_PATH, value: mul, change: value - base },
        ],
      };
    },
    [JUMP_HIGH_PATH]: (read) => {
      const strength = read(mod);
      const base = Math.max(0, HIGH_JUMP_BASE + strength);
      const mul = read(JUMP_MUL_PATH);
      const value = Math.max(0, Math.floor(base * mul));
      return {
        value,
        steps: [
          { kind: 'path', path: mod, value: strength, change: base },
          { kind: 'path', path: JUMP_MUL_PATH, value: mul, change: value - base },
        ],
      };
    },
  };
}
