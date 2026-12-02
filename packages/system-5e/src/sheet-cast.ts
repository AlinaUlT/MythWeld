import type { Computed } from '@grimoire/engine';
import { castingPicksOf, pickedStatOf } from './casting-pick';
import type { FifthEditionCharacter } from './character';
import { classesOf } from './classes';
import type { FifthEditionEntity } from './entity-types';
import { grantCastingStat } from './spellcasting';

// SHEET-47: what the cast panel asks of a fifth-edition character beyond the cast itself
// (`castSpell`, ENG-20): the stat the spell is cast with, which a spell's `@mod` reads (ENG-53), so
// the panel shows the dice the cast will roll. CONT-74: a spell a `spell` grant names is cast with
// that grant's stat.

/**
 * The stat `spell` is cast with, the first of these that holds:
 *  1. the spellcasting stat of the class, or the subclass, whose list holds it;
 *  2. the stat of a reached `spell` grant that names it (in `fixed` or among the picks): the
 *     grant's `ability`, or the stat the person picked for the entity (CONT-63). A grant that
 *     offers stats with none picked yet names none, and the spell then has none, as it must not be
 *     cast with a class's stat the rule does not give it;
 *  3. the stat of the one class that casts.
 * None when the character has no such class, or more than one and nothing above names the spell
 * (its `@mod` then stays, which a roll reads as 0, and warns).
 */
export function spellCastingStat(
  character: FifthEditionCharacter,
  computed: Pick<Computed<FifthEditionEntity>, 'entities' | 'grants'>,
  spell: string,
): string | undefined {
  const casters = classesOf(character, computed).flatMap(({ entity, subclass }) => {
    const ability = (entity.spellcasting ?? subclass?.spellcasting)?.ability;
    return ability === undefined
      ? []
      : [{ owners: [entity.id as string, ...(subclass ? [subclass.id as string] : [])], ability }];
  });
  const lists: Readonly<
    Record<string, { known?: readonly string[]; prepared?: readonly string[] } | undefined>
  > = character.systemData.spells;
  const listed = (owner: string) => {
    const { known = [], prepared = [] } = lists[owner] ?? {};
    return known.includes(spell) || prepared.includes(spell);
  };
  const holder = casters.find(({ owners }) => owners.some(listed));
  if (holder !== undefined) return holder.ability;
  const picks = castingPicksOf(character.choices, computed.grants);
  for (const reached of computed.grants) {
    const { grant } = reached;
    if (grant.kind !== 'spell') continue;
    const named = [...(grant.fixed ?? []), ...reached.chosen] as readonly string[];
    if (!named.includes(spell)) continue;
    const stat = grantCastingStat(grant, pickedStatOf(picks, reached));
    if (stat !== undefined) return stat;
    // Its stat is still to be picked: it is not the class's.
    if (grant.abilityFrom !== undefined) return undefined;
  }
  return casters.length === 1 ? casters[0]?.ability : undefined;
}
