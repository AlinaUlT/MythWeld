import { expect, type Page, test } from '@playwright/test';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { DB_NAME } from '../src/db/db';

// CONT-171: a resource whose recovery is a roll, on the Features tab at 360 x 800. A made-up feat
// holds 4 charges, "1d6 + 4" back at dawn (5 to 10), and a d20 when the last one goes.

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

const wand = {
  id: 'character:feat/wand',
  type: 'feat',
  ruleset: 'any',
  name: { en: 'Wand' },
  source: { pack: 'character' },
  grants: [
    {
      id: 'charges',
      kind: 'resource',
      key: 'wand',
      label: { en: 'Wand' },
      uses: {
        max: '4',
        recovery: [{ on: 'dawn', amount: '1d6 + 4' }],
        depletion: {
          die: 20,
          outcomes: [
            { on: 1, effect: 'destroyed' },
            { on: 20, effect: 'regain', regain: '1d8 + 2' },
          ],
        },
      },
    },
  ],
};

test('CONT-171 a roll recovery is shown as its dice, rolled or typed, and the last use asks for the d20', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await saveRow(page, {
    ...goldenB,
    localEntities: [wand],
    state: { ...goldenB.state, resources: { wand: 4 } },
    systemData: { ...goldenB.systemData, feats: [{ id: wand.id }] },
  });
  await page.goto(`characters/${goldenB.id}?tab=features`);
  const row = page.locator('[data-resource="wand"]');
  await expect(row.getByTestId('recovery')).toHaveText('1d6 + 4 back at dawn');
  await expect(row.getByTestId('uses-left')).toHaveText('0 of 4 left');
  await expect(row.getByTestId('depletion-roll')).toBeVisible();
  await row.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('wand-empty.png') });

  // A total the dice cannot make is refused; one they can is taken.
  await row.getByTestId('recovery-total').fill('11');
  await row.getByRole('button', { name: 'Use total' }).click();
  await expect(row.getByTestId('recovery-said')).toHaveText('The dice give a total from 5 to 10');
  await expect(row.getByTestId('uses-left')).toHaveText('0 of 4 left');
  await row.getByTestId('recovery-total').fill('6');
  await row.getByRole('button', { name: 'Use total' }).click();
  await expect(row.getByTestId('uses-left')).toHaveText('4 of 4 left');

  // Spend 3, then roll: the dice give 5 or more, so all 3 come back.
  for (let at = 0; at < 3; at++) await row.getByRole('button', { name: 'Use Wand' }).click();
  await expect(row.getByTestId('uses-left')).toHaveText('1 of 4 left');
  await row.getByRole('button', { name: 'Roll 1d6 + 4' }).click();
  await expect(row.getByTestId('uses-left')).toHaveText('4 of 4 left');
  await page.screenshot({ path: testInfo.outputPath('wand-full.png') });
});
