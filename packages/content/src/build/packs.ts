import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Ruleset } from '../import/frame.ts';
import { srd2014 } from '../packs/srd-2014.ts';
import { srd2024 } from '../packs/srd-2024.ts';
import { type BuildOptions, buildEntities } from './build.ts';

// CONT-61: the built-in packs as files. A pack is the header of the mini-pack of SHEET-08 (id,
// version, license and its attribution text, kept word for word) with the entities the build makes
// (CONT-16): the import of the pinned source, then the hand-written mechanics. The files are
// committed, so the app's build needs no network; `built-packs.test.ts` fails when a file differs
// from a fresh build, and `GRIMOIRE_WRITE_PACKS=1` makes the same test write the files.

/** Where the built pack files are: `packages/content/built`. */
export const BUILT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'built');

const HEADERS = { '2014': srd2014, '2024': srd2024 } as const;

/** One built pack's file name. */
export const builtFileName = (ruleset: Ruleset): string => `${HEADERS[ruleset].id}.json`;

/** The pack of one ruleset, as a file holds it, or the build's problems. */
export function buildPack(ruleset: Ruleset, options: BuildOptions = {}): Record<string, unknown> {
  const built = buildEntities(ruleset, options);
  if (built.problems.length > 0) {
    throw new Error(
      `The ${ruleset} build has ${built.problems.length} problems: ${JSON.stringify(built.problems.slice(0, 3))}`,
    );
  }
  const { entities: _fixture, ...header } = HEADERS[ruleset];
  return { ...header, entities: built.entities };
}

/** A pack as file text: the header on top, then one entity to a line, so a change reads in a diff. */
export function packFileText(pack: Record<string, unknown>): string {
  const { entities, ...header } = pack as { entities: unknown[] } & Record<string, unknown>;
  const top = JSON.stringify(header).slice(0, -1);
  return `${top},"entities":[\n${entities.map((entity) => JSON.stringify(entity)).join(',\n')}\n]}\n`;
}

/** The text of a built pack file on disk. */
export function readBuiltFile(ruleset: Ruleset, dir = BUILT_DIR): string {
  return readFileSync(join(dir, builtFileName(ruleset)), 'utf8');
}

/** Writes a built pack file. */
export function writeBuiltFile(ruleset: Ruleset, text: string, dir = BUILT_DIR): void {
  writeFileSync(join(dir, builtFileName(ruleset)), text);
}
