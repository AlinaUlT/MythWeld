import { expect, type Page, test } from '@playwright/test';
import { en } from '../src/i18n/namespaces';

// CONT-58: the Settings choice "Prefer 2014" hides the 2024 copy of a class both editions have,
// in the Classes list, in Chromium at 360×800 over the built-in full packs: both editions hold the same 12 classes.

const s = en.settings;

// CONT-132: a choice shows at once and is saved after (`changeSetting`), so a test that leaves the
// page right after a click can drop the save. This reads the stored `preferEdition` row.
const storedPrefer = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<unknown>((done, fail) => {
        const open = indexedDB.open('grimoire');
        open.onerror = () => fail(open.error);
        open.onsuccess = () => {
          const read = open.result
            .transaction('settings')
            .objectStore('settings')
            .get('preferEdition');
          read.onsuccess = () => {
            open.result.close();
            done((read.result as { value?: unknown } | undefined)?.value);
          };
        };
      }),
  );

test('CONT-58 Prefer 2014 leaves out the 2024 copies in the library, and stays after a reload', async ({
  page,
}, testInfo) => {
  await page.goto('library/classes');
  const card = (id: string) => page.locator(`[data-entry="${id}"]`);
  await expect(page.locator('[data-entry]')).toHaveCount(24);

  await page.goto('settings');
  await expect(page.getByRole('radio', { name: s.library.none })).toBeChecked();
  await page.getByText(s.library['2014']).click();
  await expect(page.getByRole('radio', { name: s.library['2014'] })).toBeChecked();
  await expect.poll(() => storedPrefer(page)).toBe('2014');
  await page.screenshot({ path: testInfo.outputPath('settings-prefer-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('settings-prefer-light.png') });

  await page.goto('library/classes');
  await expect(page.locator('[data-entry]')).toHaveCount(12);
  await expect(card('srd-2014:class/wizard')).toBeVisible();
  await expect(card('srd-2024:class/wizard')).toHaveCount(0);
  await expect(card('srd-2024:class/fighter')).toHaveCount(0);

  await page.screenshot({ path: testInfo.outputPath('library-prefer-dark.png') });
  await page.reload();
  await expect(page.locator('[data-entry]')).toHaveCount(12);

  await page.goto('settings');
  await page.getByText(s.library['2024']).click();
  await expect(page.getByRole('radio', { name: s.library['2024'] })).toBeChecked();
  await expect.poll(() => storedPrefer(page)).toBe('2024');
  await page.goto('library/classes');
  await expect(card('srd-2014:class/wizard')).toHaveCount(0);
  await expect(card('srd-2024:class/wizard')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
