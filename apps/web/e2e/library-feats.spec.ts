import { expect, type Page, test } from '@playwright/test';

// CONT-48: the Feats topic at 360×800, over the built-in full packs: SRD 5.2.1 holds 17 feats (4 origin,
// 2 general, 4 fighting style, 7 epic boon) and SRD 5.1 holds 1 feat, which has no category.

const main = (page: Page) => page.getByRole('main');
const entries = (page: Page) => main(page).locator('[data-entry]');

test('CONT-48 the feats are grouped by category', async ({ page }, testInfo) => {
  await page.goto('library/feats');
  await expect(main(page).getByRole('heading', { level: 2 })).toHaveText([
    'Origin',
    'General',
    'Fighting Style',
    'Epic Boon',
    'No category',
  ]);
  await expect(entries(page)).toHaveCount(18);
  await expect(entries(page).nth(0)).toContainText('Alert');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('feats-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('feats-light.png') });
});

test('CONT-48 a category in the address narrows the feats', async ({ page }) => {
  await page.goto('library/feats?f.category=fightingStyle');
  await expect(entries(page)).toHaveCount(5);
  // The four fighting style feats of SRD 5.2.1, and Grappler of SRD 5.1, which has no category and
  // is not narrowed away by the filter (the filter keeps an entry that has no value to match).
  await expect(entries(page).nth(1)).toContainText('Defense');
  await expect(main(page).locator('[data-entry^="srd-2024:feat/"]')).toHaveCount(4);
  await expect(main(page).locator('[data-entry="srd-2014:feat/grappler"]')).toHaveCount(1);
});
