import { defineConfig, devices } from '@playwright/test';

// OPS-46: opens a site that is already published, so there is no web server here. The deploy
// workflow gives the address the deploy step reports.
const url = process.env.SITE_URL;
if (!url) throw new Error('SITE_URL is not set: give the address of the published app');
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH;

export default defineConfig({
  testDir: 'site-check',
  reporter: 'list',
  // The new files can take a few seconds to reach every GitHub Pages server.
  retries: 2,
  use: { baseURL: `${url.replace(/\/$/, '')}/` },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Pixel 7'],
        ...(executablePath ? { launchOptions: { executablePath } } : {}),
      },
    },
  ],
});
