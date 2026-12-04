import {
  baseOf,
  entityIdOf,
  type Importer,
  type ImportInput,
  keyOf,
  type SourceEntry,
  slugOf,
  textOf,
} from './frame.ts';

// CONT-12: the equipment of both SRDs: armor, weapons, gear, tools, packs, mounts and vehicles, as
// `item` entities. A weapon and an armor get the block the schema asks of its category; a pack
// gives its contents; a shield gives its armor class as an effect, as SPEC §5.3 writes it.
// CONT-70: a thrown weapon's range, a bundle's quantity, a mount's or vehicle's speed and capacity,
// a tool's ability, items and checks, and an armor's donning and doffing times are read as well.
// CONT-82: a weapon's ammunition and a bundle's container (SRD 5.2.1) are read as item ids.

/** A link to another entry of the source. */
interface Ref {
  index: string;
}

/** The categories of `Equipment-Categories`, by the index of each entry they list. */
type Listed = ReadonlyMap<string, ReadonlySet<string>>;

function listedOf(input: ImportInput): Listed {
  const listed = new Map<string, Set<string>>();
  for (const category of input.files['Equipment-Categories'] ?? []) {
    for (const item of (category.equipment as Ref[] | undefined) ?? []) {
      listed.set(item.index, (listed.get(item.index) ?? new Set()).add(category.index));
    }
  }
  return listed;
}

/**
 * The categories an entry is in, by index: those it lists itself and those `Equipment-Categories`
 * lists it in. SRD 5.2.1's two lists differ for 6 items (CONT-12 §8), so either one counts.
 */
function categoriesOf(entry: SourceEntry, listed: Listed): Set<string> {
  const own = ((entry.equipment_categories as Ref[] | undefined) ?? []).map((c) => c.index);
  return new Set([...own, ...(listed.get(entry.index) ?? [])]);
}

/**
 * CONT-75: the keys of the martial weapons that have one of these properties (`finesse`, `light`),
 * in the source's order. A weapon's group and properties are read as `itemOf` reads them, so a
 * class that names its weapons by a rule of the text agrees with the items the import makes.
 */
export function martialWeaponKeysWith(input: ImportInput, properties: readonly string[]): string[] {
  const listed = listedOf(input);
  return (input.files.Equipment ?? []).flatMap((entry) => {
    const kinds = categoriesOf(entry, listed);
    if (!kinds.has('martial-weapons')) return [];
    const has = ((entry.properties as Ref[] | undefined) ?? []).map((p) => keyOf(p.index));
    return properties.some((property) => has.includes(property))
      ? [keyOf(slugOf(entry.index))]
      : [];
  });
}

/** The kinds of proficiency in `Proficiencies` that are tools, as CONT-14 reads them. */
const TOOL_PROFICIENCIES: ReadonlySet<string> = new Set([
  "Artisan's Tools",
  'Gaming Sets',
  'Musical Instruments',
  'Other',
  'Tools',
]);

/**
 * The indexes of the items a tool proficiency is of. SRD 5.1 puts four of them (the disguise,
 * forgery, herbalism and poisoner's kits) in the gear category "Kits", though they are tools
 * (CONT-12 §8); a proficiency in them is a `tool` kind (CONT-14), so they are `tool` items.
 */
function toolIndexesOf(input: ImportInput): Set<string> {
  return new Set(
    (input.files.Proficiencies ?? [])
      .filter((entry) => TOOL_PROFICIENCIES.has(String(entry.type)))
      .map((entry) => (entry.reference as Ref).index),
  );
}

const FOCUS_CATEGORIES = ['holy-symbols', 'arcane-foci', 'druidic-foci'];

/** The item category (`ItemDef.category`), from the source's categories. The first that fits. */
function categoryOf(
  categories: ReadonlySet<string>,
  hasContents: boolean,
  isTool: boolean,
): string {
  if (hasContents || categories.has('equipment-packs')) return 'pack';
  if (categories.has('weapon') || categories.has('weapons')) return 'weapon';
  if (categories.has('shields')) return 'shield';
  if (categories.has('armor')) return 'armor';
  if (categories.has('tools') || isTool) return 'tool';
  if (categories.has('mounts-and-vehicles')) return 'transport';
  if (categories.has('ammunition')) return 'ammunition';
  if (FOCUS_CATEGORIES.some((focus) => categories.has(focus))) return 'focus';
  return 'gear';
}

// --- Weapons and armor

interface Damage {
  damage_dice: string;
  damage_type: Ref;
}

/** A weapon's block. Its kind and group are in its categories, in both SRDs. */
function weaponOf(input: ImportInput, entry: SourceEntry, categories: ReadonlySet<string>) {
  const damage = entry.damage as Damage | undefined;
  const versatile = entry.two_handed_damage as Damage | undefined;
  const range = entry.range as { normal: number; long?: number } | undefined;
  const properties = ((entry.properties as Ref[] | undefined) ?? []).map((p) => keyOf(p.index));
  const mastery = entry.mastery as Ref | undefined;
  const thrown = entry.throw_range as { normal: number; long?: number } | undefined;
  // CONT-82: the item a ranged weapon shoots, in the same pack.
  const ammunition = entry.ammunition as Ref | undefined;
  return {
    group: categories.has('martial-weapons') ? 'martial' : 'simple',
    kind: categories.has('ranged-weapons') ? 'ranged' : 'melee',
    ...(damage !== undefined && {
      damage: { formula: damage.damage_dice, type: keyOf(damage.damage_type.index) },
    }),
    ...(versatile !== undefined && { versatile: versatile.damage_dice }),
    ...(properties.length > 0 && { properties }),
    ...(range !== undefined && { range }),
    ...(thrown !== undefined && { throwRange: thrown }),
    ...(ammunition !== undefined && {
      ammunition: entityIdOf(input.packId, 'item', ammunition.index),
    }),
    ...(mastery !== undefined && { mastery: keyOf(mastery.index) }),
  };
}

/** The minutes of a time the source writes as "5 minutes" or "1 minute". */
function minutesOf(text: unknown, entry: SourceEntry): number {
  const match = /^(\d+) minutes?$/.exec(String(text));
  if (match?.[1] === undefined) throw new Error(`"${entry.index}" has the time "${text}".`);
  return Number(match[1]);
}

interface ArmorClass {
  base: number;
  dex_bonus: boolean;
  max_bonus?: number;
}

/**
 * An armor's block. `dexCap` is the most Dexterity adds: 0 when it adds none, `null` when nothing
 * caps it. The group is the armor's category (`light-armor`, `medium-armor`, `heavy-armor`).
 */
function armorOf(entry: SourceEntry, categories: ReadonlySet<string>, listed: Listed) {
  const armorClass = entry.armor_class as ArmorClass;
  const named = ['light', 'medium', 'heavy'].filter((name) => categories.has(`${name}-armor`));
  // SRD 5.2.1's `hide-armor` lists itself in `light-armor`, and `Equipment-Categories` lists it in
  // `medium-armor` (CONT-12 §8): the file's group decides when the two differ.
  const filed = named.filter((name) => listed.get(entry.index)?.has(`${name}-armor`));
  const group = named.length === 1 ? named[0] : filed.length === 1 ? filed[0] : undefined;
  if (group === undefined) throw new Error(`The armor "${entry.index}" has no one group.`);
  const strength = Number(entry.str_minimum ?? 0);
  return {
    group,
    baseAC: armorClass.base,
    dexCap: armorClass.dex_bonus ? (armorClass.max_bonus ?? null) : 0,
    ...(strength > 0 && { strRequirement: strength }),
    ...(entry.stealth_disadvantage === true && { stealthDisadvantage: true }),
    ...(entry.don_time !== undefined && { donMinutes: minutesOf(entry.don_time, entry) }),
    ...(entry.doff_time !== undefined && { doffMinutes: minutesOf(entry.doff_time, entry) }),
  };
}

// --- Tools, mounts and vehicles

const FEET_IN_A_MILE = 5280;

/**
 * A mount's or vehicle's pace and load. The source writes a pace as "40 ft/round" or "3 mph" and a
 * load as "480 lb." or "1,320 lb."; feet and pounds are what is stored (SPEC §7.5).
 */
function transportOf(entry: SourceEntry) {
  const speed = entry.speed as { quantity: number; unit: string };
  const per =
    speed.unit === 'ft/round'
      ? { amount: speed.quantity, per: 'round' }
      : speed.unit === 'mph'
        ? { amount: speed.quantity * FEET_IN_A_MILE, per: 'hour' }
        : undefined;
  if (per === undefined) throw new Error(`"${entry.index}" has the speed unit "${speed.unit}".`);
  const load =
    entry.capacity === undefined ? undefined : /^([\d,]+) lb\.$/.exec(String(entry.capacity));
  if (entry.capacity !== undefined && load?.[1] === undefined) {
    throw new Error(`"${entry.index}" has the capacity "${entry.capacity}".`);
  }
  return {
    speed: per,
    ...(load?.[1] !== undefined && { capacity: Number(load[1].replaceAll(',', '')) }),
  };
}

interface Utilize {
  name: string;
  dc: { dc_value: number };
}

/** A tool's block (SRD 5.2.1): its ability, the items it crafts and the checks it is used for. */
function toolOf(input: ImportInput, entry: SourceEntry) {
  const ability = entry.ability as Ref;
  const idOf = (index: string) => entityIdOf(input.packId, 'item', index);
  // The source expands a focus to its kinds, so the Woodcarver's Tools list the quarterstaff and the
  // staff twice (CONT-70 §8); an item is listed once, at its first place.
  const craft = (entry.craft as Ref[] | undefined) ?? [];
  const utilize = (entry.utilize as Utilize[] | undefined) ?? [];
  return {
    ability: keyOf(ability.index),
    ...(craft.length > 0 && { craft: [...new Set(craft.map((c) => c.index))].map(idOf) }),
    ...(utilize.length > 0 && {
      utilize: utilize.map((u) => ({ name: { en: u.name }, dc: u.dc.dc_value })),
    }),
  };
}

// --- The item

/** The words of an entry: its text, then the notes a weapon carries (SRD 5.1 `special`, SRD 5.2.1 `notes`). */
function wordsOf(entry: SourceEntry): { text: { en: string } } | Record<string, never> {
  const notes = [entry.special, entry.notes]
    .flat()
    .filter((n): n is string => typeof n === 'string');
  const text = [textOf(entry), ...notes].filter((part): part is string => part !== undefined);
  return text.length === 0 ? {} : { text: { en: text.join('\n\n') } };
}

function itemOf(
  input: ImportInput,
  entry: SourceEntry,
  listed: Listed,
  tools: ReadonlySet<string>,
) {
  const categories = categoriesOf(entry, listed);
  const category = categoryOf(categories, entry.contents !== undefined, tools.has(entry.index));
  const cost = entry.cost as { quantity: number; unit: string } | undefined;
  const weight = Number(entry.weight ?? 0);
  const contents = entry.contents as { item: Ref; quantity: number }[] | undefined;
  const vehicle = entry.vehicle_category;
  const tags = [
    ...(category === 'weapon' ? [categories.has('ranged-weapons') ? 'ranged' : 'melee'] : []),
    ...(typeof vehicle === 'string' ? [vehicle] : []),
  ];
  const armorClass = entry.armor_class as ArmorClass | undefined;
  // CONT-82: the item a bundle is kept in (SRD 5.2.1's `storage`), in the same pack.
  const storage = entry.storage as Ref | undefined;
  return {
    ...baseOf(input, 'item', entry),
    ...wordsOf(entry),
    key: keyOf(slugOf(entry.index)),
    category,
    ...(tags.length > 0 && { tags }),
    ...(weight > 0 && { weight }),
    ...(typeof entry.quantity === 'number' && { quantity: entry.quantity }),
    ...(storage !== undefined && { storage: entityIdOf(input.packId, 'item', storage.index) }),
    // A price of 0 (SRD 5.1's seven free items) is no price: an amount is above 0.
    ...(cost !== undefined &&
      cost.quantity > 0 && { cost: { amount: cost.quantity, unit: cost.unit } }),
    ...(category === 'weapon' && { weapon: weaponOf(input, entry, categories) }),
    ...(entry.speed !== undefined && { transport: transportOf(entry) }),
    ...(entry.ability !== undefined && { tool: toolOf(input, entry) }),
    ...(category === 'armor' && { armor: armorOf(entry, categories, listed) }),
    // A shield adds its armor class while it is equipped (SPEC §5.3).
    ...(category === 'shield' &&
      armorClass !== undefined && {
        effects: [
          {
            id: 'armor-class',
            target: 'ac.bonus',
            op: 'add',
            value: armorClass.base,
            when: '@equipped',
          },
        ],
      }),
    ...(contents !== undefined && {
      grants: [
        {
          id: 'contents',
          kind: 'item',
          fixed: contents.map((part) => ({
            id: entityIdOf(input.packId, 'item', part.item.index),
            qty: part.quantity,
          })),
        },
      ],
    }),
  };
}

export const equipment: Importer = {
  types: ['item'],
  files: {
    '2014': ['Equipment', 'Equipment-Categories', 'Proficiencies'],
    '2024': ['Equipment', 'Equipment-Categories', 'Proficiencies'],
  },
  run: (input) => {
    const listed = listedOf(input);
    const tools = toolIndexesOf(input);
    return (input.files.Equipment ?? []).map((entry) => itemOf(input, entry, listed, tools));
  },
};
