import { expect, type Page, test } from '@playwright/test';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { DB_NAME } from '../src/db/db';
import { en } from '../src/i18n/namespaces';

// CONT-150: a situational `max` on a weapon's reroll path is a switch in the damage roll's dialog;
// switched on, the weapon's dice roll a 1 or a 2 again once. The faces are random here, so the test
// checks the chip, the switch and that the damage still rolls; the rule on scripted dice is in
// `apps/web/test/roll.test.tsx`.

const feat = {
  id: 'character:feat/gwf',
  type: 'feat',
  ruleset: 'any',
  name: { en: 'Great Weapon Fighting' },
  source: { pack: 'character' },
  effects: [
    {
      id: 'reroll',
      target: 'damage.weapon.melee.reroll',
      op: 'max',
      value: 2,
      situational: { en: 'With a two-handed or versatile melee weapon held in two hands' },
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

test('CONT-150 a reroll is a switch of the damage roll, and the damage still rolls', async ({
  page,
}, testInfo) => {
  await saveCharacter(page);
  await page.goto(`characters/${goldenB.id}`);
  await page.getByRole('tab', { name: 'Combat', exact: true }).click();
  await page.locator('[data-attack="greatsword"] [data-path="attacks.greatsword.hit"]').click();

  const dialog = page.getByRole('dialog', { name: en.roll.title });
  const reroll = dialog.getByRole('button', {
    name: /With a two-handed or versatile melee weapon held in two hands: reroll a 2 or lower/,
  });
  await expect(reroll).toHaveAttribute('aria-pressed', 'false');
  await reroll.click();
  await expect(reroll).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

  // A natural 1 misses and offers no damage: roll again until the attack can deal it.
  const damage = dialog.getByRole('button', { name: /^Roll (critical )?damage$/ });
  for (let tries = 0; tries < 30 && !(await damage.isVisible()); tries += 1) {
    await dialog.getByRole('button', { name: /^Roll( again)?$/ }).click();
  }
  await damage.click();
  // 2d6 + 3 from the sheet: 5 at least; the weapon's dice are rolled on, with a reroll or not.
  const total = Number((await page.getByTestId('damage-total').textContent())?.replace(/\D/g, ''));
  expect(total).toBeGreaterThanOrEqual(5);
  await page.screenshot({ path: testInfo.outputPath('reroll.png') });
});
