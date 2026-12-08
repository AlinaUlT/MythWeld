import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSearchIndex, search } from '@grimoire/engine';
import type { EntityId } from '@grimoire/schema';
import { describe, expect, it } from 'vitest';
import { NAMES_DIR } from '../src/build/names.ts';
import { loadRussianNames, withRussianNames } from '../src/ru-names.ts';

// RU-16: every spell of both SRDs has a Russian name, and the search finds it (SPEC §9).
const PACKS = ['srd-2014', 'srd-2024'] as const;
// Counts measured from the built packs (`type === 'spell'`), see the ticket's §11.
const SPELLS = { 'srd-2014': 319, 'srd-2024': 339 } as const;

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
  describe(`RU-16 ${pack} spell names`, () => {
    const spells = built(pack).filter((entity) => entity.type === 'spell');

    it('names every spell, once, in Cyrillic', async () => {
      expect(spells).toHaveLength(SPELLS[pack]);
      const names = await loadRussianNames(pack);
      const joined = withRussianNames(spells, names);
      const missing = joined
        .filter((spell) => spell.name.ru === undefined)
        .map((spell) => spell.id);
      expect(missing).toEqual([]);
      for (const spell of joined) {
        expect(spell.name.ru, spell.id).toMatch(/\p{Script=Cyrillic}/u);
        expect(spell.name.ru, spell.id).toBe((spell.name.ru as string).trim());
      }
      const russian = joined.map((spell) => spell.name.ru);
      expect(new Set(russian).size, 'two spells with one Russian name').toBe(russian.length);
    });

    it('is found by "огнен", "Огненный", a one-letter slip and "fireb"', async () => {
      const names = await loadRussianNames(pack);
      const index = buildSearchIndex(withRussianNames(spells, names));
      for (const query of ['огнен', 'Огненный', 'огненый', 'fireb']) {
        const ids = search(index, query).map((hit) => hit.id);
        expect(ids, `"${query}" in ${pack}`).toContain(`${pack}:spell/fireball`);
      }
    });

    it('finds a name with ё by е', async () => {
      const names = await loadRussianNames(pack);
      const index = buildSearchIndex(withRussianNames(spells, names));
      const ids = search(index, 'оживление мертвых').map((hit) => hit.id);
      expect(ids).toContain(`${pack}:spell/animate-dead`);
    });
  });
}
