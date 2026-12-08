import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildNames,
  buildNamesOf,
  NAMES_DIR,
  parseBuiltNames,
  readBuiltNames,
  readNames,
} from '../src/build/names.ts';
import { RULESETS } from '../src/import/frame.ts';
import { withRussianNames } from '../src/ru-names.ts';

// RU-14: the Russian names are checked against the pack and joined to the entities by id.
const entities = [
  { id: 'p:spell/fireball', type: 'spell' },
  { id: 'p:spell/shield', type: 'spell' },
  { id: 'p:ability/str', type: 'ability', abbr: { en: 'STR' } },
  { id: 'p:skill/arcana', type: 'skill' },
];

const file = (type: string, value: unknown) => ({ path: `p/${type}.json`, pack: 'p', type, value });

describe('RU-14 the build checks the names against the pack', () => {
  it('makes a sorted built file and counts names given and entities per type', () => {
    const made = buildNames('p', entities, [
      file('spell', { 'p:spell/shield': 'Щит', 'p:spell/fireball': 'Огненный шар' }),
      file('ability', { 'p:ability/str': { name: 'Сила', abbr: 'СИЛ' } }),
    ]);
    expect(made.problems).toEqual([]);
    expect(made.built.get('p/spell.json')).toBe(
      '{\n"p:spell/fireball":"Огненный шар",\n"p:spell/shield":"Щит"\n}\n',
    );
    expect(made.counts.get('spell')).toEqual({ named: 2, entities: 2 });
    expect(made.counts.get('ability')).toEqual({ named: 1, entities: 1 });
    expect(made.counts.get('skill')).toEqual({ named: 0, entities: 1 });
  });

  it('refuses an id the pack lacks, an id of another type, an empty name and a stray abbr', () => {
    const made = buildNames('p', entities, [
      file('spell', {
        'p:spell/missing': 'Нет',
        'p:skill/arcana': 'Магия',
        'p:spell/shield': '  ',
      }),
      file('skill', { 'p:skill/arcana': { name: 'Магия', abbr: 'МАГ' } }),
    ]);
    expect(made.problems.map((problem) => problem.message)).toEqual([
      'The entity is of type `skill`, not `spell`.',
      'The pack has no entity with this id.',
      'An entry is a name, or an object with `name` and `abbr`.',
      'The entity has no abbreviation to translate.',
    ]);
    expect(made.built.size).toBe(0);
  });
});

describe('RU-14 the names reader', () => {
  it('reads <pack>/<type>.json, leaves README.md alone, and reports a bad file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ru14-'));
    mkdirSync(join(dir, 'p'));
    writeFileSync(join(dir, 'p', 'spell.json'), '{"p:spell/shield":"Щит"}');
    writeFileSync(join(dir, 'p', 'README.md'), 'x');
    writeFileSync(join(dir, 'p', 'monster.json'), '{oops');
    writeFileSync(join(dir, 'p', 'Bad_Type.json'), '{}');
    const read = readNames('p', dir);
    expect(read.files.map((each) => each.path)).toEqual(['p/spell.json']);
    expect(read.problems.map((problem) => problem.path)).toEqual([
      'p/Bad_Type.json',
      'p/monster.json',
    ]);
    expect(readNames('absent', dir)).toEqual({ files: [], problems: [] });
  });
});

describe('RU-14 the join gives name.ru by id', () => {
  const names = {
    'p:spell/fireball': 'Огненный шар',
    'p:ability/str': { name: 'Сила', abbr: 'СИЛ' },
  };
  const base = [
    { id: 'p:spell/fireball', name: { en: 'Fireball' } },
    { id: 'p:spell/shield', name: { en: 'Shield' } },
    { id: 'p:ability/str', name: { en: 'Strength' }, abbr: { en: 'STR' } },
  ];
  it('sets name.ru and abbr.ru, keeps name.en, leaves an unnamed entity as it is', () => {
    const joined = withRussianNames(base, names);
    expect(joined[0]?.name).toEqual({ en: 'Fireball', ru: 'Огненный шар' });
    expect(joined[1]).toBe(base[1]);
    expect(joined[2]?.name).toEqual({ en: 'Strength', ru: 'Сила' });
    expect(joined[2]?.abbr).toEqual({ en: 'STR', ru: 'СИЛ' });
    expect(base[0]?.name).toEqual({ en: 'Fireball' });
  });
  it('reads the text the build wrote', () => {
    const made = buildNames('p', entities, [file('spell', { 'p:spell/shield': 'Щит' })]);
    expect(parseBuiltNames(made.built.get('p/spell.json') ?? '')).toEqual({
      'p:spell/shield': 'Щит',
    });
  });
});

describe('RU-14 the committed names', () => {
  for (const ruleset of RULESETS) {
    it(`the ${ruleset} names have no problem and the built files are fresh`, () => {
      const made = buildNamesOf(ruleset);
      expect([...made.read, ...made.problems]).toEqual([]);
      const pack = ruleset === '2014' ? 'srd-2014' : 'srd-2024';
      const onDisk = [...readBuiltNames()].filter(([path]) => path.startsWith(`${pack}/`));
      expect(Object.fromEntries(onDisk), 'run `pnpm build-packs`').toEqual(
        Object.fromEntries(made.built),
      );
      for (const [type, { named, entities: count }] of made.counts) {
        expect(named, `${pack} ${type}: names given`).toBeLessThanOrEqual(count);
      }
    });
  }
  it('the names folder is where the build reads', () => {
    expect(NAMES_DIR.endsWith('packages/content/names/ru')).toBe(true);
  });
});

describe('RU-14 the lazy loader', () => {
  it('returns no names for a pack that has no built names file yet', async () => {
    const { loadRussianNames } = await import('../src/ru-names.ts');
    expect(await loadRussianNames('srd-2014')).toEqual({});
  });
});
