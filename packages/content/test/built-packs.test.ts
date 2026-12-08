import { describe, expect, it } from 'vitest';
import { buildPack, packFileText, readBuiltFile } from '../src/build/packs.ts';
import { RULESETS } from '../src/import/frame.ts';

// CONT-61: the committed built packs are what the build makes now. CONT-233: `pnpm build-packs`
// writes them again (it fetches the source first when it is missing) and prints the counts. This
// test only checks; it writes nothing.
describe('CONT-61 the built pack files', () => {
  for (const ruleset of RULESETS) {
    it(`built/${ruleset} is a fresh build of the source and the mechanics`, () => {
      const text = packFileText(buildPack(ruleset));
      expect(readBuiltFile(ruleset) === text, 'run `pnpm build-packs`').toBe(true);
    });
  }
});
