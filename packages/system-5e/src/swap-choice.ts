import { type ActionResult, changeTo, type LogStamp, type ReachedGrant } from '@grimoire/engine';
import type { EntityPartId, LogChange } from '@grimoire/schema';
import { SWAP_READY_PATH, settled, type Unchanged } from './actions';
import type { FifthEditionCharacter } from './character';
import type { FifthEditionEntity } from './entity-types';

// CONT-104: a spell grant (CONT-175: and an `entity` grant, the Circle of the Land Spells' land) may say `swap: 'long'` (SRD 5.2.1's High Elf: "whenever you finish a Long
// Rest, you can replace this cantrip with a different cantrip from the Wizard spell list"). A long
// rest marks the grant's part in `state.swapReady`, for every such grant with a pick. `swapChoice`
// takes the mark and the pick away in one entry, so the normal pending choice (its list, its
// filter) offers the pick again. Nothing else changes a made pick.

/** Why a swap changed nothing. */
export type SwapRefusal = { code: 'notSwappable'; part: string; message: string } | Unchanged;

/** What `swapChoice` gives: the changed character and its entry, or why nothing changed. */
export type SwapResult = ActionResult<FifthEditionCharacter, SwapRefusal>;

/** The parts of the `reached` grants that say `swap` for `event` and have a pick. */
export function swappableParts(
  reached: readonly ReachedGrant<FifthEditionEntity>[],
  event: 'long',
): EntityPartId[] {
  return reached.flatMap(({ part, grant, chosen }) =>
    (grant.kind === 'spell' || grant.kind === 'entity') && grant.swap === event && chosen.length > 0
      ? [part]
      : [],
  );
}

/**
 * The changes that mark every pick of a `swap: 'long'` grant as swappable; none when each is
 * marked already. A long rest makes them.
 */
export function swapMarkedAtRest(
  character: FifthEditionCharacter,
  reached: readonly ReachedGrant<FifthEditionEntity>[],
): LogChange[] {
  const marked = character.systemData.state.swapReady ?? [];
  const parts = [...new Set([...marked, ...swappableParts(reached, 'long')])];
  return parts.length === marked.length ? [] : [changeTo(character, SWAP_READY_PATH, parts)];
}

/**
 * The character with the pick of `part` taken away, so the choice is pending again, and the entry.
 * Refused as `notSwappable` when no rest has marked the part (or it has no pick).
 */
export function swapChoice(
  character: FifthEditionCharacter,
  part: EntityPartId,
  stamp: LogStamp,
): SwapResult {
  const marked = character.systemData.state.swapReady ?? [];
  const picked = Object.hasOwn(character.choices, part);
  if (!marked.includes(part) || !picked) {
    return {
      ok: false,
      code: 'notSwappable',
      part,
      message: `The pick of ${part} cannot be swapped before a long rest.`,
    };
  }
  const left = marked.filter((each) => each !== part);
  return settled<SwapRefusal>(
    character,
    stamp,
    {
      action: 'swapChoice',
      subject: part,
      changes: [
        changeTo(character, ['choices', part], undefined),
        changeTo(character, SWAP_READY_PATH, left.length > 0 ? left : undefined),
      ],
    },
    `Swapping the pick of ${part} changes nothing.`,
  );
}
