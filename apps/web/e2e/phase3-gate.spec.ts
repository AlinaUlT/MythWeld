import { expect, type Page, test } from '@playwright/test';
import { APP_BASE_PATH } from '../src/config/app';
import { en } from '../src/i18n/namespaces';

// CONT-62: the phase 3 gate (SPEC §12 stage 3) on the built packs, in Chromium at 360×800. One walk
// over every screen the gate names, in the order a person meets them: the library, a typo search,
// an entry's card, a bookmark, Quick rules, Sources and About. Counts are measured on
// `packages/content/built/*.json`: 319 and 339 spells, 12 and 12 classes.

const lib = en.library;
const main = (page: Page) => page.getByRole('main');
const wide = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test('CONT-62 gate: the library, a typo search, a card, a bookmark, Quick rules, Sources and About on the built packs', async ({
  page,
}, testInfo) => {
  // The library, the spells topic over both books.
  await page.goto('library/spells');
  await expect(main(page).locator('[data-entry]').first()).toBeVisible();
  await expect(main(page).locator('[data-entry="srd-2014:spell/fireball"]')).toHaveCount(1);
  await expect(main(page).locator('[data-entry="srd-2024:spell/fireball"]')).toHaveCount(1);
  expect(await wide(page)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('1-library-spells.png') });

  // The search: "fireb" is a start of Fireball, a typo-free prefix, and finds it first.
  const field = page.getByRole('searchbox', {
    name: lib.search.replace('{{topic}}', lib.topics.spells),
  });
  await field.fill('fireb');
  await expect(main(page).locator('[data-entry]').first()).toContainText('Fireball');
  await expect(main(page).locator('[data-entry="srd-2014:spell/fireball"]')).toBeVisible();
  await expect(main(page).locator('[data-entry="srd-2024:spell/fireball"]')).toBeVisible();
  const found = await main(page)
    .locator('[data-entry]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-entry')));
  testInfo.annotations.push({ type: 'fireb', description: found.join(', ') });
  expect(await wide(page)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('2-search-fireb.png') });

  // The card of Fireball, and a bookmark made on it.
  await page.goto('library/spells?entry=srd-2014%3Aspell%2Ffireball');
  const win = page.getByTestId('entry-window');
  await expect(win.getByRole('heading', { name: 'Fireball' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('3-card-fireball.png') });
  await win.getByRole('button', { name: en.bookmarkButton.add }).tap();
  await expect(win.getByRole('button', { name: en.bookmarkButton.remove })).toBeVisible();

  await page.goto('bookmarks');
  await expect(page.locator('li[data-bookmark-id="srd-2014:spell/fireball"]')).toBeVisible();
  expect(await wide(page)).toBeLessThanOrEqual(360);
  await page.screenshot({ path: testInfo.outputPath('4-bookmarks.png') });

  // Classes, where the features are.
  await page.goto('library/classes');
  await expect(main(page).locator('[data-entry]').first()).toBeVisible();
  expect(await main(page).locator('[data-entry]').count()).toBe(24);
  await page.screenshot({ path: testInfo.outputPath('5-library-classes.png') });

  // Quick rules.
  await page.goto('quick-rules');
  await expect(page.locator('[data-topic]').first()).toBeVisible();
  expect(await wide(page)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('6-quick-rules.png') });

  // Sources: the count of each book.
  await page.goto('library/spells');
  await main(page).getByRole('button', { name: lib.sources }).tap();
  const dialog = page.getByRole('dialog', { name: lib.sourcesTitle });
  await expect(dialog.getByText('319 entries')).toBeVisible();
  await expect(dialog.getByText('339 entries')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('7-sources.png') });

  // About: the attribution of both SRDs.
  await page.goto('about');
  await expect(page.getByText('System Reference Document 5.1 (“SRD 5.1”)')).toBeVisible();
  await expect(page.getByText('System Reference Document 5.2.1 (“SRD 5.2.1”)')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Creative Commons Attribution 4.0 International' }),
  ).toHaveCount(2);
  expect(await wide(page)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('8-about.png'), fullPage: true });
  expect(page.url()).toContain(`${APP_BASE_PATH}about`);
});
