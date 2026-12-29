// RU-25: the Russian text of an entry, read on demand (SPEC §5.7). A language other than English
// has overlays: files of long texts, one per group of a pack (`built/ru/<pack>/<group>.json`). When
// an entry of language `ru` is opened (or a list shows its summary), the group that holds it is
// loaded, one group at a time, and its texts are kept by entity id. `descriptionOf` joins them onto
// the entity, so `textIn` picks `text.ru`. No file lists which group holds which entity (no
// manifest, RU-24): the groups of the entry's pack load in their fixed order until one holds it.
// A person who never turns Russian on never loads a file. The service worker precaches the files
// (RU-25 §4), so an opened entry reads offline.
import { type OverlaySource, type RuFields, russianOverlays } from '@grimoire/content/ru-overlay';
import { parseEntityId } from '@grimoire/schema';
import { useEffect, useSyncExternalStore } from 'react';

/** The overlay source of each language that has one. */
const SOURCES: Record<string, OverlaySource> = { ru: russianOverlays };

interface Language {
  /** Every loaded entity id to its fields. */
  texts: Map<string, RuFields>;
  /** The groups of a pack not yet taken, in order. Made at the first request for the pack. */
  queue: Map<string, string[]>;
  /** How many groups of a pack are loading now. */
  loading: Map<string, number>;
}

const loaded = new Map<string, Language>();
const listeners = new Set<() => void>();
let version = 0;
let overrides: Record<string, OverlaySource> = {};

function changed() {
  version += 1;
  for (const listener of listeners) listener();
}

function sourceOf(language: string): OverlaySource | undefined {
  return overrides[language] ?? SOURCES[language];
}

function stateOf(language: string): Language {
  let state = loaded.get(language);
  if (state === undefined) {
    state = { texts: new Map(), queue: new Map(), loading: new Map() };
    loaded.set(language, state);
  }
  return state;
}

/** The fields the overlay of `language` has for the entity, once loaded. */
export function overlayFieldsOf(language: string, id: string): RuFields | undefined {
  return loaded.get(language)?.texts.get(id);
}

/**
 * True when no text for the entity can still arrive: its texts are in, no group of its pack is left
 * or loading, or the language has no overlays. RU-26's EN badge waits for this.
 */
export function overlaySettled(language: string, id: string): boolean {
  const source = sourceOf(language);
  const pack = parseEntityId(id)?.pack;
  if (source === undefined || pack === undefined) return true;
  const state = loaded.get(language);
  if (state?.texts.has(id)) return true;
  if ((state?.loading.get(pack) ?? 0) > 0) return false;
  return (state?.queue.get(pack) ?? source.groups(pack)).length === 0;
}

/**
 * Loads the groups of the entity's pack, one after another, until the entity's texts are in. It
 * resolves when they are, or when no group is left. A group that fails to load is logged and
 * skipped: the entry shows its English text (SPEC §8.2, "missing is not broken").
 */
export async function requestOverlay(language: string, id: string): Promise<void> {
  const source = sourceOf(language);
  const pack = parseEntityId(id)?.pack;
  if (source === undefined || pack === undefined) return;
  const state = stateOf(language);
  let queue = state.queue.get(pack);
  if (queue === undefined) {
    queue = [...source.groups(pack)];
    state.queue.set(pack, queue);
  }
  while (!state.texts.has(id) && queue.length > 0) {
    const group = queue.shift() as string;
    state.loading.set(pack, (state.loading.get(pack) ?? 0) + 1);
    try {
      const texts = await source.load(pack, group);
      for (const [entityId, fields] of Object.entries(texts)) state.texts.set(entityId, fields);
    } catch (error) {
      console.error(error);
    } finally {
      state.loading.set(pack, (state.loading.get(pack) ?? 1) - 1);
      // A failed group redraws too: the entry may have just run out of groups (RU-26).
      changed();
    }
  }
}

/**
 * Asks for the overlay of `ids` in `language` and draws again when a group arrives. Nothing
 * loads for English. Call it where an entry's description is drawn.
 */
export function useOverlay(language: string, ids: readonly (string | undefined)[]): void {
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => version,
    () => version,
  );
  const key = ids.join('|');
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for `ids`.
  useEffect(() => {
    for (const id of ids) if (id !== undefined) void requestOverlay(language, id);
  }, [language, key]);
}

/** Tests: use these groups for a language, and forget what was loaded. */
export function setOverlaySourcesForTest(sources: Record<string, OverlaySource> = {}): void {
  overrides = sources;
  loaded.clear();
  changed();
}
