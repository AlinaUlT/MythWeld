import { defineConfig } from 'vitest/config';

// CONT-233: `pnpm build-packs` runs the one file below through Vitest, because the packages import
// each other's sources without a file extension, which plain Node cannot load. It is not a test
// pass: `pnpm test` does not include it, and `built-packs.test.ts` stays the check.
export default defineConfig({
  test: {
    name: 'build-packs',
    include: ['packages/content/tools/build-packs.run.ts'],
    testTimeout: 120_000,
  },
});
