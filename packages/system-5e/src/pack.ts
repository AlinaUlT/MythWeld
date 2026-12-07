import { type Migration, packJsonSchemaOf, packOpenerOf, packSchemaOf } from '@grimoire/schema';
import type { z } from 'zod';
import { fifthEditionEntitySchema } from './entity-types';
import { keyedSpellUses } from './stored';
import { FIFTH_EDITION_SCHEMA_VERSION, FIFTH_EDITION_SYSTEM, fifthEdition } from './system';

// A fifth-edition pack (ENG-05) carries the module's version, the number its characters carry
// (ENG-39). Its steps are its own: a version that changes only a character's `systemData` has a
// pack step that returns the pack as it is. ENG-57's version changes an entity, in both.
// ENG-38: its JSON Schema is the file the app publishes (`apps/web/public/schema/5e/`). The module
// returns it; the app's test writes it.

/** The steps to `FIFTH_EDITION_SCHEMA_VERSION` for a pack: step N takes N + 1 to N + 2. */
export const FIFTH_EDITION_PACK_MIGRATIONS: readonly Migration[] = [
  // 1 → 2: ENG-47 changed a character's `systemData` only.
  (file) => ({ ...file }),
  // 2 → 3: ENG-58 changed a character's `systemData` only.
  (file) => ({ ...file }),
  // 3 → 4: ENG-56 changed a character's `systemData` only.
  (file) => ({ ...file }),
  // 4 → 5: ENG-57: a `spell` grant with `uses` needs `key`; the pack's entities get one.
  (file) =>
    file.entities === undefined
      ? { ...file }
      : { ...file, entities: keyedSpellUses(file.entities) },
  // 5 → 6: ENG-65 changed a character's `systemData` only.
  (file) => ({ ...file }),
  // 6 → 7: ENG-68 changed a character's `systemData` only.
  (file) => ({ ...file }),
  // 7 → 8: ENG-66: a recovery may name `revive`, which no version 7 pack names.
  (file) => ({ ...file }),
  // 8 → 9: SHEET-08: seven simple entity types are new, and no version 8 pack has one.
  (file) => ({ ...file }),
  // 9 → 10: SHEET-76: a feat may say `activation`, and `oncePerTurn` is a new timing; no version 9
  // pack has either, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 10 → 11: CONT-06: `monster` is a new entity type, and no version 10 pack has one.
  (file) => ({ ...file }),
  // 11 → 12: CONT-70: an item's new fields (`throwRange`, `quantity`, `tool`, `transport`, an
  // armor's `donMinutes` and `doffMinutes`) are optional, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 12 → 13: CONT-71: `startingEquipment` and `expandedSpells` are new grant kinds, a subclass may
  // say `levels`, and a `level` prerequisite may say `class`; no version 12 pack has any, so each
  // entity is kept as it is.
  (file) => ({ ...file }),
  // 13 → 14: CONT-82: a weapon's `ammunition` and an item's `storage` are optional, so each entity
  // is kept as it is.
  (file) => ({ ...file }),
  // 14 → 15: CONT-80: `slotRegain` is a new grant kind, and no version 14 pack has one, so each
  // entity is kept as it is.
  (file) => ({ ...file }),
  // 15 → 16: CONT-92: three grant kinds are new (`slotToResource`, `resourceToSlot`,
  // `resourceRestore`), and no version 15 pack has one, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 16 → 17: CONT-116: a monster's `gear` and an ability's `spellcasting` are optional, so each
  // entity is kept as it is.
  (file) => ({ ...file }),
  // 17 → 18: CONT-146: an effect's `unless` is optional, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 18 → 19: CONT-78: a spell's `damageOptions` and `laterDamage` are
  // optional, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 19 → 20: CONT-125: a spell's `subclasses` is optional, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 20 → 21: CONT-87: a spell grant's `cast` is optional, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 21 → 22: CONT-107: a choice filter's `classListFrom` is optional, so each entity is kept as it
  // is.
  (file) => ({ ...file }),
  // 22 → 23: CONT-119: a spell grant's `cost` is optional, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 23 → 24: CONT-104: a spell grant's `swap` is optional, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 24 → 25: CONT-76 changed a character's `systemData` only.
  (file) => ({ ...file }),
  // 25 → 26: CONT-151: `damageType` and `spendsSlot` are optional on an effect, so each entity is
  // kept as it is.
  (file) => ({ ...file }),
  // 26 → 27: CONT-121 added the optional `magic.base` to an item, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 27 → 28: CONT-88 let a choice's `count` name a table column; a count that is a number stays one,
  // so each entity is kept as it is.
  (file) => ({ ...file }),
  // 28 → 29 (CONT-129): an item of a starting-equipment option may say `note`; it is optional, so a
  // version 28 file is kept as it is.
  (file) => ({ ...file }),
  // 29 → 30 (CONT-152): an effect may say `with` and `onHit`; both are optional, so a version 29 file
  // is kept as it is.
  (file) => ({ ...file }),
  // 30 → 31 (CONT-175): an `entity` grant may say `swap`; it is optional, so a version 30 file is kept
  // as it is.
  (file) => ({ ...file }),
  // 31 → 32 (CONT-170): a spell grant may say `scaling`; it is optional, so a version 31 file is kept
  // as it is.
  (file) => ({ ...file }),
  // 32 → 33 (CONT-171): a resource's uses may say `depletion`; it is optional, so a version 32 file
  // is kept as it is.
  (file) => ({ ...file }),
  // 33 → 34: CONT-166: a choice filter's `classListNew` is optional, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 34 → 35: CONT-195 let `magic.base.category` name a shield or an ammunition; a base that names a
  // weapon or armor stays one, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 35 → 36: CONT-196 let a magic base say `clears`, optional, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 36 → 37: CONT-210 let a feature say `repeatable`, optional, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 37 → 38: CONT-206 added `state.depleted` to a character only; a pack is kept as it is.
  (file) => ({ ...file }),
  // 38 → 39: CONT-215 let a switch say `spends` and `lasts`, optional, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 39 → 40: CONT-197: `freeCast` is a new grant kind, and no version 39 pack has one, so each
  // entity is kept as it is.
  (file) => ({ ...file }),
  // 40 → 41: CONT-219 added a character's `pactWeapon`; a pack has none, so each entity is kept as it is.
  (file) => ({ ...file }),
  // 41 → 42: CONT-223: `slotRecovery` is a new grant kind, and no version 41 pack has one, so each
  // entity is kept as it is.
  (file) => ({ ...file }),
  // 42 → 43: CONT-225: `spendsPact` and `spendsHitDie` are optional on an effect, so each entity
  // is kept as it is.
  (file) => ({ ...file }),
  // 43 → 44: CONT-231: `meta.tableRule` is optional, so each entity is kept as it is.
  (file) => ({ ...file }),
];

/** A fifth-edition content pack: its entities are fifth edition's union (ENG-32). */
export const fifthEditionPackSchema = packSchemaOf({
  system: FIFTH_EDITION_SYSTEM,
  systemSchemaVersion: FIFTH_EDITION_SCHEMA_VERSION,
  ruleset: fifthEdition.rulesetSchema,
  entity: fifthEditionEntitySchema,
});
export type FifthEditionPack = z.infer<typeof fifthEditionPackSchema>;

/** Opens a fifth-edition pack as the app opens a file: through the migration frame. */
export const openFifthEditionPack = packOpenerOf(
  fifthEditionPackSchema,
  FIFTH_EDITION_PACK_MIGRATIONS,
);

/** What the module checks and a JSON Schema cannot say. The published file lists them. */
export const FIFTH_EDITION_CHECKS_LEFT_OUT = [
  "A weapon's long range is no shorter than its normal range.",
  'A class gives each level once in `levels`.',
  "Grant ids differ in a class's `multiclass.grants`, and from the ids in its `grants`.",
  "An `item` grant's `fixed` list names each item once.",
  "A cantrip's `upgrades` give each level once.",
  'A `startingEquipment` grant gives each slot id once, and a slot each option id once.',
  'A subclass gives each level once in `levels`.',
] as const;

/** The fifth-edition pack as draft 2020-12 JSON Schema: the file the app publishes. */
export function fifthEditionPackJsonSchema() {
  return packJsonSchemaOf(fifthEditionPackSchema, FIFTH_EDITION_CHECKS_LEFT_OUT);
}
