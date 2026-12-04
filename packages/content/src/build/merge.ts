import { type FifthEditionEntity, fifthEditionEntitySchema } from '@grimoire/system-5e';

// CONT-16: the build's merge (SPEC §6.8). The import gives an entity its id, its name, its words
// and its structure; a hand-written mechanics file gives it what the import cannot: effects, grants,
// uses. The two are joined by `EntityId`. Pure: the files are read by `mechanics.ts`, and this
// takes what they hold.
//
// The rules (ADR 002, a technical choice of this row):
//  - A file is a JSON object of the fields to add. The id is the file's place, `<pack>/<type>/<slug>`;
//    an `id` inside, when there is one, must say the same.
//  - The import owns what an entity is: `id`, `type`, `ruleset`, `source`, `name`, `text`. A file
//    that names one of them is a problem.
//  - Fields join by depth. A key the import lacks is added. Objects join key by key. Lists of
//    items that have an `id` (grants, effects) keep the import's items and append the file's, in
//    the file's order; one with an id the import has is a conflict. Any other value must say the
//    same thing as the import's, or it is a conflict. A conflict is a problem, never a silent win.
//  - CONT-39: the one field a file may replace. An item the import could not place (category
//    `gear`: the source does not say which weapon or armor a magic one is) takes the `category` its
//    file names, with the block that category needs.
//  - An entity with no file carries `meta.manual: true` (SPEC §6.8 item 4).
//  - The result is checked by the fifth-edition entity schema again.

/** A mechanics file as read: where it is, the entity it names, and what it holds. */
export interface MechanicsFile {
  /** `<pack>/<type>/<slug>.json`, as the file is named below the mechanics folder. */
  readonly path: string;
  /** The entity id the path names: `<pack>:<type>/<slug>`. */
  readonly id: string;
  readonly value: unknown;
}

/** One thing the merge refused: the file or the entity it is about, and why. */
export interface MergeProblem {
  readonly id: string;
  readonly path?: string;
  readonly message: string;
}

export interface MergeResult {
  /** Every imported entity, merged where a file names it; one the merge refused stays as imported. */
  readonly entities: FifthEditionEntity[];
  readonly problems: MergeProblem[];
  /** The ids a file was merged into, in the order of the entities. */
  readonly mechanized: string[];
}

/** What a file may not say: the import's. */
const IMPORT_OWNS = ['id', 'type', 'ruleset', 'source', 'name', 'text'] as const;

/** Keys that are never copied: they would reach an object's prototype. */
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const isObject = (value: unknown): value is { [key: string]: Json } =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A list whose every item is an object with a text `id`. */
const hasIds = (list: readonly Json[]): list is { id: string; [key: string]: Json }[] =>
  list.every((item) => isObject(item) && typeof item.id === 'string');

/** Two JSON values say the same thing. */
function same(left: Json, right: Json): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

/**
 * `patch` joined onto `base`, with the places they disagree. Neither is changed; the result is a
 * new value.
 */
function join(base: Json, patch: Json, path: string, conflicts: string[]): Json {
  if (isObject(base) && isObject(patch)) {
    const keys = [...Object.keys(base), ...Object.keys(patch).filter((key) => !(key in base))];
    return Object.fromEntries(
      keys.map((key) => {
        const own = Object.hasOwn(base, key);
        const added = Object.hasOwn(patch, key);
        const value =
          own && added
            ? join(base[key] as Json, patch[key] as Json, `${path}.${key}`, conflicts)
            : ((own ? base[key] : patch[key]) as Json);
        return [key, value];
      }),
    );
  }
  if (Array.isArray(base) && Array.isArray(patch) && hasIds(base) && hasIds(patch)) {
    const had = new Set(base.map((item) => item.id));
    for (const item of patch) {
      if (had.has(item.id)) conflicts.push(`${path}[${item.id}] is in the import already`);
    }
    return [...base, ...patch.filter((item) => !had.has(item.id))];
  }
  if (!same(base, patch)) conflicts.push(`${path} is in the import, with another value`);
  return base;
}

/** Every key at any depth of a value that is never copied. */
function unsafeKeyIn(value: Json): string | undefined {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = unsafeKeyIn(item);
      if (found !== undefined) return found;
    }
  } else if (isObject(value)) {
    for (const [key, item] of Object.entries(value)) {
      if (UNSAFE_KEYS.has(key)) return key;
      const found = unsafeKeyIn(item);
      if (found !== undefined) return found;
    }
  }
  return undefined;
}

/** `path: message; …` for each issue the schema found. */
function issuesOf(error: { issues: readonly { path: PropertyKey[]; message: string }[] }): string {
  return error.issues
    .map((issue) => `${issue.path.map(String).join('.') || '(entity)'}: ${issue.message}`)
    .join('; ');
}

/**
 * Merges the mechanics files into the imported entities. A file whose id the import lacks, a file
 * that names what the import owns, a conflict, and a result the schema refuses are each a problem,
 * and that file is left out; the caller (the build) fails on any problem.
 */
export function mergeMechanics(
  imported: readonly FifthEditionEntity[],
  files: readonly MechanicsFile[],
): MergeResult {
  const problems: MergeProblem[] = [];
  const byId = new Map<string, MechanicsFile>();
  const known = new Set(imported.map((entity) => entity.id as string));
  for (const file of files) {
    const refuse = (message: string) => problems.push({ id: file.id, path: file.path, message });
    if (!known.has(file.id)) refuse('The import has no entity with this id.');
    else if (byId.has(file.id)) refuse(`${byId.get(file.id)?.path} names this id too.`);
    else byId.set(file.id, file);
  }

  const entities: FifthEditionEntity[] = [];
  const mechanized: string[] = [];
  for (const entity of imported) {
    const file = byId.get(entity.id);
    if (file === undefined) {
      entities.push(
        fifthEditionEntitySchema.parse({ ...entity, meta: { ...entity.meta, manual: true } }),
      );
      continue;
    }
    const merged = mergeOne(entity, file, problems);
    if (merged === undefined) entities.push(entity);
    else {
      entities.push(merged);
      mechanized.push(entity.id);
    }
  }
  return { entities, problems, mechanized };
}

/** One entity joined with its file, or `undefined` and a problem pushed. */
function mergeOne(
  entity: FifthEditionEntity,
  file: MechanicsFile,
  problems: MergeProblem[],
): FifthEditionEntity | undefined {
  const refuse = (message: string) => {
    problems.push({ id: file.id, path: file.path, message });
    return undefined;
  };
  const patch = file.value as Json;
  if (!isObject(patch)) return refuse('The file is not a JSON object.');
  const unsafe = unsafeKeyIn(patch);
  if (unsafe !== undefined) return refuse(`The key "${unsafe}" is never copied.`);
  if (Object.hasOwn(patch, 'id') && patch.id !== file.id) {
    return refuse(`Its id "${String(patch.id)}" is not the one its path names.`);
  }
  const owned = IMPORT_OWNS.filter((key) => key !== 'id' && Object.hasOwn(patch, key));
  if (owned.length > 0)
    return refuse(`The import owns ${owned.map((key) => `\`${key}\``).join(', ')}.`);

  const { id: _id, ...fields } = patch;
  const conflicts: string[] = [];
  // CONT-39: an imported `gear` item is placed by its file, so the two categories do not conflict.
  const placed =
    entity.type === 'item' && entity.category === 'gear' && typeof fields.category === 'string'
      ? { ...entity, category: fields.category }
      : entity;
  const merged = join(placed as unknown as Json, fields, '', conflicts);
  if (conflicts.length > 0) return refuse(`Conflicts: ${conflicts.join('; ')}.`);
  const parsed = fifthEditionEntitySchema.safeParse(merged);
  if (!parsed.success) return refuse(`The merged entity is refused: ${issuesOf(parsed.error)}.`);
  return parsed.data;
}
