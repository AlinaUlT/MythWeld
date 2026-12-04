// CONT-18: what a library topic is, as the library page reads it. A topic's file in `topics/` (the
// empty files of CONT-03) fills what is its own by exporting `topic`: a part of `TopicDef`. What it
// leaves out is the default below, so the page works for every topic before its row is built. The
// topic's own text is a key in the namespace it names (`ns`); the page says it, never the file.
import {
  Award,
  CircleAlert,
  type LucideIcon,
  Package,
  ScrollText,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Swords,
  Users,
  Wand,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { AppEntity } from '../content/packs';
import type { LibraryTopic } from '../shell/routes';
import type { Listed } from './list';

/** A short text: a key in a namespace, with the values it says. */
export interface TopicText {
  readonly key: string;
  readonly values?: Readonly<Record<string, string | number>>;
}

/** A mark on a card, and its line in the legend: `C` for concentration, `V S M` for components. */
export interface TopicMarker {
  readonly id: string;
  readonly symbol: TopicText;
  readonly label: TopicText;
}

/** Where one entry sits under a grouping: its section's key, heading and place in the order. */
export interface TopicGroup {
  readonly key: string;
  readonly heading: TopicText;
  readonly order: number;
}

/** A way to group the list: spells by level. The topic's first grouping is the one it opens with. */
export interface TopicGrouping {
  readonly id: string;
  readonly label: TopicText;
  readonly of: (entity: AppEntity, pack?: readonly AppEntity[]) => TopicGroup;
}

/** A way to order the list, beside A–Z and the source. Ties go to the name. */
export interface TopicSort {
  readonly id: string;
  readonly label: TopicText;
  readonly compare: (a: AppEntity, b: AppEntity) => number;
}

/** One value an entry has for a filter, and the text that names it. */
export interface TopicFilterValue {
  readonly value: string;
  readonly label: TopicText;
}

/**
 * A property the person can narrow the list by: spells by school. An entry with none is shown. An
 * entry may have several values (CONT-43: a spell's classes, its components) and matches any.
 */
export interface TopicFilter {
  readonly id: string;
  readonly label: TopicText;
  readonly of: (
    entity: AppEntity,
    pack?: readonly AppEntity[],
  ) => TopicFilterValue | readonly TopicFilterValue[] | undefined;
}

/** The values an entry has for a filter: none, one or several. */
export function filterValues(
  filter: TopicFilter,
  entity: AppEntity,
  pack: readonly AppEntity[] = [],
): readonly TopicFilterValue[] {
  const has = filter.of(entity, pack);
  if (has === undefined) return [];
  return 'value' in has ? [has] : has;
}

/** One property of an entry in its window's small box: spells' range, casting time, duration. */
export interface TopicProperty {
  readonly label: TopicText;
  readonly value: TopicText;
}

export interface TopicDef {
  /** The namespace of the topic's own text. */
  readonly ns: string;
  /** Which entities the topic lists. */
  readonly includes: (entity: AppEntity) => boolean;
  /** The icon of an entry's kind (spells: the school). */
  readonly icon: (entity: AppEntity) => LucideIcon;
  /**
   * The card's second line (spells: the school). CONT-101: `pack` is the entries of the entry's own
   * pack, so a topic can name a key by the entity the pack holds for it.
   */
  readonly secondLine?: (entity: AppEntity, pack?: readonly AppEntity[]) => TopicText | undefined;
  /** The window's type line, under the name (a spell: "Cantrip, Evocation"). */
  readonly typeLine?: (entity: AppEntity, pack?: readonly AppEntity[]) => TopicText | undefined;
  /** The window's properties box; none, no box. `pack` is the entries of the entry's own pack. */
  readonly properties?: (entity: AppEntity, pack: readonly AppEntity[]) => readonly TopicProperty[];
  /** CONT-45: a part under the window's text that is the topic's own (a class's level table). */
  readonly extra?: ComponentType<{ readonly entry: Listed }>;
  /** The marks the legend explains; the card carries the ones `markersOf` names. */
  readonly markers?: readonly TopicMarker[];
  readonly markersOf?: (entity: AppEntity) => readonly string[];
  readonly groupings?: readonly TopicGrouping[];
  readonly sorts?: readonly TopicSort[];
  readonly filters?: readonly TopicFilter[];
}

type ItemKind = Extract<AppEntity, { type: 'item' }>;
const itemOf = (entity: AppEntity): ItemKind | undefined =>
  entity.type === 'item' ? entity : undefined;
const isMagic = (entity: AppEntity) => itemOf(entity)?.magic !== undefined;
const isCategory = (entity: AppEntity, ...categories: string[]) => {
  const item = itemOf(entity);
  return item !== undefined && !isMagic(entity) && categories.includes(item.category);
};

/** What each topic lists and draws before its own row fills its file. */
const defaults: Readonly<Record<LibraryTopic, Pick<TopicDef, 'ns' | 'includes' | 'icon'>>> = {
  spells: { ns: 'libSpells', includes: (e) => e.type === 'spell', icon: () => Sparkles },
  classes: { ns: 'libClasses', includes: (e) => e.type === 'class', icon: () => Swords },
  species: { ns: 'libSpecies', includes: (e) => e.type === 'species', icon: () => Users },
  backgrounds: {
    ns: 'libBackgrounds',
    includes: (e) => e.type === 'background',
    icon: () => ScrollText,
  },
  feats: { ns: 'libFeats', includes: (e) => e.type === 'feat', icon: () => Award },
  armor: {
    ns: 'libArmor',
    includes: (e) => isCategory(e, 'armor', 'shield'),
    icon: () => Shield,
  },
  weapons: { ns: 'libWeapons', includes: (e) => isCategory(e, 'weapon'), icon: () => Sword },
  items: {
    ns: 'libItems',
    includes: (e) =>
      itemOf(e) !== undefined && !isMagic(e) && !isCategory(e, 'weapon', 'armor', 'shield'),
    icon: () => Package,
  },
  'magic-items': { ns: 'libMagicItems', includes: isMagic, icon: () => Wand },
  conditions: {
    ns: 'libConditions',
    includes: (e) => e.type === 'condition',
    icon: () => CircleAlert,
  },
  monsters: { ns: 'libMonsters', includes: (e) => e.type === 'monster', icon: () => Skull },
};

/** The file name of each topic in `topics/`: the topic's slug in camelCase. */
const fileOf = (topic: LibraryTopic) =>
  topic.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());

const filled = import.meta.glob<{ topic?: Partial<TopicDef> }>('./topics/*.ts', { eager: true });

/** The topic as the page reads it: its file's part over the default. */
export function topicDef(topic: LibraryTopic): TopicDef {
  const own = filled[`./topics/${fileOf(topic)}.ts`]?.topic;
  return { ...defaults[topic], ...own };
}
