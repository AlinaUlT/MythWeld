import { expect, type Page, test } from '@playwright/test';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { DB_NAME } from '../src/db/db';
import { en } from '../src/i18n/namespaces';

// CONT-144: the roll dialog offers a situational `add` as a switch with its number, and adds the
// number to the roll's total while the switch is on. Golden B's Athletics is +5 (SPEC §6.7); the
// character's own feat adds (2 - 1) * 2 = +2 on a check about stonework and +2 to melee damage.

const feat = {
  id: 'character:feat/stone',
  type: 'feat',
  ruleset: 'any',
  name: { en: 'Stone sense' },
  source: { pack: 'character' },
  effects: [
    {
      id: 'stone',
      target: 'skills.athletics.bonus',
      op: 'add',
      value: '(2 - @skills.athletics.prof) * @prof',
      situational: { en: 'On a check about stonework' },
    },
    {
      id: 'duel',
      target: 'damage.weapon.melee.bonus',
      op: 'add',
      value: 2,
      situational: { en: 'One melee weapon, no other' },
      label: { en: 'Dueling' },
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

test('CONT-144 a situational bonus is a switch with its number and adds to the total', async ({
  page,
}, testInfo) => {
  await saveCharacter(page);
  await page.goto(`characters/${goldenB.id}`);
  await page.locator('[data-path="skills.athletics.total"]').click();

  const dialog = page.getByRole('dialog', { name: en.roll.title });
  const bonus = dialog.getByRole('button', { name: /On a check about stonework: \+2/ });
  await expect(page.getByTestId('roll-formula')).toHaveText('1d20 + 5 (Athletics)');
  await expect(bonus).toHaveAttribute('aria-pressed', 'false');
  await page.screenshot({ path: testInfo.outputPath('situational-off.png') });

  await bonus.click();
  await expect(bonus).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('roll-formula')).toHaveText('1d20 + 7 (Athletics)');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await dialog.getByRole('button', { name: en.roll.roll, exact: true }).click();
  const face = Number(
    await page.getByTestId('roll-result').locator('[data-face]').first().getAttribute('data-face'),
  );
  expect(Number(await page.getByTestId('roll-total').textContent())).toBe(face + 7);
  await page.screenshot({ path: testInfo.outputPath('situational-on.png') });

  await bonus.click();
  await expect(page.getByTestId('roll-formula')).toHaveText('1d20 + 5 (Athletics)');
});

test('CONT-144 a damage bonus adds to the damage roll, not to the attack', async ({
  page,
}, testInfo) => {
  await saveCharacter(page);
  await page.goto(`characters/${goldenB.id}`);
  await page.getByRole('tab', { name: 'Combat', exact: true }).click();
  await page.locator('[data-attack="greatsword"] [data-path="attacks.greatsword.hit"]').click();

  const dialog = page.getByRole('dialog', { name: en.roll.title });
  const duel = dialog.getByRole('button', { name: /One melee weapon, no other: \+2 damage/ });
  await expect(page.getByTestId('roll-formula')).toHaveText('1d20 + 5 (Greatsword)');
  await duel.click();
  await expect(duel).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('roll-formula')).toHaveText('1d20 + 5 (Greatsword)');

  // A natural 1 misses and offers no damage: roll again until the attack can deal it.
  const damage = dialog.getByRole('button', { name: /^Roll (critical )?damage$/ });
  for (let tries = 0; tries < 30 && !(await damage.isVisible()); tries += 1) {
    await dialog.getByRole('button', { name: /^Roll( again)?$/ }).click();
  }
  await page.screenshot({ path: testInfo.outputPath('situational-damage.png') });
  await damage.click();
  // 2d6 + 3 from the sheet + 2 switched on: 7 at least (a critical hit doubles the dice only).
  const total = Number((await page.getByTestId('damage-total').textContent())?.replace(/\D/g, ''));
  expect(total).toBeGreaterThanOrEqual(7);
});
