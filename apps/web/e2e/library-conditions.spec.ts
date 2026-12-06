import { expect, type Page, test } from '@playwright/test';

// CONT-51: the Conditions topic at 360×800, over the built-in full packs: each SRD holds 15
// conditions; Exhaustion of SRD 5.2.1 has 6 levels. Counted on `packages/content/built/*.json`.

const main = (page: Page) => page.getByRole('main');

test('CONT-51 Exhaustion is listed with its levels', async ({ page }, testInfo) => {
  await page.goto('library/conditions');
  const entries = main(page).locator('[data-entry]');
  await expect(entries).toHaveCount(30);
  const exhaustion = main(page).locator('[data-entry="srd-2024:condition/exhaustion"]');
  await expect(exhaustion).toContainText('Exhaustion');
  await expect(exhaustion).toContainText('6 levels');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('conditions-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('conditions-light.png') });
});
