import { expect, type Page, test } from '@playwright/test';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { DB_NAME } from '../src/db/db';

// CONT-201: the Main tab's Jumping section on golden B (STR 17): long jump 17 ft, high jump 6 ft.

async function saveRow(page: Page, row: object) {
  await page.goto('./');
  await expect
    .poll(() => page.evaluate(() => indexedDB.databases()))
    .toContainEqual({ name: DB_NAME, version: 30 });
  await page.evaluate(
    ([name, toSave]) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open(name);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('characters', 'readwrite');
          tx.objectStore('characters').put(toSave);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    [DB_NAME, row] as const,
  );
}

test('CONT-201 the Main tab shows the long and the high jump, each opening its breakdown', async ({
  page,
}, testInfo) => {
  await saveRow(page, goldenB);
  await page.goto(`characters/${goldenB.id}`);
  const long = page.locator('[data-path="jump.long"]');
  await expect(long).toContainText('17 ft');
  await expect(page.locator('[data-path="jump.high"]')).toContainText('6 ft');
  await long.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('cont-201-jump.png') });
  await long.click({ button: 'right' });
  await expect(page.getByRole('dialog')).toContainText('17');
});
