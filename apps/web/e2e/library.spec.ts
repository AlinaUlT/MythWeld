import { expect, type Page, test } from '@playwright/test';
import { APP_BASE_PATH } from '../src/config/app';
import { DB_NAME } from '../src/db/db';
import { en } from '../src/i18n/namespaces';

// CONT-18: the library page, in Chromium at 360×800, over the built-in full packs: SRD 5.1 holds
// 319 spells and 12 classes, SRD 5.2.1 holds 339 spells and 12 classes. The counts are measured on
// `packages/content/built/*.json`, not read from the page.

const lib = en.library;
const main = (page: Page) => page.getByRole('main');
const entries = (page: Page) => main(page).locator('[data-entry]');
const search = (page: Page, topic: string) =>
  page.getByRole('searchbox', { name: lib.search.replace('{{topic}}', topic) });
/** CONT-140: the `inUse` field of a pack's row in IndexedDB, read without Dexie (`undefined`: no row or no field). */
const storedInUse = (page: Page, packId: string) =>
  page.evaluate(
    ([name, id]) =>
      new Promise<boolean | undefined>((resolve, reject) => {
        const open = indexedDB.open(name as string);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const get = db
            .transaction('packs')
            .objectStore('packs')
            .get(id as string);
          get.onerror = () => reject(get.error);
          get.onsuccess = () => {
            resolve((get.result as { inUse?: boolean } | undefined)?.inUse);
            db.close();
          };
        };
      }),
    [DB_NAME, packId],
  );
const noOverflow = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

test('CONT-18 the library opens the first topic, with the picker, search, Filter and Sources', async ({
  page,
}, testInfo) => {
  await page.goto('library');
  await expect(page).toHaveURL('library/spells');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(lib.topics.spells);
  await expect(page.getByRole('link', { name: en.common.back, exact: true })).toHaveAttribute(
    'href',
    `${APP_BASE_PATH}player`,
  );

  // The picker: eleven topics in order, the open one marked.
  const picker = page.getByRole('navigation', { name: lib.picker });
  await expect(picker.getByRole('link')).toHaveText(Object.values(lib.topics));
  await expect(picker.getByRole('link', { name: lib.topics.spells })).toHaveAttribute(
    'aria-current',
    'page',
  );

  // 319 + 339 spells, each a card with its source badge.
  await expect(entries(page)).toHaveCount(658);
  await expect(
    entries(page).locator('xpath=self::*[@data-entry="srd-2014:spell/bless"]'),
  ).toContainText('2014');
  await expect(main(page).getByText('658 entries')).toBeVisible();

  for (const name of [lib.filter, lib.sources]) {
    const box = await main(page).getByRole('button', { name }).boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
  // The field is the label around the input; a tap anywhere on it focuses the input.
  const field = await search(page, lib.topics.spells).locator('..').boundingBox();
  expect(field?.height).toBeGreaterThanOrEqual(44);
  await noOverflow(page);
  await page.screenshot({ path: testInfo.outputPath('library-dark.png') });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.screenshot({ path: testInfo.outputPath('library-light.png') });
});

test('CONT-18 an unknown topic opens the first one', async ({ page }) => {
  await page.goto('library/no-such-topic');
  await expect(page).toHaveURL('library/spells');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(lib.topics.spells);
});

test('CONT-18 the picker opens another topic, and an empty topic says so', async ({ page }) => {
  await page.goto('library/spells');
  const picker = page.getByRole('navigation', { name: lib.picker });
  await picker.getByRole('link', { name: lib.topics.classes }).tap();
  await expect(page).toHaveURL('library/classes');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(lib.topics.classes);
  // The 12 classes of each SRD, the 2014 copy before the 2024 copy, by name.
  await expect(entries(page)).toHaveCount(24);
  await expect(entries(page).nth(0)).toContainText('Barbarian');
  await expect(entries(page).nth(23)).toContainText('Wizard');

  // With both books switched off on the Sources page, a topic is empty and says so.
  await page.goto('sources');
  // CONT-192: the rows are drawn once the packs are open; `evaluateAll` does not wait for them.
  await expect(page.locator('li[data-pack]').first()).toBeVisible();
  const ids = await page
    .locator('li[data-pack]')
    .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-pack') as string));
  for (const [at, id] of ids.entries()) {
    await expect(page.getByRole('switch').nth(at)).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('switch').nth(at).click();
    await expect.poll(() => storedInUse(page, id)).toBe(false);
  }
  await page.goto('library/monsters');
  await expect(entries(page)).toHaveCount(0);
  await expect(main(page).getByText(lib.noEntries)).toBeVisible();
});

test('CONT-18 a search finds a name by a slip, says when nothing is found, and clears', async ({
  page,
}) => {
  await page.goto('library/spells');
  const field = search(page, lib.topics.spells);
  await field.fill('blss');
  await expect(page).toHaveURL(/library\/spells\?q=blss/);
  await expect(entries(page)).toHaveCount(6);
  await expect(main(page).locator('[data-entry="srd-2014:spell/bless"]')).toContainText('Bless');

  await field.fill('zzzzzz');
  await expect(entries(page)).toHaveCount(0);
  await expect(main(page).getByText(lib.noResults.replace('{{query}}', 'zzzzzz'))).toBeVisible();

  await page.getByRole('button', { name: lib.clearSearch }).tap();
  await expect(field).toHaveValue('');
  await expect(entries(page)).toHaveCount(658);
  await expect(page).toHaveURL('library/spells');
});

test('CONT-18 Sources turns a book off; CONT-115 it is the Sources page switch', async ({
  page,
}) => {
  await page.goto('library/classes');
  await main(page).getByRole('button', { name: lib.sources }).tap();
  const dialog = page.getByRole('dialog', { name: lib.sourcesTitle });
  // Each pack with its number of entries in this topic.
  await expect(dialog.getByRole('checkbox')).toHaveCount(2);
  await expect(dialog.getByText('SRD 5.1')).toBeVisible();
  await expect(dialog.getByText('12 entries')).toHaveCount(2);

  await dialog.getByRole('checkbox').nth(1).click();
  await expect(dialog.getByRole('checkbox').nth(1)).not.toBeChecked();
  // The counts stay: the sheet still shows what the book holds.
  await expect(dialog.getByText('12 entries')).toHaveCount(2);
  await dialog.getByRole('button', { name: lib.done }).tap();
  await expect(entries(page)).toHaveCount(12);
  await expect(main(page).locator('[data-entry^="srd-2014"]')).toHaveCount(12);
  // A book switched off is not a narrowing choice in the address, and not one the Filter counts.
  await expect(page).not.toHaveURL(/off=/);

  // The choice is the Sources page's switch, kept on the device.
  await page.reload();
  await expect(entries(page)).toHaveCount(12);
  await page.goto('sources');
  await expect(page.getByRole('switch').nth(1)).toHaveAttribute('aria-checked', 'false');
  // The page shows the switch at once and stores it a moment later: leaving before the row holds the
  // new value would drop the save (CONT-140). Wait for the stored value, then leave.
  const packId = await page.locator('li[data-pack]').nth(1).getAttribute('data-pack');
  expect(packId).not.toBeNull();
  await page.getByRole('switch').nth(1).click();
  await expect.poll(() => storedInUse(page, packId as string)).toBe(true);
  await page.goto('library/classes');
  await expect(entries(page)).toHaveCount(24);
});

test('CONT-115 a book switched off on the Sources page leaves the library list and its search', async ({
  page,
}) => {
  await page.goto('sources');
  const firstId = await page.locator('li[data-pack]').first().getAttribute('data-pack');
  expect(firstId).not.toBeNull();
  await page.getByRole('switch').first().click();
  await expect(page.getByRole('switch').first()).toHaveAttribute('aria-checked', 'false');
  await expect.poll(() => storedInUse(page, firstId as string)).toBe(false);
  await page.goto('library/classes');
  await expect(entries(page)).toHaveCount(12);
  await search(page, lib.topics.classes).fill('cleric');
  await expect(entries(page)).toHaveCount(1);
  await expect(entries(page)).toHaveAttribute('data-entry', 'srd-2024:class/cleric');
  await page.goto('library/classes?q=fighter');
  await expect(entries(page)).toHaveCount(1);
  await page.goto('sources');
  // CONT-147: the page shows every switch on until the stored read lands, so wait for the stored
  // "off" to show before the click; a click before that would toggle from the wrong state.
  await expect(page.getByRole('switch').first()).toHaveAttribute('aria-checked', 'false');
  await page.getByRole('switch').first().click();
  await expect(page.getByRole('switch').first()).toHaveAttribute('aria-checked', 'true');
  await expect.poll(() => storedInUse(page, firstId as string)).toBe(true);
  await page.goto('library/classes');
  await expect(entries(page)).toHaveCount(24);
});

test('CONT-18 Filter keeps one edition, and "Show everything" brings the rest back', async ({
  page,
}) => {
  await page.goto('library/classes');
  await main(page).getByRole('button', { name: lib.filter }).tap();
  const dialog = page.getByRole('dialog', { name: lib.filterTitle });
  await dialog.getByText('2024', { exact: true }).tap();
  await expect(page).toHaveURL(/edition=2024/);
  await expect(entries(page)).toHaveCount(12);
  await expect(main(page).locator('[data-entry^="srd-2024"]')).toHaveCount(12);

  await dialog.getByRole('button', { name: lib.reset }).tap();
  await expect(entries(page)).toHaveCount(24);
  await expect(page).toHaveURL('library/classes');
});

test('CONT-18 Group and Sort re-order the list; a search ranks and leaves them off', async ({
  page,
}) => {
  await page.goto('library/classes');
  await page.getByLabel(lib.group).selectOption({ label: lib.groupings.source });
  await expect(page).toHaveURL(/group=source/);
  await expect(main(page).getByRole('heading', { level: 2 })).toHaveText(['SRD 5.1', 'SRD 5.2.1']);

  await page.getByLabel(lib.sort).selectOption({ label: lib.sorts.source });
  await expect(entries(page).first()).toContainText('Barbarian');

  await search(page, lib.topics.classes).fill('wiz');
  await expect(entries(page)).toHaveCount(2);
  await expect(main(page).getByRole('heading', { level: 2 })).toHaveCount(0);
  await expect(page.getByLabel(lib.group)).toBeDisabled();
  await noOverflow(page);
});

test("CONT-102 a typed search shows the page's own clear button, and the browser's is hidden", async ({
  page,
}) => {
  await page.goto('library/spells');
  const field = search(page, lib.topics.spells);
  await field.fill('blss');
  await expect(page.getByRole('button', { name: lib.clearSearch })).toHaveCount(1);
  // Chromium reports a UA pseudo-element's computed style as `auto` whatever the sheet says, so the
  // test reads the built stylesheet: a rule on the field's own class must turn the button's appearance off.
  const hidden = await field.evaluate((el) => {
    const find = (rules: CSSRuleList): boolean =>
      [...rules].some(
        (rule) =>
          (rule instanceof CSSStyleRule &&
            rule.selectorText.endsWith('::-webkit-search-cancel-button') &&
            rule.style.getPropertyValue('appearance') === 'none' &&
            el.matches(rule.selectorText.replace(/::-webkit-search-cancel-button$/, ''))) ||
          (rule instanceof CSSGroupingRule && find(rule.cssRules)),
      );
    return [...document.styleSheets].some((sheet) => find(sheet.cssRules));
  });
  expect(hidden).toBe(true);
});
