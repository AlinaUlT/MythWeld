import { expect, type Page, test } from '@playwright/test';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { DB_NAME } from '../src/db/db';
import { en } from '../src/i18n/namespaces';

// CONT-152: a hit's effect has a path. A made-up feat (the built-in packs are not the full SRDs yet)
// has the effects of Cunning Strike's Poison and of Uncanny Dodge: the roll dialog lists the save
// and its DC once the switch is on, and the hit points pad halves a hit with its own switch.
// Golden B: Strength 17 (+3) and a proficiency bonus of +2, so the DC 8 + 3 + 2 is 13 (SPEC §6.7).

const feat = {
  id: 'character:feat/rider',
  type: 'feat',
  ruleset: 'any',
  name: { en: 'Rider' },
  source: { pack: 'character' },
  effects: [
    {
      id: 'dc',
      target: 'hit.dc.rider',
      op: 'add',
      value: '8 + @abilities.str.mod + @prof',
      label: { en: 'Rider save DC' },
    },
    {
      id: 'poison',
      target: 'damage.weapon.melee.dice',
      op: 'add',
      value: '-1d6',
      label: { en: 'Cunning Strike: Poison' },
      situational: { en: 'Adding the Poison effect costs 1d6' },
      onHit: { save: { ability: 'con', dc: 'hit.dc.rider' }, condition: 'poisoned' },
    },
    {
      id: 'halve',
      target: 'damage.taken.halve',
      op: 'add',
      value: 1,
      label: { en: 'Uncanny Dodge' },
    },
    {
      id: 'evasion',
      target: 'damage.taken.evasion',
      op: 'add',
      value: 1,
      label: { en: 'Evasion' },
    },
    {
      id: 'deflect',
      target: 'damage.taken.reduce.deflect',
      op: 'add',
      value: '4',
      label: { en: 'Deflect' },
      situational: { en: 'Taken off one hit' },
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

test('CONT-152 a hit says its save and its DC, and the pad halves one hit', async ({
  page,
}, testInfo) => {
  await saveCharacter(page);
  await page.goto(`characters/${goldenB.id}`);
  await page.getByRole('tab', { name: 'Combat', exact: true }).click();
  await page.locator('[data-attack="greatsword"] [data-path="attacks.greatsword.hit"]').click();

  const dialog = page.getByRole('dialog', { name: en.roll.title });
  await expect(dialog.getByTestId('roll-on-hit')).toHaveCount(0);
  const poison = dialog.getByRole('button', { name: /Cunning Strike: Poison/ });
  await poison.click();
  await expect(poison).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.getByTestId('roll-on-hit')).toContainText(
    'Constitution saving throw, DC 13. A failed save: Poisoned.',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('rider.png') });
  // CONT-190: the DC in the line opens its breakdown over the dialog; closing it keeps the dialog.
  await dialog.getByRole('button', { name: '13', exact: true }).click();
  const breakdown = page.getByRole('dialog', { name: en.breakdown.title });
  await expect(breakdown.getByTestId('breakdown-summary')).toContainText('13');
  await expect(breakdown).toContainText('Rider save DC');
  await page.screenshot({ path: testInfo.outputPath('rider-breakdown.png') });
  await page.keyboard.press('Escape');
  await expect(breakdown).toHaveCount(0);
  await expect(dialog.getByTestId('roll-on-hit')).toBeVisible();
  await dialog.getByRole('button', { name: en.roll.done }).click();

  // The pad: 9 damage halved, rounded down, is 4: 12 hit points become 8.
  await page.getByRole('button', { name: en.sheet.damage, exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: '9', exact: true }).click();
  await expect(page.getByTestId('pad-summary')).toHaveText('12 / 12 → 3 / 12');
  const halve = page.getByRole('switch', { name: /Uncanny Dodge: halve this hit/ });
  await halve.click();
  await expect(page.getByTestId('pad-summary')).toHaveText('12 / 12 → 8 / 12');
  await expect(page.getByTestId('pad-halved')).toHaveText('Halved, rounded down: 9 becomes 4.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('halve.png') });
});

test('CONT-227 the pad takes none of a saved half-damage effect and half of a failed one', async ({
  page,
}) => {
  await saveCharacter(page);
  await page.goto(`characters/${goldenB.id}`);
  await page.getByRole('button', { name: en.sheet.damage, exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: '9', exact: true }).click();
  await expect(page.getByTestId('pad-summary')).toHaveText('12 / 12 → 3 / 12');
  await page.getByRole('switch', { name: /Evasion: failed a half-damage save/ }).click();
  await expect(page.getByTestId('pad-summary')).toHaveText('12 / 12 → 8 / 12');
  await expect(page.getByTestId('pad-halved')).toHaveText('Halved, rounded down: 9 becomes 4.');
  await page.getByRole('switch', { name: /Evasion: saved against a half-damage effect/ }).click();
  await expect(page.getByRole('switch', { name: /Evasion: failed/ })).not.toBeChecked();
  await expect(page.getByTestId('pad-summary')).toHaveText('12 / 12 → 12 / 12');
});

test('CONT-186 the pad rolls a reduction and takes it off the damage', async ({
  page,
}, testInfo) => {
  await saveCharacter(page);
  await page.goto(`characters/${goldenB.id}`);
  await page.getByRole('button', { name: en.sheet.damage, exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: '9', exact: true }).click();
  await expect(page.getByTestId('pad-summary')).toHaveText('12 / 12 → 3 / 12');
  await page.getByTestId('pad-reduce-roll-deflect').click();
  await expect(page.getByTestId('pad-reduced-deflect')).toHaveText('Reduced by 4');
  await expect(page.getByTestId('pad-summary')).toHaveText('12 / 12 → 7 / 12');
  await expect(page.getByTestId('pad-reduced')).toHaveText('Reduced by 4: 9 becomes 5.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('reduce.png') });
});
