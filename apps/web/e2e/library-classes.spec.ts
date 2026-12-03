import { expect, test } from '@playwright/test';
import { en } from '../src/i18n/namespaces';

// CONT-45: the Classes topic and a class's window with its level table, in Chromium at 360×800,
// over the built-in mini-packs (SHEET-08). The values are those of the pack files.

const cls = en.libClass;
const windowOf = (page: import('@playwright/test').Page) => page.getByTestId('entry-window');

test('CONT-45 a class opens with its box, its subclasses and its level table', async ({
  page,
}, testInfo) => {
  await page.goto('library/classes?entry=srd-2014%3Aclass%2Fcleric');
  const win = windowOf(page);
  await expect(win.getByRole('heading', { name: 'Cleric', level: 2 })).toBeVisible();
  await expect(win.getByText('Class, d8 hit die')).toBeVisible();
  await expect(win.getByText('Wisdom, Charisma')).toBeVisible();
  await expect(win.getByRole('heading', { name: cls.subclasses })).toBeVisible();
  await expect(win.getByTestId('class-subclasses').getByText('Life')).toBeVisible();

  const table = win.getByTestId('class-table');
  await table.scrollIntoViewIfNeeded();
  await expect(table.getByRole('row')).toHaveCount(21);
  await expect(table.getByRole('columnheader', { name: cls.proficiencyBonus })).toBeVisible();
  const levelThree = table.getByRole('row').nth(3);
  await expect(levelThree).toContainText('+2');
  // The page itself never scrolls sideways; the table scrolls inside its box.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('class-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('class-light.png') });
});

test('CONT-45 the table scrolls sideways inside its box and the level stays in view', async ({
  page,
}) => {
  await page.goto('library/classes?entry=srd-2014%3Aclass%2Fcleric');
  const box = windowOf(page).getByTestId('class-table').locator('xpath=..');
  await box.scrollIntoViewIfNeeded();
  const widths = await box.evaluate((el) => [el.scrollWidth, el.clientWidth]);
  expect(widths[0]).toBeGreaterThan(widths[1] ?? 0);
  await box.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  const level = windowOf(page).getByTestId('class-table').getByRole('rowheader').first();
  const [x, left] = await Promise.all([
    level.boundingBox().then((b) => b?.x ?? -1),
    box.boundingBox().then((b) => b?.x ?? 0),
  ]);
  // Within the box's own border.
  expect(Math.abs(x - left)).toBeLessThanOrEqual(2);
});

test('CONT-45 a card says the hit die, and a 2024 class opens with its own columns', async ({
  page,
}) => {
  await page.goto('library/classes');
  const card = page.getByRole('main').locator('[data-entry="srd-2024:class/fighter"]');
  await expect(card).toContainText('d10 hit die');
  await card.tap();
  const win = windowOf(page);
  await expect(win.getByRole('columnheader', { name: 'Second Wind Uses' })).toBeVisible();
  await expect(win.getByRole('columnheader', { name: 'Weapon Mastery' })).toBeVisible();
  await expect(win.getByTestId('class-subclasses').getByText('Champion')).toBeVisible();
  await expect(win.getByTestId('class-table').getByRole('row').nth(1)).toContainText(
    'Fighting Style, Second Wind, Weapon Mastery',
  );
});
