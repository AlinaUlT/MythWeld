import type { Computed } from '@grimoire/engine';
import { SHIFT_PATH } from './combat';
import type { FifthEditionEntity } from './entity-types';

// CONT-199: what the Main tab names for the move without provoking opportunity attacks
// (`speed.shift`, CONT-156). It is 0 until a feature grants it, and then it is not named when 0.

/** The path of the shift, when the character has one (above 0); none otherwise. */
export function fifthEditionShift(
  computed: Pick<Computed<FifthEditionEntity>, 'values'>,
): string | undefined {
  const value = Object.hasOwn(computed.values, SHIFT_PATH) ? computed.values[SHIFT_PATH] : 0;
  return typeof value === 'number' && value > 0 ? SHIFT_PATH : undefined;
}
