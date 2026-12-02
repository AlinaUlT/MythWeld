import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { entityTypeNameSchema, packIdSchema, slugSchema } from '@grimoire/schema';
import type { MechanicsFile } from './merge.ts';

// CONT-16: reads the hand-written mechanics (SPEC §6.8): `packages/content/mechanics/<pack>/<type>/
// <slug>.json`, one file for one entity. Node only; `merge.ts` is pure and takes what is read here.

/** Where the mechanics are: `packages/content/mechanics`. */
export const MECHANICS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'mechanics');

/** One thing the reader refused: the path and why. */
export interface ReadProblem {
  readonly path: string;
  readonly message: string;
}

export interface ReadResult {
  readonly files: MechanicsFile[];
  readonly problems: ReadProblem[];
}

/** The names of a folder's entries, sorted, so the order never depends on the disk. */
function namesIn(dir: string): string[] {
  return readdirSync(dir).sort();
}

/**
 * Every mechanics file of one pack: `<dir>/<pack>/<type>/<slug>.json`. A pack with no folder has
 * none. A file in the wrong place, one that is not `.json` (a `README.md` is left alone), and one
 * that does not parse are each a problem.
 */
export function readMechanics(pack: string, dir: string = MECHANICS_DIR): ReadResult {
  const files: MechanicsFile[] = [];
  const problems: ReadProblem[] = [];
  const root = join(dir, pack);
  if (!existsSync(root)) return { files, problems };
  for (const type of namesIn(root)) {
    const typeDir = join(root, type);
    const place = `${pack}/${type}`;
    if (!statSync(typeDir).isDirectory()) {
      if (type !== 'README.md') problems.push({ path: place, message: 'Not a type folder.' });
      continue;
    }
    if (!entityTypeNameSchema.safeParse(type).success) {
      problems.push({ path: place, message: 'Not the name of an entity type.' });
      continue;
    }
    for (const name of namesIn(typeDir)) {
      const path = `${place}/${name}`;
      const slug = name.slice(0, -'.json'.length);
      if (!name.endsWith('.json')) problems.push({ path, message: 'Not a .json file.' });
      else if (!slugSchema.safeParse(slug).success)
        problems.push({ path, message: 'Not a slug of an id.' });
      else {
        try {
          const value: unknown = JSON.parse(readFileSync(join(typeDir, name), 'utf8'));
          files.push({ path, id: `${pack}:${type}/${slug}`, value });
        } catch (error) {
          problems.push({ path, message: `Not valid JSON: ${(error as Error).message}` });
        }
      }
    }
  }
  if (!packIdSchema.safeParse(pack).success)
    problems.push({ path: pack, message: 'Not a pack id.' });
  return { files, problems };
}
