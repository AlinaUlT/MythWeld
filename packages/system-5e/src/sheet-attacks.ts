import type { Computed, EntityFinder } from '@grimoire/engine';
import type { EntityId } from '@grimoire/schema';
import {
  attackKeyMagicalPath,
  attackPath,
  BOND_ALLOWED_PATH,
  BOND_DAMAGE_TYPE_PATH,
  BOND_WEAPON_PATH,
  firedAmmunition,
  type WeaponKind,
  weaponDamageDice,
  weaponKeys,
} from './attacks';
import type { FifthEditionCharacter } from './character';
import type { FifthEditionEntity } from './entity-types';
import { equipmentOf } from './equipment';

// SHEET-44: what the Combat tab's attacks name for a fifth-edition character (SPEC §7.2, board
// V3-Sheet, ENG-16): each equipped weapon that has an attack, in the order `compute()` has them:
// the path of its attack bonus (a number that rolls, SHEET-39), its own damage dice and type with
// the path of the bonus added to them, and, in 2024, its mastery property: named by the weapon,
// "used" when the character has that kind of weapon's mastery (`attacks.<key>.mastery` is 1).
// A weapon with no key, or one an earlier weapon's key took, has no attack (ENG-16 §8).

/** One attack of the Combat tab. */
export interface AttackShown {
  /** The weapon's entry. */
  item: EntityId;
  key: string;
  kind: WeaponKind;
  /** The path of the attack bonus: the number a tap rolls. */
  hit: string;
  /** The weapon's own dice and type, and the path of the bonus added to them. */
  damage?: { path: string; dice: string; type: string };
  /** CONT-162: whether the weapon is magical: it has a magic bonus, the ammunition it fires has one (CONT-226), or an effect made it so. */
  magical?: true;
  /** CONT-219: the weapon is the one the character is bonded with (SRD 5.2.1's Pact of the Blade). */
  bonded?: true;
  /** The weapon's mastery property (2024), and whether the character uses it. */
  mastery?: { key: string; uses: boolean };
}

/**
 * The attacks of the equipped weapons, each weapon once, by its key. CONT-121: a magic weapon on
 * the base its row names is read as `equipmentOf` reads it, with the base's numbers.
 */
export function fifthEditionAttacks(
  computed: Computed<FifthEditionEntity>,
  character: FifthEditionCharacter,
  find: EntityFinder<FifthEditionEntity>,
): AttackShown[] {
  const shown: AttackShown[] = [];
  const taken = new Set<string>();
  const equipment = equipmentOf(character, find);
  for (const { item: entity } of equipment.weapons) {
    if (entity.weapon === undefined || entity.key === undefined) continue;
    const { key } = entity;
    const path = attackPath(key);
    if (taken.has(key) || !Object.hasOwn(computed.values, `${path}.hit`)) continue;
    taken.add(key);
    const { weapon } = entity;
    const damagePath = `${path}.damage`;
    shown.push({
      item: entity.id,
      key,
      kind: weapon.kind,
      hit: `${path}.hit`,
      ...((entity.magic?.bonus !== undefined ||
        firedAmmunition(weapon, equipment.ammunition) !== undefined ||
        weaponKeys(key, weapon).some(
          (each) => Number(computed.values[attackKeyMagicalPath(each)] ?? 0) > 0,
        )) && { magical: true as const }),
      ...(computed.keys[BOND_WEAPON_PATH]?.key === key && { bonded: true as const }),
      ...(weapon.damage !== undefined &&
        Object.hasOwn(computed.values, damagePath) && {
          damage: {
            path: damagePath,
            dice: weaponDamageDice(
              weapon.damage.formula,
              key,
              weapon,
              (at) => computed.values[at] as number,
            ),
            type: damageTypeOf(computed, key, path, weapon.damage.type),
          },
        }),
      ...(weapon.mastery !== undefined && {
        mastery: { key: weapon.mastery, uses: computed.values[`${path}.mastery`] === 1 },
      }),
    });
  }
  return shown;
}

/** CONT-224: the bonded weapon's chosen type when it is not the weapon's own, else the weapon's path's. */
function damageTypeOf(
  computed: Computed<FifthEditionEntity>,
  key: string,
  path: string,
  own: string,
): string {
  const bonded =
    computed.keys[BOND_WEAPON_PATH]?.key === key
      ? computed.keys[BOND_DAMAGE_TYPE_PATH]?.key
      : undefined;
  if (bonded !== undefined && bonded !== own) return bonded;
  return computed.keys[`${path}.damageType`]?.key ?? own;
}

/** CONT-219: whether the character can bond a weapon: a feature set `attack.bond.allowed`. */
export function canBond(computed: Computed<FifthEditionEntity>): boolean {
  return Number(computed.values[BOND_ALLOWED_PATH] ?? 0) > 0;
}
