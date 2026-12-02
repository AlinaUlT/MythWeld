import { loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionEntity,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { RULESETS, type Ruleset, runImport } from '../src/import/frame.ts';
import { importers } from '../src/import/registry.ts';
import { readSourceFile } from '../src/import/source.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-63: the real imported SRD entities, opened and indexed as the app opens a pack, for the
// tests of the rows that make the engine read a field the importers wrote. The pack's header is the
// mini-pack's; only its entities are the import's.

const HEADERS = { '2014': srd2014, '2024': srd2024 } as const;

const imported = Object.fromEntries(
  RULESETS.map((ruleset) => [
    ruleset,
    runImport({ ruleset, importers, read: (rs, file) => readSourceFile(rs, file) }),
  ]),
) as Record<Ruleset, ReturnType<typeof runImport>>;

/** Every entity the importers made for one ruleset, as they made them. */
export function importedEntities(ruleset: Ruleset): readonly FifthEditionEntity[] {
  return imported[ruleset].entities;
}

/** One imported entity by its id, or the test fails. */
export function importedEntity(ruleset: Ruleset, id: string): FifthEditionEntity {
  const found = imported[ruleset].entities.find((entity) => entity.id === id);
  if (found === undefined) throw new Error(`${id} is not imported`);
  return found;
}

/**
 * The imported entities of one ruleset as a pack opens, and its content index. `replacing` swaps
 * entities by id: a mechanics row's merge, written by hand in a test (CONT-16 builds the real one).
 */
export function importedIndex(
  ruleset: Ruleset,
  replacing: Readonly<Record<string, FifthEditionEntity>> = {},
) {
  const { entities: _mini, ...header } = HEADERS[ruleset];
  const entities = imported[ruleset].entities.map((entity) => replacing[entity.id] ?? entity);
  const opened = openFifthEditionPack({ ...header, entities });
  if (!opened.ok) throw new Error(opened.message);
  return loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);
}
