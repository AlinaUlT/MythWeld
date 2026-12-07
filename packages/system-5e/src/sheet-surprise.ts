import type { Computed } from '@grimoire/engine';
import { CANNOT_BE_SURPRISED_PATH } from './combat';
import type { FifthEditionEntity } from './entity-types';

// CONT-232: what the header names beside the initiative when the character cannot be surprised
// (`init.cannotBeSurprised`, CONT-200). It is 0 until an effect adds 1, and then it is not named when 0.

/** The path of the "cannot be surprised" flag, when the character has it (above 0); none otherwise. */
export function fifthEditionSurprise(
  computed: Pick<Computed<FifthEditionEntity>, 'values'>,
): string | undefined {
  const value = Object.hasOwn(computed.values, CANNOT_BE_SURPRISED_PATH)
    ? computed.values[CANNOT_BE_SURPRISED_PATH]
    : 0;
  return typeof value === 'number' && value > 0 ? CANNOT_BE_SURPRISED_PATH : undefined;
}
