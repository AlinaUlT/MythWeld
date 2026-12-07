import {
  type ActiveEffect,
  type BreakdownStep,
  type DerivedStep,
  type DeriveInput,
  diceOf,
  type FormulaWarning,
  type KeyPath,
  type KeyReader,
  multiplyDice,
  type ParsedRoll,
  type ParseResult,
  parseRoll,
  type RuleWarning,
  type ValueReader,
} from '@grimoire/engine';
import type { FifthEditionCharacter } from './character';
import {
  D20_BONUS_PATH,
  levelOf,
  proficiencySources,
  type Source,
  sumOf,
  type TotalPart,
  zeroStep,
} from './checks';
import type { FifthEditionEntity, ItemDef } from './entity-types';
import { equipmentOf, type WornItem } from './equipment';
import { loadSources, modeEffectsOf, modeOf, ROLL_TARGETS } from './rolls';
import { type HeavyWeaponRule, rulesOf } from './rulesets';
import { SIZE_PATH } from './size';
import { trainingSources, type Untrained, untrainedOf } from './training';

// ENG-16: fifth edition's weapon attacks (SPEC §6.1 step 5). Each equipped weapon is numbers under
// `attacks.<its key>`: whether the character is proficient, the attack bonus, the damage bonus
// added to the item's own dice, and in 2024 whether it uses the weapon's mastery property. What a
// feature or an item adds is its effect on the targets given here (SPEC §5.4): `attack.weapon.*`,
// `damage.weapon.*`, `crit.range`, `attack.count`. The rules are ENG-16 §8's; the fixed-damage one is its
// edition's (`rulesets/`).
// ENG-34: each attack's roll mode, `attacks.<key>.mode`, with the Heavy property's disadvantage by
// the edition's `heavyWeapon`; what a natural d20 face does, and a critical hit's damage dice.
// ENG-46: armor worn without training gives disadvantage by the attack's stat (`training.ts`).

/** The lowest d20 face a weapon attack scores a critical hit on, before any feature (§8). */
export const CRITICAL_FACE = 20;

/** The critical range's path (SPEC §5.4): Improved Critical's `min 19`. */
export const CRIT_RANGE_PATH = 'crit.range';

/**
 * How many attacks the Attack action makes (CONT-89): 1, and Extra Attack's `max` raises it. The
 * editions' features do not add up (a Fighter's second Extra Attack makes three attacks, not four),
 * so each feature says the whole number.
 */
export const ATTACKS_PER_ACTION_PATH = 'attack.count';

/** The attacks the Attack action makes before any feature. */
export const BASE_ATTACKS_PER_ACTION = 1;

/** The stat a weapon attack uses, by the weapon's kind: melee Strength, ranged Dexterity (§8). */
export const ATTACK_STATS = { melee: 'str', ranged: 'dex' } as const;

/** The weapon property that lets an attack use either stat of `ATTACK_STATS` (§8). */
export const FINESSE = 'finesse';

/** The weapon property that gives disadvantage by the edition's `heavyWeapon` (ENG-34 §8). */
export const HEAVY = 'heavy';

/** How many times a critical hit rolls an attack's damage dice (ENG-34 §8). */
export const CRITICAL_DICE = 2;

/** The proficiency category whose keys are weapons (`simple`, `martial`, a weapon's `key`). */
export const WEAPON_PROFICIENCY = 'weapon';

/** The proficiency category whose keys are the kinds of weapons whose mastery is used (2024). */
export const MASTERY_PROFICIENCY = 'mastery';

/**
 * CONT-67: the keys a proficiency or a mastery finds a weapon by: its own `key`, and the `baseKey`
 * of the kind of weapon it is ("Longsword, +1" is a `longsword`), each once.
 */
export function weaponKeys(
  key: string,
  weapon: { readonly baseKey?: string | undefined },
): string[] {
  return weapon.baseKey === undefined || weapon.baseKey === key ? [key] : [key, weapon.baseKey];
}

/** A weapon's kind: melee or ranged. */
export type WeaponKind = keyof typeof ATTACK_STATS;

/** The weapon kinds, each with its own bonus targets. */
const WEAPON_KINDS = Object.keys(ATTACK_STATS) as WeaponKind[];

/** What every attack with a weapon of `kind` adds (SPEC §5.4: Archery's `ranged`). */
export function attackBonusPath(kind: WeaponKind): string {
  return `attack.weapon.${kind}.bonus`;
}

/** What every damage roll with a weapon of `kind` adds (SPEC §5.4). */
export function damageBonusPath(kind: WeaponKind): string {
  return `damage.weapon.${kind}.bonus`;
}

/**
 * CONT-99: what every damage roll of a weapon attacking with `stat` adds, `damage.weapon.stat.<stat>.bonus`.
 * Rage's bonus is on `str`: a finesse weapon used with Dexterity does not get it.
 */
export function damageStatBonusPath(stat: string): string {
  return `damage.weapon.stat.${stat}.bonus`;
}

/**
 * CONT-94: what a hit with a weapon of `kind` adds in dice, `damage.weapon.<kind>.dice`. No sheet
 * number reads it: only a situational effect names it, and the roll dialog adds its dice to the
 * damage roll when the person switches it on (Divine Smite's 2d8, Sneak Attack's dice).
 */
export function damageDicePath(kind: WeaponKind): string {
  return `damage.weapon.${kind}.dice`;
}

/**
 * CONT-152: what a hit with a weapon that has `property` adds in dice, `damage.weapon.<property>.dice`
 * (Sneak Attack's melee dice are for a finesse weapon). The same kind of path as `damageDicePath`:
 * only a situational effect names it, and a weapon's damage offers it when the weapon has the property.
 */
export function damagePropertyDicePath(property: string): string {
  return `damage.weapon.${property}.dice`;
}

/**
 * CONT-150: the path a situational effect names to reroll low damage dice of one kind of weapon
 * (Great Weapon Fighting). Its value is the highest face that is rolled again: `2` rerolls a 1 or a
 * 2, once, and the new face stands. No sheet number reads it; only a situational `max` can sit on
 * it, and the roll dialog rerolls the weapon's own dice when the person switches it on.
 * CONT-165: with a `property`, `damage.weapon.<kind>.<property>.reroll`, a weapon offers it only when
 * it has the property (Great Weapon Fighting: two-handed or versatile).
 */
export function damageRerollPath(kind: WeaponKind, property?: string): string {
  return property === undefined
    ? `damage.weapon.${kind}.reroll`
    : `damage.weapon.${kind}.${property}.reroll`;
}

/**
 * CONT-164: the path a situational effect names to count low damage dice of one kind of weapon as a
 * higher face (SRD 5.2.1's Great Weapon Fighting). Its value is the lowest face a die counts as: `3`
 * counts a 1 or a 2 as a 3. No die is rolled again. The property works as it does in
 * `damageRerollPath`. No sheet number reads it; only a situational `max` can sit on it.
 */
export function damageFloorPath(kind: WeaponKind, property?: string): string {
  return property === undefined
    ? `damage.weapon.${kind}.floor`
    : `damage.weapon.${kind}.${property}.floor`;
}

/** CONT-164: whether `path` is a floor path, of one kind of weapon or of one kind with a property. */
export function isFloorPath(path: string): boolean {
  return WEAPON_KINDS.some(
    (kind) =>
      damageFloorPath(kind) === path ||
      (path.startsWith(`damage.weapon.${kind}.`) && path.endsWith('.floor')),
  );
}

/** CONT-150: whether `path` is a reroll path, of one kind of weapon or of one kind with a property. */
export function isRerollPath(path: string): boolean {
  return (
    WEAPON_KINDS.some((kind) => damageRerollPath(kind) === path) ||
    WEAPON_KINDS.some(
      (kind) => path.startsWith(`damage.weapon.${kind}.`) && path.endsWith('.reroll'),
    )
  );
}

/**
 * CONT-142: what the attack rolls of one kind of weapon add, by the weapon's `key` or `baseKey`
 * (`club`, `quarterstaff`): `attack.weapon.key.<key>.bonus`. A spell that lets a named weapon
 * attack with another stat writes the difference of the two stats' modifiers here.
 */
export function attackKeyBonusPath(key: string): string {
  return `attack.weapon.key.${key}.bonus`;
}

/** CONT-142: the same for the damage rolls of one kind of weapon, `damage.weapon.key.<key>.bonus`. */
export function damageKeyBonusPath(key: string): string {
  return `damage.weapon.key.${key}.bonus`;
}

/**
 * CONT-142: the damage die a named weapon rolls instead of its own: `damage.weapon.key.<key>.faces`
 * is the die's number of faces (8 for a d8), 0 for none; `.count` is how many dice, 0 for the
 * weapon's own count. Shillelagh's d8, d10, d12 and 2d6.
 */
export function damageKeyFacesPath(key: string): string {
  return `damage.weapon.key.${key}.faces`;
}

/** CONT-142: see `damageKeyFacesPath`. */
export function damageKeyCountPath(key: string): string {
  return `damage.weapon.key.${key}.count`;
}

/**
 * CONT-162: a named weapon attacking with another stat, `attack.weapon.key.<key>.stat.<stat>`: an
 * effect sets it to 1 and the weapon's hit, damage, roll mode and Rage's bonus read that stat in
 * place of the weapon's own (Shillelagh's spellcasting stat). With more than one set, the first
 * stat of the character's own order wins.
 */
export function attackKeyStatPath(key: string, stat: string): string {
  return `attack.weapon.key.${key}.stat.${stat}`;
}

/**
 * CONT-162: a named weapon made magical, `attack.weapon.key.<key>.magical`: an effect sets it to 1
 * (Shillelagh in SRD 5.1). A weapon with a magic bonus is magical without it.
 */
export function attackKeyMagicalPath(key: string): string {
  return `attack.weapon.key.${key}.magical`;
}

/** CONT-162: the key path of a weapon's damage type, `attacks.<key>.damageType` (Shillelagh's force). */
export function attackDamageTypePath(key: string): string {
  return `${attackPath(key)}.damageType`;
}

/**
 * CONT-162: the stat a named weapon attacks with when an effect swapped it, else `undefined`.
 * `stats` is the character's stats in order; `read` gives a number's value, 0 where there is none.
 */
export function swappedStat(
  keys: readonly string[],
  stats: readonly string[],
  read: (path: string) => number,
): string | undefined {
  return stats.find((stat) => keys.some((key) => read(attackKeyStatPath(key, stat)) > 0));
}

/**
 * CONT-142: the dice a weapon rolls for damage: its own formula, with its first dice term changed
 * to the die a named-weapon effect sets (`read` gives a number's value, 0 where there is none).
 */
export function weaponDamageDice(
  formula: string,
  key: string,
  weapon: { readonly baseKey?: string | undefined },
  read: (path: string) => number,
): string {
  const keys = weaponKeys(key, weapon);
  const faces = Math.max(0, ...keys.map((each) => read(damageKeyFacesPath(each))));
  if (faces <= 0) return formula;
  const count = Math.max(0, ...keys.map((each) => read(damageKeyCountPath(each))));
  return formula.replace(
    /(\d*)d\d+/,
    (_, own: string) => `${count > 0 ? count : own || 1}d${faces}`,
  );
}

/**
 * CONT-219: the pact weapon's bond (SRD 5.2.1's Pact of the Blade). The weapon bonded is the
 * character's own `pactWeapon` key; the numbers below are the paths effects write to, and they
 * apply to that weapon only.
 * - `attack.bond.allowed`: 1 for a character who can bond a weapon; the Attacks section offers the pick.
 * - `attack.bond.proficient`: 1 gives the bonded weapon proficiency.
 * - `attack.bond.stat.<stat>`: 1 lets the bonded weapon attack with that stat when it is higher.
 * - `attack.bond.count`: how many attacks the Attack action makes with the bonded weapon, 1 and
 *   what Thirsting Blade and Devouring Blade say (`max`); the editions' counts do not add up.
 * - `damage.bond.dice`: what a hit with the bonded weapon adds in dice, as a situational effect's
 *   target (Eldritch Smite's and Lifedrinker's dice).
 */
export const BOND_ALLOWED_PATH = 'attack.bond.allowed';
export const BOND_PROFICIENT_PATH = 'attack.bond.proficient';
export const BOND_COUNT_PATH = 'attack.bond.count';
export const BOND_DICE_PATH = 'damage.bond.dice';

/** CONT-219: the key path that holds the bonded weapon's key, when an equipped weapon has it. */
export const BOND_WEAPON_PATH = 'attack.bond.weapon';

/**
 * CONT-224: the key path of the bonded weapon's damage type. It starts as the weapon's own type;
 * an effect with a toggle may set it to another (SRD 5.2.1: Necrotic, Psychic or Radiant).
 */
export const BOND_DAMAGE_TYPE_PATH = 'attack.bond.damageType';

/** CONT-219: the path an effect sets to 1 to let the bonded weapon attack with `stat`. */
export function bondStatPath(stat: string): string {
  return `attack.bond.stat.${stat}`;
}

/**
 * CONT-219: the stat a bonded weapon attacks with in place of `own`: the first stat of `stats`
 * with a bond effect whose modifier is higher than `own`'s, else `own`. SRD 5.2.1 lets the person
 * use the bond's stat "instead of Strength or Dexterity", so the weapon takes the better one.
 */
export function bondedStat(
  own: string,
  stats: readonly string[],
  read: (path: string) => number,
): string {
  const better = stats.find(
    (stat) =>
      read(bondStatPath(stat)) > 0 && read(`abilities.${stat}.mod`) > read(`abilities.${own}.mod`),
  );
  return better ?? own;
}

/** The paths of a weapon's attack: `attacks.<key>`, then `.prof`, `.hit`, `.damage`, `.mastery`. */
export function attackPath(key: string): string {
  return `attacks.${key}`;
}

type Weapon = NonNullable<ItemDef['weapon']>;

/**
 * The stat a weapon attacks with: `swapped` (CONT-162) when an effect gave one, else its kind's, or
 * with finesse the higher, Strength when equal.
 */
export function statOf(weapon: Weapon, read: ValueReader, swapped?: string): string {
  if (swapped !== undefined) return swapped;
  const own = ATTACK_STATS[weapon.kind];
  if (!(weapon.properties ?? []).includes(FINESSE)) return own;
  const { melee, ranged } = ATTACK_STATS;
  return read(`abilities.${ranged}.mod`) > read(`abilities.${melee}.mod`) ? ranged : melee;
}

/** The weapon's magic bonus as a part of a total, when its magic works (ENG-44). */
function magicPart({ item, magic }: WornItem): TotalPart[] {
  const bonus = magic ? item.magic?.bonus : undefined;
  if (bonus === undefined) return [];
  return [
    { step: { kind: 'entity', source: item.id, label: item.name, value: bonus, change: bonus } },
  ];
}

/**
 * CONT-226: the ammunition a ranged weapon fires. Of the equipped ammunition whose magic works and
 * which the weapon takes, the one with the highest bonus; on a tie, the first in inventory order.
 * One piece of ammunition is fired per attack, so bonuses do not add up, and a person fires the
 * best they carry. A weapon that names its ammunition (SRD 5.2.1) takes the ammunition on that
 * base; one that only has the Ammunition property (SRD 5.1) takes any.
 */
export function firedAmmunition(
  weapon: Weapon,
  ammunition: readonly WornItem[],
): WornItem | undefined {
  if (!(weapon.properties ?? []).includes('ammunition')) return undefined;
  let fired: WornItem | undefined;
  for (const each of ammunition) {
    const bonus = each.magic ? each.item.magic?.bonus : undefined;
    if (bonus === undefined) continue;
    if (weapon.ammunition !== undefined && each.base?.id !== weapon.ammunition) continue;
    if (fired === undefined || bonus > (fired.item.magic?.bonus ?? 0)) fired = each;
  }
  return fired;
}

/** CONT-213: the bonus of the ammunition a weapon fires, as a part of a total. */
function ammunitionPart(weapon: Weapon, ammunition: readonly WornItem[]): TotalPart[] {
  const fired = firedAmmunition(weapon, ammunition);
  return fired === undefined ? [] : magicPart(fired);
}

/** Whether the item uses its mastery: 1 with the first source's step, else 0 with none. */
function masteryOf(sources: readonly Source[]): DerivedStep {
  const [first] = sources;
  if (first === undefined) return zeroStep;
  return () => ({ value: 1, steps: [{ ...first.step, value: 1, change: 1 }] });
}

/**
 * The Heavy property's disadvantage, when `weapon` has it: by `size`, the character's size is one
 * of the rule's; by `score` (CONT-209), the score of the stat the attack uses (a swapped one counts) is below the rule's. A size not
 * chosen gives none.
 */
function heavySources(
  weapon: Weapon,
  stat: string,
  rule: HeavyWeaponRule,
  read: ValueReader,
  readKey: KeyReader,
): BreakdownStep[] {
  if (!(weapon.properties ?? []).includes(HEAVY)) return [];
  const heavy: BreakdownStep = { kind: 'rule', rule: 'heavyWeapon', value: -1, change: 0 };
  if (rule.by === 'size') {
    const size = readKey(SIZE_PATH);
    return size !== undefined && rule.sizes.includes(size) ? [heavy] : [];
  }
  return read(`abilities.${stat}.score`) < rule.min ? [heavy] : [];
}

/** The paths of one weapon with a key: its proficiency, attack, roll mode, damage and mastery. */
function weaponSteps(
  input: DeriveInput<FifthEditionCharacter, FifthEditionEntity>,
  sources: (category: string, key: string) => Source[],
  effects: readonly ActiveEffect[],
  untrained: readonly Untrained[],
  worn: WornItem,
  ammunition: readonly WornItem[],
  key: string,
  weapon: Weapon,
  stats: readonly string[],
  bonded: boolean,
): Record<string, DerivedStep> {
  const path = attackPath(key);
  const magic = [...magicPart(worn), ...ammunitionPart(weapon, ammunition)];
  const keys = weaponKeys(key, weapon);
  const statFor = (read: ValueReader) => {
    const swapped = swappedStat(keys, stats, read);
    const own = statOf(weapon, read, swapped);
    return bonded && swapped === undefined ? bondedStat(own, stats, read) : own;
  };
  const proficiency = levelOf([
    ...sources(WEAPON_PROFICIENCY, weapon.group),
    ...weaponKeys(key, weapon).flatMap((each) => sources(WEAPON_PROFICIENCY, each)),
  ]);
  const steps: Record<string, DerivedStep> = {
    ...Object.fromEntries(
      keys.flatMap((each) =>
        [
          attackKeyBonusPath(each),
          damageKeyBonusPath(each),
          damageKeyFacesPath(each),
          damageKeyCountPath(each),
          attackKeyMagicalPath(each),
          ...stats.map((stat) => attackKeyStatPath(each, stat)),
        ].map((at) => [at, zeroStep]),
      ),
    ),
    [`${path}.prof`]: (read, ...rest) => {
      const own = proficiency(read, ...rest);
      if (!bonded || own.value > 0 || read(BOND_PROFICIENT_PATH) <= 0) return own;
      return {
        value: 1,
        steps: [{ kind: 'path', path: BOND_PROFICIENT_PATH, value: 1, change: 1 }],
      };
    },
    [`${path}.hit`]: (read, ...rest) =>
      sumOf([
        { path: `abilities.${statFor(read)}.mod` },
        { profLevel: `${path}.prof` },
        { path: attackBonusPath(weapon.kind) },
        ...keys.map((each) => ({ path: attackKeyBonusPath(each) })),
        ...magic,
        { path: D20_BONUS_PATH },
      ])(read, ...rest),
    [`${path}.mode`]: (read, readBy, readKey) =>
      modeOf(
        effects,
        ROLL_TARGETS.weaponAttack(weapon.kind, statFor(read)),
        [
          ...heavySources(
            weapon,
            statFor(read),
            rulesOf(input.character).heavyWeapon,
            read,
            readKey,
          ),
          ...trainingSources(untrained, statFor(read)),
          ...loadSources(read, statFor(read)),
        ],
        readBy,
      ),
  };

  const damage = weapon.damage;
  if (damage !== undefined) {
    // A formula that does not parse is taken as dice, and warned.
    const parsed = parseRoll(damage.formula);
    const fixed = parsed.ok && diceOf(parsed.formula).length === 0;
    const warnings: FormulaWarning[] = parsed.ok ? [] : [parsed.error];
    const modifier = rulesOf(input.character).fixedDamageModifier || !fixed;
    steps[`${path}.damage`] = (read, ...rest) => {
      const mod = `abilities.${statFor(read)}.mod`;
      const total = sumOf([
        modifier
          ? { path: mod }
          : { step: { kind: 'rule', rule: 'fixedDamage', value: read(mod), change: 0 } },
        { path: damageBonusPath(weapon.kind) },
        { path: damageStatBonusPath(statFor(read)) },
        ...keys.map((each) => ({ path: damageKeyBonusPath(each) })),
        ...magic,
      ])(read, ...rest);
      return warnings.length === 0 ? total : { ...total, warnings };
    };
  }

  if (weapon.mastery !== undefined) {
    steps[`${path}.mastery`] = masteryOf(
      weaponKeys(key, weapon).flatMap((each) => sources(MASTERY_PROFICIENCY, each)),
    );
  }
  return steps;
}

/**
 * The attack steps of a character: `crit.range`, `attack.count`; each weapon kind's `attack.weapon.<kind>.bonus`
 * and `damage.weapon.<kind>.bonus`; then each equipped weapon's `attacks.<key>.*`, in inventory
 * order. A weapon with no key, or a key an earlier one took, has no attack: its kind's attack
 * bonus warns of it.
 */
export function attackSteps(
  input: DeriveInput<FifthEditionCharacter, FifthEditionEntity>,
): Record<string, DerivedStep> {
  const critical: BreakdownStep = {
    kind: 'rule',
    rule: 'criticalHit',
    value: CRITICAL_FACE,
    change: CRITICAL_FACE,
  };
  const steps: Record<string, DerivedStep> = {
    [CRIT_RANGE_PATH]: () => ({ value: CRITICAL_FACE, steps: [critical] }),
    [ATTACKS_PER_ACTION_PATH]: () => ({
      value: BASE_ATTACKS_PER_ACTION,
      steps: [
        {
          kind: 'rule',
          rule: 'attacksPerAction',
          value: BASE_ATTACKS_PER_ACTION,
          change: BASE_ATTACKS_PER_ACTION,
        },
      ],
    }),
  };

  const sources = proficiencySources(input.gathered);
  const bondedKey = input.character.systemData.pactWeapon;
  for (const path of [BOND_ALLOWED_PATH, BOND_PROFICIENT_PATH]) steps[path] = zeroStep;
  steps[BOND_COUNT_PATH] = () => ({
    value: BASE_ATTACKS_PER_ACTION,
    steps: [{ kind: 'rule', rule: 'attacksPerAction', value: 1, change: 1 }],
  });
  for (const { key } of input.stats) steps[bondStatPath(key)] = zeroStep;
  const effects = modeEffectsOf(input);
  const untrained = untrainedOf(input);
  const warned = new Map<WeaponKind, RuleWarning[]>(WEAPON_KINDS.map((kind) => [kind, []]));
  const taken = new Map<string, ItemDef>();
  const equipment = equipmentOf(input.character, input.find);
  for (const worn of equipment.weapons) {
    const { item } = worn;
    const weapon = item.weapon;
    if (weapon === undefined) continue;
    const kept = item.key === undefined ? undefined : taken.get(item.key);
    if (item.key === undefined) {
      warned.get(weapon.kind)?.push({
        rule: 'weaponWithoutKey',
        data: { item: item.id },
        message: `"${item.id}" is an equipped weapon with no key, so it has no attack paths.`,
      });
    } else if (kept !== undefined) {
      warned.get(weapon.kind)?.push({
        rule: 'weaponKeyTaken',
        data: { item: item.id, kept: kept.id },
        message: `"${item.id}" has the key "${item.key}" of the equipped "${kept.id}"; only "${kept.id}" has an attack.`,
      });
    } else {
      taken.set(item.key, item);
      Object.assign(
        steps,
        weaponSteps(
          input,
          sources,
          effects,
          untrained,
          worn,
          equipment.ammunition,
          item.key,
          weapon,
          input.stats.map(({ key }) => key),
          item.key === bondedKey,
        ),
      );
    }
  }

  for (const kind of WEAPON_KINDS) {
    const ruleWarnings = warned.get(kind) ?? [];
    steps[attackBonusPath(kind)] =
      ruleWarnings.length === 0 ? zeroStep : () => ({ value: 0, steps: [], ruleWarnings });
    steps[damageBonusPath(kind)] = zeroStep;
  }
  for (const stat of new Set([
    ...Object.values(ATTACK_STATS),
    ...input.stats.map((each) => each.key),
  ])) {
    steps[damageStatBonusPath(stat)] = zeroStep;
  }
  return steps;
}

/** What an attack roll's natural d20 face gives: a critical hit, a miss, or its total decides. */
export type AttackOutcome = 'criticalHit' | 'automaticMiss' | 'byTotal';

/**
 * An attack roll's outcome by its natural d20 face (ENG-34 §8): a 1 misses whatever the total, a
 * 20 or a face at or above `range` is a critical hit, any other face is compared by its total.
 * `range` is a weapon attack's `crit.range`; a spell attack's is `CRITICAL_FACE`. A face that is
 * not a whole number from 1 to 20 is compared by its total.
 */
export function attackOutcome(natural: number, range: number = CRITICAL_FACE): AttackOutcome {
  if (!Number.isInteger(natural) || natural < 1 || natural > CRITICAL_FACE) return 'byTotal';
  if (natural === 1) return 'automaticMiss';
  return natural === CRITICAL_FACE || natural >= range ? 'criticalHit' : 'byTotal';
}

/**
 * A critical hit's damage formula: each dice term of `formula` rolled twice, numbers and paths as
 * they are (ENG-34 §8). Gives the core's error for a formula that does not parse or grows past its
 * limits; never throws.
 */
export function criticalDamage(formula: string): ParseResult<ParsedRoll> {
  return multiplyDice(formula, CRITICAL_DICE);
}

/**
 * CONT-162: each equipped weapon's damage type, `attacks.<key>.damageType`: its own `type`, with
 * every damage type the character has as the keys an effect may set it to (SRD 5.2.1's Shillelagh
 * sets `force`). A weapon with no damage or no key has none; the first weapon of a key has it.
 */
export function attackKeys(
  input: DeriveInput<FifthEditionCharacter, FifthEditionEntity>,
): Record<string, KeyPath> {
  const keys: Record<string, KeyPath> = {};
  const types = input.keysOf('damageType');
  const bonded = input.character.systemData.pactWeapon;
  for (const { item } of equipmentOf(input.character, input.find).weapons) {
    if (bonded !== undefined && item.key === bonded && !Object.hasOwn(keys, BOND_WEAPON_PATH)) {
      keys[BOND_WEAPON_PATH] = {
        key: bonded,
        steps: [{ kind: 'entity', source: item.id, label: item.name, key: bonded }],
        keys: [bonded],
      };
      const own = item.weapon?.damage;
      if (own !== undefined) {
        keys[BOND_DAMAGE_TYPE_PATH] = {
          key: own.type,
          steps: [{ kind: 'entity', source: item.id, label: item.name, key: own.type }],
          keys: [...new Set([...types, own.type])],
        };
      }
    }
    const damage = item.weapon?.damage;
    if (damage === undefined || item.key === undefined) continue;
    const path = attackDamageTypePath(item.key);
    if (Object.hasOwn(keys, path)) continue;
    keys[path] = {
      key: damage.type,
      steps: [{ kind: 'entity', source: item.id, label: item.name, key: damage.type }],
      keys: [...new Set([...types, damage.type])],
    };
  }
  return keys;
}
