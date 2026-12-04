import { expect, type Page, test } from '@playwright/test';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { DB_NAME } from '../src/db/db';
import { en } from '../src/i18n/namespaces';

// CONT-141: the Main tab's senses and the Gear tab's carrying capacity. Golden B (STR 17, so a
// capacity of 17 × 15 = 255 lb) carries 61 lb; an anvil of 200 lb takes it to 261 lb, past the limit.
// The built-in packs hold no species with a sense yet, so Darkvision is a manual edit.

async function saveRow(page: Page, row: object) {
  await page.goto('./');
  await expect
    .poll(async () => (await page.evaluate(() => indexedDB.databases())).map(({ name }) => name))
    .toContain(DB_NAME);
  await page.evaluate(
    ([name, toSave]) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open(name);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('characters', 'readwrite');
          transaction.objectStore('characters').put(toSave);
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.onerror = () => reject(transaction.error);
        };
      }),
    [DB_NAME, row] as const,
  );
}

const anvil = {
  uid: 'e1000000-0000-4000-8000-0000000000bb',
  custom: { name: 'Anvil', weight: 200 },
  qty: 1,
  equipped: false,
  attuned: false,
};
const heavy = {
  ...goldenB,
  overrides: [{ path: 'senses.darkvision', value: 60, note: 'Dwarf' }],
  systemData: { ...goldenB.systemData, inventory: [...goldenB.systemData.inventory, anvil] },
};

test('CONT-141 the Main tab names a sense and its range', async ({ page }, testInfo) => {
  await saveRow(page, heavy);
  await page.goto(`characters/${goldenB.id}`);
  const sense = page.locator('[data-path="senses.darkvision"]');
  await expect(sense).toHaveText('Darkvision60 ft');
  await expect(page.locator('[data-path="senses.blindsight"]')).toHaveCount(0);
  await sense.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('main-senses.png') });
});

test('CONT-141 the Gear tab shows the capacity and warns past it, keeping every item', async ({
  page,
}, testInfo) => {
  await saveRow(page, heavy);
  await page.goto(`characters/${goldenB.id}?tab=gear`);
  await expect(page.locator('[data-path="capacity.carry"]')).toHaveText(
    `${en.gear.capacity}255 lb`,
  );
  await expect(page.getByTestId('carried')).toHaveText('Carrying 261 lb');
  const warning = page.getByRole('alert');
  await expect(warning).toHaveText('Carrying 261 lb: more than the 255 lb you can carry.');
  await expect(page.locator('span.font-bold', { hasText: 'Anvil' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('gear-over.png') });

  // A long press opens where the capacity comes from.
  await page.locator('[data-path="capacity.carry"]').dispatchEvent('contextmenu');
  await expect(page.getByTestId('breakdown-summary')).toContainText('Carrying capacity 255 lb');
});
