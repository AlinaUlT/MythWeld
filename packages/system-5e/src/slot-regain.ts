import {
  type ActionResult,
  type ContentIndex,
  changeTo,
  compute,
  type LogStamp,
  type ReachedGrant,
  resourceSpentPath,
  resourceUses,
} from '@grimoire/engine';
import { settled, type Unchanged } from './actions';
import { type SlotAsk, type SlotRefusal, spendSlot } from './casting';
import type { FifthEditionCharacter } from './character';
import type { FifthEditionEntity } from './entity-types';
import { fifthEditionModule } from './module';

// CONT-80: a spell slot spent, with no action, to regain one use of a resource (SRD 5.2.1's Font of
// Inspiration: "you can expend a spell slot to regain one expended use of Bardic Inspiration"). A
// `slotRegain` grant names the resource; this is the one action that uses it. The slot is spent
// through `spendSlot` (ENG-20), so its rules are the cast's, and both changes are one entry.

/** Why a slot did not give a use back, besides a slot's own refusals. */
export type SlotRegainRefusal =
  | SlotRefusal
  | ({ message: string } & (
      | { code: 'notOffered'; resource: string }
      | { code: 'noUseSpent'; resource: string }
    ));

/** What the action gives: the changed character and its entry, or why nothing changed. */
export type SlotRegainResult = ActionResult<FifthEditionCharacter, SlotRegainRefusal | Unchanged>;

/** The resource keys the `reached` grants let a spell slot refill, each once, in the order met. */
export function slotRegainsOf(reached: readonly ReachedGrant<FifthEditionEntity>[]): string[] {
  const keys = reached.flatMap(({ grant }) =>
    grant.kind === 'slotRegain' ? [grant.resource] : [],
  );
  return [...new Set(keys)];
}

/**
 * The character after spending one `ask.slot` and regaining one use of `ask.resource`, and the
 * entry, which holds both changes. Refused when no grant the character has names the resource, when
 * none of its uses is spent, and for the slot's own refusals (a bad level, none left).
 */
export function slotToUse(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  ask: { readonly slot: SlotAsk; readonly resource: string },
  stamp: LogStamp,
): SlotRegainResult {
  const { slot, resource } = ask;
  const computed = compute(character, index, fifthEditionModule);
  if (!slotRegainsOf(computed.grants).includes(resource)) {
    const message = `No grant the character has lets a slot regain "${resource}".`;
    return { ok: false, code: 'notOffered', resource, message };
  }
  const uses = resourceUses(character, computed, resource);
  if (uses === undefined || uses.spent < 1) {
    return {
      ok: false,
      code: 'noUseSpent',
      resource,
      message: `No use of "${resource}" is spent.`,
    };
  }
  const spent = spendSlot(character, index, { slot }, stamp);
  if (!spent.ok) return spent;
  return settled<SlotRegainRefusal>(
    character,
    stamp,
    {
      action: 'slotToUse',
      subject: resource,
      label: computed.resources.find(({ key }) => key === resource)?.label,
      changes: [
        ...spent.entry.changes,
        changeTo(character, resourceSpentPath(resource), uses.spent - 1),
      ],
    },
    `Spending a slot for "${resource}" changes nothing.`,
  );
}
