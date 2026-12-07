import type { Computed } from '@grimoire/engine';
import type { L10n } from '@grimoire/schema';
import type { FifthEditionCharacter } from './character';
import { defensePath } from './defenses';
import type { FifthEditionEntity } from './entity-types';
import { EVASION_PATH, HALVE_DAMAGE_PATH } from './hit-rider';
import { rulesOf } from './rulesets';

// SHEET-40: what the number pad asks of a fifth-edition character (SPEC §7.2, ADR 010 item 6,
// ADR 013 item 1). It names two things the pad cannot read from the actions' own results: whether
// a knock-out is on offer for the damage typed (the edition has it, and the damage would drop the
// character to 0; ENG-65), and the Constitution save that keeps concentration (ENG-20: damage gives
// the DC, the screen rolls the save).

/** The computed path of the Constitution saving throw the concentration save is. */
export const CONCENTRATION_SAVE_PATH = 'abilities.con.save';

/**
 * CONT-221: the `roll.*` target a situational effect names to apply to the concentration save only
 * (Eldritch Mind's Advantage), not to every Constitution save. The pad adds it to the save's own
 * targets when it rolls the save; no sheet number reads it.
 */
export const CONCENTRATION_ROLL_TARGET = 'roll.save.concentration';

/** The concentration save's path, or none when the character has no Constitution save. */
export function concentrationSavePath(
  computed: Pick<Computed<FifthEditionEntity>, 'values'>,
): string | undefined {
  return Object.hasOwn(computed.values, CONCENTRATION_SAVE_PATH)
    ? CONCENTRATION_SAVE_PATH
    : undefined;
}

/**
 * Whether the pad offers to knock the character out instead of dropping it to 0: the edition knocks
 * out to 1 hit point (`knockOutToOneHp`), the character is above 0, and `amount` damage past its
 * temporary hit points would drop it to 0 (the rule `applyDamage` refuses a knock-out without).
 */
export function knockOutOffered(
  character: Pick<FifthEditionCharacter, 'ruleset' | 'systemData'>,
  amount: number,
): boolean {
  if (!rulesOf(character).knockOutToOneHp) return false;
  const { current, temp } = character.systemData.state.hp;
  return current > 0 && amount - Math.min(temp, amount) >= current;
}

/**
 * CONT-152: the reaction that halves one hit the character takes (Uncanny Dodge), when it has one:
 * `damage.taken.halve` is above 0 and its breakdown names the effect, whose label the pad shows.
 */
export function halveOffered(
  computed: Pick<Computed<FifthEditionEntity>, 'values' | 'breakdown'>,
): { label: L10n } | undefined {
  return offeredAt(computed, HALVE_DAMAGE_PATH);
}

/**
 * CONT-227: the feature that makes a half-damage save cost nothing on a success (Evasion), when the
 * character has one: `damage.taken.evasion` is above 0 and its breakdown names the effect.
 */
export function evasionOffered(
  computed: Pick<Computed<FifthEditionEntity>, 'values' | 'breakdown'>,
): { label: L10n } | undefined {
  return offeredAt(computed, EVASION_PATH);
}

function offeredAt(
  computed: Pick<Computed<FifthEditionEntity>, 'values' | 'breakdown'>,
  path: string,
): { label: L10n } | undefined {
  const value = computed.values[path];
  if (typeof value !== 'number' || value <= 0) return undefined;
  for (const step of computed.breakdown[path] ?? []) {
    if (step.kind === 'effect') return { label: step.label };
  }
  return undefined;
}

/**
 * CONT-212: the kinds of attack the character resists the damage of (`defenses.resistFrom.<kind>`
 * above 0), each with the label of the effect that gives it, for the pad to offer.
 */
export function attackKindsOffered(
  computed: Pick<Computed<FifthEditionEntity>, 'values' | 'breakdown'>,
): { key: string; label: L10n }[] {
  const prefix = `${defensePath('resistFrom', '')}`;
  return Object.entries(computed.values).flatMap(([path, value]) => {
    if (!path.startsWith(prefix) || typeof value !== 'number' || value <= 0) return [];
    const step = (computed.breakdown[path] ?? []).find((each) => each.kind === 'effect');
    return step?.kind === 'effect' ? [{ key: path.slice(prefix.length), label: step.label }] : [];
  });
}
