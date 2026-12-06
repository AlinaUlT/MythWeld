import { describe, expect, it } from 'vitest';
import { buildPack, packFileText, readBuiltFile, writeBuiltFile } from '../src/build/packs.ts';
import { RULESETS } from '../src/import/frame.ts';

// CONT-61: the committed built packs are what the build makes now. `GRIMOIRE_WRITE_PACKS=1 pnpm
// vitest run --project unit packages/content/test/built-packs.test.ts` writes them again.
describe('CONT-61 the built pack files', () => {
  for (const ruleset of RULESETS) {
    it(`built/${ruleset} is a fresh build of the source and the mechanics`, () => {
      const text = packFileText(buildPack(ruleset));
      if (process.env.GRIMOIRE_WRITE_PACKS === '1') writeBuiltFile(ruleset, text);
      expect(readBuiltFile(ruleset) === text, 'run the writer, see the test header').toBe(true);
    });
  }
});
