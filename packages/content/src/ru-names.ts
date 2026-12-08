/// <reference path="./vite-glob.d.ts" />
// RU-14: the Russian names of the entities, joined to an entity by id at load time (SPEC §5.2, §9).
// The names are data a person reads and fixes: `names/ru/<pack>/<type>.json`. The build checks them
// and writes `built/names/ru/<pack>/<type>.json`, one built file per source file, so the built packs
// `built/srd-2014.json` and `built/srd-2024.json` are never rewritten by a name. This file is pure
// (no Node, no DOM) and is the app's side: it joins the built names onto the entities.

/** What one name entry holds: the Russian name, and for an ability its abbreviation. */
export type RuNameEntry = string | { readonly name: string; readonly abbr?: string };

/** One built names file: an entity id to its entry. */
export type RuNames = Readonly<Record<string, RuNameEntry>>;

/** The part of an entity this join touches. */
interface Nameable {
  readonly id: string;
  readonly name: { readonly en?: string; readonly ru?: string };
  readonly abbr?: { readonly en?: string; readonly ru?: string };
}

/**
 * The entities with `name.ru` (and `abbr.ru` of an ability) set from the names. An entity with no
 * entry is returned as it is, so it keeps `name.en` alone. An id no entity has is ignored here: the
 * build already refuses it. Neither the entities nor the names are changed.
 */
export function withRussianNames<T extends Nameable>(entities: readonly T[], names: RuNames): T[] {
  return entities.map((entity) => {
    if (!Object.hasOwn(names, entity.id)) return entity;
    const entry = names[entity.id] as RuNameEntry;
    const name = typeof entry === 'string' ? entry : entry.name;
    const abbr = typeof entry === 'string' ? undefined : entry.abbr;
    return {
      ...entity,
      name: { ...entity.name, ru: name },
      ...(abbr !== undefined &&
        entity.abbr !== undefined && { abbr: { ...entity.abbr, ru: abbr } }),
    };
  });
}

/** The built names files, found by a glob so no manifest lists them: `built/names/ru/<pack>/<type>.json`. */
const FILES = import.meta.glob<{ default: RuNames }>('../built/names/ru/*/*.json');

/**
 * Every Russian name built for one pack, all types in one map. Loaded on request: a person who
 * never turns Russian on never fetches a file. A file that did not load is reported and left out.
 */
export async function loadRussianNames(
  pack: string,
  onError: (error: unknown) => void = () => {},
): Promise<RuNames> {
  const wanted = Object.entries(FILES).filter(([path]) => path.includes(`/names/ru/${pack}/`));
  const settled = await Promise.allSettled(wanted.map(([, load]) => load()));
  const all: Record<string, RuNameEntry> = {};
  for (const each of settled) {
    if (each.status === 'fulfilled') Object.assign(all, each.value.default);
    else onError(each.reason);
  }
  return all;
}
