import type { FifthEditionEntity } from '@grimoire/system-5e';
import { PACK_OF, type Ruleset, runImport } from '../import/frame.ts';
import { importers } from '../import/registry.ts';
import { readSourceFile } from '../import/source.ts';
import { MECHANICS_DIR, readMechanics } from './mechanics.ts';
import { mergeMechanics } from './merge.ts';

// CONT-16: the build of one ruleset's entities: the import (CONT-04 to 15), then the hand-written
// mechanics merged by id (`merge.ts`). CONT-61 turns the result into the built-in packs.

/** One thing that failed the build, and the step it came from. */
export interface BuildProblem {
  readonly step: 'import' | 'mechanics' | 'merge';
  readonly id?: string;
  readonly path?: string;
  readonly message: string;
}

export interface BuildResult {
  readonly entities: FifthEditionEntity[];
  /** The ids that carry mechanics. Every other entity carries `meta.manual: true`. */
  readonly mechanized: string[];
  /** Any problem fails the build. */
  readonly problems: BuildProblem[];
}

export interface BuildOptions {
  /** Where the mechanics are; `packages/content/mechanics` by default. */
  readonly mechanicsDir?: string;
}

/** Builds one ruleset's entities from the fetched source and the mechanics folder. */
export function buildEntities(ruleset: Ruleset, options: BuildOptions = {}): BuildResult {
  const imported = runImport({
    ruleset,
    importers,
    read: (rs, file) => readSourceFile(rs, file),
  });
  const read = readMechanics(PACK_OF[ruleset], options.mechanicsDir ?? MECHANICS_DIR);
  const merged = mergeMechanics(imported.entities, read.files);
  return {
    entities: merged.entities,
    mechanized: merged.mechanized,
    problems: [
      ...imported.problems.map(
        ({ id, message, importer }): BuildProblem => ({
          step: 'import',
          ...(id !== undefined && { id }),
          message: `${importer}: ${message}`,
        }),
      ),
      ...read.problems.map(
        ({ path, message }): BuildProblem => ({ step: 'mechanics', path, message }),
      ),
      ...merged.problems.map(
        ({ id, path, message }): BuildProblem => ({
          step: 'merge',
          id,
          ...(path !== undefined && { path }),
          message,
        }),
      ),
    ],
  };
}
