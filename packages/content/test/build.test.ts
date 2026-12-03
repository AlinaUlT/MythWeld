import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { FifthEditionEntity } from '@grimoire/system-5e';
import { afterAll, describe, expect, it } from 'vitest';
import { buildEntities } from '../src/build/build.ts';
import { MECHANICS_DIR, readMechanics } from '../src/build/mechanics.ts';
import { type MechanicsFile, mergeMechanics } from '../src/build/merge.ts';
import { RULESETS, runImport } from '../src/import/frame.ts';
import { importers } from '../src/import/registry.ts';
import { readSourceFile } from '../src/import/source.ts';
import { importedEntities, importedEntity } from './real.ts';

// CONT-16: the build joins hand-written mechanics to the import by id. The mechanics here are made
// up: a row of wave 3 writes the real ones. Each entity is a real imported one of SRD 5.2.1, so the
// merge meets the shapes the importers make.

const ALERT = 'srd-2024:feat/alert';
const PALADIN = 'srd-2024:class/paladin';
const PLUS_ONE = 'srd-2024:item/weapon-1';
const imported = importedEntities('2024');
const effect = { id: 'sharp', target: 'initiative.bonus', op: 'add', value: 1 };

const file = (id: string, value: unknown): MechanicsFile => {
  const [pack, rest = ''] = id.split(':');
  return { path: `${pack}/${rest}.json`, id, value };
};
const merge = (...files: MechanicsFile[]) => mergeMechanics(imported, files);
const entityOf = (entities: readonly FifthEditionEntity[], id: string): FifthEditionEntity => {
  const found = entities.find((entity) => entity.id === id);
  if (found === undefined) throw new Error(`${id} is missing`);
  return found;
};
const messages = (problems: readonly { message: string }[]) => problems.map((p) => p.message);

describe('CONT-16 the merge of mechanics into the import', () => {
  it('adds the fields of a file to the entity it names, and changes nothing the import owns', () => {
    const result = merge(file(ALERT, { effects: [effect] }));
    expect(result.problems).toEqual([]);
    expect(result.mechanized).toEqual([ALERT]);
    const before = importedEntity('2024', ALERT);
    const alert = entityOf(result.entities, ALERT);
    expect(alert).toEqual({ ...before, effects: [effect] });
    expect(alert.meta?.manual).toBeUndefined();
  });

  it('marks every other entity manual, and keeps the notes it has', () => {
    const result = merge(file(ALERT, { effects: [effect] }));
    expect(result.entities).toHaveLength(imported.length);
    const manual = result.entities.filter((entity) => entity.meta?.manual === true);
    expect(manual).toHaveLength(imported.length - 1);
    // A magic variant keeps `variantOf` beside the flag.
    const plusOne = entityOf(result.entities, PLUS_ONE);
    expect(plusOne.meta).toEqual({ variantOf: 'srd-2024:item/weapon', manual: true });
  });

  it("appends a file's grants after the import's own, in the file's order", () => {
    const own = importedEntity('2024', PALADIN).grants ?? [];
    const added = [
      { id: 'one', kind: 'proficiency', category: 'tool', fixed: ['thievesTools'] },
      { id: 'two', kind: 'proficiency', category: 'tool', fixed: ['herbalismKit'] },
    ];
    const result = merge(file(PALADIN, { grants: added }));
    expect(result.problems).toEqual([]);
    const grants = entityOf(result.entities, PALADIN).grants ?? [];
    expect(grants.slice(0, own.length)).toEqual(own);
    expect(grants.slice(own.length)).toEqual(added);
  });

  it('joins objects key by key, and accepts a value the import says too', () => {
    const real = importedEntity('2024', ALERT);
    const result = merge(
      file(ALERT, {
        category: real.type === 'feat' ? real.category : 'x',
        meta: { translation: 'machine' },
      }),
    );
    expect(result.problems).toEqual([]);
    expect(entityOf(result.entities, ALERT).meta).toEqual({ translation: 'machine' });
  });

  it('leaves its inputs as they were', () => {
    const before = structuredClone(imported);
    const patch = { effects: [effect] };
    merge(file(ALERT, patch));
    expect(imported).toEqual(before);
    expect(patch).toEqual({ effects: [effect] });
  });

  it('refuses a file whose id the import lacks, and a second file for one id', () => {
    const lacking = merge(file('srd-2024:feat/no-such-feat', { effects: [effect] }));
    expect(lacking.problems).toEqual([
      {
        id: 'srd-2024:feat/no-such-feat',
        path: 'srd-2024/feat/no-such-feat.json',
        message: 'The import has no entity with this id.',
      },
    ]);
    expect(lacking.mechanized).toEqual([]);
    const twice = merge(file(ALERT, { effects: [effect] }), {
      ...file(ALERT, {}),
      path: 'other.json',
    });
    expect(messages(twice.problems)).toEqual(['srd-2024/feat/alert.json names this id too.']);
    expect(twice.mechanized).toEqual([ALERT]);
  });

  it('refuses what the import owns, a wrong id, and a file that is not an object', () => {
    for (const key of ['type', 'ruleset', 'source', 'name', 'text']) {
      const result = merge(file(ALERT, { [key]: 'x' }));
      expect(messages(result.problems), key).toEqual([`The import owns \`${key}\`.`]);
    }
    expect(messages(merge(file(ALERT, { id: 'srd-2024:feat/other' })).problems)).toEqual([
      'Its id "srd-2024:feat/other" is not the one its path names.',
    ]);
    expect(messages(merge(file(ALERT, { id: ALERT, effects: [effect] })).problems)).toEqual([]);
    expect(messages(merge(file(ALERT, [])).problems)).toEqual(['The file is not a JSON object.']);
  });

  it('refuses a conflict with the import: a grant id, another value, another list', () => {
    const paladin = merge(
      file(PALADIN, {
        grants: [{ id: 'weapons', kind: 'proficiency', category: 'weapon', fixed: ['simple'] }],
      }),
    );
    expect(messages(paladin.problems)).toEqual([
      'Conflicts: .grants[weapons] is in the import already.',
    ]);
    // Alert is an origin feat, so `general` is another value.
    const other = merge(file(ALERT, { category: 'general' }));
    expect(messages(other.problems)).toEqual([
      'Conflicts: .category is in the import, with another value.',
    ]);
    const tags = merge(file('srd-2024:item/longsword', { tags: ['ranged'] }));
    expect(messages(tags.problems)).toEqual([
      'Conflicts: .tags is in the import, with another value.',
    ]);
    // The entity stays as imported, without the flag: the build fails.
    expect(entityOf(other.entities, ALERT)).toEqual(importedEntity('2024', ALERT));
  });

  it('never copies a key that reaches a prototype', () => {
    const patch = JSON.parse('{"effects":[],"meta":{"__proto__":{"manual":true}}}');
    const result = merge(file(ALERT, patch));
    expect(messages(result.problems)).toEqual(['The key "__proto__" is never copied.']);
    expect(({} as { manual?: boolean }).manual).toBeUndefined();
  });

  it('refuses a merged entity the schema refuses, naming the field', () => {
    const result = merge(
      file(ALERT, { effects: [{ id: 'bad', target: 'x', op: 'advantage', value: 2 }] }),
    );
    expect(result.problems).toHaveLength(1);
    expect(result.problems[0]?.message).toMatch(/^The merged entity is refused: effects\./);
  });
});

describe('CONT-16 reading the mechanics folder', () => {
  const root = mkdtempSync(join(tmpdir(), 'cont-16-'));
  afterAll(() => rmSync(root, { recursive: true, force: true }));
  const put = (path: string, text: string) => {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), text);
  };

  it('names each entity by its place: <pack>/<type>/<slug>.json, in a fixed order', () => {
    put('packa/feat/zeal.json', '{"effects":[]}');
    put('packa/feat/alert.json', '{}');
    put('packa/featureNote/x.json', '{}');
    put('packa/README.md', 'words');
    const result = readMechanics('packa', root);
    expect(result.problems).toEqual([]);
    expect(result.files.map(({ id }) => id)).toEqual([
      'packa:feat/alert',
      'packa:feat/zeal',
      'packa:featureNote/x',
    ]);
    expect(result.files[0]).toEqual({
      path: 'packa/feat/alert.json',
      id: 'packa:feat/alert',
      value: {},
    });
  });

  it('has nothing for a pack with no folder', () => {
    expect(readMechanics('nothing', root)).toEqual({ files: [], problems: [] });
  });

  it('refuses a file in the wrong place, a name that is no slug, and text that is no JSON', () => {
    put('packb/feat/Bad_Name.json', '{}');
    put('packb/feat/notes.txt', 'x');
    put('packb/feat/broken.json', '{"effects":');
    put('packb/Not-A-Type/x.json', '{}');
    const { files, problems } = readMechanics('packb', root);
    expect(files).toEqual([]);
    expect(problems.map(({ path, message }) => [path, message.split(':')[0]])).toEqual([
      ['packb/Not-A-Type', 'Not the name of an entity type.'],
      ['packb/feat/Bad_Name.json', 'Not a slug of an id.'],
      ['packb/feat/broken.json', 'Not valid JSON'],
      ['packb/feat/notes.txt', 'Not a .json file.'],
    ]);
  });
});

describe('CONT-16 the build of one ruleset', () => {
  const root = mkdtempSync(join(tmpdir(), 'cont-16-build-'));
  afterAll(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'srd-2024', 'feat'), { recursive: true });
  writeFileSync(
    join(root, 'srd-2024', 'feat', 'alert.json'),
    JSON.stringify({ effects: [effect] }),
  );
  mkdirSync(join(root, 'srd-2014', 'feat'), { recursive: true });
  writeFileSync(join(root, 'srd-2014', 'feat', 'no-such-feat.json'), '{}');

  it.each(RULESETS)('has no mechanics in an empty folder: all of %s is manual', (ruleset) => {
    expect(MECHANICS_DIR.endsWith('packages/content/mechanics')).toBe(true);
    const result = buildEntities(ruleset, { mechanicsDir: join(root, 'none') });
    const expected = runImport({
      ruleset,
      importers,
      read: (rs, name) => readSourceFile(rs, name),
    });
    expect(result.problems).toEqual([]);
    expect(result.mechanized).toEqual([]);
    expect(result.entities.map(({ id }) => id)).toEqual(expected.entities.map(({ id }) => id));
    expect(result.entities.every((entity) => entity.meta?.manual === true)).toBe(true);
  });

  it('merges a file of the ruleset, and only of that ruleset', () => {
    const result = buildEntities('2024', { mechanicsDir: root });
    expect(result.problems).toEqual([]);
    expect(result.mechanized).toEqual([ALERT]);
    expect(entityOf(result.entities, ALERT).effects).toEqual([effect]);
    expect(
      result.entities.filter((entity) => entity.meta?.manual !== true).map(({ id }) => id),
    ).toEqual([ALERT]);
  });

  it('fails the build, naming the file, when the import lacks the id', () => {
    const result = buildEntities('2014', { mechanicsDir: root });
    expect(result.problems).toEqual([
      {
        step: 'merge',
        id: 'srd-2014:feat/no-such-feat',
        path: 'srd-2014/feat/no-such-feat.json',
        message: 'The import has no entity with this id.',
      },
    ]);
  });
});
