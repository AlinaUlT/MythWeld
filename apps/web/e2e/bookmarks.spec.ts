import { expect, test } from '@playwright/test';
import { en } from '../src/i18n/namespaces';

// CONT-56: the Bookmarks page, in Chromium at 360×800, over the built-in mini-packs (SHEET-08).
// A bookmark made in an entry's window is listed; its card opens the window again; the card's
// button removes it; the list is empty again after a reload.

const b = en.bookmarks;
const bless = 'srd-2014:spell/bless';

test('CONT-56 a bookmark is listed, opens its window, and is removed from the page', async ({
  page,
}, testInfo) => {
  await page.goto('bookmarks');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(b.title);
  await expect(page.getByText(b.empty)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('bookmarks-empty.png') });

  await page.goto('library/spells?entry=srd-2014%3Aspell%2Fbless');
  await page.getByTestId('entry-window').getByRole('button', { name: en.bookmarkButton.add }).tap();
  await expect(
    page.getByTestId('entry-window').getByRole('button', { name: en.bookmarkButton.remove }),
  ).toBeVisible();

  await page.goto('bookmarks');
  const item = page.locator(`li[data-bookmark-id="${bless}"]`);
  await expect(item).toBeVisible();
  await expect(item).toContainText('Bless');
  await expect(item).toContainText('2014');
  await expect(item).toContainText('Spells');
  await expect(page.getByText('1 bookmark', { exact: true })).toBeVisible();
  const box = await item.getByRole('button').boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await page.screenshot({ path: testInfo.outputPath('bookmarks-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('bookmarks-light.png') });

  await item.getByRole('link').tap();
  await expect(page).toHaveURL(/library\/spells\?entry=/);
  await expect(page.getByTestId('entry-window')).toBeVisible();

  await page.goto('bookmarks');
  await page.locator(`li[data-bookmark-id="${bless}"]`).getByRole('button').tap();
  await expect(page.getByText(b.empty)).toBeVisible();
  await page.reload();
  await expect(page.getByText(b.empty)).toBeVisible();
});
