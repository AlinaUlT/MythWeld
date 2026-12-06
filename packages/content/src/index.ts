// SRD import, hand-written mechanics, the glossary and the built packs.
// CONT-61: the app's built-in packs are the full SRD 5.1 and SRD 5.2.1 packs the build writes
// (`built/*.json`, `build/packs.ts`). The mini-packs of SHEET-08 (`srd2014`, `srd2024`) stay as the
// pack headers and the fixtures of the engine and import tests. That a pack is built-in is the
// app's to say, by `BUILT_IN_PACKS`, never the file's.

import srd2014Built from '../built/srd-2014.json';
import srd2024Built from '../built/srd-2024.json';
import { srd2014 } from './packs/srd-2014';
import { srd2024 } from './packs/srd-2024';

export { srd2014, srd2014Built, srd2024, srd2024Built };

/** The mini-packs of SHEET-08 as files: the small fixtures of the tests that count entries. */
export const FIXTURE_PACKS: readonly unknown[] = [srd2014, srd2024];

// CONT-61: the browser tests that count list entries run on a second build of the app whose
// packs are the mini-packs (`apps/web/vite.config.ts` defines this switch for that build only;
// the public build and every other run leave it undefined).
declare const __GRIMOIRE_FIXTURE_PACKS__: boolean | undefined;
const fixtureBuild =
  typeof __GRIMOIRE_FIXTURE_PACKS__ !== 'undefined' && __GRIMOIRE_FIXTURE_PACKS__;

/** The packs the app carries, as files: each is opened by its system's opener when it loads. */
export const BUILT_IN_PACKS: readonly unknown[] = fixtureBuild
  ? FIXTURE_PACKS
  : [srd2014Built, srd2024Built];
