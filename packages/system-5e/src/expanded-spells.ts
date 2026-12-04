import type { ReachedGrant } from '@grimoire/engine';
import type { FifthEditionEntity } from './entity-types';

// CONT-71: the spells an entity adds to the list a person chooses from (SRD 5.1's Fiend patron:
// "Expanded Spell List"). An `expandedSpells` grant gives none of them: gathering names nothing, and
// no sheet shows them as known. The creation and level-up steps (phase 4) offer them with the class
// list, so they are read here, once.

/** One spell a character's entities add to a list: the entity that adds it, and from which level. */
export interface ExpandedSpell {
  readonly spell: string;
  readonly source: string;
  /** The class level that adds it: the grant's `atLevel`, 1 when it has none. */
  readonly level: number;
}

/** The spells the `reached` grants add, in the order met; a spell a second grant adds is listed once. */
export function expandedSpellsOf(
  reached: readonly ReachedGrant<FifthEditionEntity>[],
): ExpandedSpell[] {
  const seen = new Set<string>();
  const found: ExpandedSpell[] = [];
  for (const { grant, source } of reached) {
    if (grant.kind !== 'expandedSpells') continue;
    for (const spell of grant.fixed) {
      if (seen.has(spell)) continue;
      seen.add(spell);
      found.push({ spell, source, level: grant.atLevel ?? 1 });
    }
  }
  return found;
}
