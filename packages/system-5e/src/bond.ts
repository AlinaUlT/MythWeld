import { type ActionResult, changeTo, type LogStamp } from '@grimoire/engine';
import type { L10n } from '@grimoire/schema';
import { settled, type Unchanged } from './actions';
import type { FifthEditionCharacter } from './character';

// CONT-219: the pact weapon's bond (SRD 5.2.1's Pact of the Blade). The character holds the key of
// the one weapon it is bonded with (`systemData.pactWeapon`); a new bond replaces the old one, as
// the feature says ("Your bond with the weapon ends if you use this feature's Bonus Action
// again"). The numbers the bond changes are `attacks.ts`'s `attack.bond.*`.

/** The place of the bond in a character. */
export const PACT_WEAPON_PATH = ['systemData', 'pactWeapon'];

/** What a bond change is asked: the weapon's key, none to end the bond, and the name for the toast. */
export interface BondAsk {
  readonly key: string | undefined;
  readonly label?: L10n | undefined;
}

/**
 * The bond set to the weapon `ask.key`, or ended with none. Refused as `unchanged` when the
 * character is already bonded with it, or with nothing.
 */
export function setPactWeapon(
  character: FifthEditionCharacter,
  ask: BondAsk,
  stamp: LogStamp,
): ActionResult<FifthEditionCharacter, Unchanged> {
  return settled<never>(
    character,
    stamp,
    {
      action: ask.key === undefined ? 'endBond' : 'setBond',
      subject: ask.key ?? character.systemData.pactWeapon ?? 'pactWeapon',
      ...(ask.label !== undefined && { label: ask.label }),
      changes: [changeTo(character, PACT_WEAPON_PATH, ask.key)],
    },
    'The bond stays as it is.',
  );
}
