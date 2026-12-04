import type { Computed } from '@grimoire/engine';
import type { FifthEditionEntity } from './entity-types';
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
