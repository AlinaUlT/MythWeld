import { expect, test } from '@playwright/test';
import { APP_BASE_PATH } from '../src/config/app';
import { en } from '../src/i18n/namespaces';

// CONT-57: the Sources page, in Chromium at 360×800. Both SRDs are built in and on at the first start;
// a switch is kept on the device across a reload.

const s = en.sources;
const srd2014 = 'srd-2014';

test('CONT-57 Sources lists both SRDs with their license, both in use', async ({
  page,
}, testInfo) => {
  await page.goto('sources');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(s.title);
  await expect(page.getByRole('link', { name: en.common.back, exact: true })).toHaveAttribute(
    'href',
    `${APP_BASE_PATH}player`,
  );
  const items = page.locator('li[data-pack]');
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText('SRD 5.1');
  await expect(items.nth(1)).toContainText('SRD 5.2.1');
  for (const item of await items.all()) {
    await expect(item).toContainText('CC-BY-4.0');
    await expect(item).toContainText(s.badgeBuiltIn);
    await expect(item.getByRole('link', { name: s.licenseLink })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by/4.0/legalcode',
    );
  }
  const switches = page.getByRole('switch');
  await expect(switches).toHaveCount(2);
  for (const each of await switches.all()) {
    await expect(each).toHaveAttribute('aria-checked', 'true');
    expect((await each.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('sources-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('sources-light.png') });
});

test('CONT-57 a switch is kept across a reload, and stored in the pack row', async ({ page }) => {
  await page.goto('sources');
  const first = page.getByRole('switch').first();
  await first.click();
  await expect(first).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByRole('switch').nth(1)).toHaveAttribute('aria-checked', 'true');
  await expect
    .poll(() =>
      page.evaluate(
        (id) =>
          new Promise((done) => {
            const open = indexedDB.open('grimoire');
            open.onsuccess = () => {
              const get = open.result.transaction('packs').objectStore('packs').get(id);
              get.onsuccess = () => done(get.result);
            };
          }),
        srd2014,
      ),
    )
    .toEqual({ id: srd2014, inUse: false });
  await page.reload();
  await expect(page.getByRole('switch').first()).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByRole('switch').nth(1)).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('switch').first().click();
  await expect(page.getByRole('switch').first()).toHaveAttribute('aria-checked', 'true');
});
