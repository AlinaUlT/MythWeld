import { type Importer, type ImportInput, type SourceEntry, slugOf, textOf } from './frame.ts';
import { attunementOf, rarityOf } from './magicItems.ts';

// CONT-122, CONT-179: the kinds of the magic items that SRD 5.2.1 writes as one entity with the
// kinds in a table or in paragraphs. It is its own importer, after `magicItems`, so that one's one item for
// each entry of the source stays true. What a kind does is the mechanics rows' (CONT-122).

/** One kind of an SRD 5.2.1 item that is one entity with the kinds in its words. */
interface Kind {
  /** The kind's name as the words give it: `hill`, `Black`, `Greater Absorption`. */
  readonly label: string;
  /** The rarity's name, or `undefined` for the parent's. */
  readonly rarity?: string;
  /** The words of the kind: its row of the table, or its paragraphs. */
  readonly lines: readonly string[];
}

/** The lines of an item's words, without blanks. */
function linesOf(entry: SourceEntry): string[] {
  return (textOf(entry) ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

const cells = (line: string) =>
  line
    .split('|')
    .map((cell) => cell.trim())
    .filter((cell) => cell !== '');
const isTableLine = (line: string) => line.startsWith('|');
const isRule = (line: string) => /^\|[\s|:-]+\|?$/.test(line) && line.includes('-');

/** The rows of the words' table, without its heading and rule: each row's cells. */
function rowsOf(lines: readonly string[]): string[][] {
  return lines
    .filter((line) => isTableLine(line) && !isRule(line))
    .map(cells)
    .slice(1);
}

/** The lines before the words' table. */
const beforeTable = (lines: readonly string[]) => lines.slice(0, lines.findIndex(isTableLine));

/**
 * Belt of Giant Strength: a row is `Belt of Giant Strength (hill) | 21 | Rare`, and
 * `(frost or stone)` is two belts that score the same.
 */
function beltKinds(lines: readonly string[]): Kind[] {
  return rowsOf(lines).flatMap(([belt, score, rarity]) => {
    const giants = /\(([^)]+)\)/.exec(belt ?? '')?.[1]?.split(/ or /) ?? [];
    return giants.map((giant) => ({
      label: giant.trim(),
      ...(rarity !== undefined && { rarity }),
      lines: [`Giant: ${giant.trim()}. Strength: ${score}. Rarity: ${rarity}.`],
    }));
  });
}

/** Potion of Resistance: a row is `1 | Acid`, the die's face and the damage type. */
function potionResistanceKinds(lines: readonly string[]): Kind[] {
  return rowsOf(lines).flatMap(([, type]) =>
    type === undefined ? [] : [{ label: type, lines: [`Damage type: ${type}.`] }],
  );
}

/** Dragon Scale Mail: a row is `Black | Acid`. */
function scaleMailKinds(lines: readonly string[]): Kind[] {
  return rowsOf(lines).map(([dragon, resistance]) => ({
    label: dragon ?? '',
    lines: [`Dragon: ${dragon}. Resistance: ${resistance}.`],
  }));
}

/**
 * Ioun Stone: a kind is a paragraph that starts `Absorption (Very Rare). `; the paragraphs after
 * it, up to the next kind, are its too. The paragraphs before the first kind are the general words.
 */
function iounKinds(lines: readonly string[]): Kind[] {
  const kinds: { label: string; rarity: string; lines: string[] }[] = [];
  for (const line of lines) {
    const found = /^([A-Z][A-Za-z ]+) \(([A-Za-z ]+)\)\. /.exec(line);
    if (found?.[1] !== undefined && found[2] !== undefined) {
      kinds.push({ label: found[1], rarity: found[2], lines: [line] });
    } else if (kinds.length > 0) kinds.at(-1)?.lines.push(line);
  }
  return kinds;
}

/** How a family splits: the kinds in its words, the name of each, and the lines it keeps. */
interface Family {
  readonly kinds: (lines: readonly string[]) => Kind[];
  readonly nameOf: (label: string) => string;
  readonly general: (lines: readonly string[]) => readonly string[];
}

const FAMILIES: Readonly<Record<string, Family>> = {
  'belt-of-giant-strength': {
    kinds: beltKinds,
    nameOf: (label) => `Belt of Giant Strength (${capitalized(label)})`,
    general: beforeTable,
  },
  'dragon-scale-mail': {
    kinds: scaleMailKinds,
    nameOf: (label) => `Dragon Scale Mail (${label})`,
    general: beforeTable,
  },
  // CONT-179: a potion's row is the belt's, `Potion of Giant Strength (hill) | 21 | Uncommon`.
  'potion-of-giant-strength': {
    kinds: beltKinds,
    nameOf: (label) => `Potion of Giant Strength (${capitalized(label)})`,
    general: beforeTable,
  },
  'potion-of-resistance': {
    kinds: potionResistanceKinds,
    nameOf: (label) => `Potion of Resistance (${label})`,
    general: beforeTable,
  },
  'ioun-stone': {
    kinds: iounKinds,
    nameOf: (label) => `Ioun Stone of ${label}`,
    general: (lines) => lines.slice(0, 1),
  },
};

const capitalized = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
const slugOfName = (name: string) =>
  name
    .toLowerCase()
    .replace(/[()]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * CONT-122: SRD 5.2.1 writes the Belt of Giant Strength, the Ioun Stone and the Dragon Scale Mail
 * as one entity each, with the kinds in a table or in paragraphs, where SRD 5.1 has an entity for
 * each kind. A person carries one kind, so each kind is an item of its own, `variantOf` the
 * entity, the way SRD 5.1's are. The entity stays, as it is. Only SRD 5.2.1's own words are used.
 */
function kindsOf(input: ImportInput, entry: SourceEntry, family: Family) {
  const parentId = `${input.packId}:item/${slugOf(entry.index)}`;
  const tags = [(entry.equipment_category as { name: string }).name];
  const attunement = attunementOf(input, entry);
  const lines = linesOf(entry);
  return family.kinds(lines).map((kind) => {
    const name = family.nameOf(kind.label);
    const rarity = kind.rarity === undefined ? rarityOf(entry) : rarityOf(rarityEntry(kind.rarity));
    return {
      id: `${input.packId}:item/${slugOfName(name)}`,
      type: 'item',
      ruleset: input.ruleset,
      name: { en: name },
      text: { en: [...family.general(lines), ...kind.lines].join('\n\n') },
      source: { pack: input.packId },
      category: 'gear',
      tags,
      magic: { rarity, ...(attunement !== undefined && { attunement }) },
      meta: { variantOf: parentId },
    };
  });
}

/** A source entry that has only a rarity, for `rarityOf`. */
const rarityEntry = (name: string): SourceEntry => ({ index: 'x', rarity: { name } });

export const magicItemKinds: Importer = {
  types: ['item'],
  files: { '2014': [], '2024': ['Magic-Items'] },
  run: (input) =>
    (input.files['Magic-Items'] ?? []).flatMap((entry) => {
      const family = input.ruleset === '2024' ? FAMILIES[entry.index] : undefined;
      return family === undefined ? [] : kindsOf(input, entry, family);
    }),
};
