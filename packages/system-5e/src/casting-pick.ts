import type {
  DeriveInput,
  GrantOf,
  PendingChoice,
  ReachedGrant,
  RuleWarning,
} from '@grimoire/engine';
import type { EntityPartId } from '@grimoire/schema';
import type { FifthEditionCharacter } from './character';
import type { FifthEditionEntity } from './entity-types';

// CONT-63: the stat a person picks for the spells an entity gives (SRD 5.2.1's elven lineage,
// gnomish lineage and Magic Initiate: "Intelligence, Wisdom, or Charisma is your spellcasting
// ability for the spells you cast with this trait"). The pick is a second choice of the entity,
// beside the grants' own picks (ENG-32 §4): one for all the entity's `spell` grants that name an
// `abilityFrom`, because the rule says "the spells you cast with this trait", not "with this grant".
// It is stored in `choices` under the part of the first such grant plus `-ability`; a feat taken
// again (CONT-66) has a pick for each take, as its grants' parts differ.

type Entity = FifthEditionEntity;
type Reached = ReachedGrant<Entity>;
type SpellGrant = Extract<GrantOf<Entity>, { kind: 'spell' }>;

/** The end of a pick's part: the first asking grant's part, then this. */
export const CASTING_PICK_SUFFIX = '-ability';

/** One pick of a casting stat: where it is stored, who asks, what it offers and what is stored. */
export interface CastingPick {
  /** The `choices` key: `<entityId>#<grantId>-ability`. */
  readonly part: EntityPartId;
  /** The entity whose spell grants share the pick. */
  readonly source: string;
  /** Which take of the entity it is (CONT-66): each take of a repeatable feat picks its own. */
  readonly take: number;
  /** The first of those grants that has an `abilityFrom`. */
  readonly grant: SpellGrant;
  readonly options: readonly string[];
  readonly stored: readonly string[];
}

/** What one pick belongs to: an entity, and its take. */
const takeOf = ({ source, take = 1 }: Pick<Reached, 'source' | 'take'>) => `${source}|${take}`;

/** A `spell` grant that leaves its stat to a pick. */
function asksForStat(grant: GrantOf<Entity>): grant is SpellGrant & { abilityFrom: string[] } {
  return grant.kind === 'spell' && grant.abilityFrom !== undefined;
}

/** The picks the reached grants ask for, one for each entity, in the order the entities came. */
export function castingPicksOf(
  choices: FifthEditionCharacter['choices'],
  grants: readonly Reached[],
): CastingPick[] {
  const picks = new Map<string, CastingPick>();
  for (const reached of grants) {
    const { part, source, grant, take = 1 } = reached;
    if (!asksForStat(grant) || picks.has(takeOf(reached))) continue;
    const own = `${part}${CASTING_PICK_SUFFIX}` as EntityPartId;
    picks.set(takeOf(reached), {
      part: own,
      source,
      take,
      grant,
      options: grant.abilityFrom,
      stored: choices[own] ?? [],
    });
  }
  return [...picks.values()];
}

/** The stat a person picked for the spells a reached grant gives; none while nothing is picked. */
export function pickedStatOf(picks: readonly CastingPick[], reached: Reached): string | undefined {
  if (!asksForStat(reached.grant)) return undefined;
  return picks.find((pick) => pick.source === reached.source && pick.take === (reached.take ?? 1))
    ?.stored[0];
}

/** The picks not yet made, as pending choices: the grant is the asking one, with nothing else. */
export function castingPickChoices({
  character,
  gathered,
}: DeriveInput<FifthEditionCharacter, Entity>): PendingChoice<Entity>[] {
  return castingPicksOf(character.choices, gathered.grants)
    .filter((pick) => pick.stored.length === 0)
    .map(
      (pick): PendingChoice<Entity> => ({
        part: pick.part,
        grant: { id: pick.grant.id, kind: 'spell', abilityFrom: [...pick.options] },
        chosen: [],
        options: pick.options,
      }),
    );
}

/**
 * Warnings about a stored pick: more than one (the first is used), or one the grant does not offer
 * (it is used, as gathering uses an item not offered).
 */
export function castingPickWarnings({
  character,
  gathered,
}: DeriveInput<FifthEditionCharacter, Entity>): RuleWarning[] {
  return castingPicksOf(character.choices, gathered.grants).flatMap((pick): RuleWarning[] => {
    const [first] = pick.stored;
    if (first === undefined) return [];
    const warnings: RuleWarning[] = [];
    if (pick.stored.length > 1) {
      warnings.push({
        rule: 'castingStatTooMany',
        data: { part: pick.part, chosen: pick.stored.length },
        message: `"${pick.part}" takes one stat; ${pick.stored.length} are stored, and the first is used.`,
      });
    }
    if (!pick.options.includes(first)) {
      warnings.push({
        rule: 'castingStatNotOffered',
        data: { part: pick.part, item: first },
        message: `"${first}" is not among the stats "${pick.part}" offers; it is used.`,
      });
    }
    return warnings;
  });
}
