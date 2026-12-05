import { expect, type Page, test } from '@playwright/test';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { DB_NAME } from '../src/db/db';

// CONT-121: a magic weapon whose base the person picks. Golden B (SPEC §6.7): STR +3, proficiency
// +2, trained with simple weapons. The items are made up: a Moon Edge that may be a Reed Knife or a
// Glass Knife, both simple melee weapons. Picked on a Reed Knife it attacks with 2 + 3 + 1 = +6.

const knife = (slug: string, key: string, name: string) => ({
  id: `character:item/${slug}`,
  type: 'item',
  ruleset: '2024',
  name: { en: name },
  source: { pack: 'character' },
  key,
  category: 'weapon',
  weapon: { group: 'simple', kind: 'melee', damage: { formula: '1d4', type: 'slashing' } },
});
const edge = {
  id: 'character:item/moon-edge',
  type: 'item',
  ruleset: '2024',
  name: { en: 'Moon Edge' },
  source: { pack: 'character' },
  key: 'moonEdge',
  category: 'gear',
  magic: {
    rarity: 'rare',
    bonus: 1,
    base: { category: 'weapon', of: ['reedKnife', 'glassKnife'] },
  },
};

const person = {
  ...goldenB,
  localEntities: [
    knife('reed-knife', 'reedKnife', 'Reed Knife'),
    knife('glass-knife', 'glassKnife', 'Glass Knife'),
    edge,
  ],
  systemData: {
    ...goldenB.systemData,
    inventory: [
      ...goldenB.systemData.inventory,
      {
        uid: '7b8c9d0e-1f2a-4b3c-8d4e-5f6a7b8c9d0e',
        itemId: edge.id,
        qty: 1,
        equipped: true,
        attuned: false,
      },
    ],
  },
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

test('CONT-121 picking the base of a magic weapon gives it an attack and takes the warning away', async ({
  page,
}, testInfo) => {
  await saveCharacter(page);
  await page.goto(`characters/${person.id}`);
  await page.getByRole('tab', { name: 'Gear', exact: true }).click();

  const row = page.locator('[data-row="7b8c9d0e-1f2a-4b3c-8d4e-5f6a7b8c9d0e"]');
  const pick = row.getByLabel('Base item');
  await expect(row).toBeVisible();
  await expect(
    page.getByRole('alert').or(page.getByText('This magic item has no base yet')),
  ).toContainText('This magic item has no base yet');
  await expect(pick.locator('option')).toHaveText(['Pick one', 'Reed Knife', 'Glass Knife']);
  await page.screenshot({ path: testInfo.outputPath('base-unpicked.png') });

  await pick.selectOption({ label: 'Reed Knife' });
  await expect(page.getByText('This magic item has no base yet')).toHaveCount(0);
  await expect(pick).toHaveValue('character:item/reed-knife');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('base-picked.png') });

  await page.getByRole('tab', { name: 'Combat', exact: true }).click();
  const attack = page.locator('[data-attack="moonEdgeReedKnife"]');
  await expect(attack.locator('[data-path="attacks.moonEdgeReedKnife.hit"]')).toContainText('+6');
});
