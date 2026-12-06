import { defineConfig, devices } from '@playwright/test';
import { APP_BASE_PATH } from './src/config/app';

const port = 4173;
// CONT-61: the second build, with the mini-packs, for the specs that count list entries.
const fixturePort = 4174;
// The tests open the app under the same path the public site uses; specs use relative paths.
const baseURL = `http://localhost:${port}${APP_BASE_PATH}`;
const fixtureURL = `http://localhost:${fixturePort}${APP_BASE_PATH}`;
const realSpecs = /real-packs\.spec\.ts$/;
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH;

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL },
  projects: [
    {
      // The built packs of the public build: the full SRD 5.1 and SRD 5.2.1.
      name: 'real-packs',
      testMatch: realSpecs,
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 360, height: 800 },
        baseURL,
        ...(executablePath ? { launchOptions: { executablePath } } : {}),
      },
    },
    {
      name: 'pixel-7',
      testIgnore: realSpecs,
      use: {
        ...devices['Pixel 7'],
        // The ticket rules ask for screenshots at 360x800; the rest of the Pixel 7 profile stays.
        viewport: { width: 360, height: 800 },
        baseURL: fixtureURL,
        ...(executablePath ? { launchOptions: { executablePath } } : {}),
      },
    },
  ],
  webServer: {
    // Both builds, one after the other, then both servers; Playwright waits for the first URL.
    command:
      `pnpm build && GRIMOIRE_FIXTURE_PACKS=1 pnpm build && ` +
      `(GRIMOIRE_FIXTURE_PACKS=1 pnpm preview --port ${fixturePort} --strictPort &) && ` +
      `pnpm preview --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
