import type { DeriveInput, EntityFinder, NamedEntity, RuleWarning } from '@grimoire/engine';
import type { FifthEditionCharacter } from './character';
import type { FifthEditionEntity, ItemDef } from './entity-types';

// ENG-44: what a character's equipped items count as, decided once, for gathering (the module's
// `entities`) and for the combat numbers alike. One armor and one shield at a time (SRD 5.1, SRD
// 5.2.1 "One at a Time"): the first of each, in inventory order, is worn, and another counts for
// nothing. An item that needs attunement, not attuned, gives only its nonmagical benefits (SRD 5.1,
// SRD 5.2.1 Attunement): it is named dormant, so only its effects with a `when` of their own apply.
// ENG-16: the weapons equipped, for the attacks: every one counts, each entity once.

/** The own paths an equipped item is named with (SPEC §5.6 `@equipped`, `@attuned`). */
export const EQUIPPED_PATH = 'equipped';
export const ATTUNED_PATH = 'attuned';

/**
 * An armor or a shield worn, or a weapon equipped, and whether its magic works: it needs no
 * attunement, or is attuned.
 */
export interface WornItem {
  readonly item: ItemDef;
  readonly magic: boolean;
  /** CONT-195: the shield picked for a magic shield; its own effects apply too. CONT-213: or the ammunition picked for a magic ammunition. */
  readonly base?: ItemDef;
}

/** An armor or a shield equipped after the one worn of its category; it counts for nothing. */
export interface ExtraItem {
  readonly item: ItemDef;
  readonly worn: ItemDef;
}

/**
 * CONT-121: an equipped magic weapon or armor whose base the person picks, and no base fits yet:
 * none is named (`unpicked`), the item the row names is not in any pack (`missing`), or it is not
 * an item of what the magic item allows (`notAFit`).
 */
export interface BaseNeeded {
  readonly item: ItemDef;
  readonly reason: 'unpicked' | 'missing' | 'notAFit';
  /** The id the row names, when it names one. */
  readonly base?: string;
}

/** What the equipped items count as. */
export interface Equipment {
  /** Each equipped item that counts, in inventory order, with its own paths; dormant or not. */
  readonly named: readonly NamedEntity[];
  readonly armor?: WornItem;
  readonly shield?: WornItem;
  /** Each armor, then each shield, that counts for nothing, in inventory order. */
  readonly extra: { readonly armor: readonly ExtraItem[]; readonly shield: readonly ExtraItem[] };
  /** Each equipped weapon, once, in inventory order: the first row of it decides its magic. */
  readonly weapons: readonly WornItem[];
  /** CONT-213: each equipped ammunition, in inventory order; a magic one has its base picked. */
  readonly ammunition: readonly WornItem[];
  /** Each equipped item that waits for a base, in inventory order; it counts as `gear`. */
  readonly baseNeeded: readonly BaseNeeded[];
}

/** `key` with its first letter in capitals: the part a base adds to a magic weapon's key. */
function capitalized(key: string): string {
  return `${key.slice(0, 1).toUpperCase()}${key.slice(1)}`;
}

/** The item `base` is a base for `item`: of its category, one of its keys and its kind, not magic. */
export function fitsBase(item: ItemDef, base: ItemDef): boolean {
  const wanted = item.magic?.base;
  if (wanted === undefined || base.category !== wanted.category || base.magic !== undefined) {
    return false;
  }
  if (wanted.of !== undefined && (base.key === undefined || !wanted.of.includes(base.key))) {
    return false;
  }
  return wanted.kind === undefined || base.weapon?.kind === wanted.kind;
}

/** CONT-196: the armor's block without the fields the magic item clears (Mithral Armor). */
function withoutCleared(
  armor: NonNullable<ItemDef['armor']>,
  clears: readonly ('strRequirement' | 'stealthDisadvantage')[] | undefined,
): NonNullable<ItemDef['armor']> {
  if (clears === undefined) return armor;
  const kept = { ...armor };
  for (const field of clears) delete kept[field];
  return kept;
}

/**
 * CONT-121: `item` with the block of the base the person picked: its category, and a weapon's
 * numbers with the base's key as its `baseKey` (a proficiency or a mastery by that key finds it),
 * its own key followed by the base's, so two of one magic weapon on different bases have two
 * attacks. The armor keeps the item's own key, which its training is named by.
 */
function withBase(item: ItemDef, base: ItemDef): ItemDef {
  const category = item.magic?.base?.category;
  if (category === undefined) return item;
  const { key } = item;
  const weaponKey = key === undefined || base.key === undefined ? key : key + capitalized(base.key);
  return {
    ...item,
    category,
    ...(base.weapon !== undefined && {
      ...(weaponKey !== undefined && { key: weaponKey }),
      weapon: { ...base.weapon, ...(base.key !== undefined && { baseKey: base.key }) },
    }),
    ...(base.armor !== undefined && {
      armor: withoutCleared(base.armor, item.magic?.base?.clears),
    }),
  };
}

/** The item needs attunement: its `magic.attunement` is `true` or says who may attune (§5.3). */
export function needsAttunement(item: ItemDef): boolean {
  const attunement = item.magic?.attunement;
  return attunement !== undefined && attunement !== false;
}

/**
 * What the character's equipped items count as, each looked up by `find`. An item no pack has, or
 * an id that is not an item, is named as it is, so gathering warns of the one.
 */
export function equipmentOf(
  character: FifthEditionCharacter,
  find: EntityFinder<FifthEditionEntity>,
): Equipment {
  const named: NamedEntity[] = [];
  const worn: { armor?: WornItem; shield?: WornItem } = {};
  const extra: { armor: ExtraItem[]; shield: ExtraItem[] } = { armor: [], shield: [] };
  const weapons = new Map<string, WornItem>();
  const ammunition: WornItem[] = [];
  const baseNeeded: BaseNeeded[] = [];
  for (const { itemId, equipped, attuned, base } of character.systemData.inventory) {
    if (!equipped || itemId === undefined) continue;
    const paths = { [EQUIPPED_PATH]: 1, [ATTUNED_PATH]: attuned ? 1 : 0 };
    const found = find(itemId);
    if (found?.type !== 'item') {
      named.push({ id: itemId, paths });
      continue;
    }
    let entity: ItemDef = found;
    let shieldBase: ItemDef | undefined;
    let ammoBase: ItemDef | undefined;
    if (found.magic?.base !== undefined) {
      const picked = base === undefined ? undefined : find(base);
      if (picked?.type === 'item' && fitsBase(found, picked)) {
        entity = withBase(found, picked);
        if (entity.category === 'shield') shieldBase = picked;
        if (entity.category === 'ammunition') ammoBase = picked;
      } else {
        // No base fits: the item counts as gear, whatever its source's category (CONT-195).
        entity = { ...found, category: 'gear' };
        baseNeeded.push({
          item: found,
          reason: base === undefined ? 'unpicked' : picked?.type === 'item' ? 'notAFit' : 'missing',
          ...(base !== undefined && { base }),
        });
      }
    }
    const magic = attuned || !needsAttunement(entity);
    const { category } = entity;
    if (category === 'armor' || category === 'shield') {
      const first = worn[category];
      if (first !== undefined) {
        extra[category].push({ item: entity, worn: first.item });
        continue;
      }
      worn[category] = { item: entity, magic, ...(shieldBase && { base: shieldBase }) };
      // CONT-195: a shield's armor class is its effect, so the base shield is named too; its own
      // benefits are not magic, so they apply whether or not the item is attuned.
      if (shieldBase !== undefined) named.push({ id: shieldBase.id, paths });
    }
    if (category === 'ammunition') {
      ammunition.push({ item: entity, magic, ...(ammoBase && { base: ammoBase }) });
    }
    // A magic weapon on a picked base is one weapon for each base (CONT-121).
    const weaponId = base === undefined ? itemId : `${itemId}|${base}`;
    if (category === 'weapon' && !weapons.has(weaponId)) {
      weapons.set(weaponId, { item: entity, magic });
    }
    named.push({ id: itemId, paths, ...(!magic && { dormant: true }) });
  }
  return { named, ...worn, extra, weapons: [...weapons.values()], ammunition, baseNeeded };
}

/** CONT-121: a warning for each equipped magic item that waits for a base, or has one that does not fit. */
export function baseWarnings(
  input: DeriveInput<FifthEditionCharacter, FifthEditionEntity>,
): RuleWarning[] {
  return equipmentOf(input.character, input.find).baseNeeded.map(({ item, reason, base }) => ({
    rule: 'baseNeeded',
    data: { item: item.id, reason, ...(base !== undefined && { base }) },
    message:
      reason === 'unpicked'
        ? `"${item.id}" has no base item picked, so it has no weapon or armor numbers.`
        : `"${item.id}" names the base "${base}", which ${reason === 'missing' ? 'is not an item of any pack' : 'is not one it may be'}.`,
  }));
}
