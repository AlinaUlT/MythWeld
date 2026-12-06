// CONT-192: a web test that reads packs has the built pack files at once; the app itself loads them
// after its first frame. Other projects' tests skip the 4 MB read.
import { expect } from 'vitest';

if (expect.getState().testPath?.includes('/apps/web/')) {
  await import('./apps/web/test/setup-built-packs.ts');
}
