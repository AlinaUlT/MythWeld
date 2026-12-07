import type { DerivedStep, DeriveInput } from '@grimoire/engine';
import type { FifthEditionCharacter } from './character';
import { zeroStep } from './checks';
import type { FifthEditionEntity } from './entity-types';

// CONT-152: what a hit does besides its damage has numbers a person reads and a rule that reads
// them. Two kinds of path carry them, as the other targets for effects do (`defenses.*`):
// - `hit.dc.<name>`: the DC of a saving throw a feature's hit makes its target roll (Cunning
//   Strike's `8 + Dexterity modifier + proficiency bonus`). It is a number with a breakdown; a
//   situational effect's `onHit` names it, and the roll dialog shows it with the damage.
// - `damage.taken.halve`: 1 for a character with a reaction that halves one hit it takes (Uncanny
//   Dodge). The hit points pad offers the switch, and halving is the module's (`halvedDamage`).

/** The path of a saving throw's DC a hit makes: `hit.dc.<name>`. */
const HIT_DC = /^hit\.dc\.[a-z][A-Za-z0-9]*$/;

/** The number of a character with a reaction that halves one hit it takes: 1, else 0. */
export const HALVE_DAMAGE_PATH = 'damage.taken.halve';

/**
 * CONT-227: 1 for a character whose Dexterity saves against a half-damage effect take none on a
 * success and half on a failure (Evasion). The hit points pad offers the two outcomes.
 */
export const EVASION_PATH = 'damage.taken.evasion';

/** A zero for each `hit.dc.*` an effect of anything the character has names, and the halving. */
export function hitRiderSteps(
  input: Pick<DeriveInput<FifthEditionCharacter, FifthEditionEntity>, 'gathered'>,
): Record<string, DerivedStep> {
  const paths = input.gathered.entities.flatMap(({ entity }) =>
    (entity.effects ?? []).map(({ target }) => target).filter((target) => HIT_DC.test(target)),
  );
  return Object.fromEntries(
    [HALVE_DAMAGE_PATH, EVASION_PATH, ...new Set(paths)].map((path): [string, DerivedStep] => [
      path,
      zeroStep,
    ]),
  );
}

/** Damage halved by a reaction, rounded down (both SRDs' Uncanny Dodge). */
export function halvedDamage(amount: number): number {
  return Math.floor(amount / 2);
}
