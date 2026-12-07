import {
  type ActionResult,
  type BreakdownStep,
  type Computed,
  type ConditionLevel,
  type ContentIndex,
  changeTo,
  compute,
  finderOf,
  keyOfTake,
  type LogStamp,
  resourceSpentPath,
  resourceUses,
} from '@grimoire/engine';
import type { EntityId, LogChange, LogEntry } from '@grimoire/schema';
import {
  CONCENTRATION_PATH,
  concentrationEnded,
  isWhole,
  PACT_SPENT_PATH,
  settled,
  slotSpentPath,
  spellSwitchesOff,
  type Unchanged,
  whole,
} from './actions';
import type { FifthEditionCharacter } from './character';
import type { FifthEditionEntity } from './entity-types';
import { freeCastsOf } from './free-cast';
import { fifthEditionModule } from './module';
import { spellSwitchesOn } from './spell-switches';
import { PACT_LEVEL_PATH, PACT_SLOTS_PATH, slotsPath } from './spellcasting';
import { MAX_SPELL_LEVEL } from './system';
import { CANNOT_CAST_PATH } from './training';

// ENG-20: fifth edition's slots and concentration (SPEC §6.4), each change one log entry (ADR 014
// item 10). A cast spends the slot the person picks, of the spell's level or higher, or a pact
// slot of a level at least the spell's, whichever class the spell is from; or no slot at all
// ("use a slot: no", ADR 014 item 7). A concentration spell takes the place of the one held. A
// slot is spent only while the computed slots (ENG-15) are more than the spent ones. The rules
// are ENG-20 §8's.
// ENG-57: or one of the own uses of the spell grant that gives the spell, named by its part: a
// resource of the core (`spell-uses.ts`), spent while its maximum is more than the uses spent.
// CONT-87: a grant that says `cast` pays otherwise: `atWill` spends nothing, `pactSlot` spends a use
// and a pact slot.
// SHEET-17: what forbids a cast warns and never blocks it (SHEET-17 §4): armor worn without training
// (`spell.cannotCast`, ENG-46), and the Incapacitated condition, read by its key; which conditions
// include it (Unconscious, Paralyzed, …) is each entry's grant in its pack (SHEET-17 §8).
// CONT-197: or the use of a `freeCast` grant's resource (`free-cast.ts`): a spell of level 1 or more
// that the grant covers is cast with no slot (SRD 5.2.1's Natural Recovery), spending one use.
// CONT-124 (ADR 021): a cast switches on the spell's toggled effects in the same entry, and a new
// concentration switches off those of the spell it replaces; ending the concentration does too.

/** A slot: one of a spell level, 1 to 9, or a pact magic slot. */
export type SlotAsk = { readonly level: number } | 'pact';

/**
 * What a cast asks for: the spell, and the slot it uses, or the part of the spell grant whose own
 * uses it spends (ENG-57); with neither, it uses none.
 */
export interface CastAsk {
  readonly spell: string;
  readonly slot?: SlotAsk;
  readonly grant?: string;
  /** CONT-197: the part of the `freeCast` grant whose resource pays the cast, in place of a slot. */
  readonly free?: string;
  /** CONT-170: the level a grant's cost scales by, when the grant has `scaling`. */
  readonly level?: number;
}

/** Why a slot or a cast did not change. `code` and its data are for the screen. */
export type SlotRefusal = { message: string } & (
  | { code: 'badLevel'; level: number }
  | { code: 'noSlotLeft'; slot: SlotAsk; max: number; spent: number }
  | { code: 'slotTooLow'; slot: SlotAsk; slotLevel: number; spellLevel: number }
  | { code: 'cantripSlot'; id: string }
  | { code: 'missing'; id: string }
  | { code: 'notASpell'; id: string; type: string }
  | { code: 'badCount'; count: number }
  | { code: 'slotAndGrant'; slot: SlotAsk; grant: string }
  | { code: 'freeAndPay'; free: string }
  | { code: 'noFreeCast'; free: string }
  | { code: 'notFree'; free: string; id: string }
  | { code: 'noFreeUse'; free: string; key: string; max: number; spent: number }
  | { code: 'noSpellUses'; grant: string }
  | { code: 'notGiven'; grant: string; id: string }
  | { code: 'badCostLevel'; grant: string; level: number; from: number; max: number }
  | { code: 'noUseLeft'; grant: string; key: string; max: number; spent: number; cost: number }
);

/** What a slot or a cast gives: the changed character and its entry, or why nothing changed. */
export type SlotResult = ActionResult<FifthEditionCharacter, SlotRefusal | Unchanged>;

/** The key of the condition that stops every cast: no action, bonus action or reaction (§8). */
export const INCAPACITATED_CONDITION = 'incapacitated';

/**
 * A rule that forbids casting now. `code` and its data are for the screen: `cannotCast` with the
 * breakdown of `spell.cannotCast` (`untrainedArmor`, `untrainedShield`), `incapacitated` with the
 * entry of that key.
 */
export type CastWarning = { message: string } & (
  | { code: 'cannotCast'; steps: readonly BreakdownStep[] }
  | { code: 'incapacitated'; condition: EntityId }
);

/** What a cast gives: the changed character, its entry and its warnings, or why nothing changed. */
export type CastResult =
  | {
      ok: true;
      character: FifthEditionCharacter;
      entry: LogEntry;
      outcome: { warnings: CastWarning[] };
    }
  | Extract<SlotResult, { ok: false }>;

/**
 * The Incapacitated condition the computed character has, stored or granted, while its level is 1
 * or more; none when a rule withholds it (SHEET-61).
 */
export function incapacitatedBy(
  computed: Computed<FifthEditionEntity>,
): ConditionLevel | undefined {
  const incapacitated = computed.conditions[INCAPACITATED_CONDITION];
  const level = whole(computed.values[`conditions.${INCAPACITATED_CONDITION}.level`]);
  return level > 0 ? incapacitated : undefined;
}

/** The rules that forbid the computed character casting now: none when it may cast. */
export function castWarnings(computed: Computed<FifthEditionEntity>): CastWarning[] {
  const warnings: CastWarning[] = [];
  if (whole(computed.values[CANNOT_CAST_PATH]) > 0) {
    const steps = computed.breakdown[CANNOT_CAST_PATH] ?? [];
    const message = `"${CANNOT_CAST_PATH}" is 1: a rule stops the character casting spells.`;
    warnings.push({ code: 'cannotCast', steps, message });
  }
  const incapacitated = incapacitatedBy(computed);
  if (incapacitated !== undefined) {
    const message = `The character has "${incapacitated.id}" and can take no action to cast.`;
    warnings.push({ code: 'incapacitated', condition: incapacitated.id, message });
  }
  return warnings;
}

/** Where a slot's spent count is kept, and the count. */
interface Spent {
  ok: true;
  path: string[];
  spent: number;
}

/** The text of a slot, for a log message and an entry's subject: its level, or `pact`. */
function slotName(slot: SlotAsk): string {
  return slot === 'pact' ? 'pact' : `${slot.level}`;
}

/** Where `slot`'s spent count is kept, and the count. Refused for a level outside 1 to 9. */
function spentOf(
  character: FifthEditionCharacter,
  slot: SlotAsk,
): Spent | ({ ok: false } & SlotRefusal) {
  const state = character.systemData.state;
  if (slot === 'pact') return { ok: true, path: PACT_SPENT_PATH, spent: state.pactSlotsSpent };
  const { level } = slot;
  if (!isWhole(level, 1) || level > MAX_SPELL_LEVEL) {
    const message = `${level} is not a spell level from 1 to ${MAX_SPELL_LEVEL}.`;
    return { ok: false, code: 'badLevel', level, message };
  }
  const spent: Readonly<Partial<Record<string, number>>> = state.slotsSpent;
  return { ok: true, path: slotSpentPath(level), spent: spent[`${level}`] ?? 0 };
}

/**
 * The change that spends one `slot`, with its level: refused for a bad level, and when the
 * character computes no more of them than are spent.
 */
export function spending(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  slot: SlotAsk,
): { ok: true; level: number; change: LogChange } | ({ ok: false } & SlotRefusal) {
  const place = spentOf(character, slot);
  if (!place.ok) return place;
  const { values } = compute(character, index, fifthEditionModule);
  const max = whole(values[slot === 'pact' ? PACT_SLOTS_PATH : slotsPath(slot.level)]);
  const level = slot === 'pact' ? whole(values[PACT_LEVEL_PATH]) : slot.level;
  const { path, spent } = place;
  if (spent >= max) {
    const message = `The character has ${max} slots "${slotName(slot)}", ${spent} spent.`;
    return { ok: false, code: 'noSlotLeft', slot, max, spent, message };
  }
  return { ok: true, level, change: changeTo(character, path, spent + 1) };
}

/**
 * The changes that pay a cast through the spell grant at `grant`, which must give `spell`: refused
 * when no spell grant reaches the character that is cast at will or has uses of its own at that
 * part, when it does not give the spell, and when none of its uses is left. A grant cast at will
 * (CONT-87) pays nothing. One cast with a Pact slot (CONT-87) spends a use and one pact slot, which
 * must be of the spell's level or higher.
 */
function spendingUse(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  grant: string,
  spell: { readonly id: string; readonly level: number },
  castLevel?: number,
): { ok: true; changes: LogChange[] } | ({ ok: false } & SlotRefusal) {
  const computed = compute(character, index, fifthEditionModule);
  const reached = computed.grants.find(
    (each) => each.part === grant && each.grant.kind === 'spell',
  );
  const given = reached?.grant.kind === 'spell' ? reached.grant : undefined;
  // CONT-107: each take of a repeatable entity has uses of its own.
  const key = given?.key === undefined ? undefined : keyOfTake(given.key, reached?.take);
  const free = given?.cast === 'atWill';
  const uses = key === undefined ? undefined : resourceUses(character, computed, key);
  if (reached === undefined || given === undefined || (!free && uses === undefined)) {
    const message = `No spell grant with its own uses at "${grant}" reaches the character.`;
    return { ok: false, code: 'noSpellUses', grant, message };
  }
  if (![...(given.fixed ?? []), ...reached.chosen].includes(spell.id)) {
    const message = `"${grant}" does not give "${spell.id}".`;
    return { ok: false, code: 'notGiven', grant, id: spell.id, message };
  }
  if (free || key === undefined || uses === undefined) return { ok: true, changes: [] };
  const { max, spent, left } = uses;
  // CONT-119: a cast spends the grant's `cost` uses (a staff's charges), 1 when it names none.
  let cost = given.cost ?? 1;
  if (given.scaling !== undefined) {
    // CONT-170: `cost` is for level `from`; each level above adds `perLevel`, up to `max`.
    const from = given.scaling.from ?? spell.level;
    const top = given.scaling.max ?? MAX_SPELL_LEVEL;
    const level = castLevel ?? from;
    if (!isWhole(level, from) || level > top) {
      const message = `"${grant}" is cast at levels ${from} to ${top}, not ${level}.`;
      return { ok: false, code: 'badCostLevel', grant, level, from, max: top, message };
    }
    cost += (level - from) * (given.scaling.perLevel ?? 1);
  }
  if (left < cost) {
    const message = `"${grant}" has ${max} uses of "${key}", ${spent} spent, and a cast costs ${cost}.`;
    return { ok: false, code: 'noUseLeft', grant, key, max, spent, cost, message };
  }
  const changes = [changeTo(character, resourceSpentPath(key), spent + cost)];
  if (given.cast !== 'pactSlot') return { ok: true, changes };
  const pact = spending(character, index, 'pact');
  if (!pact.ok) return pact;
  if (pact.level < spell.level) {
    const message = `A pact slot of level ${pact.level} cannot hold a spell of level ${spell.level}.`;
    return {
      ok: false,
      code: 'slotTooLow',
      slot: 'pact',
      slotLevel: pact.level,
      spellLevel: spell.level,
      message,
    };
  }
  return { ok: true, changes: [...changes, pact.change] };
}

/**
 * The change that pays a cast through the `freeCast` grant at `free`: one use of its resource.
 * Refused when no such grant reaches the character, when it does not cover `spell` or the spell is
 * a cantrip (a cantrip has no slot to save), and when no use is left.
 */
function spendingFree(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  free: string,
  spell: { readonly id: string; readonly level: number },
): { ok: true; change: LogChange } | ({ ok: false } & SlotRefusal) {
  const computed = compute(character, index, fifthEditionModule);
  const offer = freeCastsOf(computed.grants).find((each) => each.part === free);
  if (offer === undefined) {
    const message = `No free cast at "${free}" reaches the character.`;
    return { ok: false, code: 'noFreeCast', free, message };
  }
  if (spell.level < 1 || !offer.spells.includes(spell.id)) {
    const message = `"${free}" does not cast "${spell.id}" without a slot.`;
    return { ok: false, code: 'notFree', free, id: spell.id, message };
  }
  const uses = resourceUses(character, computed, offer.resource);
  if (uses === undefined || uses.left < 1) {
    const { max = 0, spent = 0 } = uses ?? {};
    const message = `"${offer.resource}" has ${max} uses, ${spent} spent.`;
    return { ok: false, code: 'noFreeUse', free, key: offer.resource, max, spent, message };
  }
  return {
    ok: true,
    change: changeTo(character, resourceSpentPath(offer.resource), uses.spent + 1),
  };
}

/**
 * The character after casting `ask.spell` with `ask.slot`, through the own uses of the spell grant
 * `ask.grant`, or with neither, and the entry: the slot or the use is spent, and a concentration
 * spell becomes the one held, ending the one before; the outcome holds `castWarnings`, which never
 * stop it. Refused for a spell no pack has or an entity that is not a spell, a slot and a grant
 * together, a cantrip with a slot, a slot it cannot use (a bad level, none left, a level below the
 * spell's), uses it cannot spend (no such grant, not its spell, none left), and as `unchanged`
 * when the cast changes nothing (no slot, no use, no new concentration).
 */
export function castSpell(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  ask: CastAsk,
  stamp: LogStamp,
): CastResult {
  const { spell: id, slot, grant, free } = ask;
  const spell = finderOf(character, index)(id);
  if (spell === undefined)
    return { ok: false, code: 'missing', id, message: `No pack has "${id}".` };
  if (spell.type !== 'spell') {
    const { type } = spell;
    return { ok: false, code: 'notASpell', id, type, message: `"${id}" is a ${type}.` };
  }
  if (slot !== undefined && grant !== undefined) {
    const message = `A cast uses a slot or the uses of "${grant}", not both.`;
    return { ok: false, code: 'slotAndGrant', slot, grant, message };
  }
  if (free !== undefined && (slot !== undefined || grant !== undefined)) {
    const message = `A free cast at "${free}" is paid with no slot and no grant.`;
    return { ok: false, code: 'freeAndPay', free, message };
  }
  const changes: LogChange[] = [];
  if (free !== undefined) {
    const used = spendingFree(character, index, free, spell);
    if (!used.ok) return used;
    changes.push(used.change);
  }
  if (grant !== undefined) {
    const used = spendingUse(character, index, grant, spell, ask.level);
    if (!used.ok) return used;
    changes.push(...used.changes);
  }
  if (slot !== undefined) {
    if (spell.level === 0) {
      const message = `"${id}" is a cantrip, cast without a slot.`;
      return { ok: false, code: 'cantripSlot', id, message };
    }
    const spent = spending(character, index, slot);
    if (!spent.ok) return spent;
    if (spent.level < spell.level) {
      const message = `A slot "${slotName(slot)}" of level ${spent.level} cannot hold a spell of level ${spell.level}.`;
      return {
        ok: false,
        code: 'slotTooLow',
        slot,
        slotLevel: spent.level,
        spellLevel: spell.level,
        message,
      };
    }
    changes.push(spent.change);
  }
  if (spell.concentration) {
    const held = character.systemData.state.concentration;
    if (held !== undefined && held !== spell.id) changes.push(...spellSwitchesOff(character, held));
    changes.push(changeTo(character, CONCENTRATION_PATH, spell.id));
  }
  changes.push(...spellSwitchesOn(character, spell));
  const result = settled<SlotRefusal>(
    character,
    stamp,
    { action: 'castSpell', subject: spell.id, label: spell.name, changes },
    `Casting "${id}" without a slot changes nothing.`,
  );
  if (!result.ok) return result;
  const warnings = castWarnings(compute(character, index, fifthEditionModule));
  return { ...result, outcome: { warnings } };
}

/**
 * The character after spending one `ask.slot` with no spell, and the entry. Refused for a bad
 * level, and when none is left.
 */
export function spendSlot(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  ask: { readonly slot: SlotAsk },
  stamp: LogStamp,
): SlotResult {
  const spent = spending(character, index, ask.slot);
  if (!spent.ok) return spent;
  return settled<SlotRefusal>(
    character,
    stamp,
    { action: 'spendSlot', subject: slotName(ask.slot), changes: [spent.change] },
    'Spending the slot changes nothing.',
  );
}

/**
 * The character after `ask.amount` spent slots of `ask.slot`, or all of them, are given back, and
 * the entry: the spent count goes down, never below 0. Refused for a bad level or amount, and as
 * `unchanged` when none is spent.
 */
export function regainSlot(
  character: FifthEditionCharacter,
  ask: { readonly slot: SlotAsk; readonly amount: number | 'all' },
  stamp: LogStamp,
): SlotResult {
  const { slot, amount } = ask;
  if (amount !== 'all' && !isWhole(amount, 1)) {
    const message = `${amount} is not a count of slots.`;
    return { ok: false, code: 'badCount', count: amount, message };
  }
  const place = spentOf(character, slot);
  if (!place.ok) return place;
  const { path, spent } = place;
  if (spent === 0) {
    return { ok: false, code: 'unchanged', message: `No slot "${slotName(slot)}" is spent.` };
  }
  return settled<SlotRefusal>(
    character,
    stamp,
    {
      action: 'regainSlot',
      subject: slotName(slot),
      changes: [changeTo(character, path, amount === 'all' ? 0 : Math.max(0, spent - amount))],
    },
    `No slot "${slotName(slot)}" is spent.`,
  );
}

/**
 * SHEET-41: the spell the character concentrates on, or none. The Combat tab shows it until it
 * ends.
 */
export function concentrationOf(character: FifthEditionCharacter): EntityId | undefined {
  return character.systemData.state.concentration;
}

/**
 * The character with no concentration, and the entry, whether or not a pack still has the spell.
 * Refused as `unchanged` when it concentrates on nothing.
 */
export function endConcentration(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  stamp: LogStamp,
): SlotResult {
  const id = character.systemData.state.concentration;
  if (id === undefined) {
    return { ok: false, code: 'unchanged', message: 'The character concentrates on nothing.' };
  }
  return settled<SlotRefusal>(
    character,
    stamp,
    {
      action: 'endConcentration',
      subject: id,
      label: finderOf(character, index)(id)?.name,
      changes: concentrationEnded(character),
    },
    'The character concentrates on nothing.',
  );
}
