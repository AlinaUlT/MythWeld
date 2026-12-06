// CONT-192: the app loads the built pack files after its first frame; a test that reads packs has
// them at once, from the tests' own static import.
import { BUILT_IN_PACKS } from '@grimoire/content';
import { setBuiltInPackFiles } from '../src/content/packs';

setBuiltInPackFiles(BUILT_IN_PACKS);
