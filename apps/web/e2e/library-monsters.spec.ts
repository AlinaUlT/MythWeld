import { expect, test } from '@playwright/test';

// CONT-52: the Monsters topic at 360×800. The built-in packs hold no monsters until CONT-61, so this
// checks the topic's page: it opens, has no sideways scroll, and the screenshots.

test('CONT-52 the Monsters topic opens at 360 wide', async ({ page }, testInfo) => {
  await page.goto('library/monsters');
  await expect(page.getByRole('main')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('monsters-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('monsters-light.png') });
});
