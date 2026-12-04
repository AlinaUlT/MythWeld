import { expect, type Page, test } from '@playwright/test';
import { APP_BASE_PATH, APP_NAME } from '../src/config/app';
import { DB_NAME } from '../src/db/db';
import { en } from '../src/i18n/namespaces';

// Every page but the start page: its path, its title, and where its back arrow goes.
const pages = [
  { path: 'player', title: en.player.title, back: '' },
  { path: 'characters', title: en.characters.title, back: 'player' },
  { path: 'characters/new', title: en.create.title, back: 'characters' },
  { path: 'characters/golden-b', title: en.sheet.title, back: 'characters' },
  { path: 'dice', title: en.dice.title, back: 'player' },
  { path: 'settings', title: en.settings.title, back: '' },
  // CONT-03: the phase 3 pages, each with its title and a back arrow, empty until its row fills it.
  // CONT-18: the library's title is its topic's; `library` itself opens the first topic (library.spec.ts).
  { path: 'library/spells', title: en.library.topics.spells, back: 'player' },
  { path: 'library/monsters', title: en.library.topics.monsters, back: 'player' },
  { path: 'quick-rules', title: en.quickRules.title, back: 'player' },
  { path: 'bookmarks', title: en.bookmarks.title, back: 'player' },
  { path: 'sources', title: en.sources.title, back: 'player' },
  { path: 'about', title: en.aboutApp.title, back: 'settings' },
];

const back = (page: Page) => page.getByRole('link', { name: en.common.back, exact: true });
const gear = (page: Page) => page.getByRole('link', { name: en.common.settings });

async function expectControlSize(page: Page, name: string) {
  // SHEET-87: wait for the control before measuring it; boundingBox() alone does not wait.
  const control = page.getByRole('main').getByLabel(name, { exact: true });
  await expect(control).toBeVisible();
  const box = await control.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
}

test('SHEET-11 the start page shows Player and DM, and no bottom bar', async ({
  page,
}, testInfo) => {
  await page.goto('./');
  await expect(page).toHaveURL(APP_BASE_PATH);
  await expect(page.locator('html')).toHaveClass('dark');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(APP_NAME);
  await expect(page.getByText(en.start.system)).toBeVisible();
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await expect(back(page)).toHaveCount(0);
  await expectControlSize(page, en.common.settings);

  const player = page.getByRole('link', { name: en.start.player.title });
  await expect(player).toHaveAttribute('href', `${APP_BASE_PATH}player`);
  await expect(player).toContainText(en.start.player.hint);
  // The DM side is shown as coming later, and opens nothing.
  await expect(page.getByText(en.start.dm.title, { exact: true })).toBeVisible();
  await expect(page.getByText(en.common.comingLater)).toBeVisible();
  await expect(page.getByRole('link')).toHaveCount(2);

  // Nothing is wider than the phone.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('start-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('start-light.png') });

  // The start page shows on every start (ADR 008 "Still open").
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(APP_NAME);
});

test('SHEET-11 Player opens the player page, and its back arrow returns', async ({
  page,
}, testInfo) => {
  await page.goto('./');
  await page.getByRole('link', { name: en.start.player.title }).tap();
  await expect(page).toHaveURL('player');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.player.title);
  await expectControlSize(page, en.common.back);
  await expectControlSize(page, en.common.settings);
  await page.screenshot({ path: testInfo.outputPath('player.png') });
  await back(page).tap();
  await expect(page).toHaveURL(APP_BASE_PATH);
});

test('SHEET-11 every screen has its route, its title and a back arrow', async ({ page }) => {
  for (const { path, title, back: to } of pages) {
    await page.goto(path);
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(back(page)).toHaveAttribute('href', `${APP_BASE_PATH}${to}`);
    await expectControlSize(page, en.common.back);
  }
});

test('SHEET-11 the gear opens Settings, whose back arrow returns where it came from', async ({
  page,
}, testInfo) => {
  await page.goto('player');
  await gear(page).tap();
  await expect(page).toHaveURL('settings');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.settings.title);
  await page.screenshot({ path: testInfo.outputPath('settings.png') });
  await page.getByRole('button', { name: en.common.back }).tap();
  await expect(page).toHaveURL('player');
});

test('SHEET-11 an unknown path opens the start page', async ({ page }) => {
  await page.goto('no-such-page');
  await expect(page).toHaveURL(APP_BASE_PATH);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(APP_NAME);
});

/** Puts rows into the characters table without Dexie; the page counts any row. */
function putCharacters({ name, ids }: { name: string; ids: string[] }) {
  return new Promise<void>((resolve, reject) => {
    const request = indexedDB.open(name);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const opened = request.result;
      const transaction = opened.transaction('characters', 'readwrite');
      for (const id of ids) transaction.objectStore('characters').put({ id, name: id });
      transaction.oncomplete = () => {
        opened.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error);
    };
  });
}

test('SHEET-12 the player page shows its six sections', async ({ page }, testInfo) => {
  await page.goto('player');
  const main = page.getByRole('main');
  const titles = [
    en.player.characters.title,
    en.player.sources.title,
    en.player.library.title,
    en.player.dice.title,
    en.player.quickRules.title,
    en.player.bookmarks.title,
  ];
  for (const title of titles) {
    const tile = main.getByText(title, { exact: true });
    await expect(tile).toBeVisible();
    expect((await tile.locator('..').boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
  // CONT-03: all six open a page; none is coming later.
  await expect(page.getByRole('link')).toHaveCount(8);
  await expect(main.getByText(en.common.comingLater)).toHaveCount(0);
  for (const [name, path] of [
    [en.player.sources.title, 'sources'],
    [en.player.library.title, 'library'],
    [en.player.quickRules.title, 'quick-rules'],
    [en.player.bookmarks.title, 'bookmarks'],
  ] as const) {
    await expect(page.getByRole('link', { name })).toHaveAttribute(
      'href',
      `${APP_BASE_PATH}${path}`,
    );
  }
  await expect(page.getByRole('link', { name: en.player.dice.title })).toHaveAttribute(
    'href',
    `${APP_BASE_PATH}dice`,
  );
  const characters = page.getByRole('link', { name: en.player.characters.title });
  await expect(characters).toHaveAttribute('href', `${APP_BASE_PATH}characters`);
  await expect(characters).toContainText('No characters yet');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

  await page.evaluate(putCharacters, { name: DB_NAME, ids: ['first', 'second'] });
  await page.reload();
  await expect(characters).toContainText('2 characters');
  await page.screenshot({ path: testInfo.outputPath('player-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('player-light.png') });

  await characters.tap();
  await expect(page).toHaveURL('characters');
});

test('CONT-03 each phase 3 tile opens its page, and the back arrow returns to the player page', async ({
  page,
}) => {
  for (const [name, path, title, empty] of [
    // CONT-57: Sources is filled.
    [en.player.sources.title, 'sources', en.sources.title, false],
    // CONT-18: the library is filled; its tile opens the first topic.
    [en.player.library.title, 'library/spells', en.library.topics.spells, false],
    // CONT-53: Quick rules is filled.
    [en.player.quickRules.title, 'quick-rules', en.quickRules.title, false],
    // CONT-56: Bookmarks is filled.
    [en.player.bookmarks.title, 'bookmarks', en.bookmarks.title, false],
  ] as const) {
    await page.goto('player');
    await page.getByRole('link', { name }).tap();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    // Empty until its row fills it: the header, and nothing in the page below it.
    if (empty) await expect(page.getByRole('main').locator('> :not(header)')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await back(page).tap();
    await expect(page).toHaveURL('player');
  }
});
