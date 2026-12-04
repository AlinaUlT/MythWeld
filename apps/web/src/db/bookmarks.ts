// CONT-55: a bookmark is kept on the device, keyed by the id of the entry or rule it marks, so an
// entry has at most one (ADR 013 item 17, ADR 014 item 13). The bookmark button reads and writes it
// here; the Bookmarks page (CONT-56) lists it, newest first. A write that finds the row already as asked changes
// nothing, so two taps in a row never throw.
import { type BookmarkKind, type BookmarkRow, db, type GrimoireDb } from './db';

type Table = GrimoireDb['bookmarks'];

/** Whether `id` is bookmarked. */
export async function isBookmarked(id: string, table: Table = db.bookmarks): Promise<boolean> {
  return (await table.get(id)) !== undefined;
}

/** Bookmarks `id`; an id already bookmarked keeps its row and its time. */
export async function addBookmark(
  id: string,
  kind: BookmarkKind,
  now: Date = new Date(),
  table: Table = db.bookmarks,
): Promise<BookmarkRow> {
  const kept = await table.get(id);
  if (kept !== undefined) return kept;
  const row: BookmarkRow = { id, kind, addedAt: now.toISOString() };
  await table.put(row);
  return row;
}

/** Removes the bookmark of `id`; an id with none is left as it is. */
export async function removeBookmark(id: string, table: Table = db.bookmarks): Promise<void> {
  await table.delete(id);
}

/** Every bookmark, the newest first; rows marked in the same instant keep the id's order. */
export async function listBookmarks(table: Table = db.bookmarks): Promise<BookmarkRow[]> {
  const rows = await table.toArray();
  return rows.sort((a, b) =>
    a.addedAt === b.addedAt ? (a.id < b.id ? -1 : 1) : a.addedAt < b.addedAt ? 1 : -1,
  );
}
