import { defineConfig } from 'vitest/config';

// RU-24: `pnpm build-overlays` runs the one file below through Vitest, as `build-packs` does. It is
// not a test pass: `overlay-build.test.ts` stays the check.
export default defineConfig({
  test: {
    name: 'build-overlays',
    include: ['packages/content/tools/build-overlays.run.ts'],
    testTimeout: 120_000,
  },
});
