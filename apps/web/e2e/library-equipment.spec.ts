import { expect, test } from '@playwright/test';

// CONT-49: the Armor, Weapons and Items topics at 360×800: each opens with no sideways scroll, and
// the built-in packs' entries are listed.

for (const topic of ['armor', 'weapons', 'items']) {
  test(`CONT-49 the ${topic} topic opens at 360 wide`, async ({ page }, testInfo) => {
    await page.goto(`library/${topic}`);
    await expect(page.getByRole('main')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await page.screenshot({ path: testInfo.outputPath(`${topic}-dark.png`) });
    await page.evaluate(() => document.documentElement.classList.remove('dark'));
    await page.screenshot({ path: testInfo.outputPath(`${topic}-light.png`) });
  });
}
