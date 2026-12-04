import 'fake-indexeddb/auto';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { entryHref, itemOf, itemsOf, topicOfEntry } from '../src/bookmarks/items';
import { type InstalledPack, installBuiltInPacks } from '../src/content/packs';
import { addBookmark, listBookmarks } from '../src/db/bookmarks';
import { type BookmarkRow, db } from '../src/db/db';
import '../src/i18n';
import { BookmarksPage } from '../src/pages/BookmarksPage';

// CONT-56: the Bookmarks page's list. The mini-pack's Bless (SHEET-08) stands for an entry; the
// rule and its topic are invented, never rules text.

afterEach(async () => {
  await db.bookmarks.clear();
});

const built = installBuiltInPacks().packs;
const invented = {
  origin: 'builtIn',
  pack: {
    id: 'p-test',
    ruleset: '2024',
    title: { en: 'p-test' },
    entities: [
      { id: 'p-test:ruleTopic/alpha', type: 'ruleTopic', key: 'alpha', name: { en: 'Alpha' } },
      { id: 'p-test:rule/sneaking', type: 'rule', topic: 'alpha', name: { en: 'Sneaking' } },
    ],
  },
} as unknown as InstalledPack;
const packs = [...built, invented];

const row = (id: string, kind: BookmarkRow['kind'], addedAt: string): BookmarkRow => ({
  id,
  kind,
  addedAt,
});

describe('CONT-56 the rows, newest first', () => {
  it('lists the newest first and breaks a tie by id', async () => {
    await db.bookmarks.bulkPut([
      row('b', 'entry', '2026-12-04T10:00:00.000Z'),
      row('c', 'entry', '2026-12-04T12:00:00.000Z'),
      row('a', 'entry', '2026-12-04T10:00:00.000Z'),
    ]);
    expect((await listBookmarks()).map((each) => each.id)).toEqual(['c', 'a', 'b']);
  });

  it('lists nothing for an empty table', async () => {
    expect(await listBookmarks()).toEqual([]);
    await addBookmark('x', 'rule');
    expect(await listBookmarks()).toHaveLength(1);
  });
});

describe('CONT-56 a row read against the packs', () => {
  it('finds an entry, its source, its topic and the address of its window', () => {
    const item = itemOf(row('srd-2014:spell/bless', 'entry', 't'), packs);
    expect(item.found?.name).toBe('Bless');
    expect(item.found?.topic).toBe('spells');
    expect(item.found?.pack.pack.id).toBe('srd-2014');
    expect(item.found?.href).toBe('/library/spells?entry=srd-2014%3Aspell%2Fbless');
    expect(entryHref('spells', 'srd-2014:spell/bless')).toBe(item.found?.href);
  });

  it('finds a rule and the Quick rules address of its topic', () => {
    const item = itemOf(row('p-test:rule/sneaking', 'rule', 't'), packs);
    expect(item.found?.name).toBe('Sneaking');
    expect(item.found?.topic).toBe('alpha');
    expect(item.found?.href).toBe('/quick-rules?topic=alpha&rule=p-test%3Arule%2Fsneaking');
  });

  it('keeps an id no pack holds, and a row of the wrong kind, as missing', () => {
    expect(itemOf(row('gone:spell/x', 'entry', 't'), packs).found).toBeUndefined();
    expect(itemOf(row('srd-2014:spell/bless', 'rule', 't'), packs).found).toBeUndefined();
    expect(itemOf(row('p-test:rule/sneaking', 'entry', 't'), packs).found).toBeUndefined();
    expect(itemOf(row('p-test:ruleTopic/alpha', 'entry', 't'), packs).found).toBeUndefined();
  });

  it('keeps the order it is given', () => {
    const rows = [
      row('p-test:rule/sneaking', 'rule', '2'),
      row('srd-2014:spell/bless', 'entry', '1'),
    ];
    expect(itemsOf(rows, packs).map((item) => item.row.id)).toEqual(rows.map((each) => each.id));
  });

  it('puts an entry in the first library topic that lists it', () => {
    const bless = built.flatMap((pack) => pack.pack.entities).find((e) => e.type === 'spell');
    expect(bless && topicOfEntry(bless)).toBe('spells');
    const monsterless = invented.pack.entities[1];
    expect(monsterless && topicOfEntry(monsterless)).toBeUndefined();
  });
});

describe('CONT-56 the page', () => {
  it('draws the frame with the title and the back arrow before the rows are read', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <BookmarksPage />
      </MemoryRouter>,
    );
    expect(html).toContain('Bookmarks');
    expect(html).toContain('href="/player"');
    expect(html).not.toContain('Nothing bookmarked yet');
  });
});
