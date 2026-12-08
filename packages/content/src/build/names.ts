import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { entityTypeNameSchema, packIdSchema } from '@grimoire/schema';
import type { Ruleset } from '../import/frame.ts';
import type { RuNameEntry, RuNames } from '../ru-names.ts';
import { builtFileName, readBuiltFile } from './packs.ts';

// RU-14: the build step of the Russian names (SPEC §5.2, §9). A names file is
// `names/ru/<pack>/<type>.json` (or `<type>.<part>.json`, so two rows can name two parts of one type): an object from an entity id to the Russian name, and for an ability
// `{ "name": …, "abbr": … }`. The build reads every file, checks it against the pack's entities,
// and writes the built file `built/names/ru/<pack>/<type>.json` (one per source file, ids sorted).
// The built packs are not touched; `ru-names.ts` joins the names to the entities when they load.
// Node only: the pure join is `../ru-names.ts`.

const CONTENT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Where the source names are: `packages/content/names/ru`. */
export const NAMES_DIR = join(CONTENT_DIR, 'names', 'ru');

/** Where the built names are: `packages/content/built/names/ru`. */
export const BUILT_NAMES_DIR = join(CONTENT_DIR, 'built', 'names', 'ru');

/** One names file as read: where it is, its type, and what it holds. */
export interface NamesFile {
  /** `<pack>/<type>.json` below the names folder. */
  readonly path: string;
  readonly pack: string;
  readonly type: string;
  readonly value: unknown;
}

/** One thing the build refused: the file (or id) and why. */
export interface NamesProblem {
  readonly path: string;
  readonly id?: string;
  readonly message: string;
}

export interface NamesRead {
  readonly files: NamesFile[];
  readonly problems: NamesProblem[];
}

const namesIn = (dir: string): string[] => readdirSync(dir).sort();

/** Every names file of one pack. A pack with no folder has none; a `README.md` is left alone. */
export function readNames(pack: string, dir: string = NAMES_DIR): NamesRead {
  const files: NamesFile[] = [];
  const problems: NamesProblem[] = [];
  const root = join(dir, pack);
  if (!existsSync(root)) return { files, problems };
  if (!packIdSchema.safeParse(pack).success)
    problems.push({ path: pack, message: 'Not a pack id.' });
  for (const name of namesIn(root)) {
    const path = `${pack}/${name}`;
    if (name === 'README.md') continue;
    // `item.magic.json` names `item` entities too: a type has one file per row that names part of it.
    const type = name.slice(0, -'.json'.length).split('.')[0] as string;
    if (!name.endsWith('.json') || statSync(join(root, name)).isDirectory()) {
      problems.push({ path, message: 'Not a .json file.' });
    } else if (!entityTypeNameSchema.safeParse(type).success) {
      problems.push({ path, message: 'Not the name of an entity type.' });
    } else {
      try {
        const value: unknown = JSON.parse(readFileSync(join(root, name), 'utf8'));
        files.push({ path, pack, type, value });
      } catch (error) {
        problems.push({ path, message: `Not valid JSON: ${(error as Error).message}` });
      }
    }
  }
  return { files, problems };
}

/** An entry is a visible text, or an object with a visible `name` and an optional visible `abbr`. */
function entryProblem(entry: unknown): string | undefined {
  const visible = (text: unknown): text is string => typeof text === 'string' && /\S/.test(text);
  if (visible(entry)) return undefined;
  if (typeof entry !== 'object' || entry === null || Array.isArray(entry))
    return 'An entry is a name, or an object with `name` and `abbr`.';
  const extra = Object.keys(entry).filter((key) => key !== 'name' && key !== 'abbr');
  if (extra.length > 0) return `Unknown key ${extra.map((key) => `\`${key}\``).join(', ')}.`;
  const { name, abbr } = entry as { name?: unknown; abbr?: unknown };
  if (!visible(name)) return 'Needs a `name` with a visible character.';
  if (abbr !== undefined && !visible(abbr)) return '`abbr` needs a visible character.';
  return undefined;
}

/** The entity types and ids one pack has: what a names file is checked against. */
export interface PackEntity {
  readonly id: string;
  readonly type: string;
  readonly abbr?: unknown;
}

export interface NamesBuilt {
  /** The built file text, by `<pack>/<type>.json`. */
  readonly built: Map<string, string>;
  /** Per type: the names given, and the entities of the type. */
  readonly counts: Map<string, { named: number; entities: number }>;
  readonly problems: NamesProblem[];
}

/**
 * Checks the names files against the pack's entities and makes the built files. A file naming an id
 * the pack lacks, an id of another type than its file's, an `abbr` on an entity with no `abbr`, or a
 * bad entry is a problem, and that file is left out. An entity with no name keeps `name.en` alone.
 */
export function buildNames(
  pack: string,
  entities: readonly PackEntity[],
  files: readonly NamesFile[],
): NamesBuilt {
  const problems: NamesProblem[] = [];
  const built = new Map<string, string>();
  const counts = new Map<string, { named: number; entities: number }>();
  const byId = new Map(entities.map((entity) => [entity.id, entity]));
  for (const { type } of entities) {
    const row = counts.get(type) ?? { named: 0, entities: 0 };
    row.entities += 1;
    counts.set(type, row);
  }
  for (const file of files) {
    const before = problems.length;
    const refuse = (message: string, id?: string) =>
      problems.push({ path: file.path, ...(id !== undefined && { id }), message });
    const value = file.value;
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      refuse('The file is not a JSON object.');
      continue;
    }
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      a < b ? -1 : a > b ? 1 : 0,
    );
    for (const [id, entry] of entries) {
      const entity = byId.get(id);
      if (entity === undefined) refuse('The pack has no entity with this id.', id);
      else if (entity.type !== file.type)
        refuse(`The entity is of type \`${entity.type}\`, not \`${file.type}\`.`, id);
      else {
        const bad = entryProblem(entry);
        if (bad !== undefined) refuse(bad, id);
        else if (
          typeof entry === 'object' &&
          (entry as { abbr?: unknown }).abbr !== undefined &&
          entity.abbr === undefined
        )
          refuse('The entity has no abbreviation to translate.', id);
      }
    }
    if (problems.length > before) continue;
    built.set(
      file.path,
      `{\n${entries.map(([id, entry]) => `${JSON.stringify(id)}:${JSON.stringify(entry as RuNameEntry)}`).join(',\n')}\n}\n`,
    );
    const row = counts.get(file.type);
    if (row !== undefined) row.named += entries.length;
  }
  return { built, counts, problems };
}

/** The built names files on disk, as `<pack>/<type>.json` to text. */
export function readBuiltNames(dir: string = BUILT_NAMES_DIR): Map<string, string> {
  const found = new Map<string, string>();
  if (!existsSync(dir)) return found;
  for (const pack of namesIn(dir)) {
    for (const name of namesIn(join(dir, pack))) {
      found.set(`${pack}/${name}`, readFileSync(join(dir, pack, name), 'utf8'));
    }
  }
  return found;
}

/**
 * Writes the built names files and removes none: a built file with no source is a stale file the
 * freshness test reports. Used by `pnpm build-packs`.
 */
export function writeBuiltNames(
  built: ReadonlyMap<string, string>,
  dir: string = BUILT_NAMES_DIR,
): void {
  for (const [path, text] of built) {
    const file = join(dir, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
}

/** The names of one built file as the app joins them. */
export const parseBuiltNames = (text: string): RuNames => JSON.parse(text) as RuNames;

/**
 * The built names of one ruleset's pack, checked against the pack's built entities (the built pack
 * file is kept fresh by `built-packs.test.ts`, so it is the entities' truth here).
 */
export function buildNamesOf(
  ruleset: Ruleset,
  options: { namesDir?: string; builtDir?: string } = {},
): NamesBuilt & { read: NamesProblem[] } {
  const pack = builtFileName(ruleset).replace(/\.json$/, '');
  const text =
    options.builtDir === undefined
      ? readBuiltFile(ruleset)
      : readFileSync(join(options.builtDir, builtFileName(ruleset)), 'utf8');
  const { entities } = JSON.parse(text) as { entities: PackEntity[] };
  const read = readNames(pack, options.namesDir);
  const made = buildNames(pack, entities, read.files);
  return { ...made, read: read.problems };
}
