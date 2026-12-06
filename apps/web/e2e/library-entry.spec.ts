import { expect, type Page, test } from '@playwright/test';
import { en } from '../src/i18n/namespaces';

// CONT-19: an entry's window over its list, in Chromium at 360×800, over the built-in full packs (CONT-191); the
// spells are Bless and Cure Wounds of SRD 5.1, picked by id from the 658 cards (319 + 339). How the dice in a text roll is in the unit tests.

const lib = en.library;
const entry = en.libEntry;
const main = (page: Page) => page.getByRole('main');
const cards = (page: Page) => main(page).locator('[data-entry]');
const windowOf = (page: Page) => page.getByTestId('entry-window');
const BLESS = 'srd-2014:spell/bless';
const CURE_WOUNDS = 'srd-2014:spell/cure-wounds';
const card = (page: Page, id: string) => main(page).locator(`[data-entry="${id}"]`);
const SPELLS = 658;

test('CONT-19 a card opens its entry in a window over the list, and Close returns to it', async ({
  page,
}, testInfo) => {
  await page.goto('library/spells');
  await card(page, BLESS).tap();
  await expect(page).toHaveURL(/library\/spells\?entry=srd-2014%3Aspell%2Fbless/);

  const win = windowOf(page);
  await expect(win).toBeVisible();
  await expect(win.getByRole('heading', { name: 'Bless' })).toBeVisible();
  await expect(win.getByText('2014', { exact: true })).toBeVisible();
  await expect(win.getByText(en.description.noText)).toHaveCount(0);
  await expect(win.getByText('Damage dice')).toHaveCount(0);
  for (const name of [entry.share, en.common.close]) {
    const box = await win.getByRole('button', { name }).boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
  // The window starts high on the screen, with the list's scrim above it.
  const top = (await win.boundingBox())?.y ?? 0;
  expect(top).toBeLessThanOrEqual(60);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  // The list is still there under the window.
  await expect(cards(page)).toHaveCount(SPELLS);
  await page.screenshot({ path: testInfo.outputPath('entry-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('entry-light.png') });

  await win.getByRole('button', { name: en.common.close }).tap();
  await expect(win).toHaveCount(0);
  await expect(page).toHaveURL('library/spells');
  await expect(cards(page)).toHaveCount(SPELLS);
  // Focus is back on the card that opened it.
  await expect(card(page, BLESS)).toBeFocused();
});

test('CONT-19 the list keeps its search and its place under the window', async ({ page }) => {
  await page.goto('library/classes');
  await main(page)
    .getByRole('searchbox', { name: lib.search.replace('{{topic}}', lib.topics.classes) })
    .fill('wiz');
  await expect(cards(page)).toHaveCount(2);
  await page.evaluate(() => window.scrollTo(0, 40));
  const scrolled = await page.evaluate(() => window.scrollY);

  await card(page, 'srd-2024:class/wizard').tap();
  await expect(page).toHaveURL(/q=wiz/);
  await expect(page).toHaveURL(/entry=srd-2024/);
  // The window takes the focus, so Escape is heard by it.
  await expect(windowOf(page).getByRole('button', { name: en.common.close })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(windowOf(page)).toHaveCount(0);
  await expect(page).toHaveURL(/q=wiz/);
  await expect(page).not.toHaveURL(/entry=/);
  await expect(cards(page)).toHaveCount(2);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
});

test('CONT-19 the back arrow closes the window; a tap on the dim closes it too', async ({
  page,
}) => {
  await page.goto('library/spells');
  await card(page, CURE_WOUNDS).tap();
  await expect(windowOf(page).getByRole('heading', { name: 'Cure Wounds' })).toBeVisible();
  await page.goBack();
  await expect(windowOf(page)).toHaveCount(0);
  await expect(page).toHaveURL('library/spells');

  await card(page, CURE_WOUNDS).tap();
  await expect(windowOf(page)).toBeVisible();
  await page.mouse.click(180, 20);
  await expect(windowOf(page)).toHaveCount(0);
  await expect(page).toHaveURL('library/spells');
});

test('CONT-19 a link to an entry opens its window, and Close takes the entry out of the address', async ({
  page,
}) => {
  await page.goto(`library/spells?entry=${encodeURIComponent(BLESS)}`);
  await expect(windowOf(page).getByRole('heading', { name: 'Bless' })).toBeVisible();
  await windowOf(page).getByRole('button', { name: en.common.close }).tap();
  await expect(page).toHaveURL('library/spells');
  await expect(windowOf(page)).toHaveCount(0);
  await expect(cards(page)).toHaveCount(SPELLS);
});

test('CONT-19 an entry the library does not hold is named, not a crash', async ({ page }) => {
  await page.goto('library/spells?entry=nobody%3Aspell%2Fnothing');
  const win = windowOf(page);
  await expect(win.getByRole('heading', { name: entry.notFoundTitle })).toBeVisible();
  await expect(win.getByText(entry.notFound)).toBeVisible();
  await expect(win.getByRole('button', { name: entry.share })).toHaveCount(0);
  await win.getByRole('button', { name: en.common.close }).tap();
  await expect(page).toHaveURL('library/spells');
});

test('CONT-19 Share hands the entry link to the device, and copies it when there is no share', async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    (window as unknown as { shared: unknown[] }).shared = [];
    navigator.share = (data) => {
      (window as unknown as { shared: unknown[] }).shared.push(data);
      return Promise.resolve();
    };
  });
  await page.goto(`library/spells?entry=${encodeURIComponent(BLESS)}`);
  await windowOf(page).getByRole('button', { name: entry.share }).tap();
  const shared = await page.evaluate(() => (window as unknown as { shared: unknown[] }).shared);
  expect(shared).toEqual([
    { title: 'Bless', url: expect.stringContaining('entry=srd-2014%3Aspell%2Fbless') },
  ]);

  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  });
  await windowOf(page).getByRole('button', { name: entry.share }).tap();
  await expect(windowOf(page).getByText(entry.linkCopied)).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    'entry=srd-2014%3Aspell%2Fbless',
  );
});
