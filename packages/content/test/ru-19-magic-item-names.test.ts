import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSearchIndex, search } from '@grimoire/engine';
import type { EntityId } from '@grimoire/schema';
import { describe, expect, it } from 'vitest';
import { NAMES_DIR, readNames } from '../src/build/names.ts';
import { loadRussianNames, withRussianNames } from '../src/ru-names.ts';

// RU-19: every magic item of both SRDs has a Russian name, and the search finds it (SPEC §9).
const PACKS = ['srd-2014', 'srd-2024'] as const;
// Counts measured from the built packs (`type === 'item'` with `magic` set), see the ticket's §11.
const MAGIC = { 'srd-2014': 362, 'srd-2024': 308 } as const;

interface Entity {
  id: EntityId;
  type: string;
  magic?: unknown;
  name: { en?: string; ru?: string };
}
const built = (pack: string) =>
  (
    JSON.parse(readFileSync(join(NAMES_DIR, '..', '..', 'built', `${pack}.json`), 'utf8')) as {
      entities: Entity[];
    }
  ).entities;

describe('RU-19 a names file may name one part of a type', () => {
  it('reads `item.magic.json` as the type `item`', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ru19-'));
    mkdirSync(join(dir, 'p'));
    writeFileSync(join(dir, 'p', 'item.magic.json'), '{}');
    writeFileSync(join(dir, 'p', 'item.json'), '{}');
    const read = readNames('p', dir);
    expect(read.problems).toEqual([]);
    expect(read.files.map((file) => [file.path, file.type])).toEqual([
      ['p/item.json', 'item'],
      ['p/item.magic.json', 'item'],
    ]);
  });
});

for (const pack of PACKS) {
  describe(`RU-19 ${pack} magic item names`, () => {
    const magic = built(pack).filter((entity) => entity.type === 'item' && entity.magic);

    it('names every magic item, once, in Cyrillic', async () => {
      expect(magic).toHaveLength(MAGIC[pack]);
      const names = await loadRussianNames(pack);
      const joined = withRussianNames(magic, names);
      const missing = joined.filter((item) => item.name.ru === undefined).map((item) => item.id);
      expect(missing).toEqual([]);
      for (const item of joined) {
        expect(item.name.ru, item.id).toMatch(/\p{Script=Cyrillic}/u);
        expect(item.name.ru, item.id).toBe((item.name.ru as string).trim());
      }
      const russian = joined.map((item) => item.name.ru);
      expect(new Set(russian).size, 'two magic items with one Russian name').toBe(russian.length);
    });

    it('is found by a Russian name, a one-letter slip and the English name', async () => {
      const names = await loadRussianNames(pack);
      const index = buildSearchIndex(withRussianNames(magic, names));
      const cases: [string, string][] = [
        ['бездонный мешок', 'bag-of-holding'],
        ['Кольцо защиты', 'ring-of-protection'],
        ['плащ защиты', 'cloak-of-protection'],
        ['огненных шаров', 'wand-of-fireballs'],
        ['bag of hold', 'bag-of-holding'],
      ];
      for (const [query, slug] of cases) {
        const ids = search(index, query).map((hit) => hit.id);
        expect(ids, `"${query}" in ${pack}`).toContain(`${pack}:item/${slug}`);
      }
    });

    it('finds a name with ё by е', async () => {
      const names = await loadRussianNames(pack);
      const index = buildSearchIndex(withRussianNames(magic, names));
      const ids = search(index, 'ковер-самолет').map((hit) => hit.id);
      expect(ids).toContain(`${pack}:item/carpet-of-flying`);
    });
  });
}
