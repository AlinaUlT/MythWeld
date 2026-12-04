import type {
  DeriveInput,
  GrantOf,
  PendingChoice,
  ReachedGrant,
  RuleWarning,
} from '@grimoire/engine';
import type { EntityPartId } from '@grimoire/schema';
import type { FifthEditionCharacter } from './character';
import type { FifthEditionEntity } from './entity-types';

// CONT-71: the starting equipment a class or a background gives, as choices (SRD 5.2.1: "Choose A
// or B: (A) items; or (B) 50 GP"; SRD 5.1: "(a) a rapier or (b) a longsword"). A `startingEquipment`
// grant has slots; each slot with more than one option is a choice. The answer is stored in
// `choices` under `<entityId>#<grantId>-<slotId>`: the option's id, then one item id for each `any`
// entry of that option, in order. A slot with one option has no option id to store, only the picks.
// The items an answer gives are an `item` grant the module gives beside the grant (`itemGrantsOf`),
// so gathering names them as it names a fixed item grant; the money is read with `startingGoldOf`.
// Nothing here puts the items into the inventory: the creation step (phase 4) does that.

type Entity = FifthEditionEntity;
type Grant = GrantOf<Entity>;
type Reached = ReachedGrant<Entity>;
type StartingGrant = Extract<Grant, { kind: 'startingEquipment' }>;
type Slot = StartingGrant['slots'][number];
type Option = Slot['options'][number];

/** The id the `item` grant of the chosen items has: the grant's id and this. */
export const STARTING_ITEMS_SUFFIX = '-chosen';

/** A grant of the kind. */
function isStarting(grant: Grant): grant is StartingGrant {
  return grant.kind === 'startingEquipment';
}

/** The `choices` key of one slot of one grant's part. */
export function slotPartOf(part: string, slot: Slot): EntityPartId {
  return `${part}-${slot.id}` as EntityPartId;
}

/** What is stored for one slot: the option it names, and the picks that go with it. */
export interface SlotAnswer {
  readonly slot: Slot;
  readonly part: EntityPartId;
  readonly stored: readonly string[];
  /** The option answered: the only one of a one-option slot, else the one the stored id names. */
  readonly option?: Option;
  /** The item ids picked for the option's `any` entries, in order. */
  readonly picks: readonly string[];
}

/** The answer stored for `slot`. */
export function answerOf(
  choices: FifthEditionCharacter['choices'],
  part: string,
  slot: Slot,
): SlotAnswer {
  const key = slotPartOf(part, slot);
  const stored = choices[key] ?? [];
  const alone = slot.options.length === 1;
  const option = alone ? slot.options[0] : slot.options.find(({ id }) => id === stored[0]);
  return {
    slot,
    part: key,
    stored,
    ...(option !== undefined && { option }),
    picks: alone ? stored : stored.slice(1),
  };
}

/** The items an answer gives: the option's own, and each pick with the quantity of its entry. */
function itemsOf({ option, picks }: SlotAnswer): { id: string; qty: number }[] {
  if (option === undefined) return [];
  return [
    ...(option.items ?? []).map(({ id, qty }) => ({ id: id as string, qty })),
    ...(option.any ?? []).flatMap(({ qty }, index) => {
      const id = picks[index];
      return id === undefined ? [] : [{ id, qty }];
    }),
  ];
}

/** The grants `reached` of the kind, with the part each has. */
function startingOf(reached: readonly Reached[]): { part: string; grant: StartingGrant }[] {
  return reached.flatMap(({ part, grant }) => (isStarting(grant) ? [{ part, grant }] : []));
}

/**
 * `grants`, each `startingEquipment` grant followed by the `item` grant of what the character's
 * answers give: the same `atLevel`, the items added up by id. No item grant follows a grant
 * whose answers give no item (nothing answered, or only gold). The same list when none is there.
 */
export function itemGrantsOf(
  character: Pick<FifthEditionCharacter, 'choices'>,
  entity: Entity,
  grants: readonly Grant[],
): readonly Grant[] {
  if (!grants.some(isStarting)) return grants;
  return grants.flatMap((grant): Grant[] => {
    if (!isStarting(grant)) return [grant];
    const part = `${entity.id}#${grant.id}`;
    const total = new Map<string, number>();
    for (const slot of grant.slots) {
      for (const { id, qty } of itemsOf(answerOf(character.choices, part, slot))) {
        total.set(id, (total.get(id) ?? 0) + qty);
      }
    }
    if (total.size === 0) return [grant];
    const { atLevel } = grant;
    return [
      grant,
      {
        id: `${grant.id}${STARTING_ITEMS_SUFFIX}`,
        kind: 'item',
        fixed: [...total].map(([id, qty]) => ({ id: id as `${string}:${string}/${string}`, qty })),
        ...(atLevel !== undefined && { atLevel }),
      },
    ];
  });
}

/** The money the character's answers give, by coin; none for a coin that no answer gives. */
export function startingGoldOf(
  character: Pick<FifthEditionCharacter, 'choices'>,
  grants: readonly Reached[],
): Partial<Record<'cp' | 'sp' | 'ep' | 'gp' | 'pp', number>> {
  const money: Partial<Record<'cp' | 'sp' | 'ep' | 'gp' | 'pp', number>> = {};
  for (const { part, grant } of startingOf(grants)) {
    for (const slot of grant.slots) {
      const gold = answerOf(character.choices, part, slot).option?.gold;
      if (gold !== undefined) money[gold.unit] = (money[gold.unit] ?? 0) + gold.amount;
    }
  }
  return money;
}

/**
 * The answers not yet made, as pending choices: a slot with several options and no stored option,
 * then, for an option answered, each `any` entry without its pick. A pick offers the entry's list.
 */
export function startingPendingChoices({
  character,
  gathered,
}: DeriveInput<FifthEditionCharacter, Entity>): PendingChoice<Entity>[] {
  const pending: PendingChoice<Entity>[] = [];
  for (const { part, grant } of startingOf(gathered.grants)) {
    for (const slot of grant.slots) {
      const answer = answerOf(character.choices, part, slot);
      const only: StartingGrant = { id: grant.id, kind: 'startingEquipment', slots: [slot] };
      if (answer.option === undefined) {
        pending.push({
          part: answer.part,
          grant: only,
          chosen: [],
          options: slot.options.map(({ id }) => id),
        });
        continue;
      }
      const entry = (answer.option.any ?? [])[answer.picks.length];
      if (entry !== undefined) {
        pending.push({
          part: answer.part,
          grant: only,
          chosen: answer.stored,
          options: entry.from.filter((id) => !answer.picks.includes(id)),
        });
      }
    }
  }
  return pending;
}

/**
 * Warnings about a stored answer: an option the slot does not have (nothing is given for the
 * slot), or a pick the entry does not offer (it is given, as gathering gives an item not offered).
 */
export function startingWarnings({
  character,
  gathered,
}: DeriveInput<FifthEditionCharacter, Entity>): RuleWarning[] {
  const warnings: RuleWarning[] = [];
  for (const { part, grant } of startingOf(gathered.grants)) {
    for (const slot of grant.slots) {
      const answer = answerOf(character.choices, part, slot);
      const [first] = answer.stored;
      if (first === undefined) continue;
      if (answer.option === undefined) {
        warnings.push({
          rule: 'startingOptionNotOffered',
          data: { part: answer.part, item: first },
          message: `"${first}" is not an option of "${answer.part}"; it gives nothing.`,
        });
        continue;
      }
      (answer.option.any ?? []).forEach((entry, index) => {
        const pick = answer.picks[index];
        if (pick === undefined || (entry.from as readonly string[]).includes(pick)) return;
        warnings.push({
          rule: 'startingPickNotOffered',
          data: { part: answer.part, item: pick },
          message: `"${pick}" is not among the items "${answer.part}" offers; it is given.`,
        });
      });
    }
  }
  return warnings;
}
