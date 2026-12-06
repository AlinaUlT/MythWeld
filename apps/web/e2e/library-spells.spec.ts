import { expect, type Page, test } from '@playwright/test';
import { en } from '../src/i18n/namespaces';

// CONT-43: the Spells topic at 360×800, over the built-in full packs: SRD 5.1 holds 319 spells and
// SRD 5.2.1 holds 339 (`packages/content/built/*.json`). Bless (level 1, enchantment, V S M,
// concentration) and Cure Wounds (level 1, evocation, V S) of SRD 5.1 stand for the rows.

const main = (page: Page) => page.getByRole('main');
const entries = (page: Page) => main(page).locator('[data-entry]');
const spell = (page: Page, id: string) => main(page).locator(`[data-entry="${id}"]`);
const BLESS = 'srd-2014:spell/bless';
const CURE_WOUNDS = 'srd-2014:spell/cure-wounds';

test('CONT-43 the spells are grouped by level, with their school and marks', async ({
  page,
}, testInfo) => {
  await page.goto('library/spells');
  await expect(main(page).getByRole('heading', { level: 2 })).toHaveText([
    'Cantrips',
    'Level 1',
    'Level 2',
    'Level 3',
    'Level 4',
    'Level 5',
    'Level 6',
    'Level 7',
    'Level 8',
    'Level 9',
  ]);
  await expect(entries(page)).toHaveCount(658);
  await expect(spell(page, BLESS)).toContainText('Enchantment');
  await expect(spell(page, BLESS).locator('span >> text=/^[VSMCR]$/')).toHaveText([
    'V',
    'S',
    'M',
    'C',
  ]);
  await expect(spell(page, CURE_WOUNDS)).toContainText('Evocation');
  await expect(spell(page, CURE_WOUNDS).locator('span >> text=/^[VSMCR]$/')).toHaveText(['V', 'S']);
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
  await expect(entries(page)).toHaveCount(63);
  await expect(spell(page, BLESS)).toBeVisible();
  await expect(spell(page, CURE_WOUNDS)).toHaveCount(0);
  await page.goto('library/spells?f.class=paladin&f.concentration=no');
  await expect(entries(page)).toHaveCount(43);
  await expect(spell(page, CURE_WOUNDS)).toBeVisible();
  await expect(spell(page, BLESS)).toHaveCount(0);
  await page.goto('library/spells?f.class=bard');
  await expect(entries(page)).toHaveCount(241);
  await expect(spell(page, CURE_WOUNDS)).toBeVisible();
  await page.goto('library/spells?f.components=m');
  await expect(entries(page)).toHaveCount(373);
  await expect(spell(page, BLESS)).toBeVisible();
  await expect(spell(page, CURE_WOUNDS)).toHaveCount(0);
});

test('CONT-44 a spell’s window lists the classes that have it, each with its ruleset', async ({
  page,
}, testInfo) => {
  // Bless of SRD 5.1: Cleric and Paladin, then the subclasses SRD 5.1's file lists (Lore and Life),
  // CONT-125; then the same two classes of SRD 5.2.1's Bless, which lists no subclass.
  await page.goto('library/spells?entry=srd-2014%3Aspell%2Fbless');
  const win = page.getByTestId('entry-window');
  await expect(win.getByRole('heading', { name: en.libSpellCasters.title })).toBeVisible();
  await expect(win.getByTestId('spell-casters').locator('li')).toHaveText([
    'Cleric (2014)',
    'Paladin (2014)',
    'Lore subclass (2014)',
    'Life subclass (2014)',
    'Cleric (2024)',
    'Paladin (2024)',
  ]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('spell-casters-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('spell-casters-light.png') });
});

// CONT-100: the window's properties box. Bless of SRD 5.1 (read from the pack file and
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
