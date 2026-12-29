import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSearchIndex, search } from '@grimoire/engine';
import type { EntityId } from '@grimoire/schema';
import { describe, expect, it } from 'vitest';
import { NAMES_DIR } from '../src/build/names.ts';
import { loadGlossaryFile } from '../src/glossary/file.ts';
import { checkTerms, rulesetOfPack } from '../src/glossary/index.ts';
import { loadRussianNames, withRussianNames } from '../src/ru-names.ts';

// RU-18: every item that is not magic, of both SRDs, has a Russian name, and the search finds it
// (SPEC §9). Magic items are named by RU-19 in `item.magic.json`.
const PACKS = ['srd-2014', 'srd-2024'] as const;
// Counts measured from the built packs (`type === 'item'` with `magic` not set).
const MUNDANE = { 'srd-2014': 237, 'srd-2024': 196 } as const;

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

const glossary = loadGlossaryFile();

for (const pack of PACKS) {
  describe(`RU-18 ${pack} mundane item names`, () => {
    const items = built(pack).filter((entity) => entity.type === 'item');
    const mundane = items.filter((entity) => !entity.magic);
    const slug = (id: string) => `${pack}:item/${id}`;

    it('names every mundane item in Cyrillic', async () => {
      expect(mundane).toHaveLength(MUNDANE[pack]);
      const joined = withRussianNames(mundane, await loadRussianNames(pack));
      const missing = joined.filter((item) => item.name.ru === undefined).map((item) => item.id);
      expect(missing).toEqual([]);
      for (const item of joined) {
        expect(item.name.ru, item.id).toMatch(/\p{Script=Cyrillic}/u);
        expect(item.name.ru, item.id).toBe((item.name.ru as string).trim());
      }
    });

    it('gives no mundane item the Russian name of another item, magic ones included', async () => {
      const joined = withRussianNames(items, await loadRussianNames(pack));
      const byRussian = new Map<string, Entity[]>();
      for (const item of joined) {
        const ru = item.name.ru as string;
        byRussian.set(ru, [...(byRussian.get(ru) ?? []), item]);
      }
      const shared = [...byRussian]
        .filter(([, list]) => list.length > 1 && list.some((item) => !item.magic))
        .map(([ru, list]) => [ru, list.map((item) => item.id)]);
      expect(shared).toEqual([]);
    });

    it('agrees with the glossary', async () => {
      const joined = withRussianNames(mundane, await loadRussianNames(pack));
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

    it('is found by a Russian name, a one-letter slip, е for ё and the English name', async () => {
      const index = buildSearchIndex(withRussianNames(mundane, await loadRussianNames(pack)));
      const cases: [string, string][] = [
        ['длинный меч', 'longsword'],
        ['длиный меч', 'longsword'],
        ['кольчуга', 'chain-mail'],
        ['стеганый доспех', 'padded-armor'],
        ['воровские инструменты', 'thieves-tools'],
        ['Факел', 'torch'],
        ['longsw', 'longsword'],
      ];
      for (const [query, id] of cases) {
        const ids = search(index, query).map((hit) => hit.id);
        expect(ids, `"${query}" in ${pack}`).toContain(slug(id));
      }
    });
  });
}

describe('RU-18 one item of both SRDs has one name', () => {
  it('names an item with the same id in both packs the same way', async () => {
    const [old, next] = await Promise.all(PACKS.map((pack) => loadRussianNames(pack)));
    const oldNames = new Map(
      built('srd-2014')
        .filter((entity) => entity.type === 'item' && !entity.magic)
        .map((entity) => [entity.id.replace('srd-2014:', ''), old?.[entity.id]]),
    );
    const differ = built('srd-2024')
      .filter((entity) => entity.type === 'item' && !entity.magic)
      .flatMap((entity) => {
        const before = oldNames.get(entity.id.replace('srd-2024:', ''));
        return before !== undefined && before !== next?.[entity.id]
          ? [[entity.id, before, next?.[entity.id]]]
          : [];
      });
    expect(differ).toEqual([]);
  });
});
