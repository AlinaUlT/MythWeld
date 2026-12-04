import { expect, type Page, test } from '@playwright/test';
import { en } from '../src/i18n/namespaces';

// CONT-55: the bookmark button in an entry's window, in Chromium at 360×800, over the built-in
// mini-packs (SHEET-08). A mark is a row on the device: it stays after a reload and after the
// window is closed and opened again, and a second tap removes it.

const button = en.bookmarkButton;
const windowOf = (page: Page) => page.getByTestId('entry-window');
const bookmark = (page: Page, name: string) => windowOf(page).getByRole('button', { name });

test('CONT-55 a tap marks the entry, the mark stays, and a second tap removes it', async ({
  page,
}, testInfo) => {
  await page.goto('library/spells?entry=srd-2014%3Aspell%2Fbless');
  await expect(windowOf(page)).toBeVisible();
  const off = bookmark(page, button.add);
  await expect(off).toHaveAttribute('aria-pressed', 'false');
  const box = await off.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);

  await off.tap();
  const on = bookmark(page, button.remove);
  await expect(on).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: testInfo.outputPath('bookmark-on.png') });

  await page.reload();
  await expect(bookmark(page, button.remove)).toHaveAttribute('aria-pressed', 'true');

  await bookmark(page, en.common.close).tap();
  await page.goto('library/spells?entry=srd-2014%3Aspell%2Fbless');
  await expect(bookmark(page, button.remove)).toBeVisible();

  await bookmark(page, button.remove).tap();
  await expect(bookmark(page, button.add)).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(bookmark(page, button.add)).toHaveAttribute('aria-pressed', 'false');
});
