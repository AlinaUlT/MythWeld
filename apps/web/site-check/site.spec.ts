import { expect, test } from '@playwright/test';

// A page that answers 200 can still be blank: its scripts may be missing or may throw.
// `dice` is a deep link. GitHub Pages answers it with 404.html, so the status of the page itself
// is not checked, only what it draws and what it loads.
for (const path of ['./', './dice']) {
  test(`OPS-46 the published app draws ${path}`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(`script error: ${error.message}`));
    page.on('response', (response) => {
      if (response.status() >= 400 && !response.request().isNavigationRequest()) {
        problems.push(`${response.status()} ${response.url()}`);
      }
    });
    page.on('requestfailed', (request) => problems.push(`failed ${request.url()}`));

    await page.goto(path, { waitUntil: 'load' });
    // Soft: a blank page then also lists the files that did not load.
    await expect.soft(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 });
    expect(problems).toEqual([]);
    // An address the app does not know goes to the start page.
    expect(page.url()).toMatch(new RegExp(`${path.slice(1)}$`));
  });
}
