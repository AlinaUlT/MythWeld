import { expect, type Page, test } from '@playwright/test';

// CONT-48: the Feats topic at 360×800, over the built-in mini-packs (SHEET-08): SRD 5.2.1 holds
// Alert and Savage Attacker (origin) and Defense (fighting style). Read from the pack file.

const main = (page: Page) => page.getByRole('main');
const entries = (page: Page) => main(page).locator('[data-entry]');

test('CONT-48 the feats are grouped by category', async ({ page }, testInfo) => {
  await page.goto('library/feats');
  await expect(main(page).getByRole('heading', { level: 2 })).toHaveText([
    'Origin',
    'Fighting Style',
  ]);
  await expect(entries(page)).toHaveCount(3);
  await expect(entries(page).nth(0)).toContainText('Alert');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('feats-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('feats-light.png') });
});

test('CONT-48 a category in the address narrows the feats', async ({ page }) => {
  await page.goto('library/feats?f.category=fightingStyle');
  await expect(entries(page)).toHaveCount(1);
  await expect(entries(page).nth(0)).toContainText('Defense');
});
