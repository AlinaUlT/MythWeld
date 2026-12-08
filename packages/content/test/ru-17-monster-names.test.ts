import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSearchIndex, search } from '@grimoire/engine';
import type { EntityId } from '@grimoire/schema';
import { describe, expect, it } from 'vitest';
import { NAMES_DIR } from '../src/build/names.ts';
import { loadRussianNames, withRussianNames } from '../src/ru-names.ts';

// RU-17: every monster of both SRDs has a Russian name, and the search finds it (SPEC §9).
const PACKS = ['srd-2014', 'srd-2024'] as const;
// Counts measured from the built packs (`type === 'monster'`), see the ticket's §11.
const MONSTERS = { 'srd-2014': 334, 'srd-2024': 341 } as const;

interface Entity {
  id: EntityId;
  type: string;
  name: { en?: string; ru?: string };
}
const built = (pack: string) =>
  (
    JSON.parse(readFileSync(join(NAMES_DIR, '..', '..', 'built', `${pack}.json`), 'utf8')) as {
      entities: Entity[];
    }
  ).entities;

for (const pack of PACKS) {
  describe(`RU-17 ${pack} monster names`, () => {
    const monsters = built(pack).filter((entity) => entity.type === 'monster');

    it('names every monster, once, in Cyrillic', async () => {
      expect(monsters).toHaveLength(MONSTERS[pack]);
      const names = await loadRussianNames(pack);
      const joined = withRussianNames(monsters, names);
      const missing = joined.filter((m) => m.name.ru === undefined).map((m) => m.id);
      expect(missing).toEqual([]);
      for (const monster of joined) {
        expect(monster.name.ru, monster.id).toMatch(/\p{Script=Cyrillic}/u);
        expect(monster.name.ru, monster.id).toBe((monster.name.ru as string).trim());
      }
      const russian = joined.map((m) => m.name.ru);
      expect(new Set(russian).size, 'two monsters with one Russian name').toBe(russian.length);
    });

    it('is found by a Russian name, a one-letter slip and the English name', async () => {
      const names = await loadRussianNames(pack);
      const index = buildSearchIndex(withRussianNames(monsters, names));
      const cases: [string, string][] = [
        ['гоблин', pack === 'srd-2014' ? 'goblin' : 'goblin-warrior'],
        ['Тролль', 'troll'],
        ['тролл', 'troll'],
        ['Аболет', 'aboleth'],
        ['gobl', pack === 'srd-2014' ? 'goblin' : 'goblin-warrior'],
      ];
      for (const [query, slug] of cases) {
        const ids = search(index, query).map((hit) => hit.id);
        expect(ids, `"${query}" in ${pack}`).toContain(`${pack}:monster/${slug}`);
      }
    });

    it('finds a name with ё by е', async () => {
      const names = await loadRussianNames(pack);
      const index = buildSearchIndex(withRussianNames(monsters, names));
      const ids = search(index, 'зеленая карга').map((hit) => hit.id);
      expect(ids).toContain(`${pack}:monster/green-hag`);
    });
  });
}
