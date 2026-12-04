import { expect, test } from '@playwright/test';
import { APP_BASE_PATH } from '../src/config/app';
import { en } from '../src/i18n/namespaces';

// CONT-59: the About screen in Chromium at 360×800.

const a = en.aboutApp;

test('CONT-59 About shows both SRDs attribution, with the license link, at 360 px', async ({
  page,
}, testInfo) => {
  await page.goto('about');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(a.title);
  await expect(page.getByRole('link', { name: en.common.back, exact: true })).toHaveAttribute(
    'href',
    `${APP_BASE_PATH}settings`,
  );
  await expect(page.getByText('System Reference Document 5.1 (“SRD 5.1”)')).toBeVisible();
  await expect(page.getByText('System Reference Document 5.2.1 (“SRD 5.2.1”)')).toBeVisible();
  const links = page.getByRole('link', { name: 'Creative Commons Attribution 4.0 International' });
  await expect(links).toHaveCount(2);
  await expect(links.first()).toHaveAttribute(
    'href',
    'https://creativecommons.org/licenses/by/4.0/legalcode',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('about-dark.png'), fullPage: true });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('about-light.png'), fullPage: true });
});
