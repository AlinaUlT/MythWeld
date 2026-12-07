// SHEET-39: the roll dialog's rules that hold no screen (BRIEF P5 sheet 1): which roll mode a test
// is in, the formula it rolls, the kept d20 face, and what an attack's face does. The mode is the
// sign of every source of the sheet (the steps of `checks.<stat>.mode` and the like, ENG-34) with
// the dialog's own sources added: the person's Advantage and Disadvantage switches, a situational
// effect switched on, and 2014's spent inspiration. Any advantage and any disadvantage cancel.
import {
  type DieSource,
  diceOf,
  type ParsedRoll,
  parseRoll,
  type RollPartWarning,
} from '@grimoire/engine';
import type { RollRecord } from '@grimoire/schema';
import { type Roller, readNothing, rollWith } from '../shared/dice';
import type { AppComputed, HitRider, RollTest, SheetSystem, Situational } from '../systems';
import { stepsAt } from './breakdown';
import { numberAt } from './SheetNumber';

/** What the person has switched on for this roll. */
export interface RollSwitches {
  advantage: boolean;
  disadvantage: boolean;
  /** 2014: the inspiration is spent for advantage. */
  inspiration: boolean;
  /** The part ids of the situational effects switched on. */
  situational: readonly string[];
  /** CONT-145: the senses the person says this check needs (a check fails without one). */
  needs: readonly string[];
}

/** No switch on. */
export const NO_SWITCHES: RollSwitches = {
  advantage: false,
  disadvantage: false,
  inspiration: false,
  situational: [],
  needs: [],
};

/** The sign each step of a test's mode gives: its source's, never its change. */
export function modeSources(computed: AppComputed, test: RollTest) {
  return stepsAt(computed, test.mode).filter((step) => step.value !== 0);
}

/** The signs of every source of a roll: the sheet's, then the dialog's own. */
export function signsOf(
  computed: AppComputed,
  test: RollTest,
  offered: readonly Situational[],
  on: RollSwitches,
): number[] {
  const own = [
    ...(on.advantage ? [1] : []),
    ...(on.disadvantage ? [-1] : []),
    ...(on.inspiration ? [1] : []),
    ...offered
      .filter(({ part }) => on.situational.includes(part))
      .flatMap((each) => ('sign' in each ? [each.sign] : [])),
  ];
  return [...modeSources(computed, test).map((step) => step.value), ...own];
}

/** CONT-144: what the situational bonuses switched on add to the d20 or to the damage. */
export function situationalBonus(
  offered: readonly Situational[],
  on: RollSwitches,
  to: 'd20' | 'damage',
): number {
  return offered
    .filter((each) => on.situational.includes(each.part) && 'amount' in each && each.to === to)
    .reduce((sum, each) => sum + ('amount' in each ? each.amount : 0), 0);
}

/**
 * CONT-145: the path of the number that makes this test fail on its own, or `undefined` when it is
 * rolled: a save whose `autoFail` is 1, a check whose switched-on sense has its path at 1.
 */
export function failsOf(
  computed: AppComputed,
  test: RollTest,
  on: Pick<RollSwitches, 'needs'>,
): string | undefined {
  const failing = (path: string) => (numberAt(computed, path) ?? 0) > 0;
  if (test.autoFail !== undefined && failing(test.autoFail)) return test.autoFail;
  return test.senseChecks?.find(({ sense, path }) => on.needs.includes(sense) && failing(path))
    ?.path;
}

/**
 * CONT-94: the dice the situational effects switched on add to the damage, as their text.
 * CONT-97: with `to` set to `d20`, the dice they add to the d20 roll (Tactical Mind's 1d10).
 */
export function situationalDice(
  offered: readonly Situational[],
  on: RollSwitches,
  to: 'd20' | 'damage' = 'damage',
): string[] {
  return offered.flatMap((each) =>
    'dice' in each && each.to === to && on.situational.includes(each.part) ? [each.dice] : [],
  );
}

/**
 * CONT-181: the dice a hit adds to the damage, grouped by damage type. `plain` are the dice with no
 * type (or that take dice away, which stay with the weapon's own); `typed` are one group for each
 * type, in the order first switched on, so the dice of one type sit side by side in the formula.
 */
export interface DamageDice {
  plain: string[];
  typed: { type: string; dice: string[] }[];
}

export function damageDice(offered: readonly Situational[], on: RollSwitches): DamageDice {
  const found: DamageDice = { plain: [], typed: [] };
  for (const each of offered) {
    if (!('dice' in each) || each.to !== 'damage' || !on.situational.includes(each.part)) continue;
    if (each.damageType === undefined || each.dice.trimStart().startsWith('-')) {
      found.plain.push(each.dice);
      continue;
    }
    const group = found.typed.find(({ type }) => type === each.damageType);
    if (group === undefined) found.typed.push({ type: each.damageType, dice: [each.dice] });
    else group.dice.push(each.dice);
  }
  return found;
}

/** CONT-181: the damage formula's dice parts, in the order rolled: the weapon's, the plain, the typed. */
export function damageParts(weapon: string, added: DamageDice): string[] {
  return [weapon, ...added.plain, ...added.typed.flatMap(({ dice }) => dice)];
}

/** One damage type's share of a damage roll. */
export interface TypedDamage {
  type: string;
  total: number;
}

/**
 * CONT-181: `record` with its single damage entry split by damage type: one entry for the weapon's
 * damage (its dice, the plain added dice and the bonus) and one for each type's dice. The entries
 * add up to the same total. `plainTerms` is the number of dice terms before the first typed one;
 * `label` names a type's entry. A record with no typed dice is returned as it is.
 */
export function withTypedDamage(
  record: RollRecord,
  plainTerms: number,
  typed: readonly { type: string; terms: number; label: string }[],
): { record: RollRecord; shares: TypedDamage[] } {
  const [first, ...rest] = record.breakdown;
  if (first === undefined || typed.length === 0 || plainTerms > first.dice.length)
    return { record, shares: [] };
  const entries: RollRecord['breakdown'] = [];
  const shares: TypedDamage[] = [];
  let start = plainTerms;
  const lastEnd = first.dice.reduce((end, term) => Math.max(end, term.at + term.text.length), 0);
  for (const group of typed) {
    const terms = first.dice.slice(start, start + group.terms);
    start += group.terms;
    const from = terms[0]?.at;
    const last = terms.at(-1);
    if (from === undefined || last === undefined) continue;
    const value = terms.reduce((sum, term) => {
      const before = first.formula.slice(0, term.at).trimEnd();
      return before.endsWith('-') ? sum - term.total : sum + term.total;
    }, 0);
    entries.push({
      label: group.label,
      formula: first.formula.slice(from, last.at + last.text.length),
      value,
      dice: terms.map((term) => ({ ...term, at: term.at - from })),
      own: false,
    });
    shares.push({ type: group.type, total: value });
  }
  const typedTotal = entries.reduce((sum, entry) => sum + entry.value, 0);
  const typedFrom = first.dice[plainTerms]?.at ?? lastEnd;
  const prefix = first.formula.slice(0, typedFrom).replace(/\s*[+-]\s*$/, '');
  const tail = first.formula.slice(lastEnd);
  const plainFormula = `${prefix}${tail}`;
  const plain = {
    ...first,
    // The entry is labelled by its own formula, as `recordRoll` labels one.
    label: first.label === first.formula ? plainFormula : first.label,
    formula: plainFormula,
    value: first.value - typedTotal,
    dice: first.dice.slice(0, plainTerms),
  };
  return { record: { ...record, breakdown: [plain, ...entries, ...rest] }, shares };
}

/** CONT-151: a spell slot column as the dialog needs it: its level, its count and the spent ones. */
export interface SlotsLeft {
  slot: unknown;
  level: number;
  max: number;
  spent: number;
}

/**
 * CONT-151: the offered effects, less those whose roll spends a slot of a level with none left.
 * CONT-180: the Pact slot is its own column, and it pays an effect whose level is the Pact level.
 */
export function withSlotLeft(
  offered: readonly Situational[],
  slots: readonly SlotsLeft[],
): Situational[] {
  return offered.filter(
    (each) =>
      (!('spendsSlot' in each && each.spendsSlot !== undefined) ||
        slots.some(({ level, max, spent }) => level === each.spendsSlot && spent < max)) &&
      // CONT-225: Eldritch Smite is offered while a Pact slot is left. Lifedrinker's damage is
      // offered always; its die is spent only when one is left.
      (!('spendsPact' in each && each.spendsPact === true) ||
        slots.some((row) => row.slot === 'pact' && row.spent < row.max)),
  );
}

/**
 * CONT-225: what an effect spends, so one hit spends one slot and one die: `slot` for an ordinary
 * or a Pact slot (Divine Smite, Eldritch Smite), `die` for a Hit Point Die (Lifedrinker).
 */
export function spendGroup(each: Situational): 'slot' | 'die' | undefined {
  if (
    ('spendsSlot' in each && each.spendsSlot !== undefined) ||
    ('spendsPact' in each && each.spendsPact === true)
  )
    return 'slot';
  return 'spendsHitDie' in each && each.spendsHitDie === true ? 'die' : undefined;
}

/**
 * CONT-225: what the switched-on effects spend on a hit besides an ordinary slot: whether a Pact
 * slot, and the part of the effect that spends a Hit Point Die, if one is on.
 */
export function hitSpentBy(
  offered: readonly Situational[],
  on: RollSwitches,
): { pact: boolean; hitDie: string | undefined } {
  const chosen = offered.filter((each) => on.situational.includes(each.part));
  return {
    pact: chosen.some((each) => 'spendsPact' in each && each.spendsPact === true),
    hitDie: chosen.find((each) => 'spendsHitDie' in each && each.spendsHitDie === true)?.part,
  };
}

/**
 * CONT-151: the part and the slot level of the switched-on effect that spends a slot, if any.
 * CONT-180: with the slots given, a level with no ordinary slot left is paid by the Pact slot
 * (`pact: true`); an ordinary slot is spent first.
 */
export function slotSpentBy(
  offered: readonly Situational[],
  on: RollSwitches,
  slots: readonly SlotsLeft[] = [],
): { part: string; level: number; pact?: true } | undefined {
  for (const each of offered) {
    if (
      'spendsSlot' in each &&
      each.spendsSlot !== undefined &&
      on.situational.includes(each.part)
    ) {
      const level = each.spendsSlot;
      const ordinary = slots.some(
        (row) => row.slot !== 'pact' && row.level === level && row.spent < row.max,
      );
      const pact = slots.some(
        (row) => row.slot === 'pact' && row.level === level && row.spent < row.max,
      );
      return { part: each.part, level, ...(!ordinary && pact && { pact: true as const }) };
    }
  }
  return undefined;
}

/**
 * CONT-150: the highest face the switched-on situational effects reroll on the weapon's damage dice
 * (Great Weapon Fighting's 2), or 0 when none is on. The highest one wins; they do not add.
 */
export function situationalReroll(offered: readonly Situational[], on: RollSwitches): number {
  return offered.reduce(
    (most, each) =>
      'reroll' in each && on.situational.includes(each.part) ? Math.max(most, each.reroll) : most,
    0,
  );
}

/**
 * CONT-164: the lowest face the switched-on situational effects count the weapon's damage dice as
 * (SRD 5.2.1's Great Weapon Fighting's 3), or 0 when none is on. The highest one wins.
 */
export function situationalFloor(offered: readonly Situational[], on: RollSwitches): number {
  return offered.reduce(
    (most, each) =>
      'floor' in each && on.situational.includes(each.part) ? Math.max(most, each.floor) : most,
    0,
  );
}

/**
 * CONT-164: a die source that counts a face below `floor` as `floor` for the first `dice` dice it
 * is asked for; no die is rolled again. The faces it raised are put in `raised`, as `rerollingDie`
 * does for the faces it rolled again.
 */
export function flooringDie(
  die: DieSource,
  floor: number,
  dice: number,
  raised: Rerolls,
): DieSource {
  if (floor < 2) return die;
  let seen = 0;
  return (faces) => {
    const face = die(faces);
    seen += 1;
    if (seen > dice || face < 1 || face >= floor || face >= faces) return face;
    raised.faces.push(face);
    raised.dice.push(seen - 1);
    return floor;
  };
}

/** The faces a die source rerolled, in the order it rolled them: what each one showed first. */
export interface Rerolls {
  faces: number[];
  /** CONT-165: which die of the roll (0 is the first die asked for) showed each of `faces`. */
  dice: number[];
}

/**
 * CONT-150: a die source that rolls the first `dice` dice it is asked for a second time when a face
 * is `upTo` or lower, once, and gives the new face even if it is low too (the SRD's wording). The
 * dice after the first `dice` are the hit's own added dice and are not rerolled. The faces it
 * rolled again are put in `rerolls`. A die that gave no face (0) is left to the roll's warning.
 */
export function rerollingDie(
  die: DieSource,
  upTo: number,
  dice: number,
  rerolls: Rerolls,
): DieSource {
  if (upTo < 1) return die;
  let seen = 0;
  return (faces) => {
    const face = die(faces);
    seen += 1;
    if (seen > dice || face < 1 || face > upTo) return face;
    rerolls.faces.push(face);
    rerolls.dice.push(seen - 1);
    return die(faces);
  };
}

/** CONT-150: how many dice the first `terms` dice terms of a formula roll. */
export function firstDice(formula: ParsedRoll, terms: number): number {
  return diceOf(formula)
    .slice(0, terms)
    .reduce((sum, term) => sum + term.count, 0);
}

/**
 * CONT-110: the damage dice as one text. A part that takes dice away (Cunning Strike's `-1d6`) joins
 * with a minus, the others with a plus: `3d6 - 1d6`.
 */
export function joinDice(parts: readonly string[]): string {
  return parts.reduce((text, part, at) => {
    if (at === 0) return part;
    return part.startsWith('-') ? `${text} - ${part.slice(1).trim()}` : `${text} + ${part}`;
  }, '');
}

/** CONT-152: the situational effects switched on that say what their hit does besides the damage. */
export function hitRiders(
  offered: readonly Situational[],
  on: RollSwitches,
): (Situational & { onHit: HitRider })[] {
  return offered.flatMap((each) =>
    'onHit' in each && each.onHit !== undefined && on.situational.includes(each.part)
      ? [{ ...each, onHit: each.onHit }]
      : [],
  );
}

/** CONT-110: a dice text with its sign shown, `+2d8` or `-1d6`. */
export function signedDice(dice: string): string {
  return dice.startsWith('-') ? dice : `+${dice}`;
}

/** The text of a roll: the d20 of its mode and the number added, `2d20kh1 + 5`, `1d20 - 1`. */
export function d20Text(
  system: Pick<SheetSystem, 'd20'>,
  mode: number,
  bonus: number,
  dice: readonly string[] = [],
): string {
  const d20 = system.d20(mode);
  const number = bonus === 0 ? d20 : `${d20} ${bonus > 0 ? '+' : '-'} ${Math.abs(bonus)}`;
  // CONT-97: the dice a switched-on effect adds come after the number.
  return dice.reduce((text, each) => `${text} + ${each}`, number);
}

/** The d20 face the roll kept: the first kept face of its first dice term. */
export function keptFace(record: RollRecord): number | undefined {
  const term = record.breakdown[0]?.dice[0];
  if (term === undefined) return undefined;
  const at = term.kept.findIndex(Boolean);
  return at < 0 ? undefined : term.results[at];
}

/** A finished roll. */
export interface RolledTest {
  record: RollRecord;
  warnings: readonly RollPartWarning[];
  face: number | undefined;
  /** A weapon or spell attack's outcome by the natural face. */
  outcome: 'criticalHit' | 'automaticMiss' | 'byTotal' | undefined;
}

export interface RollTestRequest {
  system: SheetSystem;
  computed: AppComputed;
  test: RollTest;
  /** What the log calls the roll: the test's name. */
  name: string;
  mode: number;
  /** CONT-144: what the situational bonuses switched on add to the sheet's number. */
  extra?: number;
  /** CONT-97: the dice the situational effects switched on add to the d20 roll. */
  dice?: readonly string[];
  die: DieSource;
  roller: Roller;
  id: string;
  now: Date;
}

/** Rolls the test's d20 and its number; the record is for the roll log. */
export function rollTestWith(request: RollTestRequest): RolledTest | undefined {
  const {
    system,
    computed,
    test,
    name,
    mode,
    extra = 0,
    dice = [],
    die,
    roller,
    id,
    now,
  } = request;
  // A death save adds no number (SHEET-43): its roll is named by its mode's path.
  const sheet = test.bonus === undefined ? 0 : numberAt(computed, test.bonus);
  if (sheet === undefined) return undefined;
  const formula = parseRoll(d20Text(system, mode, sheet + extra, dice));
  if (!formula.ok) return undefined;
  const made = rollWith({
    formula: formula.formula,
    read: readNothing,
    die,
    roller,
    id,
    now,
    label: name,
    path: test.bonus ?? test.mode,
  });
  const face = keptFace(made.record);
  const attack = test.kind === 'weaponAttack' || test.kind === 'spellAttack';
  const range = test.critRange === undefined ? undefined : numberAt(computed, test.critRange);
  return {
    record: made.record,
    warnings: made.warnings,
    face,
    outcome:
      attack && face !== undefined
        ? range === undefined
          ? system.attackOutcome(face)
          : system.attackOutcome(face, range)
        : undefined,
  };
}

/** The damage formula of a weapon attack: its dice and the bonus the sheet shows. */
export function damageText(dice: string, bonus: number): string {
  if (bonus === 0) return dice;
  return `${dice} ${bonus > 0 ? '+' : '-'} ${Math.abs(bonus)}`;
}

/** The damage roll's formula: a critical hit rolls each dice term twice (ENG-34 §8). */
export function damageFormula(
  system: Pick<SheetSystem, 'criticalDamage'>,
  text: string,
  critical: boolean,
): ParsedRoll | undefined {
  const parsed = critical ? system.criticalDamage(text) : parseRoll(text);
  return parsed.ok ? parsed.formula : undefined;
}

/**
 * CONT-165: `record` with the faces a reroll replaced kept in its first breakdown entry: each term
 * lists the dice that were rolled again (`die`, the index in its results) and what they showed first.
 * The dice are numbered in the order the formula asked for them, term after term.
 */
export function withReplaced(record: RollRecord, rerolls: Rerolls): RollRecord {
  const [first, ...rest] = record.breakdown;
  if (first === undefined || rerolls.faces.length === 0) return record;
  let start = 0;
  const dice = first.dice.map((term) => {
    const from = start;
    start += term.count;
    const replaced = rerolls.dice.flatMap((at, index) =>
      at >= from && at < start ? [{ die: at - from, face: rerolls.faces[index] as number }] : [],
    );
    return replaced.length === 0 ? term : { ...term, replaced };
  });
  return { ...record, breakdown: [{ ...first, dice }, ...rest] };
}
