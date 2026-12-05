import { expect, type Page, test } from '@playwright/test';
import { en } from '../src/i18n/namespaces';

// CONT-43: the Spells topic at 360×800, over the built-in mini-packs (SHEET-08): SRD 5.1 holds two
// spells, Bless (level 1, enchantment, V S M, concentration) and Cure Wounds (level 1, evocation,
// V S). The values are read from the pack file's two spells, not from the page.

const main = (page: Page) => page.getByRole('main');
const entries = (page: Page) => main(page).locator('[data-entry]');

test('CONT-43 the spells are grouped by level, with their school and marks', async ({
  page,
}, testInfo) => {
  await page.goto('library/spells');
  await expect(main(page).getByRole('heading', { level: 2 })).toHaveText(['Level 1']);
  await expect(entries(page)).toHaveCount(2);
  await expect(entries(page).nth(0)).toContainText('Bless');
  await expect(entries(page).nth(0)).toContainText('Enchantment');
  await expect(entries(page).nth(0).locator('span >> text=/^[VSMCR]$/')).toHaveText([
    'V',
    'S',
    'M',
    'C',
  ]);
  await expect(entries(page).nth(1)).toContainText('Evocation');
  await expect(entries(page).nth(1).locator('span >> text=/^[VSMCR]$/')).toHaveText(['V', 'S']);
  await expect(main(page).getByRole('list', { name: en.library.legend })).toContainText(
    'Concentration',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('spells-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('spells-light.png') });
});

test('CONT-43 a filter in the address narrows the spells', async ({ page }) => {
  await page.goto('library/spells?f.school=enchantment');
  await expect(entries(page)).toHaveCount(1);
  await expect(entries(page).nth(0)).toContainText('Bless');
  await page.goto('library/spells?f.class=paladin&f.concentration=no');
  await expect(entries(page)).toHaveCount(1);
  await expect(entries(page).nth(0)).toContainText('Cure Wounds');
  await page.goto('library/spells?f.class=bard');
  await expect(entries(page)).toHaveCount(1);
  await expect(entries(page).nth(0)).toContainText('Cure Wounds');
  await page.goto('library/spells?f.components=m');
  await expect(entries(page)).toHaveCount(1);
});

test('CONT-44 a spell’s window lists the classes that have it, each with its ruleset', async ({
  page,
}, testInfo) => {
  // Bless in the SRD 5.1 mini-pack: Cleric and Paladin, then the subclasses SRD 5.1's file lists
  // (Lore, which the mini-pack does not hold, and Life), CONT-125. The 2024 mini-pack holds no
  // spells, so no 2024 line shows.
  await page.goto('library/spells?entry=srd-2014%3Aspell%2Fbless');
  const win = page.getByTestId('entry-window');
  await expect(win.getByRole('heading', { name: en.libSpellCasters.title })).toBeVisible();
  await expect(win.getByTestId('spell-casters').locator('li')).toHaveText([
    'Cleric (2014)',
    'Paladin (2014)',
    'Missing: lore subclass (2014)',
    'Life subclass (2014)',
  ]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('spell-casters-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('spell-casters-light.png') });
});

// CONT-100: the window's properties box. Bless in the SRD 5.1 mini-pack (read from the pack file and
// the SRD's own line): 1 action, 30 feet, V S M (a sprinkling of holy water), concentration, up to
// 1 minute.
test('CONT-100 the spell window shows its range, casting time, components and duration', async ({
  page,
}, testInfo) => {
  await page.goto('library/spells?entry=srd-2014%3Aspell%2Fbless');
  const win = page.getByTestId('entry-window');
  await expect(win.locator('dl dt')).toHaveText([
    'Casting time',
    'Range',
    'Components',
    'Duration',
  ]);
  await expect(win.locator('dl dd')).toHaveText([
    '1 action',
    '30 ft',
    'V, S, M (A sprinkling of holy water.)',
    'Concentration, up to 1 minute',
  ]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('spell-properties-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('spell-properties-light.png') });
});
