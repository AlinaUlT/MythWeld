import { expect, type Page, test } from '@playwright/test';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { DB_NAME } from '../src/db/db';
import { en } from '../src/i18n/namespaces';

// CONT-212: a resistance names the kind of attack it holds against. A made-up feat (as the
// Shield of Missile Attraction's effect) resists damage from ranged weapon attacks: the hit points
// pad offers a switch for that kind, and with it on, 9 piercing damage halved, rounded down, is 4.

const feat = {
  id: 'character:feat/ranged-guard',
  type: 'feat',
  ruleset: 'any',
  name: { en: 'Ranged guard' },
  source: { pack: 'character' },
  effects: [
    {
      id: 'resistance',
      target: 'defenses.resistFrom',
      op: 'append',
      value: 'rangedWeapon',
      label: { en: 'Ranged guard' },
    },
  ],
};

const person = {
  ...goldenB,
  localEntities: [feat],
  systemData: { ...goldenB.systemData, feats: [...goldenB.systemData.feats, { id: feat.id }] },
};

async function saveCharacter(page: Page) {
  await page.goto('./');
  await expect
    .poll(() => page.evaluate(() => indexedDB.databases()))
    .toContainEqual({ name: DB_NAME, version: 30 });
  await page.evaluate(
    ([name, row]) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open(name);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('characters', 'readwrite');
          transaction.objectStore('characters').put(row);
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.onerror = () => reject(transaction.error);
        };
      }),
    [DB_NAME, person] as const,
  );
}

test('CONT-212 the pad halves a hit from a kind of attack the character resists', async ({
  page,
}, testInfo) => {
  await saveCharacter(page);
  await page.goto(`characters/${goldenB.id}`);
  await page.getByRole('button', { name: en.sheet.damage, exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: '9', exact: true }).click();
  await page.getByRole('button', { name: 'Piercing', exact: true }).click();
  await expect(page.getByTestId('pad-summary')).toHaveText('12 / 12 → 3 / 12');
  const ranged = page.getByRole('switch', {
    name: /Ranged guard: this hit is a ranged weapon attack/,
  });
  await ranged.click();
  await expect(page.getByTestId('pad-summary')).toHaveText('12 / 12 → 8 / 12');
  await expect(page.getByTestId('pad-defended')).toHaveText(
    'Resistant to damage from a ranged weapon attack: 9 becomes 4.',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('resist-from.png') });
});
