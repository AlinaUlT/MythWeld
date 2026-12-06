import { expect, type Page, test } from '@playwright/test';

// CONT-46: the Species topic at 360×800, over the built-in packs: SRD 5.1 holds nine races, with the dwarf
// (medium, walks 25); SRD 5.2.1 holds nine species, with the human (medium or small, walks 30,
// humanoid). The values are those of the
// pack files, not read from the page.

const main = (page: Page) => page.getByRole('main');
const entries = (page: Page) => main(page).locator('[data-entry]');

test('CONT-46 the list has a Races heading for 2014 and a Species heading for 2024', async ({
  page,
}, testInfo) => {
  await page.goto('library/species');
  await expect(main(page).getByRole('heading', { level: 2 })).toHaveText([
    'Races (2014)',
    'Species (2024)',
  ]);
  await expect(entries(page)).toHaveCount(18);
  const dwarf = main(page).locator('[data-entry="srd-2014:species/dwarf"]');
  await expect(dwarf).toContainText('Medium · 25 ft.');
  const human = main(page).locator('[data-entry="srd-2024:species/human"]');
  await expect(human).toContainText('Medium, Small · 30 ft.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('species-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('species-light.png') });
});

test('CONT-46 a species opens with its type line and its box', async ({ page }, testInfo) => {
  await page.goto('library/species?entry=srd-2024%3Aspecies%2Fhuman');
  const win = page.getByTestId('entry-window');
  await expect(win.getByRole('heading', { name: 'Human', level: 2 })).toBeVisible();
  await expect(win.getByText('Species, 2024 rules')).toBeVisible();
  await expect(win.getByText('Walking speed')).toBeVisible();
  await expect(win.getByText('30 ft.')).toBeVisible();
  await expect(win.getByText('Humanoid')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('species-window.png') });
  await page.goto('library/species?entry=srd-2014%3Aspecies%2Fdwarf');
  await expect(win.getByText('Race, 2014 rules')).toBeVisible();
  await expect(win.getByText('25 ft.')).toBeVisible();
});

test('CONT-46 an edition in the address shows only its entries', async ({ page }) => {
  await page.goto('library/species?edition=2014');
  await expect(entries(page)).toHaveCount(9);
  await expect(main(page).locator('[data-entry="srd-2014:species/dwarf"]')).toContainText('Dwarf');
  await expect(main(page).locator('[data-entry^="srd-2024"]')).toHaveCount(0);
});
