import type { ProficiencyGiven } from '@grimoire/engine';
import { WEAPON_PROFICIENCY } from './attacks';
import type { FifthEditionEntity } from './entity-types';

// CONT-64: what a choice filter's `proficient` means in fifth edition (SRD 5.2.1's weapon mastery
// of the paladin, ranger and rogue: weapons "with which you have proficiency"). A weapon is one the
// character is proficient with when a `weapon` proficiency names its group (`simple`, `martial`) or
// its own `key` or its `baseKey` (CONT-67), the ways ENG-16 reads (`attacks.<key>.prof`). Nothing else has a proficiency
// a filter can ask about yet, so any other entry is one the character is not proficient with.
// CONT-39: a magic item is never offered: a choice made of this filter picks a kind of weapon (a
// mastery), and a magic weapon is a weapon of a kind, not a kind. Its own attacks still read their
// proficiency by its `baseKey`, and a weapon of a homebrew pack with a `baseKey` is offered as before.
// CONT-90: with `expert`, a skill counts only at level 2 or more, the level Expertise gives.
// CONT-23: a skill is one the character is proficient with when a `skill` proficiency names its key
// (SRD 5.1 and SRD 5.2.1 Expertise: "choose two of your skill proficiencies").

/** The category of a skill proficiency grant. */
const SKILL_PROFICIENCY = 'skill';

/** Whether the character, by what its grants gave, is proficient with `entity`. */
export function isProficientWith(
  entity: FifthEditionEntity,
  given: readonly ProficiencyGiven[],
  expert = false,
): boolean {
  // CONT-111: a kind of tool is one the character is proficient with when a `tool` proficiency
  // names its key, and counts as an expert one from level 2 (SRD 5.1 Expertise: Thieves' Tools).
  const category =
    entity.type === 'skill' ? SKILL_PROFICIENCY : entity.type === 'toolKind' ? 'tool' : undefined;
  if (category !== undefined)
    return given.some(
      (each) =>
        each.category === category &&
        each.key === entity.key &&
        (each.level ?? 1) >= (expert ? 2 : 1),
    );
  if (expert) return false;
  if (entity.type !== 'item' || entity.weapon === undefined || entity.magic !== undefined) {
    return false;
  }
  const { group } = entity.weapon;
  // A weapon with a `baseKey` and no key of its own is still the kind of weapon it says.
  const keys = [entity.key, entity.weapon.baseKey].filter((each) => each !== undefined);
  return given.some(
    ({ category, key }) => category === WEAPON_PROFICIENCY && (key === group || keys.includes(key)),
  );
}
