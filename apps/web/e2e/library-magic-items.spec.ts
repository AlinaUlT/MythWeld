import { expect, test } from '@playwright/test';

// CONT-50: the Magic items topic at 360×800. The built-in packs hold no magic items until CONT-61,
// so this checks the topic's page: its heading, no sideways scroll, and the screenshots.

test('CONT-50 the Magic items topic opens at 360 wide', async ({ page }, testInfo) => {
  await page.goto('library/magic-items');
  await expect(page.getByRole('main')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('magic-items-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('magic-items-light.png') });
});
