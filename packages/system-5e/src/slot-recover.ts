import {
  type ActionResult,
  type Computed,
  type ContentIndex,
  changeTo,
  compute,
  evaluateNumber,
  type LogStamp,
  type ReachedGrant,
  resourceSpentPath,
  resourceUses,
} from '@grimoire/engine';
import { isWhole, settled, slotSpentPath, type Unchanged, whole } from './actions';
import type { FifthEditionCharacter } from './character';
import type { FifthEditionEntity } from './entity-types';
import { fifthEditionModule } from './module';
import { fifthEditionSpells } from './sheet-spells';
import { MAX_SPELL_LEVEL } from './system';

// CONT-223: after a Short Rest, spent spell slots come back up to a level budget (SRD 5.2.1's
// Natural Recovery and Arcane Recovery). A `slotRecovery` grant names the use it spends, the
// budget (a formula) and the highest slot level; `recoverSlots` is the one action that runs it.
// Whether a Short Rest was just taken is the person's to say; nothing here reads the log. Pact
// Magic slots are not offered: the SRD's wording names "spell slots" with a level, and a pact
// slot's level moves with the class.

/** Why recovering slots changed nothing. */
export type SlotRecoverRefusal = { message: string } & (
  | { code: 'notOffered'; resource: string }
  | { code: 'noUseLeft'; resource: string }
  | { code: 'nothingChosen'; resource: string }
  | { code: 'badCount'; level: string; count: number }
  | { code: 'aboveLevel'; level: number; max: number }
  | { code: 'notSpent'; level: number; spent: number; count: number }
  | { code: 'overBudget'; total: number; budget: number }
);

/** What the action gives: the changed character and its entry, or why nothing changed. */
export type SlotRecoverResult = ActionResult<FifthEditionCharacter, SlotRecoverRefusal | Unchanged>;

type Recovery = Extract<
  NonNullable<FifthEditionEntity['grants']>[number],
  { kind: 'slotRecovery' }
>;

/** The grants that let slots come back, one for each resource, the first met. */
export function slotRecoveryGrantsOf(
  reached: readonly ReachedGrant<FifthEditionEntity>[],
): Recovery[] {
  const found = new Map<string, Recovery>();
  for (const { grant } of reached) {
    if (grant.kind === 'slotRecovery' && !found.has(grant.resource)) {
      found.set(grant.resource, grant);
    }
  }
  return [...found.values()];
}

/** What one `slotRecovery` grant offers the character now. */
export interface SlotRecoveryOffer {
  /** The resource whose use the recovery spends. */
  resource: string;
  /** The most the levels of the slots chosen may add up to. */
  budget: number;
  /** The highest slot level that may come back. */
  maxLevel: number;
  /** Whether a use is left; with none the recovery waits for a Long Rest. */
  ready: boolean;
  /** The spent slots that may be chosen: each level up to `maxLevel` with at least one spent. */
  slots: readonly { level: number; spent: number }[];
}

/** The offers of the character's `slotRecovery` grants, with the slots each may give back. */
export function slotRecoveriesOf(
  character: FifthEditionCharacter,
  computed: Pick<Computed<FifthEditionEntity>, 'values' | 'grants' | 'resources'>,
): SlotRecoveryOffer[] {
  return slotRecoveryGrantsOf(computed.grants).flatMap((grant): SlotRecoveryOffer[] => {
    const uses = resourceUses(character, computed, grant.resource);
    if (uses === undefined) return [];
    const budget = whole(evaluateNumber(grant.budget, (path) => computed.values[path]).value);
    const slots = fifthEditionSpells(character, computed)
      .slots.filter(
        ({ slot, level, spent }) => slot !== 'pact' && level <= grant.maxLevel && spent > 0,
      )
      .map(({ level, spent }) => ({ level, spent }));
    return [
      { resource: grant.resource, budget, maxLevel: grant.maxLevel, ready: uses.left >= 1, slots },
    ];
  });
}

/**
 * The character after one use of `ask.resource` is spent and the slots in `ask.slots` (a spell
 * level to a count) come back, and the entry with every change. Refused when no grant names the
 * resource, with no use left, with nothing chosen, for a count that is not a whole number of 1 or
 * more, for a level above the grant's highest or outside 1 to 9, for more slots than are spent, and
 * when the levels added together pass the budget.
 */
export function recoverSlots(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  ask: { readonly resource: string; readonly slots: Readonly<Record<string, number>> },
  stamp: LogStamp,
): SlotRecoverResult {
  const { resource } = ask;
  const computed = compute(character, index, fifthEditionModule);
  const grant = slotRecoveryGrantsOf(computed.grants).find((each) => each.resource === resource);
  const uses = resourceUses(character, computed, resource);
  if (grant === undefined || uses === undefined) {
    const message = `No grant the character has lets "${resource}" give slots back.`;
    return { ok: false, code: 'notOffered', resource, message };
  }
  if (uses.left < 1) {
    return { ok: false, code: 'noUseLeft', resource, message: `No use of "${resource}" is left.` };
  }
  const chosen = Object.entries(ask.slots).filter(([, count]) => count !== 0);
  if (chosen.length === 0) {
    return { ok: false, code: 'nothingChosen', resource, message: 'No slot is chosen.' };
  }
  const spentNow: Readonly<Partial<Record<string, number>>> = character.systemData.state.slotsSpent;
  let total = 0;
  const changes = [];
  for (const [key, count] of chosen) {
    const level = Number(key);
    if (!isWhole(count, 1)) {
      const message = `${count} is not a count of slots.`;
      return { ok: false, code: 'badCount', level: key, count, message };
    }
    if (!isWhole(level, 1) || level > MAX_SPELL_LEVEL || level > grant.maxLevel) {
      const message = `A slot of level ${key} cannot come back; the highest is ${grant.maxLevel}.`;
      return { ok: false, code: 'aboveLevel', level, max: grant.maxLevel, message };
    }
    const spent = spentNow[key] ?? 0;
    if (count > spent) {
      const message = `${count} slots of level ${level} are asked for, ${spent} are spent.`;
      return { ok: false, code: 'notSpent', level, spent, count, message };
    }
    total += level * count;
    changes.push(changeTo(character, slotSpentPath(level), spent - count));
  }
  const budget = whole(evaluateNumber(grant.budget, (path) => computed.values[path]).value);
  if (total > budget) {
    const message = `The slots add up to level ${total}, the most is ${budget}.`;
    return { ok: false, code: 'overBudget', total, budget, message };
  }
  return settled<SlotRecoverRefusal>(
    character,
    stamp,
    {
      action: 'recoverSlots',
      subject: resource,
      label: computed.resources.find(({ key }) => key === resource)?.label,
      changes: [changeTo(character, resourceSpentPath(resource), uses.spent + 1), ...changes],
    },
    'Recovering slots changes nothing.',
  );
}
