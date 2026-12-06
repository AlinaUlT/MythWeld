import { expect, test } from '@playwright/test';
import { APP_BASE_PATH } from '../src/config/app';
import { en } from '../src/i18n/namespaces';

// CONT-53: the Quick rules page, in Chromium at 360×800, over the built-in full packs: the rule
// topics of both SRDs, 15 shared keys, `equipment` and `appendix` of SRD 5.1, `glossary` of SRD 5.2.1
// (18 distinct keys, counted on `packages/content/built/*.json`). The cards are also checked by
// `test/quick-rules.test.tsx`.

const q = en.quickRules;

test('CONT-53 Quick rules shows the title, the search field and the topic list', async ({
  page,
}, testInfo) => {
  await page.goto('quick-rules');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(q.title);
  await expect(page.getByRole('link', { name: en.common.back, exact: true })).toHaveAttribute(
    'href',
    `${APP_BASE_PATH}player`,
  );
  const search = page.getByRole('searchbox', { name: q.search });
  const field = await search.locator('..').boundingBox();
  expect(field?.height).toBeGreaterThanOrEqual(44);
  await expect(page.locator('[data-topic]')).toHaveCount(18);
  await expect(page.getByText(q.noTopics)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('quick-rules-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('quick-rules-light.png') });
});

test('CONT-53 a search keeps its words in the address and can be cleared', async ({ page }) => {
  await page.goto('quick-rules');
  const search = page.getByRole('searchbox', { name: q.search });
  await search.fill('zzzz');
  await expect(page).toHaveURL(/quick-rules\?q=zzzz$/);
  await expect(page.getByText(q.noResults.replace('{{query}}', 'zzzz'))).toBeVisible();
  await page.getByRole('button', { name: q.clearSearch }).click();
  await expect(page).toHaveURL(/quick-rules$/);
  await expect(page.locator('[data-topic]')).toHaveCount(18);
});
