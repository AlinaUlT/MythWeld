// CONT-18: what the library lists, in the order it lists it. Pure: the packs and the person's
// choices go in, the sections come out; the page only draws them. Decisions (ADR 002): a search is
// shown as one ranked list, best match first (CONT-17), with no headings, because the grouping would
// break the ranking; with no search, the entries are grouped, then ordered inside each group.
import { buildSearchIndex, search } from '@grimoire/engine';
import i18next from 'i18next';
import { type AppEntity, type InstalledPack, installedPacks } from '../content/packs';
import { nameIn } from '../sheet/names';
import { filterValues, type TopicDef, type TopicText } from './topic';

/** An entry and the pack it comes from. */
export interface Listed {
  readonly entity: AppEntity;
  readonly pack: InstalledPack;
}

/** The person's choices on the page. */
export interface Choices {
  /** What was typed. */
  readonly query: string;
  /** One edition (`2014`), or `''` for both. */
  readonly edition: string;
  /** A grouping's id: `none`, `source` or one of the topic's. */
  readonly group: string;
  /** A sort's id: `name`, `source` or one of the topic's. */
  readonly sort: string;
  /** The topic's filters: the filter's id, and the value chosen. */
  readonly filters: Readonly<Record<string, string>>;
}

/** One heading and its entries. A section with no heading is the whole list. */
export interface Section {
  readonly key: string;
  /** The topic's text, or a pack's own title. */
  readonly heading?: TopicText | { readonly title: string };
  readonly items: readonly Listed[];
}

export const GROUP_NONE = 'none';
export const GROUP_SOURCE = 'source';
export const SORT_NAME = 'name';
export const SORT_SOURCE = 'source';

/** An entity's name in the first filled locale; English is the only one for now (ADR 000). */
export const nameOf = (entity: AppEntity): string => nameIn(entity.name);

const lookups = new WeakMap<
  InstalledPack,
  { readonly packs: readonly InstalledPack[]; readonly all: readonly AppEntity[] }
>();

/**
 * CONT-185: the entries a topic reads a key in, for an entry of `pack`: the pack's own first, so
 * its own name wins, then the entries of every other installed pack. A key found nowhere is left
 * to the topic, which says `Missing: <key>` (SPEC §8.2).
 */
export function lookupFor(pack: InstalledPack): readonly AppEntity[] {
  const { packs } = installedPacks();
  const known = lookups.get(pack);
  if (known?.packs === packs) return known.all;
  const all = [
    ...pack.pack.entities,
    ...packs.filter((each) => each !== pack).flatMap((each) => each.pack.entities),
  ];
  lookups.set(pack, { packs, all });
  return all;
}

/** The entries of every pack that the topic lists. */
export function listedFor(def: TopicDef, packs: readonly InstalledPack[]): Listed[] {
  return packs.flatMap((pack) =>
    pack.pack.entities.filter((entity) => def.includes(entity)).map((entity) => ({ entity, pack })),
  );
}

/**
 * CONT-58 (ADR 005 item 3.5): the same entry in both editions is two entries with two ids, and the
 * id after the pack's name (`spell/fireball`) is how they are told to be the same. With an edition
 * preferred, the other edition's copy is left out; an entry only that edition has stays. Pure.
 */
export function preferred(listed: readonly Listed[], edition: string): Listed[] {
  if (edition === 'none') return [...listed];
  const entryOf = ({ entity }: Listed) => entity.id.slice(entity.id.indexOf(':'));
  const kept = new Set(
    listed.filter(({ entity }) => entity.ruleset === edition).map((each) => entryOf(each)),
  );
  return listed.filter((each) => each.entity.ruleset === edition || !kept.has(entryOf(each)));
}

/** The editions the listed entries are of, in order. */
export function editionsOf(listed: readonly Listed[]): string[] {
  return [...new Set(listed.map(({ entity }) => entity.ruleset))].sort();
}

/** The grouping the topic opens with: its first, else none. */
export const defaultGroup = (def: TopicDef): string => def.groupings?.[0]?.id ?? GROUP_NONE;

const byName = (a: Listed, b: Listed) =>
  nameOf(a.entity).localeCompare(nameOf(b.entity), i18next.language) ||
  a.entity.id.localeCompare(b.entity.id);

/** How many of the person's narrowing choices are in force: edition and filters. */
export function narrowedBy(choices: Choices): number {
  return (
    (choices.edition === '' ? 0 : 1) +
    Object.values(choices.filters).filter((value) => value !== '').length
  );
}

/** What the choices leave of the listed entries, before search, grouping and order. */
export function narrowed(def: TopicDef, listed: readonly Listed[], choices: Choices): Listed[] {
  return listed.filter(({ entity, pack }) => {
    if (choices.edition !== '' && entity.ruleset !== choices.edition) return false;
    return (def.filters ?? []).every((filter) => {
      const wanted = choices.filters[filter.id];
      if (wanted === undefined || wanted === '') return true;
      const has = filterValues(filter, entity, lookupFor(pack));
      return has.length === 0 || has.some((each) => each.value === wanted);
    });
  });
}

/** The sections the page draws, and how many entries they hold. */
export function sectionsOf(
  def: TopicDef,
  listed: readonly Listed[],
  choices: Choices,
): { sections: Section[]; count: number } {
  const kept = narrowed(def, listed, choices);
  if (choices.query.trim() !== '') {
    const byId = new Map(kept.map((each) => [each.entity.id as string, each]));
    const hits = search(buildSearchIndex(kept.map(({ entity }) => entity)), choices.query);
    const items = hits.flatMap((hit) => byId.get(hit.id) ?? []);
    return { sections: items.length === 0 ? [] : [{ key: 'found', items }], count: items.length };
  }

  const extra = def.sorts?.find((sort) => sort.id === choices.sort);
  const ordered = [...kept].sort((a, b) => {
    if (extra !== undefined) return extra.compare(a.entity, b.entity) || byName(a, b);
    if (choices.sort === SORT_SOURCE) {
      return a.pack.pack.id.localeCompare(b.pack.pack.id) || byName(a, b);
    }
    return byName(a, b);
  });

  const grouping = def.groupings?.find((each) => each.id === choices.group);
  if (grouping !== undefined) {
    const groups = new Map<string, { order: number; section: Section & { items: Listed[] } }>();
    for (const each of ordered) {
      const { key, heading, order } = grouping.of(each.entity, lookupFor(each.pack));
      const found = groups.get(key) ?? { order, section: { key, heading, items: [] } };
      found.section.items.push(each);
      groups.set(key, found);
    }
    const sections = [...groups.values()].sort((a, b) => a.order - b.order).map((g) => g.section);
    return { sections, count: ordered.length };
  }
  if (choices.group === GROUP_SOURCE) {
    const groups = new Map<string, Section & { items: Listed[] }>();
    for (const each of ordered) {
      const key = each.pack.pack.id;
      const { en, ru } = each.pack.pack.title;
      const found: Section & { items: Listed[] } = groups.get(key) ?? {
        key,
        heading: { title: en ?? ru ?? key },
        items: [],
      };
      found.items.push(each);
      groups.set(key, found);
    }
    return { sections: [...groups.values()], count: ordered.length };
  }
  return {
    sections: ordered.length === 0 ? [] : [{ key: 'all', items: ordered }],
    count: ordered.length,
  };
}
