/// <reference path="./vite-glob.d.ts" />
// RU-25: the Russian overlays, read by the app a group at a time (SPEC §5.7). A built overlay is
// `built/ru/<pack>/<group>.json` (RU-24, one per source file). The app finds the files with a
// lazy glob, so no manifest lists them, and a person who never turns Russian on never fetches one.
// This file is pure (no Node, no DOM): it joins an overlay's texts onto an entity.

/** One entity's Russian texts: a field (`text` or `summary`) to its text. */
export type RuFields = Readonly<Record<string, string>>;

/** The texts of one built overlay: an entity id to its fields. */
export type RuTexts = Readonly<Record<string, RuFields>>;

/** The part of an entity this join touches. */
interface Texted {
  readonly text?: object;
  readonly summary?: object;
}

/**
 * The entity with `text.ru` and `summary.ru` set from `fields`, the English kept. A field the
 * entity has no English for is still joined: the build refuses it, so it does not arise. The
 * entity is returned as it is when `fields` is missing or empty. Neither argument is changed.
 */
export function withRussianText<T extends Texted>(entity: T, fields: RuFields | undefined): T {
  if (fields === undefined) return entity;
  const joined: Record<string, unknown> = {};
  for (const field of ['text', 'summary'] as const) {
    const ru = Object.hasOwn(fields, field) ? fields[field] : undefined;
    if (ru !== undefined) joined[field] = { ...entity[field], ru };
  }
  return Object.keys(joined).length === 0 ? entity : { ...entity, ...joined };
}

/** What one built overlay file holds, as far as the join reads it. */
interface BuiltOverlay {
  readonly texts: RuTexts;
}

/** The built overlay files, found by a glob: `built/ru/<pack>/<group>.json`. */
const FILES = import.meta.glob<{ default: BuiltOverlay }>('../built/ru/*/*.json');

/** Where the overlay groups of a language are listed and loaded. The app's reader takes one. */
export interface OverlaySource {
  /** The groups of one pack, in a fixed order. */
  groups(pack: string): readonly string[];
  /** The texts of one group. A group that fails to load rejects. */
  load(pack: string, group: string): Promise<RuTexts>;
}

const PATH = /\/built\/ru\/([^/]+)\/([^/]+)\.json$/;

/** The groups of the built overlay files, sorted by pack and by group. */
function groupsByPack(files: readonly string[]): ReadonlyMap<string, readonly string[]> {
  const found = new Map<string, string[]>();
  for (const path of [...files].sort()) {
    const match = PATH.exec(path);
    if (match === null) continue;
    const [, pack, group] = match as unknown as [string, string, string];
    found.set(pack, [...(found.get(pack) ?? []), group]);
  }
  return found;
}

const GROUPS = groupsByPack(Object.keys(FILES));

/** The Russian overlay files this build carries. */
export const russianOverlays: OverlaySource = {
  groups: (pack) => GROUPS.get(pack) ?? [],
  async load(pack, group) {
    const path = `../built/ru/${pack}/${group}.json`;
    const load = FILES[path];
    if (load === undefined) throw new Error(`No Russian overlay file ${pack}/${group}.`);
    return (await load()).default.texts;
  },
};
