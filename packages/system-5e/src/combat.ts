import {
  activeEffects,
  appendedNumbers,
  type BreakdownStep,
  type Candidate,
  type DerivedStep,
  type DeriveInput,
  type EffectWarning,
  type RuleWarning,
  type StoredPart,
} from '@grimoire/engine';
import type { FifthEditionCharacter } from './character';
import type { FifthEditionEntity, ItemDef, LineageDef, SpeciesDef } from './entity-types';
import { type Equipment, type ExtraItem, equipmentOf, type WornItem } from './equipment';
import { CARRY_STAT } from './senses';
import { ARMOR_GROUPS, EQUIPMENT_AC_CALC, SPEED_KINDS } from './system';
import { shieldWithoutAC, UNTRAINED_RULES, untrainedOf } from './training';

// ENG-14: fifth edition's combat numbers (SPEC §6.1 step 5): the hit point maximum, armor class,
// initiative and speeds, one rule in both editions (ENG-14 §8). What an item, a feat or a
// condition adds is its effect on a target given here (`hp.max.*`, `ac.bonus`, `ac.formulas`,
// `init.bonus`, `speed.*`); a total adds its parts as `path` steps, as ENG-13's do. ENG-44: the
// armor and the shield worn are `equipmentOf`'s. ENG-45: armor whose Strength requirement is above
// its wearer's Strength takes 10 feet from every speed, through `speed.armorReduction`, which an
// effect may set to 0 (the SRD 5.1 dwarf, ENG-45 §8). ENG-47: the base AC calculation the person
// pins counts over the highest while it applies; one that does not apply warns. ENG-46: a shield
// worn without training whose edition takes its AC away adds no magic bonus; `ac.bonus` names the
// rule (its effects on `ac.*` are suppressed, `training.ts`). SHEET-21: `ac.base` gives every
// candidate that applies, worked out, so the screen can offer each one to pin. SHEET-22: a pin
// naming an effect's part is one of the module's `storedParts`, dropped with its entity.

/**
 * The stats the rules name: initiative and AC read Dexterity, hit points Constitution (ENG-14 §8);
 * an armor's Strength requirement, Strength (ENG-45 §8).
 */
export const RULE_STATS = {
  initiative: 'dex',
  armorClass: 'dex',
  hitPoints: 'con',
  armorStrength: 'str',
} as const;

/** AC without armor, before the Dexterity modifier (SRD 5.2.1; dnd5e `unarmored`). */
export const UNARMORED_AC = 10;

/** The list effects add AC candidates to (SPEC §5.4 `ac.formulas`). */
export const AC_FORMULAS = 'ac.formulas';

/** The feet armor takes from every speed when its wearer lacks its Strength (ENG-45 §8). */
export const ARMOR_SPEED_REDUCTION = 10;

/** CONT-200: the path that is 1 while the character can't be surprised, else 0. */
export const CANNOT_BE_SURPRISED_PATH = 'init.cannotBeSurprised';

/** The path of that reduction: 0 or `ARMOR_SPEED_REDUCTION`, then its effects. */
export const ARMOR_REDUCTION_PATH = 'speed.armorReduction';

/**
 * CONT-131: the variant's load (SRD 5.1 "Variant: Encumbrance"): more than 5 times Strength in
 * pounds takes 10 feet from every speed, more than 10 times takes 20. The house rule `variant`
 * turns it on; `simple` and `none` take nothing (the SRD's own rule drops a speed only while
 * pushing or dragging).
 */
export const LOAD_REDUCTION_PATH = 'speed.loadReduction';
/** Above 0 when a trait spares the speed from the load (Boots of Striding and Springing). */
export const LOAD_IGNORE_PATH = 'speed.loadReduction.ignore';
/** CONT-201: 1 while the variant's heavy load applies: more than 10 times Strength, not ignored. */
export const HEAVY_LOAD_PATH = 'load.heavy';
/** The stats whose d20 tests the heavy load gives disadvantage to (SRD 5.1 Variant: Encumbrance). */
export const HEAVY_LOAD_STATS: readonly string[] = ['str', 'dex', 'con'];
const ENCUMBERED = { weight: 5, reduction: 10 } as const;
const HEAVILY_ENCUMBERED = { weight: 10, reduction: 20 } as const;

/** A level's hit points as stored: a number rolled, the die's average, or its maximum. */
export type LevelHitPoints = FifthEditionCharacter['systemData']['classes'][number]['hp'][number];

/** A level's hit points before Constitution: `max` the die, `avg` half the die + 1 (dnd5e). */
export function hitPointsOf(die: number, entry: LevelHitPoints): number {
  if (entry === 'max') return die;
  if (entry === 'avg') return die / 2 + 1;
  return entry;
}

/** A path whose value is 0 until an effect changes it. */
const zero: DerivedStep = () => ({ value: 0, steps: [] });

/** A total of other paths, each a `path` step. */
function sumOf(paths: readonly string[]): DerivedStep {
  return (read) => {
    const steps = paths.map((path): BreakdownStep => {
      const value = read(path);
      return { kind: 'path', path, value, change: value };
    });
    return { value: steps.reduce((sum, step) => sum + step.change, 0), steps };
  };
}

/** A path that is 1 when `item` is worn, with a step naming it; else 0. */
function presence(item: ItemDef | undefined): DerivedStep {
  return () =>
    item === undefined
      ? { value: 0, steps: [] }
      : {
          value: 1,
          steps: [{ kind: 'entity', source: item.id, label: item.name, value: 1, change: 1 }],
        };
}

/** `presence` of the item worn, warning of each one of its category that counts for nothing. */
function wornOf(worn: WornItem | undefined, extra: readonly ExtraItem[]): DerivedStep {
  const ruleWarnings: RuleWarning[] = extra.map(({ item, worn: first }) => ({
    rule: 'oneAtATime',
    data: { item: item.id, worn: first.id },
    message: `"${item.id}" is equipped while "${first.id}" is worn; only one counts at a time, so "${item.id}" counts for nothing.`,
  }));
  const step = presence(worn?.item);
  return (...read) => ({ ...step(...read), ruleWarnings });
}

/**
 * The magic bonuses of the armor and the shield worn, each when its magic works (ENG-44 §8); the
 * shield's none when `shieldLost`, which a rule step of change 0 says.
 */
function magicBonus({ armor, shield }: Equipment, shieldLost: boolean): DerivedStep {
  const steps: BreakdownStep[] = [];
  for (const worn of shieldLost ? [armor] : [armor, shield]) {
    const bonus = worn?.magic === true ? worn.item.magic?.bonus : undefined;
    if (worn === undefined || bonus === undefined) continue;
    const { id: source, name: label } = worn.item;
    steps.push({ kind: 'entity', source, label, value: bonus, change: bonus });
  }
  if (shieldLost) steps.push({ kind: 'rule', rule: UNTRAINED_RULES.shield, value: 0, change: 0 });
  const value = steps.reduce((sum, step) => sum + step.change, 0);
  return () => ({ value, steps });
}

/**
 * ENG-19: the multiplier of the hit point maximum, 1 until an effect changes it (2014 exhaustion's
 * level 4 halves it). The maximum is rounded down after it, as a halved speed is (ENG-19 §8).
 */
export const HIT_POINTS_MUL_PATH = 'hp.max.mul';

/**
 * The hit point maximum: each class's levels, Constitution per level (at least 1), the bonus, ×
 * the multiplier rounded down. CONT-76: the hit points a spell raised it by count with the bonus.
 */
function hitPoints({
  character,
  gathered,
}: DeriveInput<FifthEditionCharacter, FifthEditionEntity>): DerivedStep {
  const had = new Map(gathered.entities.map(({ entity }) => [entity.id as string, entity]));
  return (read) => {
    const con = `abilities.${RULE_STATS.hitPoints}.mod`;
    const mod = read(con);
    const steps: BreakdownStep[] = [];
    const ruleWarnings: RuleWarning[] = [];
    let levels = 0;
    let raised = 0;
    for (const { id, hp } of character.systemData.classes) {
      const entity = had.get(id);
      if (entity?.type !== 'class') continue;
      const die = entity.hitDie;
      let sum = 0;
      for (const [at, entry] of hp.entries()) {
        let value = hitPointsOf(die, entry);
        if (value > die) {
          ruleWarnings.push({
            rule: 'hitPointsAboveDie',
            data: { class: id, level: at + 1, value, die },
            message: `"${id}" stores ${value} hit points at its level ${at + 1}, above its d${die}; ${die} is used.`,
          });
          value = die;
        }
        sum += value;
        raised += Math.max(1 - (value + mod), 0);
      }
      levels += hp.length;
      steps.push({
        kind: 'entity',
        source: entity.id,
        label: entity.name,
        value: sum,
        change: sum,
      });
    }
    steps.push({ kind: 'path', path: con, value: mod, change: mod * levels });
    if (raised > 0) {
      steps.push({ kind: 'rule', rule: 'hitPointsMinimum', value: 1, change: raised });
    }
    const bonus = read('hp.max.bonus');
    steps.push({ kind: 'path', path: 'hp.max.bonus', value: bonus, change: bonus });
    // CONT-76: what a spell added (Aid) is stored, not an effect; it ends at a long rest.
    const added = character.systemData.state.hp.raised ?? 0;
    if (added > 0) {
      steps.push({ kind: 'rule', rule: 'hitPointsRaised', value: added, change: added });
    }
    const sum = steps.reduce((total, step) => total + step.change, 0);
    const mul = read(HIT_POINTS_MUL_PATH);
    const value = Math.floor(sum * mul);
    steps.push({ kind: 'path', path: HIT_POINTS_MUL_PATH, value: mul, change: value - sum });
    return { value, steps, ruleWarnings };
  };
}

/**
 * The base AC: the candidate pinned in `acCalc` when it applies (ENG-47), else the highest of the
 * module's own (the worn armor's, else 10 + DEX) and each number an effect appends to
 * `ac.formulas`, the first of equal ones. Each candidate that applies is given, keyed
 * `EQUIPMENT_AC_CALC` or by its effect's part, the module's own first (SHEET-21).
 */
function armorClassBase(
  { character, gathered }: DeriveInput<FifthEditionCharacter, FifthEditionEntity>,
  armor: ItemDef | undefined,
): DerivedStep {
  const pinned = character.systemData.acCalc;
  return (read, readBy) => {
    const dexPath = `abilities.${RULE_STATS.armorClass}.mod`;
    const dex = read(dexPath);
    const worn = armor?.armor;
    let own: Candidate;
    if (armor !== undefined && worn !== undefined) {
      // `dexCap` 0 adds none, not even a negative one; `null` adds all (ENG-14 §8).
      const { baseAC, dexCap } = worn;
      const adds = dexCap === null ? dex : dexCap === 0 ? 0 : Math.min(dex, dexCap);
      const steps: BreakdownStep[] = [
        { kind: 'entity', source: armor.id, label: armor.name, value: baseAC, change: baseAC },
      ];
      if (dexCap !== 0) steps.push({ kind: 'path', path: dexPath, value: dex, change: adds });
      own = { key: EQUIPMENT_AC_CALC, value: baseAC + adds, steps };
    } else {
      own = {
        key: EQUIPMENT_AC_CALC,
        value: UNARMORED_AC + dex,
        steps: [
          { kind: 'rule', rule: 'unarmoredAC', value: UNARMORED_AC, change: UNARMORED_AC },
          { kind: 'path', path: dexPath, value: dex, change: dex },
        ],
      };
    }
    const effectWarnings: EffectWarning[] = [];
    const appended = appendedNumbers(
      activeEffects(gathered.entities, character.state.toggles),
      AC_FORMULAS,
      (active) => ({ read: readBy(active.part) }),
      (warning) => effectWarnings.push(warning),
    );
    const candidates: Candidate[] = [
      own,
      ...appended.map(
        ({ value, part, source, label }): Candidate => ({
          key: part,
          value,
          steps: [{ kind: 'effect', part, source, label, op: 'append', value, change: value }],
        }),
      ),
    ];
    const chosen = candidates.find(({ key }) => key === pinned);
    if (chosen !== undefined) {
      const steps: BreakdownStep[] = [
        { kind: 'rule', rule: 'acCalcChosen', value: 0, change: 0 },
        ...chosen.steps,
      ];
      return { value: chosen.value, steps, effectWarnings, candidates };
    }
    const best = candidates.reduce((high, each) => (each.value > high.value ? each : high));
    const ruleWarnings: RuleWarning[] =
      pinned === undefined
        ? []
        : [
            {
              rule: 'acCalcNotApplying',
              data: { calc: pinned },
              message: `The base AC calculation "${pinned}" is pinned but does not apply now; the highest one counts.`,
            },
          ];
    return { value: best.value, steps: best.steps, effectWarnings, ruleWarnings, candidates };
  };
}

/** SHEET-22: where the pinned base AC calculation is kept. */
export const AC_CALC_PATH = ['systemData', 'acCalc'];

/** The pinned base AC calculation, when it names an effect's part: the module's own does not. */
export function acCalcParts({ systemData }: FifthEditionCharacter): StoredPart[] {
  const { acCalc } = systemData;
  return acCalc === undefined || acCalc === EQUIPMENT_AC_CALC
    ? []
    : [{ path: AC_CALC_PATH, part: acCalc }];
}

/** The feet the armor worn takes from every speed: 10 when its Strength requirement is not met. */
function armorReduction(armor: ItemDef | undefined, variantLoad: boolean): DerivedStep {
  // CONT-131: "When you use this variant, ignore the Strength column of the Armor table" (SRD 5.1).
  const needs = variantLoad ? undefined : armor?.armor?.strRequirement;
  return (read) => {
    if (armor === undefined || needs === undefined) return { value: 0, steps: [] };
    const path = `abilities.${RULE_STATS.armorStrength}.score`;
    const score = read(path);
    // "Equal to or higher than the listed score" is enough (ENG-45 §8).
    if (score >= needs) return { value: 0, steps: [] };
    const value = ARMOR_SPEED_REDUCTION;
    return {
      value,
      steps: [
        { kind: 'entity', source: armor.id, label: armor.name, value: needs, change: 0 },
        { kind: 'path', path, value: score, change: 0 },
        { kind: 'rule', rule: 'armorStrength', value, change: value },
      ],
    };
  };
}

/** The pounds the character carries: each inventory row's weight times its quantity. */
function carriedWeight({
  character,
  find,
}: DeriveInput<FifthEditionCharacter, FifthEditionEntity>): number {
  let total = 0;
  for (const row of character.systemData.inventory) {
    const item = row.itemId === undefined ? undefined : find(row.itemId);
    const each = item?.type === 'item' ? item.weight : row.custom?.weight;
    total += (each ?? 0) * row.qty;
  }
  return total;
}

/** The feet the load takes from every speed under the variant rule; 0 under any other. */
function loadReduction(input: DeriveInput<FifthEditionCharacter, FifthEditionEntity>): DerivedStep {
  const variant = input.character.systemData.houseRules.encumbrance === 'variant';
  const weight = variant ? carriedWeight(input) : 0;
  return (read) => {
    if (!variant) return { value: 0, steps: [] };
    const score = read(`abilities.${CARRY_STAT}.score`);
    const tier =
      weight > HEAVILY_ENCUMBERED.weight * score
        ? HEAVILY_ENCUMBERED
        : weight > ENCUMBERED.weight * score
          ? ENCUMBERED
          : undefined;
    if (tier === undefined) return { value: 0, steps: [] };
    const spared = read(LOAD_IGNORE_PATH) > 0;
    const value = spared ? 0 : tier.reduction;
    return {
      value,
      steps: [
        { kind: 'path', path: `abilities.${CARRY_STAT}.score`, value: score, change: 0 },
        { kind: 'rule', rule: 'loadReduction', value: weight, change: value },
      ],
    };
  };
}

/** The species, and each lineage with speeds of its own, the character has. */
function speedSources({
  character,
  gathered,
}: DeriveInput<FifthEditionCharacter, FifthEditionEntity>): (SpeciesDef | LineageDef)[] {
  const id = character.systemData.species?.id;
  const lineages: LineageDef[] = [];
  let species: SpeciesDef | undefined;
  for (const { entity } of gathered.entities) {
    if (entity.type === 'lineage' && entity.speed !== undefined) lineages.push(entity);
    if (entity.type === 'species' && entity.id === id) species = entity;
  }
  return species === undefined ? lineages : [...lineages, species];
}

/** CONT-156: a feature that lets the character move without provoking sets this above 0. */
export const SHIFT_GRANT_PATH = 'speed.shift.grant';
/** CONT-156: the move without provoking opportunity attacks: half the walking speed, rounded down. */
export const SHIFT_PATH = 'speed.shift';

/** The move a feature allows without provoking: 0 until a feature grants it. */
const shiftOf: DerivedStep = (read) => {
  if (read(SHIFT_GRANT_PATH) <= 0) return { value: 0, steps: [] };
  const walk = read('speed.walk');
  const value = Math.floor(walk / 2);
  return {
    value,
    steps: [
      { kind: 'path', path: 'speed.walk', value: walk, change: walk },
      { kind: 'rule', rule: 'speedHalf', value: 0.5, change: value - walk },
    ],
  };
};

/**
 * A kind of speed: its source's (a lineage's own before the species'), − the armor's reduction, +
 * its bonus + every speed's, at least 0, × the multiplier rounded down. A speed the character
 * lacks is 0.
 */
function speedOf(
  kind: (typeof SPEED_KINDS)[number],
  sources: readonly (SpeciesDef | LineageDef)[],
): DerivedStep {
  const giver = sources.find(({ speed }) => speed?.[kind] !== undefined);
  const own = giver?.speed?.[kind] ?? 0;
  return (read) => {
    // CONT-103: a trait that makes a speed equal to the walking one gives that speed as it is.
    if (kind !== 'walk' && read(`speed.${kind}.match`) > 0) {
      const walk = read('speed.walk');
      return {
        value: walk,
        steps: [{ kind: 'path', path: 'speed.walk', value: walk, change: walk }],
      };
    }
    // A trait's own number (Dragon Wings: 60 feet) is a base like a species', the larger of the two.
    const grant = read(`speed.${kind}.grant`);
    // CONT-120: a trait that makes a speed at least a value (Boots of Striding and Springing: 30
    // feet "unless your speed is higher") is a floor on the base, so what the character adds to
    // the speed still counts on top of it.
    const floor = read(`speed.${kind}.min`);
    const base = Math.max(own, grant, floor);
    if (base <= 0) return { value: 0, steps: [] };
    const reduction = read(ARMOR_REDUCTION_PATH);
    const steps: BreakdownStep[] = [
      floor > Math.max(own, grant)
        ? { kind: 'path', path: `speed.${kind}.min`, value: floor, change: floor }
        : grant > own || giver === undefined
          ? { kind: 'path', path: `speed.${kind}.grant`, value: grant, change: grant }
          : { kind: 'entity', source: giver.id, label: giver.name, value: base, change: base },
      // `0 - x`, not `-x`: no reduction is a change of 0, never −0.
      { kind: 'path', path: ARMOR_REDUCTION_PATH, value: reduction, change: 0 - reduction },
    ];
    // CONT-131: the load of the variant rule; no step when the load takes nothing.
    const load = read(LOAD_REDUCTION_PATH);
    if (load > 0)
      steps.push({ kind: 'path', path: LOAD_REDUCTION_PATH, value: load, change: 0 - load });
    for (const path of [`speed.${kind}.bonus`, 'speed.all.bonus']) {
      const value = read(path);
      steps.push({ kind: 'path', path, value, change: value });
    }
    let sum = steps.reduce((total, step) => total + step.change, 0);
    if (sum < 0) {
      steps.push({ kind: 'rule', rule: 'speedFloor', value: 0, change: -sum });
      sum = 0;
    }
    const mul = read('speed.all.mul');
    const value = Math.max(0, Math.floor(sum * mul));
    steps.push({ kind: 'path', path: 'speed.all.mul', value: mul, change: value - sum });
    return { value, steps };
  };
}

/**
 * The combat steps of a character: `hp.max.bonus`, `hp.max.mul`, `hp.max`; `armor.worn`, `shield`, `ac.bonus`,
 * `ac.base`, `ac.total`; `init.bonus`, `init.cannotBeSurprised`, `init.total`; `speed.all.bonus`, `speed.all.mul`,
 * `speed.armorReduction`; each armor group's `armor.<group>`; then each kind's speed bonus and
 * speed.
 */
export function combatSteps(
  input: DeriveInput<FifthEditionCharacter, FifthEditionEntity>,
): Record<string, DerivedStep> {
  const equipment = equipmentOf(input.character, input.find);
  const armor = equipment.armor?.item;
  const steps: Record<string, DerivedStep> = {
    'hp.max.bonus': zero,
    [HIT_POINTS_MUL_PATH]: () => ({
      value: 1,
      steps: [{ kind: 'rule', rule: 'hitPointsMultiplier', value: 1, change: 1 }],
    }),
    'hp.max': hitPoints(input),
    'armor.worn': wornOf(equipment.armor, equipment.extra.armor),
    shield: wornOf(equipment.shield, equipment.extra.shield),
    'ac.bonus': magicBonus(equipment, shieldWithoutAC(untrainedOf(input)) !== undefined),
    'ac.base': armorClassBase(input, armor),
    'ac.total': sumOf(['ac.base', 'ac.bonus']),
    'init.bonus': zero,
    // CONT-200: 1 while an effect says the character can't be surprised (SRD 5.1, Ioun Stone of Awareness).
    [CANNOT_BE_SURPRISED_PATH]: zero,
    'init.total': sumOf([`checks.${RULE_STATS.initiative}.total`, 'init.bonus']),
    'speed.all.bonus': zero,
    'speed.all.mul': () => ({
      value: 1,
      steps: [{ kind: 'rule', rule: 'speedMultiplier', value: 1, change: 1 }],
    }),
    [ARMOR_REDUCTION_PATH]: armorReduction(
      armor,
      input.character.systemData.houseRules.encumbrance === 'variant',
    ),
    [LOAD_IGNORE_PATH]: zero,
    [LOAD_REDUCTION_PATH]: loadReduction(input),
    [HEAVY_LOAD_PATH]: (read) => ({
      value: read(LOAD_REDUCTION_PATH) >= HEAVILY_ENCUMBERED.reduction ? 1 : 0,
      steps: [
        {
          kind: 'path',
          path: LOAD_REDUCTION_PATH,
          value: read(LOAD_REDUCTION_PATH),
          change: read(LOAD_REDUCTION_PATH) >= HEAVILY_ENCUMBERED.reduction ? 1 : 0,
        },
      ],
    }),
  };
  for (const group of ARMOR_GROUPS) {
    steps[`armor.${group}`] = presence(armor?.armor?.group === group ? armor : undefined);
  }
  const sources = speedSources(input);
  for (const kind of SPEED_KINDS) {
    steps[`speed.${kind}.bonus`] = zero;
    steps[`speed.${kind}.grant`] = zero;
    steps[`speed.${kind}.match`] = zero;
    steps[`speed.${kind}.min`] = zero;
    steps[`speed.${kind}`] = speedOf(kind, sources);
  }
  steps[SHIFT_GRANT_PATH] = zero;
  steps[SHIFT_PATH] = shiftOf;
  return steps;
}
