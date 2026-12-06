import {
  type BreakdownStep,
  type DerivedStep,
  type DeriveInput,
  type EntityFinder,
  type GrantOf,
  ownGrants,
  type StatDefaults,
  type SystemModule,
} from '@grimoire/engine';
import { abilityBonusWarnings, leftOutSides } from './ability-bonus';
import { attackKeys, attackSteps } from './attacks';
import { attunementWarnings } from './attunement';
import { castingPickChoices, castingPickWarnings } from './casting-pick';
import type { FifthEditionCharacter } from './character';
import { checkSteps, skillKeys } from './checks';
import { characterLevel, classesOf, prerequisitesOf } from './classes';
import { acCalcParts, combatSteps } from './combat';
import {
  defenseSteps,
  defenseWarnings,
  immuneConditions,
  immuneConditionWarnings,
} from './defenses';
import type { FifthEditionEntity } from './entity-types';
import { baseWarnings, equipmentOf } from './equipment';
import { hitDiceSteps } from './hit-dice';
import { hitRiderSteps } from './hit-rider';
import { inspirationSteps } from './inspiration';
import { switchedItems } from './item-switches';
import { jumpSteps } from './jump';
import {
  isLanguageGrant,
  languageWarnings,
  leftOutLanguageSide,
  startingLanguageSideOf,
} from './languages';
import { originSideOf } from './origin';
import { isProficientWith } from './proficient-with';
import { rollModeSteps } from './rolls';
import { senseSteps } from './senses';
import { shortRestBonusSteps } from './short-rest-bonus';
import { sizeKeys } from './size';
import { aimedBonusSteps, spellDiceSteps } from './spell-dice';
import { switchedSpells } from './spell-switches';
import { spellUsesGrants } from './spell-uses';
import { spellcastingSteps } from './spellcasting';
import { itemGrantsOf, startingPendingChoices, startingWarnings } from './starting-equipment';
import { trainingSteps, untrainedEffects } from './training';
import { unconsciousNamed, unconsciousWarnings } from './unconscious';

// ENG-13: fifth edition's module (ADR 004 item 1), what the core asks of it: the character's
// level, the entities its `systemData` names, a stat's defaults, the grants a class taken after
// the first and a feat taken in place of a grant leave out, and the derived values. ENG-14 to
// ENG-16 add their steps to `derive`: ENG-14 the combat steps, ENG-15 the spellcasting steps,
// ENG-16 the attack steps. ENG-50 adds `cantrip.upgrades`.
// ENG-14: each equipped item is named, with its own paths. ENG-44: as `equipmentOf` counts it.
// ENG-48 adds the size to `keys`. ENG-49: a `spell` or `item` grant's own ids are looked up.
// ENG-35: the side of the ability score increases not taken gives none; ENG-68: both sides, with
// `neither`, and every such mix warns.
// ENG-34 adds each d20 test's roll mode to `derive` (`rolls.ts`; a weapon's in `attacks.ts`).
// ENG-54: a stat's highest score is the character's house rule `abilityMax`, 20 by default.
// ENG-21 adds the hit dice by size (`hit-dice.ts`).
// ENG-46 adds armor training's paths to `derive`, and suppresses a 2024 shield's AC without it.
// ENG-56: the side of the starting languages not taken gives none; a mix that gives none warns.
// ENG-57: a spell grant's own uses are a resource, given beside it (`spell-uses.ts`).
// ENG-62: at 0 hit points and alive, the Unconscious condition is named by its key; none warns.
// ENG-65: knocked out too (`knock-out.ts`). ENG-67: not when dead of exhaustion.
// ENG-64 adds the inspiration a long rest gives (`inspiration.ts`).
// SHEET-15 adds the defenses effects append (`defenses.ts`).
// SHEET-14: a class of a multiclass character asks its multiclass prerequisites too.
// SHEET-18: more attuned rows than the limit warn (`attunement.ts`). SHEET-63: so do two copies.
// SHEET-61: a condition the character is immune to is withheld, with a warning (`defenses.ts`).

/** A stat's defaults but its highest score (SPEC §5.3): the modifier, a save (ENG-13 §8). */
export const FIFTH_EDITION_STAT_DEFAULTS: Pick<StatDefaults, 'modFormula' | 'hasSave'> = {
  modFormula: 'floor((@score - 10) / 2)',
  hasSave: true,
};

/** A class's grant only the first class gives: a starting proficiency or item (ENG-13 §8). */
function isStarting(grant: GrantOf<FifthEditionEntity>): boolean {
  return (
    (grant.kind === 'proficiency' || grant.kind === 'item' || grant.kind === 'startingEquipment') &&
    (grant.atLevel ?? 1) <= 1
  );
}

/**
 * The grants an entity gives the character by two rules (ENG-13 §4): a class taken after the first
 * gives its multiclass grants in place of its starting ones; a grant a feat is taken in place of
 * gives nothing.
 */
export function ruledGrants(
  { systemData }: FifthEditionCharacter,
  entity: FifthEditionEntity,
): readonly GrantOf<FifthEditionEntity>[] {
  let grants = ownGrants(entity);
  if (entity.type === 'class' && systemData.classes.findIndex(({ id }) => id === entity.id) > 0) {
    grants = [
      ...grants.filter((grant) => !isStarting(grant)),
      ...(entity.multiclass?.grants ?? []),
    ];
  }
  const replaced = new Set(systemData.feats.flatMap(({ replaces }) => replaces ?? []));
  return grants.filter((grant) => !replaced.has(`${entity.id}#${grant.id}`));
}

/**
 * The grants of `ruledGrants`, but a species, lineage or background on a side of the ability
 * score increases not taken gives none of them (ENG-35), and one on the side of the starting
 * languages not taken gives none of those (ENG-56).
 */
function sidedGrants(
  character: FifthEditionCharacter,
  entity: FifthEditionEntity,
  find: EntityFinder<FifthEditionEntity>,
): readonly GrantOf<FifthEditionEntity>[] {
  const grants = ruledGrants(character, entity);
  const side = originSideOf(entity);
  if (side === undefined) return grants;
  const ruled = (each: FifthEditionEntity) => ruledGrants(character, each);
  const increases =
    grants.some((grant) => grant.kind === 'abilityScore') &&
    leftOutSides(character, find, ruled).includes(side);
  const languages =
    startingLanguageSideOf(character, entity) === side &&
    grants.some(isLanguageGrant) &&
    leftOutLanguageSide(character, find, ruled) === side;
  if (!increases && !languages) return grants;
  return grants.filter(
    (grant) =>
      !(increases && grant.kind === 'abilityScore') && !(languages && isLanguageGrant(grant)),
  );
}

/** Each class's level, `classes.<key>.level`, and its table's numbers at that level. */
function classSteps({
  character,
  gathered,
}: DeriveInput<FifthEditionCharacter, FifthEditionEntity>): Record<string, DerivedStep> {
  const steps: Record<string, DerivedStep> = {};
  for (const { entity, level, subclass } of classesOf(character, gathered)) {
    const path = `classes.${entity.key}`;
    steps[`${path}.level`] = () => ({
      value: level,
      steps: [{ kind: 'base', value: level, change: level }],
    });
    const row = entity.levels?.find((each) => each.level === level);
    for (const [column, value] of Object.entries(row?.table ?? {})) {
      if (typeof value !== 'number') continue;
      const step: BreakdownStep = {
        kind: 'entity',
        source: entity.id,
        label: entity.name,
        value,
        change: value,
      };
      steps[`${path}.table.${column}`] = () => ({ value, steps: [step] });
    }
    // CONT-71: the subclass's table, at the same class level.
    const subclassRow = subclass?.levels?.find((each) => each.level === level);
    for (const [column, value] of Object.entries(subclassRow?.table ?? {})) {
      if (typeof value !== 'number' || subclass === undefined) continue;
      const step: BreakdownStep = {
        kind: 'entity',
        source: subclass.id,
        label: subclass.name,
        value,
        change: value,
      };
      steps[`${path}.subclass.table.${column}`] = () => ({ value, steps: [step] });
    }
  }
  return steps;
}

/** Fifth edition's module: both editions' rules, as the core runs them. */
export const fifthEditionModule: SystemModule<FifthEditionCharacter, FifthEditionEntity> = {
  level: characterLevel,

  entities: (character, find, findKey, without) => {
    const data = character.systemData;
    return [
      ...[data.species, data.background].flatMap((entry) => (entry ? [{ id: entry.id }] : [])),
      ...data.classes.flatMap((entry) => [
        { id: entry.id, level: entry.level },
        ...(entry.subclass === undefined ? [] : [{ id: entry.subclass, level: entry.level }]),
      ]),
      ...data.feats.map((feat) => ({ id: feat.id })),
      // Only an equipped item's effects and grants apply (SPEC §5.3), so only those are named,
      // and of those only what the rules let count (ENG-44).
      ...equipmentOf(character, find).named,
      // CONT-123: a listed spell whose switch is on is had (ADR 021 item 1).
      ...switchedSpells(character, find),
      // CONT-179: a carried item whose switch is on (a drunk potion) is had.
      ...switchedItems(character, find),
      // The condition the 0 hit points, or a knock-out, give (ENG-62, ENG-65).
      ...unconsciousNamed(character, find, findKey, without),
    ];
  },

  // A stat without its own maximum stops at the table's highest score (SPEC §8.4).
  statDefaults: ({ systemData }) => ({
    ...FIFTH_EDITION_STAT_DEFAULTS,
    defaultMax: systemData.houseRules.abilityMax,
    maxRule: 'abilityMax',
  }),

  // CONT-88: a choice's count read from a class's table, at the level the grant is reached at.
  tableValue: (of, column, level, findKey) => {
    const found = findKey('class', of);
    const value =
      found?.type === 'class'
        ? found.levels?.find((row) => row.level === level)?.table?.[column]
        : undefined;
    return typeof value === 'number' ? value : undefined;
  },

  // A base-phase formula reads a class's level (SPEC §5.6).
  basePath: (character, path, gathered) =>
    classesOf(character, gathered).find(({ entity }) => path === `classes.${entity.key}.level`)
      ?.level,

  // The two rules of `ruledGrants` and the sides of `sidedGrants`; then the uses a spell grant
  // gives are a resource (ENG-57); then the items a starting equipment answer gives (CONT-71).
  grantsOf: (character, entity, find) =>
    itemGrantsOf(character, entity, spellUsesGrants(entity, sidedGrants(character, entity, find))),

  // A spell grant's spells and an item grant's items are known or carried, not had: gathering
  // looks them up, and warns for one no pack has.
  namedIds: (grant) => {
    if (grant.kind === 'spell') return grant.fixed ?? [];
    if (grant.kind === 'item') return (grant.fixed ?? []).map(({ id }) => id);
    return [];
  },

  derive: (input) => ({
    ...classSteps(input),
    ...checkSteps(input),
    ...combatSteps(input),
    ...senseSteps(),
    ...jumpSteps(),
    ...hitDiceSteps(input),
    ...spellcastingSteps(input),
    ...attackSteps(input),
    ...rollModeSteps(input),
    ...trainingSteps(input),
    ...spellDiceSteps(),
    ...aimedBonusSteps(input),
    ...inspirationSteps(),
    ...shortRestBonusSteps(),
    ...defenseSteps(input),
    ...hitRiderSteps(input),
  }),

  // Each skill's stat, which an effect may set; the character's size.
  keys: (input) => ({ ...skillKeys(input), ...sizeKeys(input), ...attackKeys(input) }),

  // Ability score increases given by both the species and the background; a mix that gives no
  // starting languages; a character at 0 hit points, or knocked out, with no Unconscious
  // condition to have; an effect on a list of defenses that gives it no key; more rows attuned
  // than the limit, or two copies of one item attuned; a condition left out because the character
  // is immune to it.
  ruleWarnings: (input) => [
    ...castingPickWarnings(input),
    ...startingWarnings(input),
    ...abilityBonusWarnings(input, (entity) => ruledGrants(input.character, entity)),
    ...languageWarnings(input),
    ...unconsciousWarnings(input),
    ...defenseWarnings(input),
    ...attunementWarnings(input),
    ...baseWarnings(input),
    ...immuneConditionWarnings(input),
  ],

  // CONT-64: a choice filter's `proficient`: a weapon the character is proficient with.
  proficientWith: isProficientWith,

  // CONT-63: the casting stat a spell grant leaves to a pick, until it is picked.
  pendingChoices: (input) => [...castingPickChoices(input), ...startingPendingChoices(input)],

  // The AC effects of a shield worn without training, when its edition takes its AC away.
  suppressedEffects: untrainedEffects,

  // The conditions the character is immune to have no effect.
  withheldEntities: immuneConditions,

  // CONT-71: a spell the character knows or has prepared counts for an `entity` prerequisite.
  hasIds: ({ systemData }) =>
    Object.values(systemData.spells).flatMap(({ known, prepared }) => [
      ...(known ?? []),
      ...(prepared ?? []),
    ]),

  // An entity's own prerequisites; a class of a character with two or more, its multiclass ones.
  prerequisitesOf,

  // The pinned base AC calculation, dropped with the entity whose effect it names.
  storedParts: acCalcParts,
};
