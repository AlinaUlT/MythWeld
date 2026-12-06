import { expect, type Page, test } from '@playwright/test';

// CONT-47: the Backgrounds topic at 360×800, over the built-in full packs: SRD 5.1 holds
// one background, the Acolyte (Insight and Religion, two languages to pick, Shelter of the Faithful); SRD
// 5.2.1 holds the Soldier (three abilities to spread, Savage Attacker, Athletics and Intimidation,
// one tool to pick). The values are read from the pack files, not from the page.

const main = (page: Page) => page.getByRole('main');
const entry = (page: Page, id: string) => main(page).locator(`[data-entry="${id}"]`);
const windowOf = (page: Page) => page.getByTestId('entry-window');

test('CONT-47 the cards name the skills each background gives', async ({ page }, testInfo) => {
  await page.goto('library/backgrounds');
  await expect(main(page).locator('[data-entry]')).toHaveCount(5);
  await expect(entry(page, 'srd-2014:background/acolyte')).toContainText('Insight, Religion');
  await expect(entry(page, 'srd-2024:background/soldier')).toContainText('Athletics, Intimidation');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('backgrounds-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('backgrounds-light.png') });
});

test('CONT-47 a 2014 background opens with its feature and picks', async ({ page }) => {
  await page.goto('library/backgrounds?entry=srd-2014%3Abackground%2Facolyte');
  const win = windowOf(page);
  await expect(win.getByRole('heading', { name: 'Acolyte', level: 2 })).toBeVisible();
  await expect(win.getByText('Background', { exact: true })).toBeVisible();
  await expect(win).toContainText('Shelter of the Faithful');
  await expect(win).toContainText('Choose 2');
});

test('CONT-47 a 2024 background opens with its abilities, feat and tool pick', async ({
  page,
}, testInfo) => {
  await page.goto('library/backgrounds?entry=srd-2024%3Abackground%2Fsoldier');
  const win = windowOf(page);
  await expect(win).toContainText('Strength, Dexterity, Constitution');
  await expect(win).toContainText('Savage Attacker');
  await expect(win).toContainText('Choose 1');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('background-window.png') });
});
