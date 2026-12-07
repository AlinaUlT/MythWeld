import {
  type Computed,
  diceOf,
  evaluateCondition,
  evaluateNumber,
  parseRoll,
} from '@grimoire/engine';
import type { Effect, L10n } from '@grimoire/schema';
import {
  attackBonusPath,
  BOND_DICE_PATH,
  BOND_WEAPON_PATH,
  bondedStat,
  CRIT_RANGE_PATH,
  damageBonusPath,
  damageDicePath,
  damageFloorPath,
  damagePropertyDicePath,
  damageRerollPath,
  damageStatBonusPath,
  FINESSE,
  isFloorPath,
  isRerollPath,
  statOf,
  swappedStat,
  type WeaponKind,
  weaponDamageDice,
  weaponKeys,
} from './attacks';
import { CHECK_DICE_PATH, D20_BONUS_PATH } from './checks';
import { RULE_STATS } from './combat';
import type { FifthEditionEntity } from './entity-types';
import {
  ATTACKED_CRIT,
  AUTO_FAIL,
  AUTO_FAIL_SENSES,
  ROLL_MODE_PATHS,
  ROLL_MODE_SIGNS,
  ROLL_TARGETS,
} from './rolls';
import { ATTACK_SPELL_BONUS_PATH, SPELL_ATTACK_BONUS_PATH } from './spellcasting';

// SHEET-39: what the roll dialog asks of the module for a number that rolls (BRIEF P5 sheet 1): the
// kind of d20 test it is, the path of its roll mode (ENG-34), the `roll.*` targets a situational
// effect names to apply to it, and, for a weapon attack, the critical range and the damage it
// rolls. The dialog adds its own sources to the mode's steps with `rollModeOf` (rolls.ts), rolls
// `d20Formula(mode)` and reads the kept face with `attackOutcome` (attacks.ts).

/** The d20 tests a number of the sheet rolls. */
export type RollKind =
  | 'check'
  | 'save'
  | 'skill'
  | 'init'
  | 'weaponAttack'
  | 'spellAttack'
  | 'deathSave';

/** What a weapon attack rolls for damage: the weapon's dice and the path of the bonus it adds. */
export interface RollDamage {
  dice: string;
  bonus: string;
  /** What names the damage on the sheet's paths: `attacks.<key>.damage`. */
  path: string;
  /** CONT-144: the bonus paths the damage total adds, where a situational `add` can reach it. */
  bonusTargets: readonly string[];
}

/** CONT-145: a sense an ability check can need, with the path that is 1 while it fails without it. */
export interface SenseCheck {
  sense: string;
  path: string;
}

/** A d20 test: the number it adds and how its mode is made. */
export interface RollTest {
  kind: RollKind;
  /**
   * The path of the number the roll adds to the d20: the number the sheet shows. A death save adds
   * none (SHEET-43), and its roll is named by its mode's path.
   */
  bonus?: string;
  /** The path of the test's roll mode: 1 advantage, −1 disadvantage, 0 neither (ENG-34). */
  mode: string;
  /** The `roll.*` targets a situational effect names to apply to this test. */
  targets: readonly string[];
  /** CONT-144: the bonus paths the test's number adds, where a situational `add` can reach it. */
  bonusTargets: readonly string[];
  /** CONT-145: a save's path that is 1 while it fails on its own (`autoFail.throw.<stat>`). */
  autoFail?: string;
  /** CONT-145: a check's senses; a check that needs one fails while that path is 1. */
  senseChecks?: readonly SenseCheck[];
  /** A weapon attack's critical range path (`crit.range`). */
  critRange?: string;
  damage?: RollDamage;
  /** SHEET-83: what names the roll when its path does not, a weapon attack's weapon. */
  name?: L10n;
}

function has(computed: Computed<FifthEditionEntity>, path: string): boolean {
  return Object.hasOwn(computed.values, path);
}

function numberAt(computed: Computed<FifthEditionEntity>, path: string): number {
  const value = computed.values[path];
  return typeof value === 'number' ? value : 0;
}

function senseChecksOf(computed: Computed<FifthEditionEntity>): { senseChecks?: SenseCheck[] } {
  const senseChecks = AUTO_FAIL_SENSES.flatMap((sense) =>
    has(computed, AUTO_FAIL.check(sense)) ? [{ sense, path: AUTO_FAIL.check(sense) }] : [],
  );
  return senseChecks.length === 0 ? {} : { senseChecks };
}

/** CONT-145: what the conditions do to attacks against the character, as the paths that say it. */
export interface Against {
  /** `attacked.mode`: 1 advantage, −1 disadvantage, 0 neither, for every attack against it. */
  mode: string;
  /** `attacked.crit`: 1 while a hit from within 5 feet is a critical hit. */
  crit: string;
}

/** The two paths of attacks against the character, or `undefined` when the pack gives none. */
export function fifthEditionAgainst(computed: Computed<FifthEditionEntity>): Against | undefined {
  return has(computed, ROLL_MODE_PATHS.attacked) && has(computed, ATTACKED_CRIT)
    ? { mode: ROLL_MODE_PATHS.attacked, crit: ATTACKED_CRIT }
    : undefined;
}

/** The test the number at `path` is, or `undefined` when the number is not one that rolls. */
export function fifthEditionRollTest(
  computed: Computed<FifthEditionEntity>,
  path: string,
): RollTest | undefined {
  if (!has(computed, path)) return undefined;
  if (path === ROLL_MODE_PATHS.deathSave) {
    return {
      kind: 'deathSave',
      mode: path,
      targets: ROLL_TARGETS.deathSave(),
      bonusTargets: [],
    };
  }
  if (path === 'init.total') {
    return {
      kind: 'init',
      bonus: path,
      mode: ROLL_MODE_PATHS.init,
      targets: ROLL_TARGETS.init(),
      bonusTargets: [
        'init.bonus',
        `checks.${RULE_STATS.initiative}.bonus`,
        D20_BONUS_PATH,
        CHECK_DICE_PATH,
      ],
    };
  }
  const [root, key, last, extra] = path.split('.');
  if (key === undefined || key === '') return undefined;
  if (root === 'checks' && last === 'total' && extra === undefined) {
    return {
      kind: 'check',
      bonus: path,
      mode: ROLL_MODE_PATHS.check(key),
      targets: ROLL_TARGETS.check(key),
      bonusTargets: [`checks.${key}.bonus`, D20_BONUS_PATH, CHECK_DICE_PATH],
      ...senseChecksOf(computed),
    };
  }
  if (root === 'abilities' && last === 'save' && extra === undefined) {
    return {
      kind: 'save',
      bonus: path,
      mode: ROLL_MODE_PATHS.save(key),
      targets: ROLL_TARGETS.save(key),
      bonusTargets: [`abilities.${key}.saveBonus`, 'saves.all.bonus', D20_BONUS_PATH],
      ...(has(computed, AUTO_FAIL.save(key)) && { autoFail: AUTO_FAIL.save(key) }),
    };
  }
  if (root === 'skills' && last === 'total' && extra === undefined) {
    const entity = computed.byKey.skill?.[key];
    const stat =
      computed.keys[`skills.${key}.ability`]?.key ??
      (entity?.type === 'skill' ? entity.ability : undefined);
    if (stat === undefined) return undefined;
    return {
      kind: 'skill',
      bonus: path,
      mode: ROLL_MODE_PATHS.skill(key),
      targets: ROLL_TARGETS.skill(key, stat),
      bonusTargets: [
        `skills.${key}.bonus`,
        'skills.all.bonus',
        `checks.${stat}.bonus`,
        D20_BONUS_PATH,
        CHECK_DICE_PATH,
      ],
      ...senseChecksOf(computed),
    };
  }
  if ((root === 'classes' || root === 'abilities') && last === 'spell' && extra === 'attack') {
    return {
      kind: 'spellAttack',
      bonus: path,
      mode:
        root === 'classes' ? ROLL_MODE_PATHS.classSpellAttack(key) : ROLL_MODE_PATHS.spellAttack,
      targets: ROLL_TARGETS.spellAttack(root === 'classes' ? key : undefined),
      bonusTargets: [SPELL_ATTACK_BONUS_PATH, ATTACK_SPELL_BONUS_PATH, D20_BONUS_PATH],
    };
  }
  if (root === 'attacks' && last === 'hit' && extra === undefined) {
    const weapon = computed.entities
      .map(({ entity }) => entity)
      .find(
        (entity) => entity.type === 'item' && entity.key === key && entity.weapon !== undefined,
      );
    if (weapon?.type !== 'item' || weapon.weapon === undefined) return undefined;
    const kind: WeaponKind = weapon.weapon.kind;
    const damage = weapon.weapon.damage;
    const damagePath = `attacks.${key}.damage`;
    const read = (at: string) => numberAt(computed, at);
    const stats = Object.keys(computed.values)
      .filter((at) => /^abilities\.[^.]+\.mod$/.test(at))
      .map((at) => at.split('.')[1] ?? '');
    const swapped = swappedStat(weaponKeys(key, weapon.weapon), stats, read);
    const own = statOf(weapon.weapon, read, swapped);
    // CONT-219: the bonded weapon takes the bond's stat when it is the better one.
    const bonded = computed.keys[BOND_WEAPON_PATH]?.key === key;
    const stat = bonded && swapped === undefined ? bondedStat(own, stats, read) : own;
    return {
      kind: 'weaponAttack',
      bonus: path,
      mode: `attacks.${key}.mode`,
      targets: ROLL_TARGETS.weaponAttack(kind, stat),
      bonusTargets: [attackBonusPath(kind), D20_BONUS_PATH],
      critRange: CRIT_RANGE_PATH,
      name: weapon.name,
      ...(damage !== undefined &&
        has(computed, damagePath) && {
          damage: {
            dice: weaponDamageDice(damage.formula, key, weapon.weapon, (at) =>
              numberAt(computed, at),
            ),
            bonus: damagePath,
            path: damagePath,
            bonusTargets: [
              damageBonusPath(kind),
              damageStatBonusPath(stat),
              damageDicePath(kind),
              ...(bonded ? [BOND_DICE_PATH] : []),
              damageRerollPath(kind),
              ...(weapon.weapon.properties ?? []).map((property) =>
                damageRerollPath(kind, property),
              ),
              damageFloorPath(kind),
              ...(weapon.weapon.properties ?? []).map((property) =>
                damageFloorPath(kind, property),
              ),
              ...(weapon.weapon.properties ?? [])
                .filter((property) => property === FINESSE)
                .map(damagePropertyDicePath),
            ],
          },
        }),
    };
  }
  return undefined;
}

interface SituationalBase {
  /** The effect's part id, which the dialog keeps its switch under. */
  part: string;
  /** What the breakdown calls it: the effect's label, else its entity's name. */
  label: L10n;
  /** The situation it names ("against being frightened"). */
  situation: L10n;
}

/** A situational effect that applies to a test when the person switches it on (SPEC §5.4). */
export interface SituationalMode extends SituationalBase {
  /** 1 for advantage, −1 for disadvantage. */
  sign: 1 | -1;
}

/** CONT-144: a situational `add`: the number it adds to the d20 test or to its damage when on. */
export interface SituationalBonus extends SituationalBase {
  /** The effect's value, read from the sheet as it stands. */
  amount: number;
  /** Which roll of the test it adds to. */
  to: 'd20' | 'damage';
}

/**
 * CONT-152: what a hit does to its target besides the damage: the saving throw it forces (the
 * ability's key, the DC and the path whose breakdown names it), the condition a failed save gives
 * and the effect's own words.
 */
export interface HitRider {
  save?: { ability: string; dc: number; path: string };
  condition?: string;
  text?: L10n;
}

/**
 * CONT-94: a situational `add` whose value has dice: the dice the hit adds to the damage roll when
 * switched on, as the effect writes them (`2d8`). A critical hit rolls them twice with the rest.
 */
export interface SituationalDice extends SituationalBase {
  dice: string;
  /** CONT-152: what the hit does to its target besides the damage, with the DC read from the sheet. */
  onHit?: HitRider;
  /** CONT-151: the key of the damage type the dice deal (`radiant`), when the effect names one. */
  damageType?: string;
  /** CONT-151: the level of the slot the roll spends when the switch is on (Divine Smite). */
  spendsSlot?: number;
  /** CONT-225: the roll spends one Pact Magic slot when the switch is on (Eldritch Smite). */
  spendsPact?: true;
  /** CONT-225: the roll spends one Hit Point Die and heals its roll plus Constitution (Lifedrinker). */
  spendsHitDie?: true;
  /** CONT-97: which roll the dice join: the damage, or a check's d20 (Tactical Mind's 1d10). */
  to: 'd20' | 'damage';
}

/**
 * CONT-150: a situational `max` on a weapon's reroll path: the highest face of the weapon's own
 * damage dice that is rolled again, once, when switched on (Great Weapon Fighting's 2).
 */
export interface SituationalReroll extends SituationalBase {
  reroll: number;
  to: 'damage';
}

/**
 * CONT-164: a situational `max` on a weapon's floor path: the lowest face a die of the weapon's own
 * damage dice counts as when switched on (SRD 5.2.1's Great Weapon Fighting counts a 1 or 2 as a 3).
 */
export interface SituationalFloor extends SituationalBase {
  floor: number;
  to: 'damage';
}

export type Situational =
  | SituationalMode
  | SituationalBonus
  | SituationalDice
  | SituationalReroll
  | SituationalFloor;

/** Whether a formula's text has a dice term (`2d8`, `1d6 + 2`). */
function hasDice(text: string): boolean {
  const parsed = parseRoll(text);
  return parsed.ok && diceOf(parsed.formula).length > 0;
}

/**
 * CONT-110: a count of dice is digits, never a formula (ENG-08), so a hit's added dice that grow
 * with a level write each number in braces, `{@classes.rogue.table.sneakAttackDiceCount}d6`, and
 * the sheet puts in the computed whole number: `3d6` for a Rogue of level 5.
 */
function withTableNumbers(text: string, computed: Computed<FifthEditionEntity>): string {
  return text.replace(/\{([^{}]+)\}/g, (_, formula: string) =>
    String(Math.trunc(evaluateNumber(formula, (at) => computed.values[at]).value)),
  );
}

/** CONT-152: an effect's `onHit` with its DC read from the sheet as it stands. */
function riderOf(onHit: Effect['onHit'], computed: Computed<FifthEditionEntity>): HitRider {
  if (onHit === undefined) return {};
  const { save, condition, text } = onHit;
  return {
    ...(save !== undefined && {
      save: { ability: save.ability, dc: numberAt(computed, save.dc), path: save.dc },
    }),
    ...(condition !== undefined && { condition }),
    ...(text !== undefined && { text }),
  };
}

/**
 * The situational effects of the character that name one of `targets` with advantage or
 * disadvantage, then those that `add` to one of the test's `bonusTargets` (or, for its damage, the
 * `damageTargets`), in the entities' order. A dormant entity's effect is left out, as every effect
 * of it is (ENG-44); a suppressed one is too (ENG-46).
 */
export function fifthEditionSituational(
  computed: Computed<FifthEditionEntity>,
  targets: readonly string[],
  bonusTargets: readonly string[] = [],
  damageTargets: readonly string[] = [],
): Situational[] {
  const found: Situational[] = [];
  for (const { entity, dormant, suppressed } of computed.entities) {
    for (const effect of entity.effects ?? []) {
      if (effect.situational === undefined) continue;
      if (dormant === true && effect.when === undefined) continue;
      if (suppressed?.includes(effect.id) === true) continue;
      // CONT-151: a situational effect with a `when` is offered only while it is true (a slot of
      // the level Divine Smite spends); a formula that does not read is false, as everywhere.
      if (
        effect.when !== undefined &&
        !evaluateCondition(effect.when, (at) => computed.values[at]).value
      )
        continue;
      const base = {
        part: `${entity.id}#${effect.id}`,
        label: effect.label ?? entity.name,
        situation: effect.situational,
      };
      if (effect.op === 'advantage' || effect.op === 'disadvantage') {
        if (!targets.includes(effect.target)) continue;
        found.push({ ...base, sign: ROLL_MODE_SIGNS[effect.op] });
        continue;
      }
      if (effect.op === 'max' && damageTargets.includes(effect.target)) {
        const isFloor = isFloorPath(effect.target);
        if (!isFloor && !isRerollPath(effect.target)) continue;
        const { value } = evaluateNumber(String(effect.value), (at) => computed.values[at]);
        found.push(
          isFloor
            ? { ...base, floor: Math.trunc(value), to: 'damage' }
            : { ...base, reroll: Math.trunc(value), to: 'damage' },
        );
        continue;
      }
      if (effect.op !== 'add') continue;
      const to = bonusTargets.includes(effect.target)
        ? 'd20'
        : damageTargets.includes(effect.target)
          ? 'damage'
          : undefined;
      if (to === undefined) continue;
      const text =
        to === 'damage' ? withTableNumbers(String(effect.value), computed) : String(effect.value);
      if (hasDice(text)) {
        found.push({
          ...base,
          dice: text,
          to,
          ...(effect.damageType !== undefined && { damageType: effect.damageType }),
          ...(effect.spendsSlot !== undefined && { spendsSlot: effect.spendsSlot }),
          ...(effect.spendsPact !== undefined && { spendsPact: effect.spendsPact }),
          ...(effect.spendsHitDie !== undefined && { spendsHitDie: effect.spendsHitDie }),
          ...(effect.onHit !== undefined && { onHit: riderOf(effect.onHit, computed) }),
        });
        continue;
      }
      const { value } = evaluateNumber(text, (at) => computed.values[at]);
      found.push({ ...base, amount: value, to });
    }
  }
  return found;
}
