import { expect, type Page, test } from '@playwright/test';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { DB_NAME } from '../src/db/db';

// CONT-146: Prone's switch "the attacker is within 5 feet" on the Conditions card. The built-in
// pack holds only Exhaustion for now, so Prone is the character's own, with the effects of the
// SRD's Prone (both rulebooks): advantage from within 5 feet, disadvantage otherwise.

const prone = {
  id: 'character:condition/prone',
  type: 'condition',
  key: 'prone',
  ruleset: 'any',
  name: { en: 'Prone' },
  source: { pack: 'character' },
  effects: [
    {
      id: 'attacker-near',
      target: 'roll.attacked',
      op: 'advantage',
      value: true,
      toggle: { label: { en: 'The attacker is within 5 feet' }, default: false },
    },
    {
      id: 'attacker-far',
      target: 'roll.attacked',
      op: 'disadvantage',
      value: true,
      unless: 'attacker-near',
    },
  ],
};

const person = {
  ...goldenB,
  localEntities: [prone],
  state: { ...goldenB.state, conditions: [{ id: prone.id }] },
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

test('CONT-146 the switch turns disadvantage against the character into advantage and back', async ({
  page,
}, testInfo) => {
  await saveCharacter(page);
  await page.goto(`characters/${goldenB.id}`);

  const against = page.getByTestId('against');
  const near = page.getByRole('switch', { name: 'The attacker is within 5 feet' });
  await expect(near).toHaveAttribute('aria-checked', 'false');
  await expect(against).toContainText('Attacks against you have disadvantage');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await near.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('prone-far.png') });

  await near.click();
  await expect(near).toHaveAttribute('aria-checked', 'true');
  await expect(against).toContainText('Attacks against you have advantage');
  await expect(against).not.toContainText('disadvantage');
  await page.screenshot({ path: testInfo.outputPath('prone-near.png') });

  // The switch is stored: it is still on after the page is opened again.
  await page.reload();
  await expect(page.getByRole('switch', { name: 'The attacker is within 5 feet' })).toHaveAttribute(
    'aria-checked',
    'true',
  );

  await page.getByRole('switch', { name: 'The attacker is within 5 feet' }).click();
  await expect(page.getByTestId('against')).toContainText('Attacks against you have disadvantage');
});
