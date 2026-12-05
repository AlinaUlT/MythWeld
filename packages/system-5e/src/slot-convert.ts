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
import { SLOTS_CREATED_PATH, settled, type Unchanged, whole } from './actions';
import { type SlotAsk, type SlotRefusal, spendSlot } from './casting';
import type { FifthEditionCharacter } from './character';
import type { FifthEditionEntity } from './entity-types';
import { fifthEditionModule } from './module';
import { fifthEditionSpells, type SlotColumn } from './sheet-spells';
import { PACT_LEVEL_PATH } from './spellcasting';

// CONT-92: sorcery points and spell slots turn into each other (SRD 5.1's Flexible Casting, SRD
// 5.2.1's Font of Magic), and Sorcerous Restoration gives spent points back up to a limit (SRD
// 5.2.1). Three grant kinds say which resource and what it costs; these are the three actions that
// use them, in the style of CONT-80's `slotToUse`. A slot is spent through `spendSlot` (ENG-20), so
// its rules are the cast's, and every action is one entry, undone whole.

/** Why a conversion or a restoration changed nothing, besides a slot's own refusals. */
export type ConvertRefusal =
  | SlotRefusal
  | ({ message: string } & (
      | { code: 'notOffered'; resource: string }
      | { code: 'overMaximum'; resource: string; gain: number; spent: number }
      | { code: 'noSuchSlot'; resource: string; level: number }
      | { code: 'levelTooLow'; level: number; need: number; have: number }
      | { code: 'notEnoughPoints'; resource: string; cost: number; left: number }
      | { code: 'noUseLeft'; resource: string; uses: string }
      | { code: 'nothingSpent'; resource: string }
    ));

/** What an action gives: the changed character and its entry, or why nothing changed. */
export type ConvertResult = ActionResult<FifthEditionCharacter, ConvertRefusal | Unchanged>;

type Reached = readonly ReachedGrant<FifthEditionEntity>[];
type GrantOfKind<K extends string> = Extract<
  NonNullable<FifthEditionEntity['grants']>[number],
  { kind: K }
>;

/** The resource keys the `reached` grants let a spent spell slot add its level to, each once. */
export function slotToResourceOf(reached: Reached): string[] {
  const keys = reached.flatMap(({ grant }) =>
    grant.kind === 'slotToResource' ? [grant.resource] : [],
  );
  return [...new Set(keys)];
}

/** The grants that let points of a resource make slots, one for each resource, the first met. */
export function resourceToSlotsOf(reached: Reached): GrantOfKind<'resourceToSlot'>[] {
  const found = new Map<string, GrantOfKind<'resourceToSlot'>>();
  for (const { grant } of reached) {
    if (grant.kind === 'resourceToSlot' && !found.has(grant.resource)) {
      found.set(grant.resource, grant);
    }
  }
  return [...found.values()];
}

/** The grants that let a resource's spent points come back, one for each resource, the first met. */
export function resourceRestoresOf(reached: Reached): GrantOfKind<'resourceRestore'>[] {
  const found = new Map<string, GrantOfKind<'resourceRestore'>>();
  for (const { grant } of reached) {
    if (grant.kind === 'resourceRestore' && !found.has(grant.resource)) {
      found.set(grant.resource, grant);
    }
  }
  return [...found.values()];
}

function notOffered(resource: string, what: string): ConvertRefusal {
  return {
    code: 'notOffered',
    resource,
    message: `No grant the character has lets "${resource}" ${what}.`,
  };
}

/**
 * The character after spending one `ask.slot` and gaining points of `ask.resource` equal to the
 * slot's level, and the entry with both changes. Refused when no grant names the resource, for the
 * slot's own refusals (a bad level, none left), and as `overMaximum` when fewer points are spent
 * than the slot gives: the maximum is never passed (SRD 5.1: "never have more sorcery points than
 * shown on the table").
 */
export function slotToResource(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  ask: { readonly slot: SlotAsk; readonly resource: string },
  stamp: LogStamp,
): ConvertResult {
  const { slot, resource } = ask;
  const computed = compute(character, index, fifthEditionModule);
  const uses = resourceUses(character, computed, resource);
  if (uses === undefined || !slotToResourceOf(computed.grants).includes(resource)) {
    return { ok: false, ...notOffered(resource, 'gain points from a slot') };
  }
  const spent = spendSlot(character, index, { slot }, stamp);
  if (!spent.ok) return spent;
  const gain = slot === 'pact' ? whole(computed.values[PACT_LEVEL_PATH]) : slot.level;
  if (uses.spent < gain) {
    const message = `A slot of level ${gain} gives ${gain} "${resource}", ${uses.spent} are spent.`;
    return { ok: false, code: 'overMaximum', resource, gain, spent: uses.spent, message };
  }
  return settled<ConvertRefusal>(
    character,
    stamp,
    {
      action: 'slotToResource',
      subject: resource,
      label: computed.resources.find(({ key }) => key === resource)?.label,
      changes: [
        ...spent.entry.changes,
        changeTo(character, resourceSpentPath(resource), uses.spent - gain),
      ],
    },
    `Converting a slot to "${resource}" changes nothing.`,
  );
}

/**
 * What a slot of `level` costs under `grant`, or why it cannot be made now: no cost for that
 * level, a class level below the least one the grant names, or fewer points left than the cost.
 */
function priceOf(
  computed: Pick<Computed<FifthEditionEntity>, 'values'>,
  uses: { readonly left: number },
  grant: GrantOfKind<'resourceToSlot'>,
  level: number,
): { ok: true; cost: number } | ({ ok: false } & ConvertRefusal) {
  const { resource } = grant;
  const price = grant.slots[`${level}` as keyof typeof grant.slots];
  if (price === undefined) {
    const message = `"${resource}" cannot make a slot of level ${level}.`;
    return { ok: false, code: 'noSuchSlot', resource, level, message };
  }
  if (price.minLevel !== undefined) {
    const have = whole(computed.values[`classes.${grant.class ?? ''}.level`]);
    if (have < price.minLevel) {
      const message = `A slot of level ${level} needs class level ${price.minLevel}, not ${have}.`;
      return { ok: false, code: 'levelTooLow', level, need: price.minLevel, have, message };
    }
  }
  if (uses.left < price.cost) {
    const message = `A slot of level ${level} costs ${price.cost} "${resource}", ${uses.left} left.`;
    const { cost } = price;
    return { ok: false, code: 'notEnoughPoints', resource, cost, left: uses.left, message };
  }
  return { ok: true, cost: price.cost };
}

/**
 * The character after spending the cost of a slot of `ask.level` in points of `ask.resource` and
 * gaining that slot until the next long rest, and the entry. Refused when no grant names the
 * resource, as `noSuchSlot` for a level the grant has no cost for, as `levelTooLow` below the least
 * class level it names, and as `notEnoughPoints` when fewer points are left than the cost.
 */
export function resourceToSlot(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  ask: { readonly level: number; readonly resource: string },
  stamp: LogStamp,
): ConvertResult {
  const { level, resource } = ask;
  const computed = compute(character, index, fifthEditionModule);
  const uses = resourceUses(character, computed, resource);
  const grant = resourceToSlotsOf(computed.grants).find((each) => each.resource === resource);
  if (uses === undefined || grant === undefined) {
    return { ok: false, ...notOffered(resource, 'make a slot') };
  }
  const price = priceOf(computed, uses, grant, level);
  if (!price.ok) return price;
  const made: Readonly<Partial<Record<string, number>>> =
    character.systemData.state.slotsCreated ?? {};
  const key = `${level}`;
  return settled<ConvertRefusal>(
    character,
    stamp,
    {
      action: 'resourceToSlot',
      subject: `${level}`,
      label: computed.resources.find(({ key: given }) => given === resource)?.label,
      changes: [
        changeTo(character, resourceSpentPath(resource), uses.spent + price.cost),
        changeTo(character, SLOTS_CREATED_PATH, {
          ...Object.fromEntries(
            Object.entries(made).flatMap(([at, n]) => (n === undefined ? [] : [[at, n]])),
          ),
          [key]: (made[key] ?? 0) + 1,
        }),
      ],
    },
    `Making a slot of level ${level} changes nothing.`,
  );
}

/** How many points `grant` lets come back now: its `limit` formula, read from the values. */
export function restoreLimit(
  grant: GrantOfKind<'resourceRestore'>,
  values: Readonly<Record<string, unknown>>,
): number {
  return whole(evaluateNumber(grant.limit, (path) => values[path]).value);
}

/**
 * The character after one use of the grant's own resource is spent and spent points of
 * `ask.resource` come back, no more than the grant's limit, and the entry with both changes.
 * Refused when no grant names the resource, as `noUseLeft` when its own use is spent, and as
 * `nothingSpent` when no point is spent. Whether a short rest was just taken is the person's to
 * say; nothing here reads the log.
 */
export function resourceRestore(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  ask: { readonly resource: string },
  stamp: LogStamp,
): ConvertResult {
  const { resource } = ask;
  const computed = compute(character, index, fifthEditionModule);
  const grant = resourceRestoresOf(computed.grants).find((each) => each.resource === resource);
  const points = resourceUses(character, computed, resource);
  const own = grant === undefined ? undefined : resourceUses(character, computed, grant.uses);
  if (grant === undefined || points === undefined || own === undefined) {
    return { ok: false, ...notOffered(resource, 'be regained this way') };
  }
  if (own.left < 1) {
    const message = `No use of "${grant.uses}" is left.`;
    return { ok: false, code: 'noUseLeft', resource, uses: grant.uses, message };
  }
  const back = Math.min(points.spent, restoreLimit(grant, computed.values));
  if (back < 1) {
    return {
      ok: false,
      code: 'nothingSpent',
      resource,
      message: `No "${resource}" can come back.`,
    };
  }
  return settled<ConvertRefusal>(
    character,
    stamp,
    {
      action: 'resourceRestore',
      subject: resource,
      label: computed.resources.find(({ key }) => key === resource)?.label,
      changes: [
        changeTo(character, resourceSpentPath(resource), points.spent - back),
        changeTo(character, resourceSpentPath(grant.uses), own.spent + 1),
      ],
    },
    `Regaining "${resource}" changes nothing.`,
  );
}

/** One level of slot a resource's points can make, and whether they can make it now. */
export interface MakeOffer {
  readonly level: number;
  readonly cost: number;
  readonly now: boolean;
}

/** What the sheet offers for one resource: each of the three actions, and whether it can run now. */
export interface ConvertOffers {
  /** The slots with one left that give points without passing the maximum. */
  readonly toPoints: readonly SlotColumn[];
  /** The levels of slot the points make, in order; none when no grant offers it. */
  readonly toSlot: readonly MakeOffer[];
  /** The points that would come back now; 0 when none is offered or none can come back. */
  readonly restore: number;
}

/** What `resource`'s grants offer the character now: the sheet draws it, the actions refuse the rest. */
export function convertOffersOf(
  character: FifthEditionCharacter,
  computed: Pick<Computed<FifthEditionEntity>, 'values' | 'grants' | 'resources'>,
  resource: string,
): ConvertOffers {
  const uses = resourceUses(character, computed, resource);
  if (uses === undefined) return { toPoints: [], toSlot: [], restore: 0 };
  const toPoints = slotToResourceOf(computed.grants).includes(resource)
    ? fifthEditionSpells(character, computed).slots.filter(
        ({ max, spent, level }) => max > spent && level <= uses.spent,
      )
    : [];
  const grant = resourceToSlotsOf(computed.grants).find((each) => each.resource === resource);
  const toSlot = Object.keys(grant?.slots ?? {})
    .map(Number)
    .sort((a, b) => a - b)
    .flatMap((level): MakeOffer[] => {
      const price =
        grant === undefined ? undefined : grant.slots[`${level}` as keyof typeof grant.slots];
      if (grant === undefined || price === undefined) return [];
      return [{ level, cost: price.cost, now: priceOf(computed, uses, grant, level).ok }];
    });
  const restoring = resourceRestoresOf(computed.grants).find((each) => each.resource === resource);
  const own =
    restoring === undefined ? undefined : resourceUses(character, computed, restoring.uses);
  const restore =
    restoring === undefined || own === undefined || own.left < 1
      ? 0
      : Math.min(uses.spent, restoreLimit(restoring, computed.values));
  return { toPoints, toSlot, restore };
}
