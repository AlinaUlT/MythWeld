import { expect, test } from '@playwright/test';
import { en } from '../src/i18n/namespaces';
import { waitForServiceWorker } from './service-worker';

// CONT-61: the public build, with the built packs of the full SRD 5.1 and SRD 5.2.1 (the other
// specs run on the second build, whose packs are the mini-packs). Chromium at 360×800. Counts are
// measured on `packages/content/built/*.json`: 319 and 339 spells, 12 and 12 classes, 2058 and
// 2013 entities.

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
    .toEqual({ 'srd-2014': 2058, 'srd-2024': 2013 });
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
