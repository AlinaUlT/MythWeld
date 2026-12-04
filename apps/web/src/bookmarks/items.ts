// CONT-56: what the Bookmarks page lists (ADR 013 item 17). Pure: the stored rows and the packs go
// in, the cards come out. A row names an entry or a rule by id (CONT-55); the name, the source and
// the address of its window are read from the packs. A row whose id no pack holds is kept as a
// `missing` card, never dropped, so the person can still remove it (SPEC §8.2).
import type { AppEntity, InstalledPack } from '../content/packs';
import type { BookmarkRow } from '../db/db';
import { nameOf } from '../library/list';
import { topicDef } from '../library/topic';
import { type LibraryTopic, libraryPath, libraryTopics } from '../shell/routes';
import { quickRulesRuleHref } from './href';

/** A bookmark found in the packs: where it sits, and the address of its window. */
export interface FoundBookmark {
  readonly name: string;
  readonly pack: InstalledPack;
  /** The library topic of an entry, or the key of a rule's Quick rules topic. */
  readonly topic: string;
  readonly href: string;
}

/** One card: the stored row, and what the packs say about it; none, the id is missing. */
export interface BookmarkItem {
  readonly row: BookmarkRow;
  readonly found?: FoundBookmark;
}

/** The first library topic that lists `entity`, in the picker's order. */
export function topicOfEntry(entity: AppEntity): LibraryTopic | undefined {
  return libraryTopics.find((topic) => topicDef(topic).includes(entity));
}

/** The address that opens an entry over its topic's list (`entry` in the address, CONT-19). */
export const entryHref = (topic: LibraryTopic, id: string): string =>
  `${libraryPath(topic)}?${new URLSearchParams({ entry: id }).toString()}`;

function findEntity(packs: readonly InstalledPack[], id: string) {
  for (const pack of packs) {
    const entity = pack.pack.entities.find((each) => each.id === id);
    if (entity !== undefined) return { entity, pack };
  }
  return undefined;
}

/** Reads one row against the packs. A row of the wrong kind for its id counts as missing. */
export function itemOf(row: BookmarkRow, packs: readonly InstalledPack[]): BookmarkItem {
  const hit = findEntity(packs, row.id);
  if (hit === undefined) return { row };
  const { entity, pack } = hit;
  if (row.kind === 'rule') {
    if (entity.type !== 'rule') return { row };
    return {
      row,
      found: {
        name: nameOf(entity),
        pack,
        topic: entity.topic,
        href: quickRulesRuleHref(entity.topic, entity.id),
      },
    };
  }
  const topic = topicOfEntry(entity);
  if (topic === undefined) return { row };
  return {
    row,
    found: { name: nameOf(entity), pack, topic, href: entryHref(topic, entity.id) },
  };
}

/** The page's cards, in the order the rows are given (newest first). */
export const itemsOf = (rows: readonly BookmarkRow[], packs: readonly InstalledPack[]) =>
  rows.map((row) => itemOf(row, packs));
