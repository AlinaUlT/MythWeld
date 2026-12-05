import { expect, type Page, test } from '@playwright/test';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { DB_NAME } from '../src/db/db';
import { en } from '../src/i18n/namespaces';

// CONT-145: what the conditions do to attacks against the character, and a save or a check that
// fails on its own. The built-in pack holds only Exhaustion for now, so the conditions are the
// character's own, with the effects of the 2024 SRD's Paralyzed and Blinded (CONT-112 §8).

const mark = (id: string, target: string) => ({ id, target, op: 'max', value: 1 });
const attacked = { id: 'attacked', target: 'roll.attacked', op: 'advantage', value: true };
const condition = (key: string, name: string, effects: object[]) => ({
  id: `character:condition/${key}`,
  type: 'condition',
  key,
  ruleset: 'any',
  name: { en: name },
  source: { pack: 'character' },
  effects,
});
const paralyzed = condition('paralyzed', 'Paralyzed', [
  attacked,
  mark('str', 'autoFail.throw.str'),
  mark('dex', 'autoFail.throw.dex'),
  mark('crit', 'attacked.crit'),
]);
const blinded = condition('blinded', 'Blinded', [attacked, mark('sight', 'autoFail.check.sight')]);

const person = {
  ...goldenB,
  localEntities: [paralyzed, blinded],
  state: {
    ...goldenB.state,
    conditions: [{ id: paralyzed.id }, { id: blinded.id }],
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

test('CONT-145 the Main tab says what the conditions do to attacks and to saves', async ({
  page,
}, testInfo) => {
  await saveCharacter(page);
  await page.goto(`characters/${goldenB.id}`);

  const against = page.getByTestId('against');
  await expect(against).toContainText('Attacks against you have advantage');
  await expect(against).toContainText('A hit from within 5 feet is a critical hit');
  await expect(page.locator('[data-path="autoFail.throw.str"]')).toHaveText('Fails');
  await expect(page.locator('[data-path="autoFail.throw.dex"]')).toHaveText('Fails');
  await expect(page.locator('[data-path="autoFail.throw.con"]')).toHaveCount(0);
  await expect(page.locator('[data-path="autoFail.check.sight"]')).toHaveText(
    'Checks that need sight fail on their own',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await against.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('conditions-against.png') });
  await page.locator('[data-path="abilities.str.save"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('saves-fail.png') });

  // A tap on the line opens its breakdown, which names the condition.
  await against.getByRole('button', { name: /advantage/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Paralyzed');
});

test('CONT-145 a save that fails on its own is told in the roll dialog, not rolled', async ({
  page,
}, testInfo) => {
  await saveCharacter(page);
  await page.goto(`characters/${goldenB.id}`);
  await page.locator('[data-path="abilities.str.save"]').first().click();

  const dialog = page.getByRole('dialog', { name: en.roll.title });
  await expect(page.getByTestId('roll-autofail')).toContainText('Fails on its own');
  await expect(page.getByTestId('roll-autofail')).toContainText('Paralyzed');
  await expect(dialog.getByRole('button', { name: en.roll.roll, exact: true })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('save-autofail.png') });
  await dialog.getByRole('button', { name: en.roll.done }).click();

  await page.locator('[data-path="abilities.con.save"]').first().click();
  await expect(page.getByTestId('roll-autofail')).toHaveCount(0);
  await expect(
    page.getByRole('dialog', { name: en.roll.title }).getByRole('button', {
      name: en.roll.roll,
      exact: true,
    }),
  ).toBeVisible();
});

test('CONT-145 a check fails on its own once the person says it needs sight', async ({
  page,
}, testInfo) => {
  await saveCharacter(page);
  await page.goto(`characters/${goldenB.id}`);
  await page.locator('[data-path="skills.perception.total"]').click();

  const dialog = page.getByRole('dialog', { name: en.roll.title });
  const sight = dialog.getByRole('button', { name: /^Sight/ });
  await expect(sight).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('roll-autofail')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('check-sight-off.png') });

  await sight.click();
  await expect(page.getByTestId('roll-autofail')).toContainText('Blinded');
  await expect(dialog.getByRole('button', { name: en.roll.roll, exact: true })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('check-sight-on.png') });

  await sight.click();
  await expect(dialog.getByRole('button', { name: en.roll.roll, exact: true })).toBeVisible();
});
