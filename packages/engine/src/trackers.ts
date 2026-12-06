import type {
  Depletion,
  EntityId,
  L10n,
  LogChange,
  LogEntry,
  Roller,
  UsesDef,
} from '@grimoire/schema';
import { type Computed, compute, type StoredPart, type SystemModule } from './compute';
import type { ContentIndex, Lookup } from './content-index';
import { recoveryPath } from './derived';
import {
  evaluateNumber,
  type FormulaReader,
  type FormulaWarning,
  rollFormula,
  rollsDice,
} from './formula';
import { type CharacterCore, CONDITION_TYPE, type GatherableEntity, maxLevelOf } from './gather';
import {
  type Applied,
  applyEntry,
  copyJson,
  type EntryRefusal,
  type JsonValue,
  readAt,
  sameJson,
} from './log';

// ENG-30: the actions on the trackers every system has (SPEC §5.8 `state`): the uses spent of a
// resource, the conditions, the switches of toggled effects. Each action reads the character,
// builds the log entry that makes its change, and applies that entry, so the entry alone redoes
// or undoes it (ADR 014 item 10). A refusal changes nothing and gives no entry; an action that
// would change nothing is refused too, so the history never holds an empty entry.
// ENG-36: `entryOf` and `changeTo` are exported, so a module's action (fifth edition's level-up)
// builds its entry as these do.
// ENG-21: `recoveredOn` gives the changes that give uses back on a system's recovery events, for
// a module's rest to make part of its own entry.
// SHEET-20: a resource's amount on an event is computed (`recoveryPath`), with its breakdown,
// effects and overrides; `recoveryOf` gives it to the screen, and `recoveredOn` gives it back.
// ENG-61: `conditionsRecoveredOn` does the same for the levels a condition's `recovery` takes away.
// SHEET-22: an action that takes an entity from the character ends with `withDropped`, so neither
// the entity's stored switches nor a module's place naming one of its effects is left behind.

/**
 * Who makes a change, when, and the new entry's id. The caller gives them, as it gives a roll's
 * (ENG-26): the engine has no clock and no random source.
 */
export interface LogStamp {
  readonly id: string;
  readonly at: string;
  readonly by: Roller;
}

/** A character whose trackers also hold the uses spent of each resource key (SPEC §5.8). */
export interface TrackedCharacter<E extends GatherableEntity> extends CharacterCore<E> {
  readonly state: CharacterCore<E>['state'] & {
    readonly resources: Readonly<Partial<Record<string, number>>>;
  };
}

/** Why an action did not run. `code` and its data are for the screen; `message` is for logs. */
export type TrackerRefusal = { message: string } & (
  | { code: 'badCount'; count: number }
  | { code: 'noResource'; key: string }
  | { code: 'notEnough'; key: string; left: number; count: number }
  | { code: 'notARoll'; key: string; on: string }
  | { code: 'badRoll'; key: string; roll: number; min: number; max: number }
  | { code: 'missing'; id: string }
  | { code: 'notACondition'; id: string; type: string }
  | { code: 'badLevel'; id: string; level: number; max: number }
  | { code: 'noToggle'; part: string }
  | { code: 'unchanged' }
);

/**
 * What an action gives: the changed character and its entry, or why nothing changed. `R` is the
 * action's own refusals: the core's tracker actions give `TrackerRefusal`, a module's its own.
 */
export type ActionResult<C, R extends { code: string; message: string } = TrackerRefusal> =
  | { ok: true; character: C; entry: LogEntry }
  | ({ ok: false } & (R | EntryRefusal));

/** A resource's maximum (ENG-29), the uses spent, and the uses left. */
export interface ResourceUses {
  max: number;
  spent: number;
  left: number;
}

const RESOURCES = ['state', 'resources'] as const;
const CONDITIONS = ['state', 'conditions'] as const;
const TOGGLES = ['state', 'toggles'] as const;
const DEPLETED = ['state', 'depleted'] as const;
const TOGGLE_ENDS = ['state', 'toggleEnds'] as const;

/** CONT-206: the change that marks `key` ended; the whole map when none is stored, as a log path needs its parent. */
function markChange(character: unknown, key: string, effect: string): LogChange {
  const found = readAt(character, [...DEPLETED]);
  return found.ok && found.value !== undefined
    ? changeTo(character, [...DEPLETED, key], effect)
    : changeTo(character, [...DEPLETED], { [key]: effect });
}

/** CONT-206: the change that takes a resource's depleted mark away, when it has one. */
function unmarkDepleted(character: unknown, key: string): LogChange[] {
  const found = readAt(character, [...DEPLETED, key]);
  return found.ok && found.value !== undefined
    ? [changeTo(character, [...DEPLETED, key], undefined)]
    : [];
}

/** Where the uses spent of the resource `key` are kept (ENG-57: a module's action spends them). */
export function resourceSpentPath(key: string): string[] {
  return [...RESOURCES, key];
}

/** A count of uses or levels: a whole number from 1. */
function isCount(count: number): boolean {
  return Number.isInteger(count) && count >= 1;
}

/**
 * The change that sets `path` to `after`, or removes it when `after` is `undefined`: its `before`
 * is what the place holds now, none when the field is not there.
 */
export function changeTo(
  character: unknown,
  path: readonly string[],
  after: JsonValue | undefined,
): LogChange {
  const found = readAt(character, path);
  const before = found.ok ? copyJson(found.value) : undefined;
  return {
    path: [...path],
    ...(before !== undefined && { before }),
    ...(after !== undefined && { after: copyJson(after) }),
  };
}

/** What an action made: its key, what it was done to, its name, its changes. */
export type MadeChanges = Pick<LogEntry, 'action' | 'subject' | 'changes'> & {
  label?: L10n | undefined;
};

/** The entry of `stamp` with what an action made: who, when, and the changes. */
export function entryOf(stamp: LogStamp, made: MadeChanges): LogEntry {
  const { role, name, actorId } = stamp.by;
  return {
    id: stamp.id,
    at: stamp.at,
    by: { role, name, ...(actorId !== undefined && { actorId }) },
    action: made.action,
    subject: made.subject,
    ...(made.label !== undefined && { label: { ...made.label } }),
    changes: made.changes,
  };
}

/**
 * The entry of `stamp` with these changes, applied to the character. Refused as `unchanged` when
 * every change's value after is its value before.
 */
function done<C>(character: C, stamp: LogStamp, made: MadeChanges): ActionResult<C> {
  if (made.changes.every((change) => sameJson(change.before, change.after))) {
    return { ok: false, code: 'unchanged', message: `${made.action} changes nothing.` };
  }
  const entry = entryOf(stamp, made);
  const applied: Applied<C> = applyEntry(character, entry);
  return applied.ok ? { ok: true, character: applied.character, entry } : applied;
}

/** The parts of the effects of every entity a computed character has or withholds (SHEET-61). */
function effectParts<E extends GatherableEntity>(computed: Computed<E>): Set<string> {
  const met = [...computed.entities, ...(computed.withheld ?? [])];
  return new Set(
    met.flatMap(({ entity }) => (entity.effects ?? []).map(({ id }) => `${entity.id}#${id}`)),
  );
}

/**
 * SHEET-22: the changes that drop, from `after`, what it keeps for the entities an action took
 * from `before`: each stored switch (`state.toggles`) and each of the module's `storedParts`
 * whose part names an effect of an entity `before` has or withholds and `after` does not. What
 * names an effect neither has, or one both have (an item put away, a switch off), stays.
 */
export function droppedChanges<C extends CharacterCore<E>, E extends GatherableEntity>(
  before: C,
  after: C,
  index: ContentIndex<E>,
  system: SystemModule<C, E>,
): LogChange[] {
  const had = effectParts(compute(before, index, system));
  const has = effectParts(compute(after, index, system));
  const places: StoredPart[] = [
    ...Object.keys(after.state.toggles).map((part) => ({ path: [...TOGGLES, part], part })),
    ...(system.storedParts?.(after) ?? []),
  ];
  return places
    .filter(({ part }) => had.has(part) && !has.has(part))
    .map(({ path }) => changeTo(after, path, undefined));
}

/**
 * SHEET-22: what an action on `before` gives, with the `droppedChanges` of the character after it
 * added to its entry and applied. A refusal, or a result that leaves nothing behind, is given as
 * it is.
 */
export function withDropped<
  C extends CharacterCore<E>,
  E extends GatherableEntity,
  T extends { ok: true; character: C; entry: LogEntry } | { ok: false },
>(before: C, result: T, index: ContentIndex<E>, system: SystemModule<C, E>): T | EntryFailure {
  if (!result.ok) return result;
  const { character, entry } = result as T & { ok: true; character: C; entry: LogEntry };
  // CONT-124: a place the action already changed is not dropped on top of it (a long rest that
  // switches a spell off makes the spell unhad, and its own change stays).
  const touched = new Set(entry.changes.map(({ path }) => JSON.stringify(path)));
  const changes = droppedChanges(before, character, index, system).filter(
    ({ path }) => !touched.has(JSON.stringify(path)),
  );
  if (changes.length === 0) return result;
  const applied = applyEntry(character, { ...entry, changes });
  if (!applied.ok) return applied;
  return {
    ...result,
    character: applied.character,
    entry: { ...entry, changes: [...entry.changes, ...changes] },
  };
}

/** A log entry that did not apply. */
type EntryFailure = { ok: false } & EntryRefusal;

/** The uses spent of `key` the trackers hold: 0 when none are stored. */
function spentOf(character: unknown, key: string): number {
  const found = readAt(character, resourceSpentPath(key));
  return found.ok && typeof found.value === 'number' ? found.value : 0;
}

/**
 * A resource's uses: its maximum, the uses spent, and the uses left, `floor(max) - spent` and
 * never below 0, since a maximum is its formula's number (ENG-29). `undefined` when no grant of
 * the character gives the key.
 */
export function resourceUses<E extends GatherableEntity>(
  character: TrackedCharacter<E>,
  computed: Pick<Computed<E>, 'values' | 'resources'>,
  key: string,
): ResourceUses | undefined {
  if (!computed.resources.some((given) => given.key === key)) return undefined;
  const value = computed.values[`resources.${key}.max`];
  const max = typeof value === 'number' && !Number.isNaN(value) ? value : 0;
  const spent = spentOf(character, key);
  return { max, spent, left: Math.max(0, Math.floor(max) - spent) };
}

/** The name of a resource key: its first grant's label. */
function resourceLabel<E extends GatherableEntity>(
  computed: Pick<Computed<E>, 'resources'>,
  key: string,
): L10n | undefined {
  return computed.resources.find((given) => given.key === key)?.label;
}

/** Spends `count` uses of the resource `key`. Refused when fewer are left. */
export function useResource<C extends TrackedCharacter<E>, E extends GatherableEntity>(
  character: C,
  computed: Pick<Computed<E>, 'values' | 'resources'>,
  ask: { key: string; count: number },
  stamp: LogStamp,
): ActionResult<C> {
  const { key, count } = ask;
  if (!isCount(count)) {
    return { ok: false, code: 'badCount', count, message: `${count} is not a count of uses.` };
  }
  const uses = resourceUses(character, computed, key);
  if (uses === undefined) {
    return { ok: false, code: 'noResource', key, message: `No grant gives the resource "${key}".` };
  }
  if (count > uses.left) {
    const { left } = uses;
    const message = `"${key}" has ${left} uses left, fewer than ${count}.`;
    return { ok: false, code: 'notEnough', key, left, count, message };
  }
  const path = resourceSpentPath(key);
  return done(character, stamp, {
    action: 'useResource',
    subject: key,
    label: resourceLabel(computed, key),
    changes: [changeTo(character, path, uses.spent + count)],
  });
}

/**
 * Gives back `amount` uses of the resource `key`, or all of them: the uses spent go down, never
 * below 0. A key no grant gives any more can still be given back.
 */
export function regainResource<C extends TrackedCharacter<E>, E extends GatherableEntity>(
  character: C,
  computed: Pick<Computed<E>, 'resources'>,
  ask: { key: string; amount: number | 'all' },
  stamp: LogStamp,
): ActionResult<C> {
  const { key, amount } = ask;
  if (amount !== 'all' && !isCount(amount)) {
    const message = `${amount} is not a count of uses.`;
    return { ok: false, code: 'badCount', count: amount, message };
  }
  const spent = spentOf(character, key);
  const after = amount === 'all' ? 0 : Math.max(0, spent - amount);
  if (after === spent) {
    return { ok: false, code: 'unchanged', message: `No use of "${key}" is spent.` };
  }
  const path = resourceSpentPath(key);
  return done(character, stamp, {
    action: 'regainResource',
    subject: key,
    label: resourceLabel(computed, key),
    changes: [changeTo(character, path, after), ...unmarkDepleted(character, key)],
  });
}

/**
 * CONT-119: gives back the uses a person rolled for a recovery that is a roll (a staff's "1d6 + 4
 * charges at dawn"): `ask.roll` is the total of the roll the resource's grant gives on `ask.on`,
 * which must lie where the formula's dice can put it. The uses spent go down by it, never below 0.
 * Refused as `notARoll` when no grant gives the resource a rolled amount on that event, as
 * `badRoll` for a total the dice cannot make, and as `unchanged` when no use is spent.
 */
export function regainByRoll<C extends TrackedCharacter<E>, E extends GatherableEntity>(
  character: C,
  computed: Pick<Computed<E>, 'values' | 'resources'>,
  ask: { key: string; on: string; roll: number },
  stamp: LogStamp,
): ActionResult<C> {
  const { key, on, roll } = ask;
  const formulas = computed.resources
    .filter((resource) => resource.key === key)
    .flatMap((resource) => resource.uses.recovery)
    .filter((each) => each.on === on && each.amount !== 'all' && rollsDice(each.amount))
    .map((each) => each.amount);
  const formula = formulas[0];
  if (formula === undefined || formula === 'all') {
    return { ok: false, code: 'notARoll', key, on, message: `"${key}" has no roll on "${on}".` };
  }
  return regainRolled(character, computed, { key, formula, roll }, stamp, 'regainByRoll');
}

/**
 * CONT-171: gives back `roll` uses of `key`, a total of `formula`'s dice: refused as `badRoll`
 * for a total the dice cannot make, and as `unchanged` when no use is spent.
 */
function regainRolled<C extends TrackedCharacter<E>, E extends GatherableEntity>(
  character: C,
  computed: Pick<Computed<E>, 'values' | 'resources'>,
  ask: { key: string; formula: string; roll: number },
  stamp: LogStamp,
  action: string,
): ActionResult<C> {
  const { key, formula, roll } = ask;
  const read = readerOf(computed.values);
  const min = rollFormula(formula, read, () => 1).value;
  const max = rollFormula(formula, read, (faces) => faces).value;
  if (!Number.isInteger(roll) || roll < min || roll > max) {
    const message = `${roll} is not a total of "${formula}", which is from ${min} to ${max}.`;
    return { ok: false, code: 'badRoll', key, roll, min, max, message };
  }
  const spent = spentOf(character, key);
  const after = Math.max(0, spent - roll);
  if (after === spent) {
    return { ok: false, code: 'unchanged', message: `No use of "${key}" is spent.` };
  }
  return done(character, stamp, {
    action,
    subject: key,
    label: resourceLabel(computed, key),
    changes: [
      changeTo(character, resourceSpentPath(key), after),
      ...unmarkDepleted(character, key),
    ],
  });
}

/** What a resource's grants say happens when its last use is spent (`UsesDef.depletion`), if any. */
export function depletionOf<E extends GatherableEntity>(
  computed: Pick<Computed<E>, 'resources'>,
  key: string,
): Depletion | undefined {
  for (const resource of computed.resources) {
    if (resource.key === key && resource.uses.depletion !== undefined)
      return resource.uses.depletion;
  }
  return undefined;
}

/** The outcome a depletion die's face has, or `undefined` for a face that does nothing. */
export function depletionOutcome(
  depletion: Depletion,
  face: number,
): Depletion['outcomes'][number] | undefined {
  return depletion.outcomes.find((outcome) => outcome.on === face);
}

/**
 * CONT-206: records that the last-use die of `key` was rolled and `face` ended the resource
 * (`destroyed` or `stripped`), so the sheet can say so and not offer the die again. Refused as
 * `notARoll` when the face has no such outcome, and as `unchanged` when the mark is already there.
 */
export function markDepleted<C extends TrackedCharacter<E>, E extends GatherableEntity>(
  character: C,
  computed: Pick<Computed<E>, 'resources'>,
  ask: { key: string; face: number },
  stamp: LogStamp,
): ActionResult<C> {
  const { key, face } = ask;
  const depletion = depletionOf(computed, key);
  const outcome = depletion === undefined ? undefined : depletionOutcome(depletion, face);
  if (outcome === undefined || outcome.effect === 'regain') {
    return {
      ok: false,
      code: 'notARoll',
      key,
      on: String(face),
      message: `"${key}" is not ended by a ${face}.`,
    };
  }
  return done(character, stamp, {
    action: 'markDepleted',
    subject: key,
    label: resourceLabel(computed, key),
    changes: [markChange(character, key, outcome.effect)],
  });
}

/**
 * CONT-171: gives back the uses a depletion's `regain` roll made (a Staff of Power's "On a 20, the
 * staff regains 1d8 + 2 charges"). `face` is what the die showed and `roll` the total of the
 * outcome's formula. Refused as `notARoll` when the resource has no depletion or its outcome on
 * that face does not regain, and as `badRoll` and `unchanged` as `regainByRoll` is.
 */
export function regainByDepletion<C extends TrackedCharacter<E>, E extends GatherableEntity>(
  character: C,
  computed: Pick<Computed<E>, 'values' | 'resources'>,
  ask: { key: string; face: number; roll: number },
  stamp: LogStamp,
): ActionResult<C> {
  const { key, face, roll } = ask;
  const depletion = depletionOf(computed, key);
  const outcome = depletion === undefined ? undefined : depletionOutcome(depletion, face);
  if (outcome?.effect !== 'regain' || outcome.regain === undefined) {
    return {
      ok: false,
      code: 'notARoll',
      key,
      on: String(face),
      message: `"${key}" regains nothing on a ${face}.`,
    };
  }
  return regainRolled(
    character,
    computed,
    { key, formula: outcome.regain, roll },
    stamp,
    'regainByDepletion',
  );
}

/** The changes to the uses spent that `recoveredOn` gives. */
export interface Recovered {
  changes: LogChange[];
}

/**
 * What a resource gets back on one recovery event (SHEET-20): every use, or a count, whose
 * computed path holds its breakdown.
 */
export type ResourceRecovery =
  | { readonly on: string; readonly amount: 'all' }
  | {
      readonly on: string;
      /** The count; for a roll (CONT-119) its average, rounded down. */
      readonly amount: number;
      readonly path: string;
      /** CONT-119: the roll formula ("1d6 + 4") when the amount is rolled, not counted. */
      readonly roll?: string;
    };

/** A condition's recovery amount met something: it took away what its number says (ENG-61). */
export interface ConditionRecoveryWarning {
  readonly code: 'conditionRecoveryFormula';
  readonly condition: EntityId;
  readonly warning: FormulaWarning;
  readonly message: string;
}

/** The change to the stored conditions that `conditionsRecoveredOn` gives, and what it met. */
export interface ConditionsRecovered {
  changes: LogChange[];
  warnings: ConditionRecoveryWarning[];
}

/** One recovery of a resource's uses or of a condition's levels. */
type Recovery = UsesDef['recovery'][number];

/** The first of `recovery` whose event comes first in `events`, a system's events in order. */
function firstRecovery(
  recovery: readonly Recovery[],
  events: readonly string[],
): Recovery | undefined {
  return events
    .map((event) => recovery.find((each) => each.on === event))
    .find((each) => each !== undefined);
}

/**
 * The count a recovery's amount gives: its formula on the computed values, rounded down and never
 * below 0, or every one for `all`; and what the formula met.
 */
function recoveryCount(
  recovery: Recovery,
  read: FormulaReader,
): { count: number; warnings: readonly FormulaWarning[] } {
  if (recovery.amount === 'all') return { count: Number.POSITIVE_INFINITY, warnings: [] };
  const result = evaluateNumber(recovery.amount, read);
  const count = Number.isFinite(result.value) ? Math.max(0, Math.floor(result.value)) : 0;
  return { count, warnings: result.warnings };
}

/** The count a computed recovery amount gives: rounded down and never below 0. */
function countAt(values: Computed<GatherableEntity>['values'], path: string): number {
  const value = values[path];
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

/**
 * What resource `key` gets back on each recovery event its grants name, in the order they first
 * name them: every use when a grant gives `all` on it, else the count of its `recoveryPath`. An
 * empty list for a key no grant gives.
 */
export function recoveryOf<E extends GatherableEntity>(
  computed: Pick<Computed<E>, 'values' | 'resources'>,
  key: string,
): ResourceRecovery[] {
  const amounts = new Map<string, { all: boolean; roll?: string }>();
  for (const resource of computed.resources) {
    if (resource.key !== key) continue;
    for (const { on, amount } of resource.uses.recovery) {
      const held = amounts.get(on) ?? { all: false };
      amounts.set(on, held);
      if (amount === 'all') held.all = true;
      else if (held.roll === undefined && rollsDice(amount)) held.roll = amount;
    }
  }
  return [...amounts].map(([on, { all, roll }]): ResourceRecovery => {
    if (all) return { on, amount: 'all' };
    const path = recoveryPath(key, on);
    return {
      on,
      amount: countAt(computed.values, path),
      path,
      ...(roll !== undefined && { roll }),
    };
  });
}

/** A reader of the computed values: a path no step gave is missing. */
function readerOf(values: Computed<GatherableEntity>['values']): FormulaReader {
  return (path) => (Object.hasOwn(values, path) ? values[path] : undefined);
}

/**
 * The uses each resource gets back on `events`, a system's recovery events in the order they
 * happen (a fifth-edition long rest: `long`, then `short`). Each grant of a key recovers by its
 * first recovery whose event comes first in `events`: every use for `all`, else the count of the
 * key's computed amount on that event (`recoveryOf`); a key two grants give gets back the most
 * either gives. A key no grant gives keeps its count. One change per key whose uses spent go
 * down, in the order of `computed.resources`; nothing is applied.
 */
export function recoveredOn<E extends GatherableEntity>(
  character: TrackedCharacter<E>,
  computed: Pick<Computed<E>, 'values' | 'resources'>,
  events: readonly string[],
): Recovered {
  const back = new Map<string, number>();
  for (const { key, uses } of computed.resources) {
    const recovery = firstRecovery(uses.recovery, events);
    if (recovery === undefined) continue;
    // CONT-119: a roll is the person's to make (`regainByRoll`), not a rest's.
    if (recovery.amount !== 'all' && rollsDice(recovery.amount)) continue;
    const count =
      recovery.amount === 'all'
        ? Number.POSITIVE_INFINITY
        : countAt(computed.values, recoveryPath(key, recovery.on));
    back.set(key, Math.max(back.get(key) ?? 0, count));
  }
  const changes: LogChange[] = [];
  for (const [key, count] of back) {
    const spent = spentOf(character, key);
    const after = Math.max(0, spent - count);
    if (after < spent) {
      changes.push(changeTo(character, resourceSpentPath(key), after));
      changes.push(...unmarkDepleted(character, key));
    }
  }
  return { changes };
}

/** A condition's recoveries (ENG-61): none when its entry has no `recovery`. */
function conditionRecoveryOf(entity: GatherableEntity): readonly Recovery[] {
  const recovery = (entity as { readonly recovery?: readonly Recovery[] }).recovery;
  return recovery ?? [];
}

/**
 * The levels each stored condition loses on `events`, a system's recovery events in the order they
 * happen: by the first recovery of its entry whose event comes first in `events`, from the level
 * it has (the stored one, else 1, up to its maximum). An amount reads the computed values, rounded
 * down and never below 0; `all` takes every level. At level 0 the condition is removed; a level
 * above 0 is stored with it, as `setCondition` stores it. A stored condition the character has no
 * entry for, or whose entry has no recovery on `events`, is kept as it is. One change to the whole
 * list, in its order, when a level goes down; nothing is applied.
 */
export function conditionsRecoveredOn<E extends GatherableEntity>(
  character: CharacterCore<E>,
  computed: Pick<Computed<E>, 'values' | 'entities'>,
  events: readonly string[],
): ConditionsRecovered {
  const read = readerOf(computed.values);
  const had = new Map<string, E>(computed.entities.map(({ entity }) => [entity.id, entity]));
  const warnings: ConditionRecoveryWarning[] = [];
  const conditions = character.state.conditions;
  let lowered = false;
  const after = conditions.flatMap((stored) => {
    const entity = had.get(stored.id);
    if (entity === undefined || entity.type !== CONDITION_TYPE) return [stored];
    const recovery = firstRecovery(conditionRecoveryOf(entity), events);
    if (recovery === undefined) return [stored];
    const { count, warnings: met } = recoveryCount(recovery, read);
    for (const warning of met) {
      const message = `${warning.message} (the levels "${entity.id}" loses on "${recovery.on}").`;
      warnings.push({ code: 'conditionRecoveryFormula', condition: entity.id, warning, message });
    }
    if (count === 0) return [stored];
    lowered = true;
    // A level left is below the maximum, so only a condition with levels keeps one.
    const level = Math.min(stored.level ?? 1, maxLevelOf(entity)) - count;
    return level < 1 ? [] : [{ id: stored.id, level }];
  });
  return {
    changes: lowered ? [changeTo(character, CONDITIONS, copyJson(after))] : [],
    warnings,
  };
}

/** An entry by id: the character's own first, then its packs' (as gathering finds it). */
function lookUp<E extends GatherableEntity>(
  character: CharacterCore<E>,
  index: ContentIndex<E>,
  id: string,
): Lookup<E> {
  const own = character.localEntities.find((entity) => entity.id === id);
  return own === undefined ? index.get(id) : { ok: true, entity: own };
}

/**
 * Gives the character the condition `id` at `level` (1 when not given), or sets the level of one
 * it has, in its place. A level is stored only for a condition with more than one.
 */
export function setCondition<C extends TrackedCharacter<E>, E extends GatherableEntity>(
  character: C,
  index: ContentIndex<E>,
  ask: { id: string; level?: number },
  stamp: LogStamp,
): ActionResult<C> {
  const { id, level = 1 } = ask;
  const found = lookUp(character, index, id);
  if (!found.ok) return { ok: false, code: 'missing', id, message: found.message };
  const { entity } = found;
  if (entity.type !== CONDITION_TYPE) {
    const { type } = entity;
    return { ok: false, code: 'notACondition', id, type, message: `"${id}" is a ${type}.` };
  }
  const max = maxLevelOf(entity);
  if (!isCount(level) || level > max) {
    const message = `"${id}" takes a level from 1 to ${max}, not ${level}.`;
    return { ok: false, code: 'badLevel', id, level, max, message };
  }
  const conditions = character.state.conditions;
  const item = max > 1 ? { id, level } : { id };
  const after = conditions.some((each) => each.id === id)
    ? conditions.map((each) => (each.id === id ? item : each))
    : [...conditions, item];
  return done(character, stamp, {
    action: 'setCondition',
    subject: id,
    label: entity.name,
    changes: [changeTo(character, CONDITIONS, copyJson(after))],
  });
}

/**
 * Takes the condition `id` from the character, whether or not a pack still has its entry, and
 * drops what was stored for it (`withDropped`): `system` is the character's module.
 */
export function removeCondition<C extends TrackedCharacter<E>, E extends GatherableEntity>(
  character: C,
  index: ContentIndex<E>,
  system: SystemModule<C, E>,
  ask: { id: string },
  stamp: LogStamp,
): ActionResult<C> {
  const { id } = ask;
  const conditions = character.state.conditions;
  if (!conditions.some((each) => each.id === id)) {
    return { ok: false, code: 'unchanged', message: `The character does not have "${id}".` };
  }
  const found = lookUp(character, index, id);
  const after = conditions.filter((each) => each.id !== id);
  const removed = done(character, stamp, {
    action: 'removeCondition',
    subject: id,
    label: found.ok ? found.entity.name : undefined,
    changes: [changeTo(character, CONDITIONS, copyJson(after))],
  });
  return withDropped(character, removed, index, system);
}

/** The toggled effects of the entities the character has, each with its part. */
function toggledEffects<E extends GatherableEntity>(computed: Pick<Computed<E>, 'entities'>) {
  return computed.entities.flatMap(({ entity }) =>
    (entity.effects ?? []).flatMap((effect) =>
      effect.toggle === undefined
        ? []
        : [{ part: `${entity.id}#${effect.id}`, toggle: effect.toggle }],
    ),
  );
}

/** CONT-215: the change that sets or removes the stored end time of the switch `part`. */
function endChange(character: unknown, part: string, end: string | undefined): LogChange[] {
  const found = readAt(character, [...TOGGLE_ENDS]);
  const stored = found.ok && found.value !== undefined;
  if (end === undefined) {
    const had = readAt(character, [...TOGGLE_ENDS, part]);
    return had.ok && had.value !== undefined
      ? [changeTo(character, [...TOGGLE_ENDS, part], undefined)]
      : [];
  }
  return stored
    ? [changeTo(character, [...TOGGLE_ENDS, part], end)]
    : [changeTo(character, [...TOGGLE_ENDS], { [part]: end })];
}

/**
 * Sets the switch of the toggled effect `part` (`<entityId>#<effectId>`) of an entity the
 * character has. Refused as `unchanged` when the switch already shows `on`: its stored state, else
 * its default. CONT-215: turning on a switch that `spends` a resource spends it with the switch
 * (refused as `noResource` or `notEnough`, as `useResource` is), and one that `lasts` stores the
 * time it ends, `minutes` after the stamp; turning it off removes that time and gives nothing back.
 */
export function setToggle<C extends TrackedCharacter<E>, E extends GatherableEntity>(
  character: C,
  computed: Pick<Computed<E>, 'entities'> & Partial<Pick<Computed<E>, 'values' | 'resources'>>,
  ask: { part: string; on: boolean },
  stamp: LogStamp,
): ActionResult<C> {
  const { part, on } = ask;
  const toggle = toggledEffects(computed).find((each) => each.part === part)?.toggle;
  if (toggle === undefined) {
    const message = `"${part}" is not a toggled effect of an entity the character has.`;
    return { ok: false, code: 'noToggle', part, message };
  }
  const path = [...TOGGLES, part];
  const stored = readAt(character, path);
  const now = stored.ok && typeof stored.value === 'boolean' ? stored.value : toggle.default;
  if (now === on) {
    return { ok: false, code: 'unchanged', message: `"${part}" is already ${on ? 'on' : 'off'}.` };
  }
  const changes = [changeTo(character, path, on)];
  if (on && toggle.spends !== undefined) {
    const { resource: key, count } = toggle.spends;
    const uses = resourceUses(
      character,
      { values: computed.values ?? {}, resources: computed.resources ?? [] },
      key,
    );
    if (uses === undefined) {
      return {
        ok: false,
        code: 'noResource',
        key,
        message: `No grant gives the resource "${key}".`,
      };
    }
    if (count > uses.left) {
      const { left } = uses;
      const message = `"${key}" has ${left} uses left, fewer than ${count}.`;
      return { ok: false, code: 'notEnough', key, left, count, message };
    }
    changes.push(changeTo(character, resourceSpentPath(key), uses.spent + count));
  }
  if (toggle.lasts !== undefined) {
    const end = on
      ? new Date(new Date(stamp.at).getTime() + toggle.lasts.minutes * 60_000).toISOString()
      : undefined;
    changes.push(...endChange(character, part, end));
  }
  return done(character, stamp, {
    action: 'setToggle',
    subject: part,
    label: toggle.label,
    changes,
  });
}

/**
 * CONT-215: the switches whose stored end time is at or before `at`, each as its part. The sheet
 * turns them off (`setToggle`); `compute` never reads a clock.
 */
export function endedToggles(character: unknown, at: string): string[] {
  const found = readAt(character, [...TOGGLE_ENDS]);
  if (!found.ok || typeof found.value !== 'object' || found.value === null) return [];
  const limit = new Date(at).getTime();
  return Object.entries(found.value)
    .filter(([, end]) => typeof end === 'string' && new Date(end).getTime() <= limit)
    .map(([part]) => part);
}
