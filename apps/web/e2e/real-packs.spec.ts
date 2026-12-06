import { expect, test } from '@playwright/test';
import { goldenA } from '../../../packages/system-5e/test/golden/characters-2014.ts';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { DB_NAME } from '../src/db/db';
import { en } from '../src/i18n/namespaces';
import { waitForServiceWorker } from './service-worker';

// CONT-61: the public build, with the built packs of the full SRD 5.1 and SRD 5.2.1 (the other
// specs run on the second build, whose packs are the mini-packs). Chromium at 360×800. Counts are
// measured on `packages/content/built/*.json`: 319 and 339 spells, 12 and 12 classes, 2058 and
// 2071 entities.

const lib = en.library;
const main = (page: import('@playwright/test').Page) => page.getByRole('main');

/** The number of rows of `entityIndex` per pack, read without Dexie. */
function countIndexRows() {
  return new Promise<Record<string, number>>((resolve, reject) => {
    const request = indexedDB.open('grimoire');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const opened = request.result;
      const all = opened.transaction('entityIndex').objectStore('entityIndex').getAll();
      all.onerror = () => reject(all.error);
      all.onsuccess = () => {
        opened.close();
        const counts: Record<string, number> = {};
        for (const row of all.result as { packId: string }[]) {
          counts[row.packId] = (counts[row.packId] ?? 0) + 1;
        }
        resolve(counts);
      };
    };
  });
}

test('CONT-61 the app writes the search index rows of both full SRD packs at start', async ({
  page,
}) => {
  await page.goto('./');
  await expect
    .poll(() => page.evaluate(countIndexRows))
    .toEqual({ 'srd-2014': 2058, 'srd-2024': 2071 });
});

test('CONT-61 the library lists the full SRD: Sources counts each book, a spell opens', async ({
  page,
}, testInfo) => {
  await page.goto('library/spells');
  await main(page).getByRole('button', { name: lib.sources }).tap();
  const dialog = page.getByRole('dialog', { name: lib.sourcesTitle });
  await expect(dialog.getByText('319 entries')).toBeVisible();
  await expect(dialog.getByText('339 entries')).toBeVisible();
  await dialog.getByRole('button', { name: lib.done }).tap();

  await page.goto('library/spells?entry=srd-2014%3Aspell%2Ffireball');
  const win = page.getByTestId('entry-window');
  await expect(win.getByRole('heading', { name: 'Fireball' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('library-fireball.png') });
});

test('CONT-61 Quick rules lists the topics and opens a topic window and a rule window', async ({
  page,
}, testInfo) => {
  await page.goto('quick-rules');
  await expect(page.getByText(en.quickRules.noTopics)).toHaveCount(0);
  await expect(page.locator('[data-topic]').first()).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('quick-rules-topics.png') });

  await page.goto('quick-rules?topic=move');
  const topic = page.getByRole('dialog').first();
  await expect(topic).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('quick-rules-topic-window.png') });

  await page.goto('quick-rules?topic=move&rule=srd-2014%3Arule%2Fmovement-and-position');
  await expect(page.getByRole('dialog')).toHaveCount(2);
  await page.screenshot({ path: testInfo.outputPath('quick-rules-rule-window.png') });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('CONT-61 after the first visit the full packs open offline', async ({
  page,
  context,
}, testInfo) => {
  await page.goto('library/spells');
  await waitForServiceWorker(page);
  await context.setOffline(true);
  const reloaded = await page.reload();
  expect(reloaded?.fromServiceWorker()).toBe(true);
  await main(page).getByRole('button', { name: lib.sources }).tap();
  const dialog = page.getByRole('dialog', { name: lib.sourcesTitle });
  await expect(dialog.getByText('319 entries')).toBeVisible();
  await expect(dialog.getByText('339 entries')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('offline-library.png') });
});

/** Waits for the app to make its database, then puts the golden character into its `characters` table. */
async function saveCharacter(page: import('@playwright/test').Page, row: object) {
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

test('CONT-155 Second Wind on the Features tab rolls 1d10 plus the Fighter level, spends the use and heals', async ({
  page,
}) => {
  await saveCharacter(page, {
    ...goldenB,
    systemData: {
      ...goldenB.systemData,
      state: { ...goldenB.systemData.state, hp: { current: 1, temp: 0 } },
    },
  });
  await page.goto(`characters/${goldenB.id}?tab=features`);
  const wind = page
    .getByRole('tabpanel')
    .locator('[data-feature="srd-2024:feature/fighter-second-wind"]');
  await expect(wind.getByTestId('use-heal')).toHaveText('Use and heal 1d10 + 1');
  await wind.getByTestId('use-heal').click();
  await expect(wind.getByTestId('uses-left')).toHaveText('1 of 2 left');
  // 1 hit point + 1d10 + 1 (Fighter level 1): from 3 to 12, the maximum.
  await expect
    .poll(async () => {
      const label = (await page.locator('[data-path="hp.max"]').getAttribute('aria-label')) ?? '';
      return Number(/Hit points (\d+) of 12/.exec(label)?.[1] ?? 0);
    })
    .toBeGreaterThanOrEqual(3);
});

test('CONT-194 with "I roll myself" on, Second Wind on the Features tab counts the face typed', async ({
  page,
}) => {
  await saveCharacter(page, {
    ...goldenB,
    systemData: {
      ...goldenB.systemData,
      state: { ...goldenB.systemData.state, hp: { current: 1, temp: 0 } },
    },
  });
  await page.evaluate(
    (name) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open(name);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('settings', 'readwrite');
          transaction.objectStore('settings').put({ key: 'rollMyself', value: true });
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.onerror = () => reject(transaction.error);
        };
      }),
    DB_NAME,
  );
  await page.goto(`characters/${goldenB.id}?tab=features`);
  const wind = page
    .getByRole('tabpanel')
    .locator('[data-feature="srd-2024:feature/fighter-second-wind"]');
  await expect(wind.getByTestId('use-heal')).toBeDisabled();
  await wind.getByRole('spinbutton').fill('7');
  await wind.getByTestId('use-heal').click();
  await expect(wind.getByTestId('uses-left')).toHaveText('1 of 2 left');
  // 1 hit point + the typed 7 + 1 (Fighter level 1) = 9 of 12.
  await expect(page.locator('[data-path="hp.max"]')).toHaveAttribute(
    'aria-label',
    /Hit points 9 of 12/,
  );
  await expect(wind.getByTestId('healed')).toHaveText(/8/);
});

test('CONT-187 Preserve Life on the Features tab spends a Channel Divinity use and gives the cleric its share', async ({
  page,
}) => {
  await saveCharacter(page, {
    ...goldenA,
    systemData: {
      ...goldenA.systemData,
      classes: [
        {
          id: 'srd-2014:class/cleric',
          subclass: 'srd-2014:subclass/life',
          level: 2,
          hp: ['max', 'avg'],
        },
      ],
      state: { ...goldenA.systemData.state, hp: { current: 1, temp: 0 } },
    },
  });
  await page.goto(`characters/${goldenA.id}?tab=features`);
  const preserve = page
    .getByRole('tabpanel')
    .locator('[data-feature="srd-2014:feature/channel-divinity-preserve-life"]');
  await expect(preserve.getByTestId('use-pool')).toHaveText('Use and share 10 hit points');
  await preserve.getByTestId('pool-share').fill('4');
  await preserve.getByTestId('use-pool').click();
  await expect(preserve.getByTestId('healed')).toHaveText('10 hit points shared out, 4 to you');
  await expect(preserve.getByTestId('uses-left')).toHaveText('0 of 1 left');
});

// CONT-173: a long rest marked the High Elf's cantrip as swappable (CONT-104); the choices badge
// counts it, and the panel's button reopens the pick, which is then made as any pick is.
const SWAP_PART = 'srd-2024:lineage/elven-lineage-high-elf#cantrip';

test('CONT-173 a swappable pick shows on the badge, the button reopens it, and Prestidigitation can be picked', async ({
  page,
}, testInfo) => {
  const highElf = {
    ...goldenB,
    choices: {
      ...goldenB.choices,
      'srd-2024:species/elf#lineage': ['srd-2024:lineage/elven-lineage-high-elf'],
      [SWAP_PART]: ['srd-2024:spell/light'],
    },
    systemData: {
      ...goldenB.systemData,
      species: { id: 'srd-2024:species/elf' },
      classes: [{ id: 'srd-2024:class/fighter', level: 1, hp: ['max'] }],
      state: { ...goldenB.systemData.state, swapReady: [SWAP_PART] },
    },
  };
  await saveCharacter(page, highElf);
  await page.goto(`characters/${goldenB.id}`);
  const badge = page.getByRole('banner').getByRole('button', { name: /picks to swap/ });
  await badge.click();
  const panel = page.getByRole('dialog', { name: en.choices.title });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('swap-ready.png') });
  await panel.getByRole('button', { name: 'Swap Light' }).click();
  await expect(panel.locator(`[data-part="${SWAP_PART}"]`)).toContainText('choose 1 more');
  await page.screenshot({ path: testInfo.outputPath('swap-open.png') });
  await panel.getByRole('button', { name: 'Pick Prestidigitation' }).click();
  await expect(panel.locator(`[data-part="${SWAP_PART}"]`)).toHaveCount(0);
  await expect(panel.locator(`[data-swap="${SWAP_PART}"]`)).toHaveCount(0);
});
