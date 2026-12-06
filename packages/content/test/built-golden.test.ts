import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  fifthEditionModule,
  openFifthEditionCharacter,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import * as golden from '../../system-5e/test/golden/index.ts';
import { BUILT_IN_PACKS, srd2014, srd2024 } from '../src/index.ts';

// CONT-61 and CONT-117: the golden characters on the built packs. The golden values themselves are
// checked on the fixtures by the system module's tests (SPEC §6.7); here every number the fixtures
// give a golden character is the same number on the full SRD packs, and golden B's own Origin feat
// pick (Alert) is found by the real import's part name, so that choice is not pending.

const opened = (file: unknown) => {
  const result = openFifthEditionPack(file);
  if (!result.ok) throw new Error(result.message);
  return result.value;
};
const built = loadContentIndex(FIFTH_EDITION_SYSTEM, BUILT_IN_PACKS.map(opened)).index;
const fixtures = loadContentIndex(FIFTH_EDITION_SYSTEM, [srd2014, srd2024].map(opened)).index;

const characters = {
  'golden A': golden.goldenA,
  'golden B': golden.goldenB,
  'golden B4': golden.goldenB4,
  'golden C 2014': golden.goldenC2014,
  'golden C 2024': golden.goldenC2024,
  'golden D': golden.goldenD,
};

const run = (character: unknown, index: typeof built) => {
  const result = openFifthEditionCharacter(character as never);
  if (!result.ok) throw new Error(result.message);
  return compute(result.value, index, fifthEditionModule);
};

describe('CONT-61 the golden characters on the built packs', () => {
  for (const [name, character] of Object.entries(characters)) {
    it(`${name}: every non-zero number the fixtures give is the same on the built packs`, () => {
      const onFixtures = run(character, fixtures).values as Record<string, unknown>;
      const onBuilt = run(character, built).values as Record<string, unknown>;
      // A fixture leaves most features without their numbers, so a 0 there may become the real
      // number (Darkvision 60, Heroic Inspiration 1); any other number must stay as it was.
      const changed = Object.keys(onFixtures).filter(
        (path) =>
          onFixtures[path] !== 0 &&
          JSON.stringify(onFixtures[path]) !== JSON.stringify(onBuilt[path]),
      );
      expect(changed).toEqual([]);
    });
  }

  it('CONT-117 golden B has no pending Origin feat on the built packs', () => {
    const pending = run(golden.goldenB, built).pendingChoices.map((choice) =>
      JSON.stringify(choice),
    );
    expect(pending.filter((choice) => choice.includes('versatile'))).toEqual([]);
    expect(pending).toHaveLength(3);
  });
});
