import {
  type ActionResult,
  type Computed,
  type ConditionRecoveryWarning,
  type ContentIndex,
  changeTo,
  compute,
  conditionsRecoveredOn,
  keyFinderOf,
  type LogStamp,
  type MadeChanges,
  withDropped,
} from '@grimoire/engine';
import { type EntityId, entityKeySchema, type LogChange, type LogEntry } from '@grimoire/schema';
import {
  concentrationEnded,
  DEATH_FAILURE_PATH,
  DEATH_STABLE_PATH,
  deathChanges,
  deathSavesReset,
  HP_CURRENT_PATH,
  HP_RAISED_PATH,
  HP_TEMP_PATH,
  isWhole,
  KNOCKED_OUT_PATH,
  knockOutEnded,
  settled,
  type Unchanged,
} from './actions';
import { DEATH_SAVES, type FifthEditionCharacter } from './character';
import { reducedDamage } from './damage-reduce';
import { applyingFinderOf } from './dead';
import { DAMAGE_TYPE, type DefendedDamage, defendedDamage, defensesOf } from './defenses';
import type { FifthEditionEntity } from './entity-types';
import { fatalExhaustion } from './exhaustion';
import { EVASION_PATH, HALVE_DAMAGE_PATH, halvedDamage } from './hit-rider';
import { fifthEditionModule } from './module';
import { rulesOf } from './rulesets';
import { isDead } from './unconscious';

// ENG-20: fifth edition's hit point actions (SPEC §6.4), each one log entry (ADR 014 item 10).
// Damage takes the temporary hit points first, then the hit points, down to 0; what is left over
// at 0 is measured against the maximum (massive damage), and damage past the temporary hit points
// at 0 gives death save failures. The third failure is death, so death is 0 hit points with 3
// failures: no other field says it. At 0 hit points concentration ends; above 0 the outcome gives
// the DC of the save that keeps it, which the screen rolls. Healing never passes the maximum and,
// from 0, resets the death saves. Temporary hit points never add up. The rules are ENG-20 §8's.
// ENG-58: damage that gets past the temporary hit points ends stable; healing from 0 ends it too.
// A dead character comes back only through `revive`, with the hit points its revival gives.
// ENG-65: damage may knock out instead (2024): it leaves the character at 1 hit point, knocked out,
// and any other damage interrupts the short rest that knock-out started. Healing and reviving end
// the knock-out (`knockOutEnded`).
// ENG-66: reviving lowers the stored conditions by their entries' `recovery` on `revive` (the
// core's `conditionsRecoveredOn`), as SRD 5.2.1's exhaustion says. The hit points come from the one
// `compute()` made before the revival, as a rest's do (ENG-61).
// ENG-67: a character dead of exhaustion at its highest level is refused as the dead are; a revival
// that leaves that level, as SRD 5.1's exhaustion does, leaves the character dead, and is refused.
// SHEET-16: damage of a type meets the character's defenses first (`defendedDamage`); every step
// above takes what is left.

/** The lowest DC of the Constitution save that keeps concentration after damage (both SRDs). */
export const CONCENTRATION_DC_MIN = 10;

/** Why a hit point action did not run. `code` and its data are for the screen. */
export type HitPointRefusal = { message: string } & (
  | { code: 'badAmount'; amount: number }
  | { code: 'badType'; type: string }
  | { code: 'noDamage'; defended: TypedDamage }
  | { code: 'halvedAway'; amount: number }
  | { code: 'evaded'; amount: number }
  | { code: 'reducedAway'; amount: number }
  | { code: 'dead' }
  | { code: 'notDead' }
  | { code: 'noKnockOut' }
  | { code: 'notDroppedToZero' }
  | { code: 'stillDead'; condition: EntityId }
);

/** What healing or temporary hit points give: the changed character and its entry, or why not. */
export type HitPointResult = ActionResult<FifthEditionCharacter, HitPointRefusal | Unchanged>;

/** The recovery events coming back to life triggers (ENG-66). */
export const REVIVE_EVENTS = ['revive'] as const satisfies readonly string[];

/** What a revival did, beside its changes (ENG-66). */
export interface ReviveOutcome {
  /** What the formulas of the condition levels it lowered met. */
  warnings: ConditionRecoveryWarning[];
}

/** What a revival gives: the changed character, its entry and the outcome, or why not. */
export type ReviveResult =
  | { ok: true; character: FifthEditionCharacter; entry: LogEntry; outcome: ReviveOutcome }
  | Extract<HitPointResult, { ok: false }>;

/** SHEET-16: what the defenses made of damage of a type, and whether an entry has the type. */
export interface TypedDamage extends DefendedDamage {
  /** No entry of type `damageType` has the key; the defenses that name it still apply. */
  missing: boolean;
}

/** What damage asks for. */
export interface DamageAsk {
  /** The damage dealt, every change but the defenses applied: a whole number from 1. */
  readonly amount: number;
  /**
   * SHEET-16: the key of the damage's type. With it, the character's immunity, resistance and
   * vulnerability to the type apply to `amount`; without it, `amount` is the damage taken.
   */
  readonly type?: string;
  /**
   * CONT-212: the kinds of the attack that dealt the damage (`rangedWeapon`). With `type`, a
   * resistance to one of them (`defenses.resistFrom.<kind>`) halves the damage like a resistance
   * to its type.
   */
  readonly from?: readonly string[];
  /** The damage is a critical hit's: at 0 hit points it gives two failures, not one. */
  readonly critical?: boolean;
  /**
   * ENG-65: the attacker knocks the character out, with a melee attack: the damage that would drop
   * it to 0 hit points leaves it at 1, knocked out, where the edition says so (`knockOutToOneHp`).
   */
  readonly knockOut?: boolean;
  /**
   * CONT-152: the character uses a reaction that halves this hit (Uncanny Dodge), rounded down,
   * before the defenses. Counted only for a character whose `damage.taken.halve` is above 0.
   */
  readonly halve?: boolean;
  /**
   * CONT-227: the damage is a half-damage saving throw's, and the character has Evasion
   * (`damage.taken.evasion` above 0): a success takes none (refused as `evaded`), a failure takes
   * half, rounded down, as the reaction does.
   */
  readonly evasion?: 'success' | 'failure';
  /**
   * CONT-186: what a reduction the person rolled (Deflect Missiles, Slow Fall) takes off this hit,
   * a whole number from 0, before the halving and the defenses.
   */
  readonly reduce?: number;
}

/** What damage did, beside its changes: what the screen tells or asks next. */
export interface DamageOutcome {
  /** The temporary hit points it took. */
  temp: number;
  /** The hit points it took. */
  hp: number;
  /**
   * Where it left the character: above 0 hit points, at 0 (dying or stable), dead, or knocked out
   * above 0 (ENG-65).
   */
  status: 'up' | 'down' | 'dead' | 'knockedOut';
  /** The death save failures it gave. */
  failures: number;
  /** The DC of the Constitution save that keeps concentration, when the character still holds it. */
  concentrationDc?: number;
  /** The spell whose concentration it ended, by dropping the character to 0 hit points. */
  concentrationEnded?: string;
  /** SHEET-16: what the defenses made of the damage, when the ask names its type. */
  defended?: TypedDamage;
  /** CONT-152: the damage before and after the reaction that halved it. */
  halved?: { from: number; to: number };
  /** CONT-186: the damage before and after the reduction. */
  reduced?: { from: number; by: number; to: number };
}

/** What damage gives: the changed character, its entry and the outcome, or why nothing changed. */
export type DamageResult =
  | { ok: true; character: FifthEditionCharacter; entry: LogEntry; outcome: DamageOutcome }
  | Extract<HitPointResult, { ok: false }>;

/**
 * The DC of the Constitution save that keeps concentration after `damage`: the higher of 10 and
 * half the damage, rounded down, at most the edition's `concentrationDcMax`.
 */
export function concentrationDc(
  character: Pick<FifthEditionCharacter, 'ruleset'>,
  damage: number,
): number {
  const dc = Math.max(CONCENTRATION_DC_MIN, Math.floor(damage / 2));
  const max = rulesOf(character).concentrationDcMax;
  return max === null ? dc : Math.min(max, dc);
}

/** The number computed at `path`; 0 when it is not a number. */
function numberOf(computed: Computed<FifthEditionEntity>, path: string): number {
  const value = computed.values[path];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/** The hit point maximum computed, rounded down; 0 when it is not a number. */
function maxIn(computed: Computed<FifthEditionEntity>): number {
  const value = computed.values['hp.max'];
  return typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : 0;
}

/**
 * SHEET-16: what the defenses in `computed` make of `amount` damage of `type`; refused as
 * `noDamage` when they leave none.
 */
function typedDamage(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  computed: Computed<FifthEditionEntity>,
  amount: number,
  type: string,
  from: readonly string[],
): TypedDamage | ({ ok: false } & HitPointRefusal) {
  const missing = keyFinderOf(character, index)(DAMAGE_TYPE, type) === undefined;
  const defended = { ...defendedDamage(amount, type, defensesOf(computed.values), from), missing };
  if (defended.amount > 0) return defended;
  const message = `The defenses leave ${amount} ${type} damage at 0: the character takes none.`;
  return { ok: false, code: 'noDamage', defended, message };
}

/** The hit point maximum the character computes, rounded down; 0 when it is not a number. */
function maxOf(character: FifthEditionCharacter, index: ContentIndex<FifthEditionEntity>): number {
  return maxIn(compute(character, index, fifthEditionModule));
}

/** The refusal of an amount that is not a whole number from `min`, or of a dead character. */
function refusal(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  amount: number,
  min: number,
): ({ ok: false } & HitPointRefusal) | undefined {
  if (!isWhole(amount, min)) {
    const message = `${amount} is not a whole number of hit points from ${min}.`;
    return { ok: false, code: 'badAmount', amount, message };
  }
  if (isDead(character, applyingFinderOf(character, index))) {
    return { ok: false, code: 'dead', message: 'The character is dead: it has no hit points.' };
  }
  return undefined;
}

/**
 * The refusal of a knock-out the character's edition does not have, or that damage of `through`
 * past the temporary hit points does not give: it must drop the character from above 0 to 0.
 */
function knockOutRefusal(
  character: FifthEditionCharacter,
  through: number,
): ({ ok: false } & HitPointRefusal) | undefined {
  if (!rulesOf(character).knockOutToOneHp) {
    const message =
      "The character's edition knocks a creature out at 0 hit points, stable: the damage, then stabilize.";
    return { ok: false, code: 'noKnockOut', message };
  }
  const { current } = character.systemData.state.hp;
  if (current === 0 || through < current) {
    const message = `The damage does not drop the character from ${current} hit points to 0.`;
    return { ok: false, code: 'notDroppedToZero', message };
  }
  return undefined;
}

/** The hit point changes an action makes, as one entry of `action`. */
function hitPoints(action: string, changes: LogChange[]): MadeChanges {
  return { action, subject: 'hp', changes };
}

/**
 * The character after taking `ask.amount` damage, the entry, and what the damage did: the
 * temporary hit points first, then the hit points, never below 0. Dropped to 0 with damage left
 * over equal to the maximum or more, it dies; already at 0, damage past the temporary hit points
 * gives a failure, two from a critical hit, and kills when it is the maximum or more. Damage
 * past the temporary hit points ends stable. At 0 concentration ends. Death ends the
 * concentration and every attunement (`deathChanges`). ENG-65: with `knockOut`, the damage that
 * would drop the character to 0 leaves it at 1, knocked out (`resting`), with no failure and no
 * massive damage, and concentration ends; any other damage to a knocked-out character interrupts
 * its rest (`interrupted`). SHEET-16: with `ask.type`, the damage is first what the character's
 * defenses make of it (`defended`). Refused for an amount that is not a whole number from 1, for a
 * dead character, for a type that is not a key, for damage the defenses leave at 0, and for a
 * knock-out the edition does not have or the damage does not give.
 */
export function applyDamage(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  ask: DamageAsk,
  stamp: LogStamp,
): DamageResult {
  const { type, critical = false, knockOut = false } = ask;
  const refused = refusal(character, index, ask.amount, 1);
  if (refused !== undefined) return refused;
  if (type !== undefined && !entityKeySchema.safeParse(type).success) {
    return { ok: false, code: 'badType', type, message: `"${type}" is not a damage type's key.` };
  }
  const computed = compute(character, index, fifthEditionModule);
  const evading = ask.evasion !== undefined && numberOf(computed, EVASION_PATH) > 0;
  if (evading && ask.evasion === 'success') {
    const message = `A successful save with Evasion takes none of the ${ask.amount} damage.`;
    return { ok: false, code: 'evaded', amount: ask.amount, message };
  }
  const halving =
    (ask.halve === true && numberOf(computed, HALVE_DAMAGE_PATH) > 0) ||
    (evading && ask.evasion === 'failure');
  const reducedBy = Math.max(0, Math.trunc(ask.reduce ?? 0));
  const reduced = reducedDamage(ask.amount, reducedBy);
  if (reducedBy > 0 && reduced === 0) {
    const message = `A reduction of ${reducedBy} leaves ${ask.amount} damage at 0: the character takes none.`;
    return { ok: false, code: 'reducedAway', amount: ask.amount, message };
  }
  const dealt = halving ? halvedDamage(reduced) : reduced;
  if (dealt === 0) {
    const message = `Half of ${ask.amount} damage, rounded down, is 0: the character takes none.`;
    return { ok: false, code: 'halvedAway', amount: ask.amount, message };
  }
  const defended =
    type === undefined
      ? undefined
      : typedDamage(character, index, computed, dealt, type, ask.from ?? []);
  if (defended !== undefined && 'ok' in defended) return defended;
  const amount = defended?.amount ?? dealt;
  const { hp, deathSaves, concentration, knockedOut } = character.systemData.state;
  const temp = Math.min(hp.temp, amount);
  const through = amount - temp;
  const knocked = knockOut ? knockOutRefusal(character, through) : undefined;
  if (knocked !== undefined) return knocked;
  const max = maxIn(computed);

  const lost = knockOut ? hp.current - 1 : Math.min(hp.current, through);
  const current = hp.current - lost;
  let failure = deathSaves.failure;
  if (hp.current > 0) {
    const left = through - lost;
    // Knocked out, the character is reduced to 1, never to 0: no massive damage (ENG-65 §8).
    if (!knockOut && left > 0 && left >= max) failure = DEATH_SAVES;
  } else if (through > 0) {
    failure = through >= max ? DEATH_SAVES : Math.min(DEATH_SAVES, failure + (critical ? 2 : 1));
  }
  const dies = current === 0 && failure >= DEATH_SAVES;
  // Death ends the concentration itself (`deathChanges`).
  const ends = (current === 0 || knockOut) && concentration !== undefined && !dies;
  // A knock-out starts its short rest; any other damage interrupts the one it started.
  const mark = knockOut ? 'resting' : knockedOut === undefined ? undefined : 'interrupted';

  const result = settled<HitPointRefusal>(
    character,
    stamp,
    hitPoints('applyDamage', [
      changeTo(character, HP_TEMP_PATH, hp.temp - temp),
      changeTo(character, HP_CURRENT_PATH, current),
      changeTo(character, DEATH_FAILURE_PATH, failure),
      ...(through > 0 ? [changeTo(character, DEATH_STABLE_PATH, false)] : []),
      ...(ends ? concentrationEnded(character) : []),
      ...(dies ? deathChanges(character) : []),
      changeTo(character, KNOCKED_OUT_PATH, mark),
    ]),
    'The damage changes nothing.',
  );
  if (!result.ok) return result;
  const outcome: DamageOutcome = {
    temp,
    hp: lost,
    status: current === 0 ? (dies ? 'dead' : 'down') : mark === undefined ? 'up' : 'knockedOut',
    failures: failure - deathSaves.failure,
    ...(concentration !== undefined &&
      !ends && { concentrationDc: concentrationDc(character, amount) }),
    ...(ends && { concentrationEnded: concentration }),
    ...(defended !== undefined && { defended }),
    ...(reducedBy > 0 && { reduced: { from: ask.amount, by: reducedBy, to: reduced } }),
    ...(halving && { halved: { from: reduced, to: dealt } }),
  };
  return { ...result, outcome };
}

/**
 * The character after regaining `ask.amount` hit points, up to its maximum, and the entry: from 0,
 * the death saves go back to none, and stable ends. Any hit point regained ends a knock-out
 * (ENG-65). Hit points above the maximum stay as they are. Refused for an amount that is not a
 * whole number from 1, for a dead character, and as `unchanged` at the maximum.
 */
export function applyHealing(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  ask: { readonly amount: number },
  stamp: LogStamp,
): HitPointResult {
  const { amount } = ask;
  const refused = refusal(character, index, amount, 1);
  if (refused !== undefined) return refused;
  const { hp } = character.systemData.state;
  const max = maxOf(character, index);
  const current = Math.max(hp.current, Math.min(max, hp.current + amount));
  const revived = hp.current === 0 && current > 0;
  return settled<HitPointRefusal>(
    character,
    stamp,
    hitPoints('applyHealing', [
      changeTo(character, HP_CURRENT_PATH, current),
      ...(revived ? deathSavesReset(character) : []),
      ...(current > hp.current ? knockOutEnded(character) : []),
    ]),
    'The character is at its hit point maximum or above it.',
  );
}

/**
 * ENG-58: the dead character brought back to life with `ask.hp` hit points, a whole number from 1
 * or `max`, at most its maximum and at least 1, both death save counts at 0, no knock-out
 * (ENG-65); and the entry. The revival spells give 1 or all (ENG-58 §8). ENG-66: the stored
 * conditions lose the levels their entries take on `revive` (SRD 5.2.1's exhaustion: 1), after the
 * hit points are measured on the maximum before; the outcome holds what their formulas met.
 * Refused for an amount that is not a whole number from 1, for a character that is not dead, and
 * for one the revival leaves dead (ENG-67: exhaustion still at its highest level).
 */
export function revive(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  ask: { readonly hp: number | 'max' },
  stamp: LogStamp,
): ReviveResult {
  const { hp } = ask;
  if (hp !== 'max' && !isWhole(hp, 1)) {
    const message = `${hp} is not a whole number of hit points from 1.`;
    return { ok: false, code: 'badAmount', amount: hp, message };
  }
  if (!isDead(character, applyingFinderOf(character, index))) {
    return { ok: false, code: 'notDead', message: 'The character is not dead.' };
  }
  const computed = compute(character, index, fifthEditionModule);
  const max = maxIn(computed);
  const current = Math.max(1, hp === 'max' ? max : Math.min(max, hp));
  const eased = conditionsRecoveredOn(character, computed, REVIVE_EVENTS);
  // SHEET-22: a condition the revival takes to level 0 leaves nothing stored for it.
  const result = withDropped(
    character,
    settled<HitPointRefusal>(
      character,
      stamp,
      hitPoints('revive', [
        changeTo(character, HP_CURRENT_PATH, current),
        ...deathSavesReset(character),
        ...eased.changes,
        ...knockOutEnded(character),
      ]),
      'The revival changes nothing.',
    ),
    index,
    fifthEditionModule,
  );
  // A revival that changes nothing leaves the character as it was.
  const after = result.ok ? result.character : character;
  const fatal = fatalExhaustion(after, applyingFinderOf(after, index));
  if (fatal !== undefined) {
    const message = `The revival leaves "${fatal}" at its highest level: the character is still dead.`;
    return { ok: false, code: 'stillDead', condition: fatal, message };
  }
  return result.ok ? { ...result, outcome: { warnings: eased.warnings } } : result;
}

/**
 * The character with `ask.amount` temporary hit points, and the entry. They never add up: the
 * larger of the old and the new stays, unless `replace` takes the new ones, the person's choice.
 * Nothing else changes, at 0 hit points too. Refused for an amount that is not a whole number
 * from 0, for a dead character, and as `unchanged` when the count stays.
 */
export function setTempHp(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  ask: { readonly amount: number; readonly replace?: boolean },
  stamp: LogStamp,
): HitPointResult {
  const { amount, replace = false } = ask;
  const refused = refusal(character, index, amount, 0);
  if (refused !== undefined) return refused;
  const { temp } = character.systemData.state.hp;
  return settled<HitPointRefusal>(
    character,
    stamp,
    hitPoints('setTempHp', [
      changeTo(character, HP_TEMP_PATH, replace ? amount : Math.max(temp, amount)),
    ]),
    `The character keeps its ${temp} temporary hit points.`,
  );
}

/**
 * CONT-76: the character with its hit point maximum and its hit points both raised by `ask.amount`,
 * and the entry: what Aid and Heroes' Feast give (both SRDs). The amount is stored in
 * `state.hp.raised`, adds to what is there (two spells add up), and lasts until a long rest or
 * `endMaxRaise`. A raised character at 0 hit points is brought above it, as healing would: the death
 * saves go back to none, and a knock-out ends. Refused for an amount that is not a whole number
 * from 1 and for a dead character.
 */
export function raiseMaxHp(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  ask: { readonly amount: number },
  stamp: LogStamp,
): HitPointResult {
  const { amount } = ask;
  const refused = refusal(character, index, amount, 1);
  if (refused !== undefined) return refused;
  const { hp } = character.systemData.state;
  return settled<HitPointRefusal>(
    character,
    stamp,
    hitPoints('raiseMaxHp', [
      changeTo(character, HP_RAISED_PATH, (hp.raised ?? 0) + amount),
      changeTo(character, HP_CURRENT_PATH, hp.current + amount),
      ...(hp.current === 0 ? deathSavesReset(character) : []),
      ...knockOutEnded(character),
    ]),
    'The maximum stays as it is.',
  );
}

/**
 * CONT-76: the character with the hit points a spell added to its maximum taken away, and the
 * entry: the hit points above the maximum it had before go with them. Refused as `unchanged` when
 * no spell has raised the maximum.
 */
export function endMaxRaise(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  stamp: LogStamp,
): HitPointResult {
  const { hp } = character.systemData.state;
  const { raised: _raised, ...kept } = hp;
  const base = {
    ...character,
    systemData: {
      ...character.systemData,
      state: { ...character.systemData.state, hp: kept },
    },
  };
  const current = Math.min(hp.current, maxOf(base, index));
  return settled<HitPointRefusal>(
    character,
    stamp,
    hitPoints('endMaxRaise', [
      changeTo(character, HP_RAISED_PATH, undefined),
      changeTo(character, HP_CURRENT_PATH, current),
    ]),
    'No spell has raised the hit point maximum.',
  );
}
