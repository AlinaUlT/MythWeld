import { expect, type Page, test } from '@playwright/test';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { DB_NAME } from '../src/db/db';

// CONT-232: the header's "Can't be surprised" line under the initiative, with its breakdown.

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

test('CONT-232 the header says a character cannot be surprised, and a long press opens why', async ({
  page,
}, testInfo) => {
  await saveRow(page, goldenB);
  await page.goto(`characters/${goldenB.id}`);
  await expect(page.locator('[data-path="init.total"]')).toBeVisible();
  await expect(page.getByTestId('surprise-row')).toHaveCount(0);
  await saveRow(page, {
    ...goldenB,
    overrides: [{ path: 'init.cannotBeSurprised', value: 1, note: 'Ioun Stone' }],
  });
  await page.goto(`characters/${goldenB.id}`);
  const line = page.locator('[data-path="init.cannotBeSurprised"]');
  await expect(line).toContainText("Can't be surprised");
  await page.screenshot({ path: testInfo.outputPath('cont-232-surprise.png') });
  await line.click({ button: 'right' });
  await expect(page.getByRole('dialog')).toContainText("Initiative can't be surprised");
});
