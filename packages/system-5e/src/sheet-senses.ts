import type { Computed } from '@grimoire/engine';
import type { FifthEditionEntity } from './entity-types';
import { JUMP_HIGH_PATH, JUMP_LEAP_COST_PATH, JUMP_LEAP_PATH, JUMP_LONG_PATH } from './jump';
import { CAPACITY_CARRY } from './senses';
import { SENSE_KINDS } from './system';

// CONT-141: what the Main tab names for a character's senses: each kind of CONT-103's
// `senses.<kind>` paths whose range is above 0, in the order the module lists them. A sense the
// character lacks is 0 and is not named. The screen reads the range from `Computed` at the path.

/** A sense the character has: its kind and the path of its range, in feet. */
export interface SenseShown {
  kind: (typeof SENSE_KINDS)[number];
  path: string;
}

export function fifthEditionSenses(
  computed: Pick<Computed<FifthEditionEntity>, 'values'>,
): SenseShown[] {
  return SENSE_KINDS.flatMap((kind) => {
    const path = `senses.${kind}`;
    const range = Object.hasOwn(computed.values, path) ? computed.values[path] : 0;
    return typeof range === 'number' && range > 0 ? [{ kind, path }] : [];
  });
}

/** The path of the carrying capacity, in pounds, for the Gear tab to show and open. */
export const CARRYING_CAPACITY_PATH = CAPACITY_CARRY;

/** CONT-201: a jump the sheet shows: its kind and its path in feet; the leap's cost is its own chip. */
export interface JumpShown {
  kind: 'long' | 'high' | 'leap' | 'leapCost';
  path: string;
}

/**
 * The jump line of the Main tab: the long and the high jump always, and the leap a trait gives
 * (SRD 5.2.1 Jump, Boots of Striding and Springing) when it is above 0. A standing jump is half
 * of either, which the screen says in words (SRD 5.1 "Jumping").
 */
export function fifthEditionJump(
  computed: Pick<Computed<FifthEditionEntity>, 'values'>,
): JumpShown[] {
  const leap = computed.values[JUMP_LEAP_PATH];
  return [
    { kind: 'long', path: JUMP_LONG_PATH },
    { kind: 'high', path: JUMP_HIGH_PATH },
    ...(typeof leap === 'number' && leap > 0
      ? [
          { kind: 'leap' as const, path: JUMP_LEAP_PATH },
          { kind: 'leapCost' as const, path: JUMP_LEAP_COST_PATH },
        ]
      : []),
  ];
}
