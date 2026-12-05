import { baseOf, entityIdOf, type Importer, keyOf, type SourceEntry } from './frame.ts';

// CONT-20: the stat blocks of both SRDs, as `monster` entities (CONT-06). The numbers a table reads
// are numbers (feet, hit points, bonuses, damage dice); what the SRDs write as a sentence
// (resistances, languages, alignment) stays text. An ability keeps its words as the source cuts them;
// what a multiattack does is not read out of them.
// CONT-116: a spellcasting block and a gear list are read: the spells become ids of `spell` entities,
// and a gear piece the source's equipment names exactly becomes an id of an `item`.

type Raw = Record<string, unknown>;

const words = (en: string) => ({ en });
const asRaws = (value: unknown): Raw[] => (Array.isArray(value) ? (value as Raw[]) : []);
const indexOf = (value: unknown): string => String((value as { index: string }).index);

/** `40 ft.` as 40: the source writes distances as text, and the app stores feet (§7.5). */
const feet = (text: unknown): number => Number.parseInt(String(text), 10);

// --- Abilities

/** The damage parts that have dice. A `choose` part has none: the words say what it picks. */
function damageOf(raw: Raw) {
  return asRaws(raw.damage).flatMap((part) =>
    typeof part.damage_dice === 'string'
      ? [{ formula: part.damage_dice, type: indexOf(part.damage_type) }]
      : [],
  );
}

/** What limits an ability's use: times a day, a recharge die, or a rest. */
function usageOf(raw: Raw) {
  const usage = raw.usage as Raw | undefined;
  if (usage === undefined) return undefined;
  if (usage.type === 'per day') {
    return {
      kind: 'perDay',
      times: usage.times,
      ...(usage.times_in_lair !== undefined && { inLair: usage.times_in_lair }),
    };
  }
  if (usage.type === 'recharge on roll') {
    return { kind: 'recharge', dice: usage.dice, min: usage.min_value };
  }
  if (usage.type === 'recharge after rest') {
    return { kind: 'rest', rests: (usage.rest_types as string[]).map(keyOf) };
  }
  throw new Error(`The usage kind "${String(usage.type)}" is not known.`);
}

/** A spell's index: SRD 5.2.1 gives it, SRD 5.1 only the last part of its `url`. */
const spellIndexOf = (spell: Raw): string =>
  String(spell.index ?? String(spell.url).split('/').pop());

/** The spellcasting block of an ability: the stat, the numbers, and the spells with how often. */
function spellcastingOf(packId: string, block: Raw) {
  const usageOf = (usage: Raw | undefined) => {
    if (usage === undefined) return undefined;
    if (usage.type === 'at will') return { kind: 'atWill' };
    if (usage.type === 'per day') return { kind: 'perDay', times: usage.times };
    throw new Error(`The spell usage "${String(usage.type)}" is not known.`);
  };
  const slots = block.slots as Raw | undefined;
  const components = (block.components_required as string[] | undefined)?.map((c) =>
    c.toLowerCase(),
  );
  return {
    ability: indexOf(block.ability),
    ...(block.dc !== undefined && { dc: block.dc }),
    ...(block.modifier !== undefined && { attackBonus: block.modifier }),
    ...(block.level !== undefined && { level: block.level }),
    ...(typeof block.school === 'string' && { school: keyOf(block.school) }),
    ...(components !== undefined && components.length > 0 && { components }),
    ...(slots !== undefined && { slots }),
    spells: asRaws(block.spells).map((spell) => {
      const usage = usageOf(spell.usage as Raw | undefined);
      return {
        spell: entityIdOf(packId, 'spell', spellIndexOf(spell)),
        level: spell.level,
        ...(usage !== undefined && { usage }),
        ...(typeof spell.notes === 'string' && { notes: words(spell.notes) }),
      };
    }),
  };
}

function abilityOf(raw: Raw, packId: string) {
  const damage = damageOf(raw);
  const dc = raw.dc as Raw | undefined;
  const usage = usageOf(raw);
  const spellcasting = raw.spellcasting as Raw | undefined;
  return {
    name: words(String(raw.name)),
    text: words(String(raw.desc ?? raw.name)),
    ...(raw.attack_bonus !== undefined && { attackBonus: raw.attack_bonus }),
    ...(damage.length > 0 && { damage }),
    ...(dc !== undefined && {
      save: {
        ability: indexOf(dc.dc_type),
        ...(dc.dc_value !== undefined && { dc: dc.dc_value }),
      },
    }),
    ...(usage !== undefined && { usage }),
    ...(spellcasting !== undefined && { spellcasting: spellcastingOf(packId, spellcasting) }),
  };
}

/** A list of abilities, or nothing when the source has none. */
const listOf = (items: unknown, packId: string) => {
  const raws = asRaws(items);
  return raws.length === 0 ? undefined : raws.map((raw) => abilityOf(raw, packId));
};

/**
 * The gear of SRD 5.2.1's stat blocks, a list in one string ("Light Crossbow, Shortsword"). A piece
 * keeps its words; "(6)" after them is its quantity; it is an `item` when its words are exactly the
 * name of an entry of the source's equipment (no plural or other guess).
 */
function gearOf(raw: Raw, input: Parameters<Importer['run']>[0]) {
  if (typeof raw.gear !== 'string' || raw.gear.trim() === '') return undefined;
  const items = new Map(
    (input.files.Equipment ?? []).map((entry) => [String(entry.name).toLowerCase(), entry.index]),
  );
  return raw.gear.split(', ').map((piece) => {
    const counted = /^(.*) \((\d+)\)$/.exec(piece);
    const index = items.get(piece.toLowerCase());
    return {
      name: words(piece),
      ...(counted !== null && { quantity: Number(counted[2]) }),
      ...(index !== undefined && { item: entityIdOf(input.packId, 'item', index) }),
    };
  });
}

// --- The stat block

/** A bonus the source lists as a proficiency (`saving-throw-str`, `skill-sleight-of-hand`). */
function bonusesOf(raw: Raw, prefix: string): Record<string, number> {
  return Object.fromEntries(
    asRaws(raw.proficiencies)
      .filter((p) => indexOf(p.proficiency).startsWith(prefix))
      .map((p) => [keyOf(indexOf(p.proficiency).slice(prefix.length)), p.value as number]),
  );
}

/**
 * The creature type. A swarm's is the type of what it is made of ("swarm of Tiny beasts" is a
 * `beast`); the entity is tagged `swarm`.
 */
function creatureTypeOf(type: string): string {
  const last = type.split(' ').pop() ?? type;
  return keyOf(type.startsWith('swarm of ') ? last.replace(/s$/, '') : last.toLowerCase());
}

/** Armor class: a number for each way it is worked out, with the armor or the words that say how. */
function armorClassOf(raw: Raw) {
  return asRaws(raw.armor_class).map((ac) => {
    const armor = asRaws(ac.armor).map((a) => String(a.name));
    const note = typeof ac.desc === 'string' ? ac.desc : armor.join(', ');
    return {
      value: ac.value,
      ...(typeof ac.type === 'string' && { kind: keyOf(ac.type) }),
      ...(note !== '' && { note: words(note) }),
    };
  });
}

function sensesOf(raw: Raw) {
  const { passive_perception: _passive, ...senses } = raw.senses as Raw;
  return Object.fromEntries(
    Object.entries(senses).map(([kind, text]) => [keyOf(kind), feet(text)]),
  );
}

/** A list of sentences, absent when empty. */
const sentencesOf = (items: unknown) =>
  Array.isArray(items) && items.length > 0 ? (items as string[]).map(words) : undefined;

function monstersOf(input: Parameters<Importer['run']>[0]) {
  const entries = input.files.Monsters ?? [];
  const indexes = new Set(entries.map((entry) => entry.index));
  return entries.map((entry: SourceEntry) => {
    const raw = entry as Raw;
    const { hover, ...speeds } = raw.speed as Raw;
    const saves = bonusesOf(raw, 'saving-throw-');
    const skills = bonusesOf(raw, 'skill-');
    const conditions = [...new Set(asRaws(raw.condition_immunities).map((c) => keyOf(indexOf(c))))];
    const forms = asRaws(raw.forms)
      .map((form) => indexOf(form))
      .filter((index) => indexes.has(index));
    const type = String(raw.type);
    const languages = String(raw.languages ?? '').trim();
    return {
      ...baseOf(input, 'monster', entry),
      size: String(raw.size)
        .split(' or ')
        .map((size) => keyOf(size.toLowerCase())),
      creatureType: creatureTypeOf(type),
      ...(type.startsWith('swarm of ') && { tags: ['swarm'] }),
      ...(typeof raw.subtype === 'string' && { subtype: words(raw.subtype) }),
      alignment: words(String(raw.alignment)),
      armorClass: armorClassOf(raw),
      hitPoints: { average: raw.hit_points, formula: raw.hit_points_roll },
      speed: Object.fromEntries(
        Object.entries(speeds).map(([kind, text]) => [keyOf(kind), feet(text)]),
      ),
      ...(hover !== undefined && { hover }),
      scores: {
        str: raw.strength,
        dex: raw.dexterity,
        con: raw.constitution,
        int: raw.intelligence,
        wis: raw.wisdom,
        cha: raw.charisma,
      },
      ...(Object.keys(saves).length > 0 && { saves }),
      ...(Object.keys(skills).length > 0 && { skills }),
      vulnerabilities: sentencesOf(raw.damage_vulnerabilities),
      resistances: sentencesOf(raw.damage_resistances),
      immunities: sentencesOf(raw.damage_immunities),
      // Six SRD 5.1 monsters list Blinded twice (CONT-06 §8): a list holds each once.
      ...(conditions.length > 0 && { conditionImmunities: conditions }),
      senses: sensesOf(raw),
      passivePerception: (raw.senses as Raw).passive_perception,
      ...(languages !== '' && { languages: words(languages) }),
      challengeRating: raw.challenge_rating,
      proficiencyBonus: raw.proficiency_bonus,
      xp: raw.xp,
      xpInLair: raw.xp_in_lair,
      traits: listOf(raw.special_abilities, input.packId),
      actions: listOf(raw.actions, input.packId),
      bonusActions: listOf(raw.bonus_actions, input.packId),
      reactions: listOf(raw.reactions, input.packId),
      legendaryActions: listOf(raw.legendary_actions, input.packId),
      gear: gearOf(raw, input),
      ...(forms.length > 0 && {
        forms: forms.map((index) => entityIdOf(input.packId, 'monster', index)),
      }),
    };
  });
}

export const monsters: Importer = {
  types: ['monster'],
  files: { '2014': ['Monsters'], '2024': ['Monsters', 'Equipment'] },
  run: monstersOf,
};
