import { expect, type Page, test } from '@playwright/test';
import { DB_NAME } from '../src/db/db';
import { en } from '../src/i18n/namespaces';
import { ru } from '../src/i18n/namespaces.ru';

// RU-26: the EN badge and "Show original" of an entry's window, in Chromium at 360×800. The test
// blocks the built spell overlays (RU-27 on) and adds one Russian text of its own to SRD 5.1's
// Bless as the built pack is served. That sentence is invented here; it is no rules text.

const BLESS = 'srd-2014:spell/bless';
const CURE_WOUNDS = 'srd-2014:spell/cure-wounds';
const ENGLISH = 'You bless up to three';
const INVENTED = 'Проверочный текст, написанный только для теста.';
const windowOf = (page: Page) => page.getByTestId('entry-window');

/** The `language` row of the `settings` store, read from IndexedDB without Dexie. */
const storedLanguage = (page: Page) =>
  page.evaluate(
    (name) =>
      new Promise<unknown>((done, fail) => {
        const open = indexedDB.open(name);
        open.onerror = () => fail(open.error);
        open.onsuccess = () => {
          const read = open.result.transaction('settings').objectStore('settings').get('language');
          read.onsuccess = () => {
            open.result.close();
            done((read.result as { value?: unknown } | undefined)?.value);
          };
        };
      }),
    DB_NAME,
  );

// The pack is changed on the way to the browser, so the worker must not answer from its cache.
test.use({ serviceWorkers: 'block' });

test('RU-26 a translated entry switches to the original, an untranslated one says EN', async ({
  page,
}, testInfo) => {
  let patched = 0;
  await page.route('**/assets/*.js', async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    // The bundle writes the pack as an object literal with template strings.
    const from = `{en:\`${ENGLISH}`;
    if (!body.includes(from)) return route.fulfill({ response });
    patched += 1;
    return route.fulfill({
      response,
      body: body.replace(from, `{ru:\`${INVENTED}\`,en:\`${ENGLISH}`),
    });
  });

  // The last route wins. A group that fails to load is skipped, so the real texts never arrive.
  await page.route('**/assets/spell.level-*.js', (route) => route.abort());

  await page.goto('settings');
  await page.getByText(en.settings.language.ru, { exact: true }).tap();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  // The choice is saved after it shows: the next page must not load before it.
  await expect.poll(() => storedLanguage(page)).toBe('ru');
  await page.goto('library/spells');
  await page.getByRole('main').locator(`[data-entry="${BLESS}"]`).tap();

  const win = windowOf(page);
  const original = win.getByRole('switch', { name: ru.libEntry.showOriginal });
  await expect(win.getByText(INVENTED)).toBeVisible();
  expect(patched).toBeGreaterThan(0);
  await expect(original).not.toBeChecked();
  await expect(win.getByText(ENGLISH)).toHaveCount(0);
  await expect(win.locator('[data-en-badge]')).toHaveCount(0);
  const box = await original.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  console.log(`switch ${box?.width}x${box?.height}`);
  await page.screenshot({ path: testInfo.outputPath('translated.png') });

  await original.tap();
  await expect(original).toBeChecked();
  await expect(win.getByText(ENGLISH)).toBeVisible();
  await expect(win.getByText(INVENTED)).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('original.png') });
  await original.tap();
  await expect(win.getByText(INVENTED)).toBeVisible();

  // The shell words read in Russian (RU-08).
  await win.getByRole('button', { name: ru.common.close }).tap();
  await expect(win).toHaveCount(0);
  await page.getByRole('main').locator(`[data-entry="${CURE_WOUNDS}"]`).tap();
  await expect(win.locator('[data-en-badge]')).toBeVisible();
  await expect(win.getByRole('switch')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('untranslated.png') });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
