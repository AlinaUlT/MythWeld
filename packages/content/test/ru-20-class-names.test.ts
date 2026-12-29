import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSearchIndex, search } from '@grimoire/engine';
import type { EntityId } from '@grimoire/schema';
import { describe, expect, it } from 'vitest';
import { NAMES_DIR } from '../src/build/names.ts';
import { loadGlossaryFile } from '../src/glossary/file.ts';
import { checkTerms, rulesetOfPack } from '../src/glossary/index.ts';
import { loadRussianNames, withRussianNames } from '../src/ru-names.ts';

// RU-20: every class, subclass, species, lineage, background and feat of both SRDs has a Russian
// name, and the search finds it (SPEC §9).
const PACKS = ['srd-2014', 'srd-2024'] as const;
const TYPES = ['class', 'subclass', 'species', 'lineage', 'background', 'feat'] as const;
// Counts measured from the built packs, see the ticket's §11.
const COUNTS = {
  'srd-2014': { class: 12, subclass: 12, species: 9, lineage: 4, background: 1, feat: 1 },
  'srd-2024': { class: 12, subclass: 12, species: 9, lineage: 24, background: 4, feat: 17 },
} as const;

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

const own = (pack: string) =>
  built(pack).filter((entity) => (TYPES as readonly string[]).includes(entity.type));

const named = async (pack: string) => withRussianNames(built(pack), await loadRussianNames(pack));

const glossary = loadGlossaryFile();

for (const pack of PACKS) {
  describe(`RU-20 ${pack} class, species, background and feat names`, () => {
    it('names every one of them in Cyrillic', async () => {
      for (const type of TYPES) {
        const items = own(pack).filter((entity) => entity.type === type);
        expect(items, type).toHaveLength(COUNTS[pack][type]);
      }
      const joined = withRussianNames(own(pack), await loadRussianNames(pack));
      expect(joined.filter((item) => item.name.ru === undefined).map((item) => item.id)).toEqual(
        [],
      );
      for (const item of joined) {
        expect(item.name.ru, item.id).toMatch(/\p{Script=Cyrillic}/u);
        expect(item.name.ru, item.id).toBe((item.name.ru as string).trim());
      }
    });

    it('gives two entities of one type two names', async () => {
      const joined = withRussianNames(own(pack), await loadRussianNames(pack));
      const keys = joined.map((item) => `${item.type}: ${item.name.ru}`);
      expect(new Set(keys).size).toBe(keys.length);
    });

    it('agrees with the glossary', async () => {
      const joined = withRussianNames(own(pack), await loadRussianNames(pack));
      const problems = joined.flatMap((item) =>
        checkTerms(
          item.name.en as string,
          item.name.ru as string,
          glossary,
          rulesetOfPack(pack),
        ).map((problem) => `${item.id}: ${problem.message}`),
      );
      expect(problems).toEqual([]);
    });

    it('spells an English name the features, spells and rules use the same way', async () => {
      const all = await named(pack);
      const others = new Map(
        all
          .filter((entity) => ['feature', 'spell', 'rule', 'ruleTopic'].includes(entity.type))
          .map((entity) => [entity.name.en, entity.name.ru]),
      );
      const split = all
        .filter((entity) => (TYPES as readonly string[]).includes(entity.type))
        .filter((entity) => others.has(entity.name.en))
        .filter((entity) => others.get(entity.name.en) !== entity.name.ru)
        .map((entity) => `${entity.id}: ${entity.name.ru} / ${others.get(entity.name.en)}`);
      expect(split).toEqual([]);
    });

    it('is found by a Russian name, a slip and the English name', async () => {
      const index = buildSearchIndex(await named(pack));
      const found = (query: string) => search(index, query).map((hit) => hit.id);
      const cases: [string, string][] = [
        ['волшебник', `${pack}:class/wizard`],
        ['следопт', `${pack}:class/ranger`],
        ['тифлинг', `${pack}:species/tiefling`],
        ['послушник', `${pack}:background/acolyte`],
        ['борец', `${pack}:feat/grappler`],
        ['wizar', `${pack}:class/wizard`],
      ];
      for (const [query, id] of cases) expect(found(query), `"${query}" in ${pack}`).toContain(id);
    });
  });
}

describe('RU-20 an entity both SRDs share is named the same', () => {
  it('gives one name to one slug and English name in both packs', async () => {
    const read = async (pack: string) => {
      const map = new Map<string, string | undefined>();
      for (const item of withRussianNames(own(pack), await loadRussianNames(pack)))
        map.set(`${item.id.slice(item.id.indexOf(':') + 1)} ${item.name.en}`, item.name.ru);
      return map;
    };
    const old = await read('srd-2014');
    const next = await read('srd-2024');
    const split = [...old].filter(([key, ru]) => next.has(key) && next.get(key) !== ru);
    expect(split).toEqual([]);
  });
});
