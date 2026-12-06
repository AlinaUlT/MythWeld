import type {
  Effect,
  EntityId,
  EntityPartId,
  Grant,
  L10n,
  Prerequisite,
  UsesDef,
} from '@grimoire/schema';
import { ANY_RULESET, type ContentIndex, type IndexedEntity, shareRuleset } from './content-index';

// ENG-11: SPEC §6.1 steps 1 and 2. The entities a character has are the ones its module names and
// the conditions in its trackers, then, depth first, what their grants give. The core reads every
// system's entities through structural views, so a module's grant kind passes through with its
// own type (ENG-24 §11). Nothing throws: a missing id, an unmade choice, an item not offered or an
// entity of another edition is a warning or a pending choice (SPEC §8.2, ADR 005 item 3.3).

/** The core's condition type (ENG-03): the type whose keys give `@conditions.<key>.level`. */
export const CONDITION_TYPE = 'condition';

/** What names a root entity: the character itself (its module part or its trackers). */
const CHARACTER = 'character';

/** Where an entity was given: by the character, or by one grant of another entity. */
export type Origin = typeof CHARACTER | EntityPartId;

/**
 * One entity to visit: its id, the level its grants count, where it was given, its own paths, and
 * whether it is dormant.
 */
interface Step {
  id: string;
  level: number;
  from: Origin;
  paths?: OwnPaths;
  dormant?: boolean;
  /** CONT-210: the item is listed again in the same choice: a repeatable entity is taken again. */
  again?: boolean;
}

/** What a filter matches: every field it names (SPEC §5.5 `Choose`). */
export interface ChooseFilter {
  readonly type?: string;
  readonly tag?: string;
  readonly category?: string;
  /** CONT-64: only the entries the character is (`true`) or is not (`false`) proficient with. */
  readonly proficient?: boolean;
  /** CONT-90: only the entries the character has (`true`) or lacks (`false`) Expertise in. */
  readonly expertise?: boolean;
  /** CONT-85: only the entries with one of these keys. */
  readonly keys?: readonly string[];
  /** CONT-95: only the entries whose `classes` name this class (Cleric spells). */
  readonly classList?: string;
  /** CONT-95: only the entries of this `level` (0 is a cantrip). */
  readonly level?: number;
  /**
   * CONT-107: only the entries whose `classes` name a class that every item picked so far in the
   * grant of this id (of the same entity and the same take) names. Left out of the match while that
   * grant has no pick, so the options are not narrowed before the first one.
   */
  readonly classListFrom?: string;
  /**
   * CONT-107: only the entries whose `classes` name one of these; with `classListFrom`, the
   * classes it reads are bounded to these.
   */
  readonly classListAmong?: readonly string[];
  /**
   * CONT-166: with `classListFrom`, leaves out the class an earlier take of the same entity settled
   * on: the one class that all its picks there name within `classListAmong`. An earlier take whose
   * picks name several classes, or none, leaves nothing out.
   */
  readonly classListNew?: boolean;
  /**
   * CONT-111: in a proficiency choice, the category the picks of this filter are given as, where
   * it is not the grant's own (a tool picked in a choice whose grant is of skills).
   */
  readonly givesAs?: string;
}

/**
 * CONT-64: whether the character is proficient with an entry, by what its grants gave. The module
 * says what that means for its entities (a fifth-edition weapon, by its group or its own key).
 * CONT-90: with `expert` true, whether the proficiency is at the expert level (Expertise).
 */
export type ProficientWith<E extends GatherableEntity> = (
  entity: E,
  given: readonly ProficiencyGiven[],
  expert?: boolean,
) => boolean;

/** The number of picks a choice takes once gathering has read its count (0 while it is a column). */
export function countOf(choose: ChooseView): number {
  return typeof choose.count === 'number' ? choose.count : 0;
}

/** A choice: `count` items from a list, or from what a filter finds. Every kind's has this shape. */
export interface ChooseView {
  /** A number, or (CONT-88) a column of the table of the entity with that key, at the grant's level. */
  readonly count: number | { readonly of: string; readonly column: string };
  /** CONT-111: a list of filters offers what any one of them finds. */
  readonly from: readonly string[] | ChooseFilter | readonly ChooseFilter[];
}

/** What the core reads of any grant, a module's kinds included. */
export interface GrantView {
  readonly id: string;
  readonly kind: string;
  readonly atLevel?: number;
  /** CONT-154: the id of the grant of the same entity this one is taken instead of. */
  readonly insteadOf?: string;
  readonly choose?: ChooseView;
}

/** What the core reads of an entity to compute it. Any system's entity union is assignable. */
export interface GatherableEntity extends IndexedEntity {
  readonly tags?: readonly string[];
  readonly grants?: readonly GrantView[];
  readonly effects?: readonly Effect[];
  readonly prerequisites?: readonly Prerequisite[];
}

/** One grant of an entity, with the system's own type. */
export type GrantOf<E extends GatherableEntity> = NonNullable<E['grants']>[number];

/**
 * What the core reads of a character: its rules base, base stat scores, choices, conditions,
 * toggles, overrides and own entities.
 */
export interface CharacterCore<E extends GatherableEntity> {
  readonly ruleset: string;
  readonly allowMixedRulesets: boolean;
  readonly abilities: {
    readonly base: Readonly<Partial<Record<string, number>>>;
  };
  readonly choices: Readonly<Partial<Record<string, readonly string[]>>>;
  readonly state: {
    readonly conditions: readonly {
      readonly id: string;
      readonly level?: number;
    }[];
    readonly toggles: Readonly<Partial<Record<string, boolean>>>;
    /** CONT-206: the resources whose last-use die ended them, by key. */
    readonly depleted?: Readonly<Partial<Record<string, 'destroyed' | 'stripped'>>> | undefined;
    /** CONT-215: when a timed switch ends, by effect part, as an ISO time. */
    readonly toggleEnds?: Readonly<Partial<Record<string, string>>> | undefined;
  };
  /** Values changed by hand, one per path (SPEC §5.8): they win over every rule (ENG-17). */
  readonly overrides: readonly {
    readonly path: string;
    readonly value: number | boolean | string;
    readonly note?: string;
  }[];
  readonly localEntities: readonly E[];
}

/**
 * ENG-14: values only an entity's own effects read, before any computed path: what the module
 * knows of that entity on this character (SPEC §5.6's `@equipped`, `@attuned`).
 */
export type OwnPaths = Readonly<Record<string, number>>;

/**
 * An entity the module's part of a character names; `level` when its grants count their own,
 * `paths` when its effects read values of their own. `dormant` when the character has it only in
 * part (ENG-44: a fifth-edition item that needs attunement, not attuned): its grants give
 * nothing, and of its effects only those with a `when` of their own apply.
 */
export interface NamedEntity {
  readonly id: string;
  readonly level?: number;
  readonly paths?: OwnPaths;
  readonly dormant?: boolean;
}

/**
 * An entity the character has: every place that gave it, the level its grants count, its own
 * paths when the module named it with some, and `dormant` when it was named so (each the first
 * naming's, when named twice). `suppressed`, the ids of its effects a rule of the module switched
 * off once gathering was done (ENG-46), in the entity's order; none of them applies.
 */
export interface HadEntity<E extends GatherableEntity> {
  entity: E;
  level: number;
  from: readonly Origin[];
  paths?: OwnPaths;
  dormant?: true;
  suppressed?: readonly string[];
}

/** An entity by its id, as a character finds it; `undefined` when none has the id (ENG-44). */
export type EntityFinder<E> = (id: string) => E | undefined;

/** ENG-62: an entry by its type and key, as a character finds it; `undefined` when it can use none. */
export type KeyFinder<E> = (type: string, key: string) => E | undefined;

/** How a character finds an entity by its id: its own entities first, then its packs'. */
export function finderOf<E extends GatherableEntity>(
  character: CharacterCore<E>,
  index: ContentIndex<E>,
): EntityFinder<E> {
  const own = new Map(character.localEntities.map((entity) => [entity.id as string, entity]));
  return (id) => {
    const entity = own.get(id);
    if (entity !== undefined) return entity;
    const found = index.get(id);
    return found.ok ? found.entity : undefined;
  };
}

/**
 * ENG-62: how a character finds an entry by its type and key before gathering: among its packs'
 * entries, then its own, the first in its rules base, else, only when it mixes rulesets, the first.
 * `byKey`'s order, without the entry the character has, which gathering has not found yet.
 */
export function keyFinderOf<E extends GatherableEntity>(
  character: CharacterCore<E>,
  index: ContentIndex<E>,
): KeyFinder<E> {
  const { ruleset, allowMixedRulesets, localEntities } = character;
  return (type, key) => {
    const own = localEntities.filter((entity) => entity.type === type && entity.key === key);
    const entries = [...index.withKey(type, key), ...own];
    const inRulesBase = entries.find(
      (entity) => entity.ruleset === ANY_RULESET || entity.ruleset === ruleset,
    );
    return inRulesBase ?? (allowMixedRulesets ? entries[0] : undefined);
  };
}

/** SHEET-66: the keys of a type's entries, as the character finds them, each once. */
export type KeysOfType = (type: string) => readonly string[];

/**
 * SHEET-66: how a character lists the keys of a type: each key of its packs' entries in load
 * order, then of its own, once, kept only when `findKey` finds it (its rules base, else any when
 * it mixes rulesets).
 */
export function keysOfTypeOf<E extends GatherableEntity>(
  character: CharacterCore<E>,
  index: ContentIndex<E>,
  findKey: KeyFinder<E>,
): KeysOfType {
  return (type) => {
    const keys = new Set<string>();
    for (const entity of [...index.entities, ...character.localEntities]) {
      if (entity.type === type && entity.key !== undefined) keys.add(entity.key);
    }
    return [...keys].filter((key) => findKey(type, key) !== undefined);
  };
}

/** A grant that applies, with the items chosen for it (none when it is not a choice). */
export interface ReachedGrant<E extends GatherableEntity> {
  part: EntityPartId;
  source: EntityId;
  level: number;
  grant: GrantOf<E>;
  chosen: readonly string[];
  /**
   * CONT-66: which take of a repeatable entity this grant belongs to, from the second; the first
   * take, and any entity that is not repeatable, has none. A take's `part` ends `-take-<n>`.
   */
  take?: number;
}

/** One key a `proficiency` grant gives. `level` as the grant has it; its default is the system's. */
export interface ProficiencyGiven {
  category: string;
  key: string;
  level?: number;
  from: EntityPartId;
}

/**
 * A resource a `resource` grant gives. Its maximum is the value `resources.<key>.max`: the highest
 * of its key's grants' (ENG-29).
 */
export interface ResourceGiven {
  key: string;
  label: L10n;
  uses: UsesDef;
  from: EntityPartId;
}

/** A choice not made, or made with fewer items than it asks for, and what it may still take. */
export interface PendingChoice<E extends GatherableEntity> {
  part: EntityPartId;
  grant: GrantOf<E>;
  chosen: readonly string[];
  options: readonly string[];
  /** CONT-154: the part this choice is the alternative to; it is not counted as a choice of its own. */
  insteadOf?: EntityPartId;
}

/** A condition a formula reads as `@conditions.<key>.level`: the entry, and 0 when not had. */
export interface ConditionLevel {
  id: EntityId;
  level: number;
}

/**
 * SHEET-61: an entity gathering met and left out because the module's rule said so (a
 * fifth-edition condition the character is immune to), with every place that gave it. It is not
 * had: its effects and grants give nothing, and a condition's level reads 0.
 */
export interface WithheldEntity<E extends GatherableEntity> {
  entity: E;
  from: readonly Origin[];
}

/** Something gathering met. `code` and its data are for the screen; `message` is for logs. */
export type GatherWarning = { message: string } & (
  | { code: 'missing'; id: string; from: Origin }
  | {
      code: 'otherRuleset';
      entity: EntityId;
      ruleset: string;
      mixingAllowed: boolean;
    }
  | { code: 'notAnOption'; part: EntityPartId; item: string }
  | { code: 'tooManyChosen'; part: EntityPartId; count: number; chosen: number }
  | { code: 'fewOptions'; part: EntityPartId; needed: number; found: number }
  | { code: 'noColumn'; part: EntityPartId; of: string; column: string }
  | { code: 'conditionLevel'; entity: EntityId; level: number; max: number }
  | {
      code: 'repeatedKey';
      type: string;
      key: string;
      entity: EntityId;
      kept: EntityId;
    }
);

/** What a character has, what it still has to choose, and what gathering met. */
export interface Gathered<E extends GatherableEntity> {
  /** Each entity once: the module's, then the conditions', each followed by what it gives. */
  entities: readonly HadEntity<E>[];
  /** Every grant that applies, in the order of `entities`. */
  grants: readonly ReachedGrant<E>[];
  proficiencies: readonly ProficiencyGiven[];
  resources: readonly ResourceGiven[];
  pendingChoices: readonly PendingChoice<E>[];
  /** Type → key → the entry a formula path names (ADR 014 item 2). */
  byKey: Readonly<Record<string, Readonly<Record<string, E>>>>;
  /** Condition key → its entry and level. A condition without a key has no path. */
  conditions: Readonly<Record<string, ConditionLevel>>;
  /** The entities left out by `without`, in the order met; absent when none was met. */
  withheld?: readonly WithheldEntity<E>[];
  warnings: readonly GatherWarning[];
}

type CoreGrant<K extends Grant['kind']> = Extract<Grant, { kind: K }>;

/**
 * A grant of one of the core's kinds, read with that kind's fields. ENG-24 refuses a module kind
 * whose name is a core kind's, so the name decides the shape.
 */
export function isCoreKind<K extends Grant['kind']>(
  grant: GrantView,
  kind: K,
): grant is GrantView & CoreGrant<K> {
  return grant.kind === kind;
}

/** A stat distribution: an `abilityScore` grant whose numbers the person places. */
type Distribution = GrantView & Extract<CoreGrant<'abilityScore'>, { mode: 'distribute' }>;

/** The grant is a stat distribution. */
function isDistribution(grant: GrantView): grant is Distribution {
  return isCoreKind(grant, 'abilityScore') && grant.mode === 'distribute';
}

/**
 * The numbers a stat distribution's items take, the i-th item the i-th number: its first
 * pattern with as many numbers as items. `undefined` while no pattern has as many: the choice is
 * still pending.
 */
export function patternOf(
  grant: { readonly patterns: readonly (readonly number[])[] },
  chosen: readonly string[],
): readonly number[] | undefined {
  return grant.patterns.find((pattern) => pattern.length === chosen.length);
}

/** The filters a choice offers from: one, or (CONT-111) several whose finds are all offered. */
function filtersOf(from: ChooseView['from']): readonly ChooseFilter[] | undefined {
  if (!Array.isArray(from)) return [from as ChooseFilter];
  return from.length > 0 && typeof from[0] === 'object'
    ? (from as readonly ChooseFilter[])
    : undefined;
}

/**
 * The entry has every field the filter names. `category` is a module type's own field. `proficient`
 * is the module's to say (`proficientWith`); a system that gives none leaves it out of the match.
 */
function matches<E extends GatherableEntity>(
  entity: E,
  filter: ChooseFilter,
  proficient?: (entity: E, expert?: boolean) => boolean,
  inClasses?: ReadonlySet<string>,
): boolean {
  const category = (entity as { readonly category?: unknown }).category;
  const { classes, level } = entity as {
    readonly classes?: readonly string[];
    readonly level?: unknown;
  };
  return (
    (filter.type === undefined || entity.type === filter.type) &&
    (filter.tag === undefined || (entity.tags ?? []).includes(filter.tag)) &&
    (filter.category === undefined || category === filter.category) &&
    (filter.keys === undefined || (entity.key !== undefined && filter.keys.includes(entity.key))) &&
    (filter.classList === undefined || classes?.includes(filter.classList) === true) &&
    (filter.level === undefined || level === filter.level) &&
    (inClasses === undefined || (classes?.some((each) => inClasses.has(each)) ?? false)) &&
    (filter.proficient === undefined ||
      proficient === undefined ||
      proficient(entity) === filter.proficient) &&
    (filter.expertise === undefined ||
      proficient === undefined ||
      proficient(entity, true) === filter.expertise)
  );
}

/**
 * CONT-66: the most times one entity is taken, so entities that give each other cannot go on for
 * ever.
 */
export const MAX_TAKES = 50;

/** Whether the entity may be taken more than once: its `repeatable`, a feat's own field. */
function isRepeatable(entity: GatherableEntity): boolean {
  return (entity as { readonly repeatable?: unknown }).repeatable === true;
}

/**
 * CONT-107: the key of a resource a grant gives, for the take `take` of its entity: the key itself
 * for the first take, `<key>Take<n>` for a later one, so each take of a repeatable entity has uses
 * of its own.
 */
export function keyOfTake(key: string, take = 1): string {
  return take > 1 ? `${key}Take${take}` : key;
}

/** A grant's part: `<entityId>#<grantId>`, and for the take `n` after the first, `-take-<n>`. */
function partOf(entity: string, grant: string, take: number): EntityPartId {
  return `${entity}#${grant}${take > 1 ? `-take-${take}` : ''}` as EntityPartId;
}

/** A condition's highest level: its `maxLevel`, or 1 when it has no levels. */
export function maxLevelOf(entity: GatherableEntity): number {
  const max = (entity as { readonly maxLevel?: unknown }).maxLevel;
  return typeof max === 'number' ? max : 1;
}

/** An entity's own grants: what it gives when no rule of its system says otherwise. */
export function ownGrants<E extends GatherableEntity>(entity: E): readonly GrantOf<E>[] {
  return (entity.grants ?? []) as readonly GrantOf<E>[];
}

/** The ids a grant names besides what gathering walks: none, when its module says none. */
function namesNone(): readonly string[] {
  return [];
}

/**
 * Gathers what a character has (SPEC §6.1 steps 1–2). `level` is the character's level, which a
 * grant's `atLevel` is measured against; `named` are the entities its module part names, each
 * with its own level when its grants count one. `grantsOf` gives the grants an entity gives this
 * character, its own by default; `namedIds`, the ids a grant of a module's own kind names, which
 * are looked up and not gathered (none by default); `without`, the ids gathering leaves out where
 * it meets them (SHEET-61), each found as any id is, so a missing one still warns; `proficientWith`,
 * what a filter's `proficient` means for an entry (CONT-64; none by default: the flag is left out).
 * Pure: nothing passed in is changed.
 */
export function gather<E extends GatherableEntity>(
  character: CharacterCore<E>,
  index: ContentIndex<E>,
  level: number,
  named: readonly NamedEntity[],
  grantsOf: (entity: E) => readonly GrantOf<E>[] = ownGrants,
  namedIds: (grant: GrantOf<E>) => readonly string[] = namesNone,
  without: ReadonlySet<string> = new Set(),
  proficientWith?: ProficientWith<E>,
  tableValue?: (of: string, column: string, level: number) => number | undefined,
): Gathered<E> {
  const warnings: GatherWarning[] = [];
  const warnedMissing = new Map<Origin, Set<string>>();
  const ruleset = character.ruleset;
  const mixingAllowed = character.allowMixedRulesets;
  const inRulesBase = (entity: E) => entity.ruleset === ANY_RULESET || entity.ruleset === ruleset;
  const usable = (entity: E) => mixingAllowed || inRulesBase(entity);

  // The character's own entities join the index after its packs (item 3 of §3).
  const find = finderOf(character, index);
  const everyEntry = [...index.entities, ...character.localEntities];
  const ownSoFar: E[] = [];
  for (const entity of character.localEntities) {
    if (entity.key !== undefined) {
      const key = entity.key;
      const kept = [...index.withKey(entity.type, key), ...ownSoFar].find(
        (other) =>
          other.type === entity.type &&
          other.key === key &&
          shareRuleset(other.ruleset, entity.ruleset),
      );
      if (kept !== undefined) {
        warnings.push({
          code: 'repeatedKey',
          type: entity.type,
          key,
          entity: entity.id,
          kept: kept.id,
          message: `"${entity.id}" repeats the ${entity.type} key "${key}" of "${kept.id}" in one ruleset; "${kept.id}" is kept.`,
        });
      }
    }
    ownSoFar.push(entity);
  }

  // The walk: depth first, each entity once, with an explicit stack.
  const had = new Map<
    string,
    {
      entity: E;
      level: number;
      from: Origin[];
      paths?: OwnPaths;
      dormant?: true;
    }
  >();
  const withheld = new Map<string, { entity: E; from: Origin[] }>();
  const grants: ReachedGrant<E>[] = [];
  const proficiencies: ProficiencyGiven[] = [];
  const resources: ResourceGiven[] = [];
  const unmade: ReachedGrant<E>[] = [];
  // CONT-64: a filter's `proficient` reads what the grants gave, so what is checked against it
  // waits until the walk has gathered every proficiency.
  // CONT-157: a choice's own proficiencies are left out while its options are read, so a pick that
  // makes the character proficient does not drop out of the options that asked for "not proficient".
  let ignoring: EntityPartId | undefined;
  const proficient =
    proficientWith === undefined
      ? undefined
      : (entity: E, expert?: boolean) =>
          proficientWith(
            entity,
            ignoring === undefined
              ? proficiencies
              : proficiencies.filter((each) => each.from !== ignoring),
            expert,
          );
  function ignoringOwn<T>(part: EntityPartId, read: () => T): T {
    const before = ignoring;
    ignoring = part;
    try {
      return read();
    } finally {
      ignoring = before;
    }
  }
  const later: (() => void)[] = [];
  const roots: Step[] = [
    ...named.map(
      (entity): Step => ({
        id: entity.id,
        level: entity.level ?? level,
        from: CHARACTER,
        ...(entity.paths !== undefined && { paths: entity.paths }),
        ...(entity.dormant === true && { dormant: true }),
      }),
    ),
    ...character.state.conditions.map(
      (condition): Step => ({ id: condition.id, level, from: CHARACTER }),
    ),
  ];
  // CONT-66: how many times each repeatable entity has been taken, from the second.
  const taken = new Map<string, number>();
  const stack = roots.reverse();
  for (let step = stack.pop(); step !== undefined; step = stack.pop()) {
    const { id, from } = step;
    const known = had.get(id) ?? withheld.get(id);
    if (known !== undefined) {
      const another = step.again === true || !known.from.includes(from);
      if (another) known.from.push(from);
      // CONT-66: a repeatable entity given again from somewhere new is taken again: its grants
      // are reached once more, with parts of their own. Its effects and its entry stay single.
      const kept = had.get(id);
      const takes = (taken.get(id) ?? 1) + 1;
      if (
        another &&
        kept !== undefined &&
        isRepeatable(kept.entity) &&
        !from.startsWith(`${id}#`) &&
        takes <= MAX_TAKES
      ) {
        taken.set(id, takes);
        stack.push(...reach(kept.entity, step, takes).reverse());
      }
      continue;
    }
    const entity = find(id);
    if (entity === undefined) {
      warnMissing(id, from);
      continue;
    }
    if (without.has(id)) {
      withheld.set(id, { entity, from: [from] });
      continue;
    }
    had.set(id, {
      entity,
      level: step.level,
      from: [from],
      ...(step.paths !== undefined && { paths: step.paths }),
      ...(step.dormant === true && { dormant: true }),
    });
    if (!inRulesBase(entity)) {
      warnings.push({
        code: 'otherRuleset',
        entity: entity.id,
        ruleset: entity.ruleset,
        mixingAllowed,
        message: `"${entity.id}" is of the ruleset "${entity.ruleset}", not the character's "${ruleset}".`,
      });
    }

    stack.push(...reach(entity, step, 1).reverse());
  }

  /**
   * CONT-66: the grants of one take of an entity, each with the choices stored for its part, and
   * the entities they give, to be walked. The first take's part is `<entityId>#<grantId>`; a later
   * one's ends `-take-<n>`, so each take of a repeatable entity has choices of its own.
   */
  function reach(entity: E, step: Step, take: number): Step[] {
    // ENG-44: a dormant entity's grants are not reached.
    const given: Step[] = [];
    const all = step.dormant === true ? [] : grantsOf(entity);
    // CONT-154: of "this grant instead of that one", the alternative wins when it has a pick;
    // else the one it replaces wins when that has a pick; with neither, both are offered.
    const setAside = new Set<string>();
    for (const own of all) {
      if (own.insteadOf === undefined) continue;
      const hasPick = (id: string) =>
        (character.choices[partOf(entity.id, id, take)] ?? []).length > 0;
      if (hasPick(own.id)) setAside.add(own.insteadOf);
      else if (hasPick(own.insteadOf)) setAside.add(own.id);
    }
    for (const own of all) {
      if (own.atLevel !== undefined && own.atLevel > step.level) continue;
      if (setAside.has(own.id)) continue;
      const part = partOf(entity.id, own.id, take);
      const grant = counted(own, part, step.level);
      const chosen = chosenFor(grant, part, entity.id, take);
      const reached = {
        part,
        source: entity.id,
        level: step.level,
        grant,
        chosen,
        ...(take > 1 && { take }),
      };
      grants.push(reached);
      if (
        (grant.choose !== undefined && chosen.length < countOf(grant.choose)) ||
        (isDistribution(grant) && patternOf(grant, chosen) === undefined)
      ) {
        unmade.push(reached);
      }
      if (isCoreKind(grant, 'entity')) {
        const listed = new Set<string>();
        for (const each of [...(grant.fixed ?? []), ...chosen]) {
          given.push({
            id: each,
            level: step.level,
            from: part,
            ...(listed.has(each) && { again: true }),
          });
          listed.add(each);
        }
      } else if (isCoreKind(grant, 'proficiency')) {
        for (const key of [...(grant.fixed ?? []), ...chosen]) {
          const { level: profLevel } = grant;
          proficiencies.push({
            category: categoryOfPick(
              chosen.includes(key) ? filtersOf(grant.choose?.from ?? []) : undefined,
              grant.category,
              key,
            ),
            key,
            ...(profLevel !== undefined && { level: profLevel }),
            from: part,
          });
        }
      } else if (isCoreKind(grant, 'resource')) {
        resources.push({
          key: keyOfTake(grant.key, take),
          label: grant.label,
          uses: grant.uses,
          from: part,
        });
      } else {
        // The ids a module's own kind names are looked up only: they are not had (ENG-49).
        for (const each of namedIds(grant)) {
          if (find(each) === undefined) warnMissing(each, part);
        }
      }
    }
    return given;
  }

  /**
   * CONT-88: the grant with its choice's count read from the table column it names, at the level
   * the grant is reached at. A column the module does not give counts 0, with a warning.
   */
  function counted(grant: GrantOf<E>, part: EntityPartId, at: number): GrantOf<E> {
    const choose = grant.choose;
    if (choose === undefined || typeof choose.count === 'number') return grant;
    const { of, column } = choose.count;
    const value = tableValue?.(of, column, at);
    if (value === undefined) {
      warnings.push({
        code: 'noColumn',
        part,
        of,
        column,
        message: `"${part}" counts by the column "${column}" of "${of}", which has none.`,
      });
    }
    return { ...grant, choose: { ...choose, count: value ?? 0 } };
  }

  /**
   * The items stored for a grant that is a choice, as used: at most `count`, each warned when
   * not offered. An item of a choice of ids that is not found gives `missing`, and is dropped.
   */
  function chosenFor(grant: GrantView, part: EntityPartId, source: string, take: number): string[] {
    const stored = character.choices[part] ?? [];
    if (isDistribution(grant)) return distributed(grant, part, stored);
    const choose = grant.choose;
    if (choose === undefined) return [];
    tooMany(part, countOf(choose), stored.length);
    const takesKeys = isCoreKind(grant, 'proficiency');
    const filters = filtersOf(choose.from);
    const waits =
      (filters?.some((each) => each.proficient !== undefined || each.expertise !== undefined) ??
        false) &&
      proficient !== undefined;
    const keysFound =
      filters === undefined
        ? undefined
        : ignoringOwn(part, () => keysMatching(filters, source, take));
    const used: string[] = [];
    for (const item of stored.slice(0, countOf(choose))) {
      let offered: () => boolean;
      if (filters === undefined) {
        const list = choose.from as readonly string[];
        offered = () => list.includes(item);
        if (!takesKeys && find(item) === undefined) {
          warnMissing(item, part);
          continue;
        }
      } else if (takesKeys) {
        offered = () =>
          (waits ? ignoringOwn(part, () => keysMatching(filters, source, take)) : keysFound)?.has(
            item,
          ) ?? false;
      } else {
        const found = find(item);
        if (found === undefined) {
          warnMissing(item, part);
          continue;
        }
        offered = () => ignoringOwn(part, () => matchesAnyOf(found, filters, source, take));
      }
      const warnNotOffered = () => {
        if (offered()) return;
        warnings.push({
          code: 'notAnOption',
          part,
          item,
          message: `"${item}" is not among the options of "${part}"; it is used.`,
        });
      };
      if (waits) later.push(warnNotOffered);
      else warnNotOffered();
      used.push(item);
    }
    return used;
  }

  /**
   * ENG-49: warns that an id looked up was not found, with where it was given: once per id and
   * place, however many lookups of that place miss it.
   */
  function warnMissing(id: string, from: Origin): void {
    const ids = warnedMissing.get(from) ?? new Set<string>();
    warnedMissing.set(from, ids);
    if (ids.has(id)) return;
    ids.add(id);
    warnings.push({
      code: 'missing',
      id,
      from,
      message: `Missing: ${id} (given by ${from}).`,
    });
  }

  /** Warns when more items are stored than a choice takes; the first `count` are used. */
  function tooMany(part: EntityPartId, count: number, stored: number): void {
    if (stored <= count) return;
    warnings.push({
      code: 'tooManyChosen',
      part,
      count,
      chosen: stored,
      message: `"${part}" asks for ${count}; ${stored} are stored, and the first ${count} are used.`,
    });
  }

  /**
   * A stat distribution's stored items, as used: at most its longest pattern's count, each
   * one not in `from` warned and used.
   */
  function distributed(grant: Distribution, part: EntityPartId, stored: readonly string[]) {
    const longest = Math.max(...grant.patterns.map((pattern) => pattern.length));
    tooMany(part, longest, stored.length);
    const used = stored.slice(0, longest);
    for (const item of used) {
      if (!grant.from.includes(item)) {
        warnings.push({
          code: 'notAnOption',
          part,
          item,
          message: `"${item}" is not among the options of "${part}"; it is used.`,
        });
      }
    }
    return used;
  }

  /**
   * CONT-107: the classes a filter's entries may be on: those that every item picked in its
   * `classListFrom` grant names (of this entity and take), within its `classListAmong`; `undefined`
   * when the filter has neither, or no pick to read and no `classListAmong`.
   */
  function classesPicked(
    filter: ChooseFilter,
    source: string,
    take: number,
  ): ReadonlySet<string> | undefined {
    const among = filter.classListAmong === undefined ? undefined : new Set(filter.classListAmong);
    const from = filter.classListFrom;
    if (from === undefined) return among;
    const commonOf = (at: number): ReadonlySet<string> | undefined => {
      let common: ReadonlySet<string> | undefined = among;
      for (const item of character.choices[partOf(source, from, at)] ?? []) {
        const classes = (find(item) as { readonly classes?: readonly string[] } | undefined)
          ?.classes;
        if (classes === undefined) continue;
        const before = common;
        common = new Set(
          before === undefined ? classes : classes.filter((each) => before.has(each)),
        );
      }
      return common;
    };
    const common = commonOf(take);
    if (filter.classListNew !== true || common === undefined) return common;
    const settled = new Set<string>();
    for (let earlier = 1; earlier < take; earlier++) {
      const list = commonOf(earlier);
      if (list !== undefined && list.size === 1) for (const each of list) settled.add(each);
    }
    return settled.size === 0 ? common : new Set([...common].filter((each) => !settled.has(each)));
  }

  /** The keys of the entries a filter finds among those the character can use. */
  function keysMatching(
    filters: readonly ChooseFilter[],
    source: string,
    take: number,
  ): Set<string> {
    const keys = new Set<string>();
    for (const entity of everyEntry) {
      if (
        entity.key !== undefined &&
        usable(entity) &&
        matchesAnyOf(entity, filters, source, take)
      ) {
        keys.add(entity.key);
      }
    }
    return keys;
  }

  /** CONT-111: the entry is found by any one of the filters, each with the classes it reads. */
  function matchesAnyOf(
    entity: E,
    filters: readonly ChooseFilter[],
    source: string,
    take: number,
  ): boolean {
    return filters.some((filter) =>
      matches(entity, filter, proficient, classesPicked(filter, source, take)),
    );
  }

  /**
   * CONT-111: the category a picked key is given as: the `givesAs` of the first filter that names
   * its entry by type, key, tag and category (whatever the character is proficient with aside),
   * else the grant's own.
   */
  function categoryOfPick(
    filters: readonly ChooseFilter[] | undefined,
    own: string,
    key: string,
  ): string {
    for (const filter of filters ?? []) {
      if (filter.givesAs === undefined) continue;
      const { proficient: _p, expertise: _e, ...kept } = filter;
      for (const entity of everyEntry) {
        if (entity.key === key && usable(entity) && matches(entity, kept)) return filter.givesAs;
      }
    }
    return own;
  }

  for (const check of later) check();

  // The options of each pending choice, now that every entity the character has is known.
  const pendingChoices: PendingChoice<E>[] = unmade.map(({ part, grant, chosen, source, take }) => {
    const made = pendingOf(part, grant, chosen, source, take);
    const instead = (grant as GrantView).insteadOf;
    return instead === undefined
      ? made
      : { ...made, insteadOf: partOf(source, instead, take ?? 1) };
  });
  function isRepeatableId(id: string): boolean {
    const found = find(id);
    return found !== undefined && isRepeatable(found);
  }
  function pendingOf(
    part: EntityPartId,
    grant: GrantOf<E>,
    chosen: readonly string[],
    source: string,
    take: number | undefined,
  ): PendingChoice<E> {
    const choose = grant.choose;
    if (choose === undefined) {
      const from = isDistribution(grant) ? grant.from : [];
      return {
        part,
        grant,
        chosen,
        options: from.filter((item) => !chosen.includes(item)),
      };
    }
    const takesKeys = isCoreKind(grant, 'proficiency');
    const givesEntities = isCoreKind(grant, 'entity');
    // CONT-210: a repeatable entity stays on offer after it is picked or had.
    const repeats = (item: string) => givesEntities && isRepeatableId(item);
    const offered = (item: string) =>
      repeats(item) || (!chosen.includes(item) && !(givesEntities && had.has(item)));
    let options: string[];
    const filters = filtersOf(choose.from);
    if (filters === undefined) {
      options = (choose.from as readonly string[]).filter((item) => {
        if (takesKeys) return offered(item);
        if (find(item) === undefined) {
          warnMissing(item, part);
          return false;
        }
        return offered(item);
      });
    } else if (takesKeys) {
      options = ignoringOwn(part, () => [...keysMatching(filters, source, take ?? 1)]).filter(
        offered,
      );
    } else {
      options = ignoringOwn(part, () =>
        everyEntry.filter(
          (entity) => usable(entity) && matchesAnyOf(entity, filters, source, take ?? 1),
        ),
      )
        .filter((entity) => offered(entity.id))
        .map((entity) => entity.id);
    }
    const needed = countOf(choose) - chosen.length;
    if (options.length < needed) {
      warnings.push({
        code: 'fewOptions',
        part,
        needed,
        found: options.length,
        message: `"${part}" needs ${needed} more; ${options.length} can be offered.`,
      });
    }
    return { part, grant, chosen, options };
  }

  // The entry each type and key names: one the character has in its rules base, else one it
  // has, else the rules base's, else the first (ADR 014 item 2). Packs first, own entities after.
  const candidates = new Map<string, Map<string, E[]>>();
  for (const entity of everyEntry) {
    if (entity.key === undefined || !(usable(entity) || had.has(entity.id))) continue;
    const ofType = candidates.get(entity.type) ?? new Map<string, E[]>();
    candidates.set(entity.type, ofType);
    const same = ofType.get(entity.key) ?? [];
    ofType.set(entity.key, same);
    same.push(entity);
  }
  const byKey: Record<string, Record<string, E>> = {};
  for (const [type, ofType] of candidates) {
    const keyed: Record<string, E> = {};
    for (const [key, entries] of ofType) {
      const pick =
        entries.find((entity) => had.has(entity.id) && inRulesBase(entity)) ??
        entries.find((entity) => had.has(entity.id)) ??
        entries.find(inRulesBase) ??
        entries[0];
      if (pick !== undefined) keyed[key] = pick;
    }
    byKey[type] = keyed;
  }

  // Each condition key's level: 0 when not had; the stored level, else 1, up to its maximum.
  const stored = new Map(character.state.conditions.map((condition) => [condition.id, condition]));
  const conditions: Record<string, ConditionLevel> = {};
  for (const [key, entity] of Object.entries(byKey[CONDITION_TYPE] ?? {})) {
    let conditionLevel = 0;
    if (had.has(entity.id)) {
      const max = maxLevelOf(entity);
      conditionLevel = stored.get(entity.id)?.level ?? 1;
      if (conditionLevel > max) {
        warnings.push({
          code: 'conditionLevel',
          entity: entity.id,
          level: conditionLevel,
          max,
          message: `"${entity.id}" is stored at level ${conditionLevel}; its highest is ${max}, which is used.`,
        });
        conditionLevel = max;
      }
    }
    conditions[key] = { id: entity.id, level: conditionLevel };
  }

  return {
    entities: [...had.values()],
    grants,
    proficiencies,
    resources,
    pendingChoices,
    byKey,
    conditions,
    ...(withheld.size > 0 && { withheld: [...withheld.values()] }),
    warnings,
  };
}
