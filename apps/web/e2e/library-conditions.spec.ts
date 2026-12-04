import { expect, type Page, test } from '@playwright/test';

// CONT-51: the Conditions topic at 360×800, over the built-in mini-packs (SHEET-08): SRD 5.2.1
// holds Exhaustion, which has 6 levels. Read from the pack file.

const main = (page: Page) => page.getByRole('main');

test('CONT-51 Exhaustion is listed with its levels', async ({ page }, testInfo) => {
  await page.goto('library/conditions');
  const entries = main(page).locator('[data-entry]');
  await expect(entries).toHaveCount(1);
  await expect(entries.nth(0)).toContainText('Exhaustion');
  await expect(entries.nth(0)).toContainText('6 levels');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('conditions-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('conditions-light.png') });
});
