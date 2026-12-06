import {
  addDice,
  addPath,
  type DerivedStep,
  type DeriveInput,
  type FormulaError,
  type FormulaValue,
  LEVEL_PATH,
  parseRoll,
  renamePaths,
} from '@grimoire/engine';
import type { FifthEditionCharacter } from './character';
import { zeroStep } from './checks';
import type { FifthEditionEntity, SpellDef, SpellLaterDamage } from './entity-types';
import type { HEALING_KINDS } from './system';

// ENG-50: a spell's dice for the character's level (ADR 014 item 6). A spell's `scaling` formula
// joins its first damage once per step: for a cantrip, each of `CANTRIP_LEVELS` the character's
// total level has reached, the number `cantrip.upgrades`, which effects and overrides change as any
// other; for another spell, each slot level above its own. The dice are written from that count
// (`addDice`). The rules are ENG-50 §8's, one in both editions.
// ENG-53: a spell's healing is a roll formula of its own, which the scaling joins too. In a spell's
// roll formulas `@mod` is the modifier of the stat it is cast with: the cast names the stat, and
// `@abilities.<stat>.mod` is written in its place (`renamePaths`), a path with its breakdown. The
// rules are ENG-53 §8's, one in both editions.
// ENG-55: a spell's damage adds `damage.spell.bonus`, a target for effects every character has
// (SPEC §5.4, beside ENG-16's weapon kinds): its first damage, the one the scaling grows, once,
// with `@damage.spell.bonus` written at its end (`addPath`) when the bonus is not 0. The rules are
// ENG-55 §8's, one in both editions.
// ENG-60: a spell's healing of hit points adds what a feature gives it, two pairs of targets every
// character has: `healing.spell.*` for a spell of 1st level or higher however it is cast (SRD
// 5.1's Disciple of Life), `healing.slot.*` for a spell cast with a slot (SRD 5.2.1's). Each pair
// is a bonus added once and one added per level of the cast, `@<path> * <level>`: a computed path
// is one number, so the cast writes its level beside it. Each SRD's feature names its own pair, so
// the editions' difference is data. The rules are ENG-60 §8's.

// CONT-86: a bonus to damage that reaches fewer spells than `damage.spell.bonus`: one spell, one
// school, one damage type, or the cantrips of one class (SRD 5.1's Agonizing Blast and Empowered
// Evocation). Each is a path of its own, `damage.spell.<which>.<key>.bonus`, which a pack's effect
// names: an effect target is camelCase steps, so a spell is named by its id's slug in camelCase
// (`eldritch-blast` is `eldritchBlast`, the same in both rulebooks). A path exists for each such
// target some effect names, whatever its switch says now (as `defenses.*`), and is read like the
// general bonus: added once, to the one damage roll the rules name (CONT-86 §8).

/** The parts a narrower damage bonus is aimed by, and the path each one's keys are written after. */
export const DAMAGE_BONUS_AIMS = ['id', 'school', 'type', 'cantrip'] as const;
export type DamageBonusAim = (typeof DAMAGE_BONUS_AIMS)[number];

/** The path of the bonus to the damage of what `key` names, by `aim`. */
export function aimedBonusPath(aim: DamageBonusAim, key: string): string {
  return `damage.spell.${aim}.${key}.bonus`;
}

const AIMED_BONUS = /^damage\.spell\.(id|school|type|cantrip)\.[a-z][A-Za-z0-9]*\.bonus$/;

// CONT-220: what an option does to one chosen spell besides its damage, `spell.id.<spell>.<what>`:
// `range` is feet added to the spell's range (SRD 5.2.1's Eldritch Spear), `push` is the feet a
// hit pushes a creature (Repelling Blast). Read for one spell by its camelCase id, as the bonuses.
export const SPELL_RIDERS = ['range', 'push'] as const;
export type SpellRider = (typeof SPELL_RIDERS)[number];

// CONT-222: what an option does to the cantrips of one class, `spell.cantrip.<class>.<what>`:
// `range` is feet added to the range of a cantrip with a distance range of 10 feet or more (SRD
// 5.2.1's Improved Elemental Fury), `tempHp` is the temporary hit points offered when a cantrip
// that damages a creature is cast (Improved Blessed Strikes). Read by the class keys of the spell.
export const CANTRIP_RIDERS = ['range', 'tempHp'] as const;
export type CantripRider = (typeof CANTRIP_RIDERS)[number];

/** The path of what an option adds to the cantrips of the class `key`. */
export function cantripRiderPath(key: string, rider: CantripRider): string {
  return `spell.cantrip.${key}.${rider}`;
}

/** The shortest range, in feet, a class-wide `range` rider reaches (Potent Spellcasting). */
export const CANTRIP_RIDER_MIN_RANGE = 10;

/** The path of what an option adds to one spell: `rider` of the spell `key` names. */
export function spellRiderPath(key: string, rider: SpellRider): string {
  return `spell.id.${key}.${rider}`;
}

const SPELL_RIDER = /^spell\.id\.[a-z][A-Za-z0-9]*\.(range|push)$/;
const CANTRIP_RIDER = /^spell\.cantrip\.[a-z][A-Za-z0-9]*\.(range|tempHp)$/;

/** A spell's id as a step of a path: its slug in camelCase, `srd-2014:spell/eldritch-blast` is `eldritchBlast`. */
export function spellPathKey(id: string): string {
  const slug = id.slice(id.lastIndexOf('/') + 1);
  return slug.replace(/-([a-z0-9])/g, (_, next: string) => next.toUpperCase());
}

/** A zero for each narrower damage bonus an effect of anything the character has aims at. */
export function aimedBonusSteps(
  input: Pick<DeriveInput<FifthEditionCharacter, FifthEditionEntity>, 'gathered'>,
): Record<string, DerivedStep> {
  const paths = input.gathered.entities.flatMap(({ entity }) =>
    (entity.effects ?? [])
      .map(({ target }) => target)
      .filter(
        (target) =>
          AIMED_BONUS.test(target) || SPELL_RIDER.test(target) || CANTRIP_RIDER.test(target),
      ),
  );
  return Object.fromEntries([...new Set(paths)].map((path) => [path, zeroStep]));
}

/** The character levels at which a cantrip's dice grow, one step each (§8: both SRDs). */
export const CANTRIP_LEVELS: readonly number[] = [5, 11, 17];

/** How many steps a cantrip's dice have grown at the character's level. */
export const CANTRIP_UPGRADES_PATH = 'cantrip.upgrades';

/** The steps a cantrip's dice have grown at a character level: each of `CANTRIP_LEVELS` reached. */
export function cantripUpgrades(level: number): number {
  return CANTRIP_LEVELS.filter((at) => level >= at).length;
}

/** What a spell's damage adds (SPEC §5.4's `damage.<…>.bonus`, beside the weapon kinds). */
export const DAMAGE_SPELL_BONUS_PATH = 'damage.spell.bonus';

/**
 * What a spell's healing of hit points adds, by the casts each pair is for: `spell`, a spell of
 * 1st level or higher however it is cast; `slot`, a spell cast with a spell slot. `bonus` is added
 * once, `perLevel` once per level the spell is cast at. In the order they are written.
 */
export const HEALING_BONUS_PATHS = {
  spell: {
    bonus: 'healing.spell.bonus',
    perLevel: 'healing.spell.bonusPerLevel',
  },
  slot: { bonus: 'healing.slot.bonus', perLevel: 'healing.slot.bonusPerLevel' },
} as const;

/**
 * `cantrip.upgrades`: one step, the character's level and what it gives. `damage.spell.bonus` and
 * the healing bonuses: 0 until an effect changes them.
 */
export function spellDiceSteps(): Record<string, DerivedStep> {
  const healing = Object.values(HEALING_BONUS_PATHS).flatMap(({ bonus, perLevel }) => [
    [bonus, zeroStep] as const,
    [perLevel, zeroStep] as const,
  ]);
  return {
    [CANTRIP_UPGRADES_PATH]: (read) => {
      const level = read(LEVEL_PATH);
      const value = cantripUpgrades(level);
      return {
        value,
        steps: [{ kind: 'path', path: LEVEL_PATH, value: level, change: value }],
      };
    },
    [DAMAGE_SPELL_BONUS_PATH]: zeroStep,
    ...Object.fromEntries(healing),
  };
}

/** One damage of a spell as it rolls now: its roll formula and its damage type's key. */
export interface SpellDamage {
  formula: string;
  type: string;
}

/** A spell's healing as it rolls now: its roll formula and what it gives (`HEALING_KINDS`). */
export interface SpellHealing {
  formula: string;
  kind: (typeof HEALING_KINDS)[number];
  /** CONT-65: the most unexpended Hit Dice rolled and added, as the spell's `healing.hitDice`. */
  hitDice?: number;
}

/**
 * The path a spell's roll formula reads as the modifier of the stat it is cast with (`@mod`, as
 * SPEC §5.6's `@score` in a modifier formula).
 */
export const CASTING_MOD_PATH = 'mod';

/**
 * How a spell is cast: the slot's level, none when it is cast without a slot (a cantrip, an item,
 * a grant's uses), at its own level; the stat it is cast with.
 */
export interface SpellCast {
  slot?: number;
  stat?: string;
  /**
   * CONT-65: the damage type the caster picks where `scaling.pickOne` says so; the first of
   * `scaling.damageTypes` when none is named, or when the name is not among them.
   */
  pick?: string;
  /**
   * CONT-158: the option of the spell's `damageOptions` the cast names: the shield the caster
   * chose, or the color a random die gave. The first option when none is named, or when the name
   * is not among them. Where every option applies in turn it is not read.
   */
  option?: string;
}

/**
 * Something working out a spell's dice met. `code` and its data are for the screen; `message` is
 * for logs. `missingPath`: the values have no number at `path`, so 0 steps are used, or the
 * damage adds no bonus. `scalingFormula`: a formula, the scaling's, or the two joined do not parse,
 * so that formula is used as it is. `scalingWithoutRoll`: the spell has no damage and no healing
 * for its scaling to join. `damageBonusFormula`: the first damage with `@damage.spell.bonus` added
 * does not parse, so it is used without it. `healingBonusFormula`: the healing with its bonuses
 * added does not parse, so it is used without them. `noCastingStat`: a formula reads `@mod` and
 * the cast names no stat, so `@mod` stays (a roll reads it as 0). `castingStatFormula`: a formula
 * with the stat's modifier written in does not parse, so it keeps `@mod`.
 */
export type SpellDiceWarning = { message: string } & (
  | { code: 'missingPath'; path: string }
  | { code: 'scalingFormula'; spell: string; error: FormulaError }
  | { code: 'scalingWithoutRoll'; spell: string }
  | { code: 'damageBonusFormula'; spell: string; error: FormulaError }
  | { code: 'healingBonusFormula'; spell: string; error: FormulaError }
  | { code: 'noCastingStat'; spell: string }
  | {
      code: 'castingStatFormula';
      spell: string;
      stat: string;
      error: FormulaError;
    }
);

/** A spell's dice now, and how they were made. */
export interface SpellDice {
  /**
   * How many times the spell's `scaling.formula` joins its first damage and its healing: for a
   * cantrip the value of `cantrip.upgrades` (its breakdown says why), for another spell the slot
   * levels above its own; 0 without a scaling.
   */
  times: number;
  /** Each damage in order, the first with the scaling joined and `damage.spell.bonus` added. */
  damage: SpellDamage[];
  /** Its healing, with the scaling joined and its bonuses added; none when it heals nothing. */
  healing?: SpellHealing;
  /**
   * CONT-65: what it heals at the start of each of the target's turns (`healingEachTurn`), with
   * `@mod` written in; none when it has none.
   */
  healingEachTurn?: SpellHealing;
  /** CONT-65: how many beams it makes, from the last `upgrades` step reached with `beams`. */
  beams?: number;
  /** CONT-65: the die that replaces its damage die, from the last step reached with `die`. */
  die?: string;
  /**
   * CONT-65: its range in feet, from the last step reached with `range`. CONT-220: with the feet
   * an option adds to this spell's range (`spell.id.<spell>.range`) joined, when the spell has a
   * distance range.
   */
  range?: number;
  /** CONT-220: the feet a hit pushes a creature, from `spell.id.<spell>.push`; none when it is 0. */
  push?: number;
  /**
   * CONT-222: the temporary hit points offered when this cantrip damages a creature, the sum of
   * `spell.cantrip.<class>.tempHp` over the spell's classes; none when it is 0 or the cantrip
   * deals no damage. The engine gives nothing: the panel offers them.
   */
  tempHp?: number;
  /**
   * CONT-65: the damage types of the first damage that gained the scaling when the spell names
   * them (`scaling.damageTypes`), and the picked one when the caster picks; none otherwise.
   */
  scaled?: string[];
  /**
   * CONT-158: the spell's `damageOptions` at this cast: who picks, every option's key, and the
   * keys whose damage is in `damage` (one for a caster's pick or a random one, all for `each`).
   */
  options?: {
    pick: 'caster' | 'random' | 'each';
    keys: string[];
    chosen: string[];
  };
  /**
   * CONT-158: the damage that comes later (the spell's `laterDamage` and the chosen options'),
   * each roll with its growth for the slots above the spell's own joined. Not given the bonuses of
   * `damage`: they join the damage the spell does when it takes effect.
   */
  later?: SpellLater[];
  warnings: SpellDiceWarning[];
}

/** One later damage as it rolls now: `SpellLaterDamage` without its growth, which is joined. */
export type SpellLater = Omit<SpellLaterDamage, 'growth'>;

/**
 * How many times a spell's scaling joins: whole, 0 at least; 0 without a scaling. CONT-65: a slot
 * scaling with `every` joins once for each `every` slot levels above the spell's own.
 */
function timesOf(
  spell: Pick<SpellDef, 'id' | 'level' | 'scaling'>,
  values: Readonly<Record<string, FormulaValue>>,
  slot: number | undefined,
  warnings: SpellDiceWarning[],
): number {
  const scaling = spell.scaling;
  if (scaling === undefined) return 0;
  let steps = 0;
  if (scaling.kind === 'slot') {
    steps = slot === undefined ? 0 : (slot - spell.level) / (scaling.every ?? 1);
  } else {
    const upgrades = values[CANTRIP_UPGRADES_PATH];
    if (typeof upgrades === 'number') {
      steps = upgrades;
    } else {
      warnings.push({
        code: 'missingPath',
        path: CANTRIP_UPGRADES_PATH,
        message: `Missing: @${CANTRIP_UPGRADES_PATH}; "${spell.id}" uses its own dice.`,
      });
    }
  }
  return Number.isFinite(steps) ? Math.max(Math.floor(steps), 0) : 0;
}

/**
 * A spell's damage and healing on a character whose computed values are `values`, cast as `cast`
 * says. `times` counts as a whole number, rounded down, and as 0 below 0. Pure; never throws.
 */
export function spellDice(
  spell: Pick<
    SpellDef,
    'id' | 'level' | 'damage' | 'healing' | 'healingEachTurn' | 'scaling' | 'upgrades'
  > &
    Partial<Pick<SpellDef, 'school' | 'classes' | 'damageOptions' | 'laterDamage' | 'range'>>,
  values: Readonly<Record<string, FormulaValue>>,
  cast: SpellCast = {},
): SpellDice {
  const warnings: SpellDiceWarning[] = [];
  const times = timesOf(spell, values, cast.slot, warnings);
  // CONT-158: slot levels above the spell's own, for the growth of an option and of a later damage.
  const above =
    cast.slot !== undefined && Number.isFinite(cast.slot) && spell.level > 0
      ? Math.max(Math.floor(cast.slot - spell.level), 0)
      : 0;
  const optioned = optionsOf(spell, cast.option, above, warnings);
  const damage = (optioned.damage ?? spell.damage ?? []).map(({ formula, type }) => ({
    formula,
    type,
  }));
  const later = laterOf([...(spell.laterDamage ?? []), ...optioned.later], above, spell, warnings);
  const healing = healingOf(spell.healing);
  const eachTurn = healingOf(spell.healingEachTurn);
  const upgraded = upgradesOf(spell, values, warnings);
  // CONT-65: an upgrade's extra damage is one more damage, after the spell's own.
  if (upgraded.extraDamage !== undefined) damage.push({ ...upgraded.extraDamage });

  // The scaling joins the first damage and the healing (ENG-53 §8). CONT-65: where it names the
  // damage types that gain it, it joins those damages, or the picked one, and not the healing.
  // CONT-158: damage an option gave grew by the option's own growth, so the scaling is not joined.
  const scaling = optioned.damage === undefined ? spell.scaling : undefined;
  const scaled = scaledTypes(scaling, cast.pick);
  if (scaling !== undefined) {
    const grown =
      scaled === undefined
        ? [damage[0], healing].flatMap((roll) => roll ?? [])
        : damage.filter((roll) => scaled.includes(roll.type));
    if (grown.length === 0) {
      warnings.push({
        code: 'scalingWithoutRoll',
        spell: spell.id,
        message: `"${spell.id}" has a scaling and no damage or healing for it to join.`,
      });
    }
    for (const roll of grown) {
      const joined = addDice(roll.formula, scaling.formula, times);
      if (joined.ok) {
        roll.formula = joined.formula.text;
        continue;
      }
      warnings.push({
        code: 'scalingFormula',
        spell: spell.id,
        error: joined.error,
        message: `${joined.error.message} ("${spell.id}": "${roll.formula}" with its scaling "${scaling.formula}" × ${times}; "${roll.formula}" is used).`,
      });
    }
  }

  addDamageBonus(spell, damage[0], values, warnings);
  addAimedBonuses(spell, damage, values, warnings);
  addHealingBonus(spell, healing, values, cast.slot, warnings);

  // `@mod`: the modifier of the stat the spell is cast with, in every formula.
  const { stat } = cast;
  let unnamed = false;
  for (const roll of [...damage, ...later, healing, eachTurn].flatMap((each) => each ?? [])) {
    if (stat === undefined) {
      unnamed ||= readsCastingMod(roll.formula);
      continue;
    }
    const named = renamePaths(roll.formula, (path) =>
      path === CASTING_MOD_PATH ? `abilities.${stat}.mod` : undefined,
    );
    if (named.ok) {
      roll.formula = named.formula.text;
      continue;
    }
    warnings.push({
      code: 'castingStatFormula',
      spell: spell.id,
      stat,
      error: named.error,
      message: `${named.error.message} ("${spell.id}" cast with "${stat}": "${roll.formula}" keeps @${CASTING_MOD_PATH}).`,
    });
  }
  if (unnamed) {
    warnings.push({
      code: 'noCastingStat',
      spell: spell.id,
      message: `"${spell.id}" reads @${CASTING_MOD_PATH} and is cast with no stat; @${CASTING_MOD_PATH} stays.`,
    });
  }
  const { beams, die } = upgraded;
  const riders = ridersOf(spell, upgraded.range, values, warnings);
  const { range } = riders;
  const tempHp = cantripTempHp(spell, values, warnings);
  return {
    times,
    damage,
    ...(healing !== undefined && { healing }),
    ...(eachTurn !== undefined && { healingEachTurn: eachTurn }),
    ...(beams !== undefined && { beams }),
    ...(die !== undefined && { die }),
    ...(range !== undefined && { range }),
    ...(riders.push !== undefined && { push: riders.push }),
    ...(tempHp > 0 && { tempHp }),
    ...(scaled !== undefined && { scaled }),
    ...(optioned.info !== undefined && { options: optioned.info }),
    ...(later.length > 0 && { later }),
    warnings,
  };
}

/** `formula` with `growth` joined `times` times; the formula itself when it cannot be joined. */
function grown(
  spell: Pick<SpellDef, 'id'>,
  formula: string,
  growth: string | undefined,
  times: number,
  warnings: SpellDiceWarning[],
): string {
  if (growth === undefined || times === 0) return formula;
  const joined = addDice(formula, growth, times);
  if (joined.ok) return joined.formula.text;
  warnings.push({
    code: 'scalingFormula',
    spell: spell.id,
    error: joined.error,
    message: `${joined.error.message} ("${spell.id}": "${formula}" with its growth "${growth}" × ${times}; "${formula}" is used).`,
  });
  return formula;
}

/** The later damages with each growth joined; a formula that does not parse is kept as it is. */
function laterOf(
  list: readonly SpellLaterDamage[],
  above: number,
  spell: Pick<SpellDef, 'id'>,
  warnings: SpellDiceWarning[],
): SpellLater[] {
  return list.map(({ growth, formula, ...rest }) => ({
    ...rest,
    formula: grown(spell, formula, growth, above, warnings),
  }));
}

/**
 * CONT-158: the options a cast uses. A caster's pick and a random one use the option the cast
 * names (the first when none is, or the name is not among them); `each` uses all of them. The
 * damage is the used options' damages, each option's first with its own `growth` joined; none when
 * no used option has damage, so the spell's own `damage` stays.
 */
function optionsOf(
  spell: Pick<SpellDef, 'id'> & Partial<Pick<SpellDef, 'damageOptions'>>,
  named: string | undefined,
  above: number,
  warnings: SpellDiceWarning[],
): {
  info?: NonNullable<SpellDice['options']>;
  damage?: SpellDamage[];
  later: SpellLaterDamage[];
} {
  const set = spell.damageOptions;
  if (set === undefined) return { later: [] };
  const keys = set.options.map(({ key }) => key);
  const one = named !== undefined && keys.includes(named) ? named : keys[0];
  const chosen = set.pick === 'each' ? keys : one === undefined ? [] : [one];
  const used = set.options.filter(({ key }) => chosen.includes(key));
  const damages = used.flatMap(({ damage, growth }) =>
    (damage ?? []).map(({ formula, type }, at) => ({
      formula: at === 0 ? grown(spell, formula, growth, above, warnings) : formula,
      type,
    })),
  );
  return {
    info: { pick: set.pick, keys, chosen },
    ...(damages.length > 0 && { damage: damages }),
    later: used.flatMap((option) => option.laterDamage ?? []),
  };
}

/** A spell's healing as it rolls before anything joins it; none when the spell has none. */
function healingOf(healing: SpellDef['healing']): SpellHealing | undefined {
  if (healing === undefined) return undefined;
  const { formula, kind, hitDice } = healing;
  return { formula, kind, ...(hitDice !== undefined && { hitDice }) };
}

/**
 * The damage types a scaling grows, when it names them (CONT-05's `damageTypes`): all of them, or
 * the one picked when the caster picks (`pickOne`), the first when none is picked or the pick is
 * not among them. None when the scaling names no types: it grows the first damage and the healing.
 */
function scaledTypes(scaling: SpellDef['scaling'], pick: string | undefined): string[] | undefined {
  const types = scaling?.damageTypes;
  if (types === undefined) return undefined;
  if (scaling?.pickOne !== true) return [...types];
  const chosen = pick !== undefined && types.includes(pick) ? pick : types[0];
  return chosen === undefined ? [] : [chosen];
}

/**
 * CONT-220: the range and the push one chosen spell has from options. The range is the spell's own
 * (or its upgraded one) plus the feet added, only when the spell has a distance range and feet are
 * added; the push is the feet, when above 0. A path no effect names has no value and adds nothing;
 * a value that is not a number warns and adds nothing.
 */
function ridersOf(
  spell: Pick<SpellDef, 'id' | 'level'> & Partial<Pick<SpellDef, 'range' | 'classes'>>,
  upgradedRange: number | undefined,
  values: Readonly<Record<string, FormulaValue>>,
  warnings: SpellDiceWarning[],
): { range: number | undefined; push?: number } {
  const key = spellPathKey(spell.id);
  const feet = (rider: SpellRider): number => {
    const path = spellRiderPath(key, rider);
    const value = values[path];
    if (value === undefined) return 0;
    if (typeof value === 'number' && Number.isFinite(value)) return Math.max(value, 0);
    warnings.push({
      code: 'missingPath',
      path,
      message: `Missing: @${path}; "${spell.id}" adds no ${rider} for it.`,
    });
    return 0;
  };
  const own =
    upgradedRange ?? (spell.range?.kind === 'distance' ? spell.range.distance : undefined);
  const added = feet('range') + cantripFeet(spell, own, values, warnings);
  const range = added > 0 && own !== undefined ? own + added : upgradedRange;
  const push = feet('push');
  return { range, ...(push > 0 && { push }) };
}

/** The number at a rider path; 0 when no effect names it, and 0 with a warning when it is no number. */
function riderValue(
  spell: Pick<SpellDef, 'id'>,
  path: string,
  values: Readonly<Record<string, FormulaValue>>,
  warnings: SpellDiceWarning[],
): number {
  const value = values[path];
  if (value === undefined) return 0;
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(value, 0);
  warnings.push({
    code: 'missingPath',
    path,
    message: `Missing: @${path}; "${spell.id}" adds nothing for it.`,
  });
  return 0;
}

/**
 * CONT-222: the feet the class-wide range riders add to a cantrip whose own range is a distance of
 * `CANTRIP_RIDER_MIN_RANGE` feet or more, summed over the spell's classes.
 */
function cantripFeet(
  spell: Pick<SpellDef, 'id' | 'level'> & Partial<Pick<SpellDef, 'classes'>>,
  own: number | undefined,
  values: Readonly<Record<string, FormulaValue>>,
  warnings: SpellDiceWarning[],
): number {
  if (spell.level !== 0 || own === undefined || own < CANTRIP_RIDER_MIN_RANGE) return 0;
  return (spell.classes ?? []).reduce(
    (sum, key) => sum + riderValue(spell, cantripRiderPath(key, 'range'), values, warnings),
    0,
  );
}

/**
 * CONT-222: the temporary hit points the class-wide riders offer for a cantrip that deals damage,
 * summed over the spell's classes.
 */
function cantripTempHp(
  spell: Pick<SpellDef, 'id' | 'level' | 'damage'> & Partial<Pick<SpellDef, 'classes'>>,
  values: Readonly<Record<string, FormulaValue>>,
  warnings: SpellDiceWarning[],
): number {
  if (spell.level !== 0 || (spell.damage ?? []).length === 0) return 0;
  return (spell.classes ?? []).reduce(
    (sum, key) => sum + riderValue(spell, cantripRiderPath(key, 'tempHp'), values, warnings),
    0,
  );
}

/** What a cantrip's `upgrades` have given at the character's level. */
interface Upgraded {
  beams?: number;
  die?: string;
  range?: number;
  extraDamage?: SpellDamage;
}

/**
 * CONT-65: each of a cantrip's `upgrades` steps the character's level has reached, in the order of
 * their levels; for each field the last step that has it wins (a step names only what it changes).
 * Nothing before the first step. A character with no level reads none, and warns.
 */
function upgradesOf(
  spell: Pick<SpellDef, 'upgrades'>,
  values: Readonly<Record<string, FormulaValue>>,
  warnings: SpellDiceWarning[],
): Upgraded {
  if (spell.upgrades === undefined) return {};
  const level = values[LEVEL_PATH];
  if (typeof level !== 'number') {
    warnings.push({
      code: 'missingPath',
      path: LEVEL_PATH,
      message: `Missing: @${LEVEL_PATH}; a cantrip's upgrades are not applied.`,
    });
    return {};
  }
  const reached = [...spell.upgrades]
    .filter((step) => step.atLevel <= level)
    .sort((a, b) => a.atLevel - b.atLevel);
  const upgraded: Upgraded = {};
  for (const step of reached) {
    if (step.beams !== undefined) upgraded.beams = step.beams;
    if (step.die !== undefined) upgraded.die = step.die;
    if (step.range !== undefined) upgraded.range = step.range;
    if (step.extraDamage !== undefined) upgraded.extraDamage = step.extraDamage;
  }
  return upgraded;
}

/**
 * `@damage.spell.bonus` added to a spell's first damage, in place, when its value is a number that
 * is not 0 (ENG-55 §4: one damage roll, nothing written for 0); a spell with no damage reads none.
 */
function addDamageBonus(
  spell: Pick<SpellDef, 'id'>,
  first: SpellDamage | undefined,
  values: Readonly<Record<string, FormulaValue>>,
  warnings: SpellDiceWarning[],
): void {
  if (first === undefined) return;
  const bonus = values[DAMAGE_SPELL_BONUS_PATH];
  if (typeof bonus !== 'number') {
    warnings.push({
      code: 'missingPath',
      path: DAMAGE_SPELL_BONUS_PATH,
      message: `Missing: @${DAMAGE_SPELL_BONUS_PATH}; "${spell.id}" adds no bonus to its damage.`,
    });
    return;
  }
  if (bonus === 0) return;
  const added = addPath(first.formula, DAMAGE_SPELL_BONUS_PATH);
  if (added.ok) {
    first.formula = added.formula.text;
    return;
  }
  warnings.push({
    code: 'damageBonusFormula',
    spell: spell.id,
    error: added.error,
    message: `${added.error.message} ("${spell.id}": "${first.formula}" with @${DAMAGE_SPELL_BONUS_PATH}; "${first.formula}" is used).`,
  });
}

/**
 * CONT-86: each narrower damage bonus that aims at the spell added to one damage roll, in place:
 * the first damage for a spell, a school or a class's cantrips, the first damage of the type for a
 * type. A path no effect names has no value and adds nothing; 0 adds nothing; a value that is not
 * a number warns and adds nothing.
 */
function addAimedBonuses(
  spell: Pick<SpellDef, 'id' | 'level'> & Partial<Pick<SpellDef, 'school' | 'classes'>>,
  damage: SpellDamage[],
  values: Readonly<Record<string, FormulaValue>>,
  warnings: SpellDiceWarning[],
): void {
  const aimed: [string, SpellDamage | undefined][] = [
    [aimedBonusPath('id', spellPathKey(spell.id)), damage[0]],
    ...(spell.school === undefined
      ? []
      : [[aimedBonusPath('school', spell.school), damage[0]] as [string, SpellDamage | undefined]]),
    ...(spell.level === 0 ? (spell.classes ?? []) : []).map(
      (key): [string, SpellDamage | undefined] => [aimedBonusPath('cantrip', key), damage[0]],
    ),
    ...[...new Set(damage.map(({ type }) => type))].map(
      (type): [string, SpellDamage | undefined] => [
        aimedBonusPath('type', type),
        damage.find((roll) => roll.type === type),
      ],
    ),
  ];
  for (const [path, roll] of aimed) {
    const bonus = values[path];
    if (bonus === undefined || roll === undefined) continue;
    if (typeof bonus !== 'number') {
      warnings.push({
        code: 'missingPath',
        path,
        message: `Missing: @${path}; "${spell.id}" adds no bonus to its damage for it.`,
      });
      continue;
    }
    if (bonus === 0) continue;
    const added = addPath(roll.formula, path);
    if (added.ok) {
      roll.formula = added.formula.text;
      continue;
    }
    warnings.push({
      code: 'damageBonusFormula',
      spell: spell.id,
      error: added.error,
      message: `${added.error.message} ("${spell.id}": "${roll.formula}" with @${path}; "${roll.formula}" is used).`,
    });
  }
}

/**
 * The healing bonuses that apply to a cast added to a spell's healing of hit points, in place, each
 * whose value is a number that is not 0 (ENG-60 §4); none of them when one fails. A cantrip is
 * never cast with a slot; a slot below the spell's level casts it at its own.
 */
function addHealingBonus(
  spell: Pick<SpellDef, 'id' | 'level'>,
  healing: SpellHealing | undefined,
  values: Readonly<Record<string, FormulaValue>>,
  slot: number | undefined,
  warnings: SpellDiceWarning[],
): void {
  if (healing === undefined || healing.kind !== 'hp') return;
  const slotted = spell.level >= 1 && slot !== undefined && Number.isFinite(slot);
  const level = slotted ? Math.max(Math.floor(slot), spell.level) : spell.level;
  const pairs = [
    ...(level >= 1 ? [HEALING_BONUS_PATHS.spell] : []),
    ...(slotted ? [HEALING_BONUS_PATHS.slot] : []),
  ];
  let formula = healing.formula;
  for (const { bonus, perLevel } of pairs) {
    for (const [path, times] of [
      [bonus, 1],
      [perLevel, level],
    ] as const) {
      const value = values[path];
      if (typeof value !== 'number') {
        warnings.push({
          code: 'missingPath',
          path,
          message: `Missing: @${path}; "${spell.id}" adds nothing for it to its healing.`,
        });
        continue;
      }
      if (value === 0) continue;
      const added = addPath(formula, path, times);
      if (!added.ok) {
        warnings.push({
          code: 'healingBonusFormula',
          spell: spell.id,
          error: added.error,
          message: `${added.error.message} ("${spell.id}": "${formula}" with @${path}; "${healing.formula}" is used).`,
        });
        return;
      }
      formula = added.formula.text;
    }
  }
  healing.formula = formula;
}

/** Whether a roll formula names `@mod`; a formula that does not parse names nothing. */
function readsCastingMod(formula: string): boolean {
  const parsed = parseRoll(formula);
  return parsed.ok && parsed.formula.paths.includes(CASTING_MOD_PATH);
}
