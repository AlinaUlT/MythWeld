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

/** The packs the app carries, as files: each is opened by its system's opener when it loads. */
export const BUILT_IN_PACKS: readonly unknown[] = [srd2014Built, srd2024Built];
