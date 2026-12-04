import 'fake-indexeddb/auto';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { installBuiltInPacks } from '../src/content/packs';
import { addBookmark, isBookmarked, removeBookmark } from '../src/db/bookmarks';
import { db, GrimoireDb } from '../src/db/db';
import '../src/i18n';
import { type Listed, listedFor } from '../src/library/list';
import { topicDef } from '../src/library/topic';
import { EntryWindow } from '../src/library/windows/EntryWindow';
import { RuleWindow } from '../src/quickRules/RuleWindow';
import { BookmarkButton } from '../src/shared/BookmarkButton';

// CONT-55: the bookmark button and the row it keeps. The names are invented, never rules text.

const opened: GrimoireDb[] = [];
afterEach(async () => {
  await db.bookmarks.clear();
  for (const each of opened.splice(0)) {
    each.close();
    await GrimoireDb.delete(each.name);
  }
});

describe('CONT-55 the bookmark row', () => {
  it('marks an id once, keeping its kind and the time it was marked', async () => {
    const at = new Date('2026-12-04T10:00:00Z');
    const first = await addBookmark('test:spell/a', 'entry', at);
    expect(first).toEqual({
      id: 'test:spell/a',
      kind: 'entry',
      addedAt: '2026-12-04T10:00:00.000Z',
    });
    const again = await addBookmark('test:spell/a', 'entry', new Date('2026-12-05T10:00:00Z'));
    expect(again).toEqual(first);
    expect(await db.bookmarks.count()).toBe(1);
    expect(await isBookmarked('test:spell/a')).toBe(true);
  });

  it('keeps an entry and a rule as two kinds in one table', async () => {
    await addBookmark('test:spell/a', 'entry');
    await addBookmark('test:rule/b', 'rule');
    expect((await db.bookmarks.toArray()).map((row) => row.kind).sort()).toEqual(['entry', 'rule']);
  });

  it('removes the mark, and removing an id with none changes nothing', async () => {
    await addBookmark('test:spell/a', 'entry');
    await removeBookmark('test:spell/a');
    expect(await isBookmarked('test:spell/a')).toBe(false);
    await removeBookmark('test:spell/a');
    expect(await db.bookmarks.count()).toBe(0);
  });

  it('keeps the mark of one id when another is removed', async () => {
    await addBookmark('test:spell/a', 'entry');
    await addBookmark('test:spell/b', 'entry');
    await removeBookmark('test:spell/a');
    expect((await db.bookmarks.toArray()).map((row) => row.id)).toEqual(['test:spell/b']);
  });

  it('takes a table of its own, so a test never touches the app database', async () => {
    const other = new GrimoireDb('cont-55-other');
    opened.push(other);
    await addBookmark('test:spell/a', 'entry', new Date(), other.bookmarks);
    expect(await isBookmarked('test:spell/a', other.bookmarks)).toBe(true);
    expect(await isBookmarked('test:spell/a')).toBe(false);
  });
});

describe('CONT-55 the bookmark button', () => {
  it('is a toggle button named "Bookmark" and not pressed before any mark is read', () => {
    const html = renderToStaticMarkup(<BookmarkButton id="test:spell/a" kind="entry" />);
    expect(html).toContain('aria-label="Bookmark"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('data-bookmark="off"');
    expect(html).not.toContain('role="status"');
  });
});

describe('CONT-55 where the button sits', () => {
  const { packs } = installBuiltInPacks();
  const listed = listedFor(topicDef('spells'), packs);
  const entry: Listed | undefined = listed[0];
  if (entry === undefined) throw new Error('The mini-pack has no spell.');

  it('is in the entry window, beside Share', () => {
    const html = renderToStaticMarkup(
      <EntryWindow
        entry={entry}
        def={topicDef('spells')}
        say={() => ''}
        onClose={() => undefined}
      />,
    );
    expect(html).toContain('aria-label="Bookmark"');
    expect(html.indexOf('aria-label="Share"')).toBeLessThan(html.indexOf('aria-label="Bookmark"'));
  });

  it('is not in the entry window of an address the library does not hold', () => {
    const html = renderToStaticMarkup(
      <EntryWindow
        entry={undefined}
        def={topicDef('spells')}
        say={() => ''}
        onClose={() => undefined}
      />,
    );
    expect(html).not.toContain('aria-label="Bookmark"');
  });

  it('is in the rule window, before Close', () => {
    const html = renderToStaticMarkup(
      <RuleWindow
        rule={{
          id: 'test:rule/grip',
          name: { en: 'Grip' },
          source: { pack: 'test' },
          topic: 'hold',
        }}
        topicName="Hold"
        packs={[]}
        onClose={() => undefined}
        onBack={() => undefined}
      />,
    );
    expect(html).toContain('aria-label="Bookmark"');
    expect(html.indexOf('aria-label="Bookmark"')).toBeLessThan(
      html.lastIndexOf('aria-label="Close"'),
    );
  });
});
