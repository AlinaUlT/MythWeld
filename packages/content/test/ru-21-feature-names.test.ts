import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSearchIndex, search } from '@grimoire/engine';
import type { EntityId } from '@grimoire/schema';
import { describe, expect, it } from 'vitest';
import { NAMES_DIR } from '../src/build/names.ts';
import { loadGlossaryFile } from '../src/glossary/file.ts';
import { checkTerms, rulesetOfPack } from '../src/glossary/index.ts';
import { loadRussianNames, withRussianNames } from '../src/ru-names.ts';

// RU-21: every feature of both SRDs has a Russian name, and the search finds it (SPEC §9).
const PACKS = ['srd-2014', 'srd-2024'] as const;
// Counts measured from the built packs (`type === 'feature'`), see the ticket's §11.
const FEATURES = { 'srd-2014': 446, 'srd-2024': 352 } as const;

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

const glossary = loadGlossaryFile();
// "Turn" in "Turn the Unholy" is the verb (to turn undead away), not the glossary's "Turn" (a combat turn, "Ход").
const NOT_A_TERM = new Set(['Channel Divinity: Turn the Unholy']);

for (const pack of PACKS) {
  describe(`RU-21 ${pack} feature names`, () => {
    const features = built(pack).filter((entity) => entity.type === 'feature');

    it('names every feature in Cyrillic', async () => {
      expect(features).toHaveLength(FEATURES[pack]);
      const names = await loadRussianNames(pack);
      const joined = withRussianNames(features, names);
      const missing = joined.filter((item) => item.name.ru === undefined).map((item) => item.id);
      expect(missing).toEqual([]);
      for (const item of joined) {
        expect(item.name.ru, item.id).toMatch(/\p{Script=Cyrillic}/u);
        expect(item.name.ru, item.id).toBe((item.name.ru as string).trim());
      }
    });

    it('gives one Russian name to one English name, and never one to two', async () => {
      const names = await loadRussianNames(pack);
      const joined = withRussianNames(features, names);
      const byEnglish = new Map<string, Set<string>>();
      const byRussian = new Map<string, Set<string>>();
      for (const item of joined) {
        const en = item.name.en as string;
        const ru = item.name.ru as string;
        byEnglish.set(en, (byEnglish.get(en) ?? new Set()).add(ru));
        byRussian.set(ru, (byRussian.get(ru) ?? new Set()).add(en));
      }
      const splitEnglish = [...byEnglish].filter(([, set]) => set.size > 1).map(([en]) => en);
      expect(splitEnglish).toEqual([]);
      // Two spellings of one English name (an apostrophe, a capital) may share a Russian name.
      const squash = (text: string) => text.toLowerCase().replaceAll('’', "'");
      const shared = [...byRussian]
        .filter(([, set]) => new Set([...set].map(squash)).size > 1)
        .map(([ru, set]) => [ru, [...set]]);
      expect(shared).toEqual([]);
    });

    it('agrees with the glossary', async () => {
      const names = await loadRussianNames(pack);
      const joined = withRussianNames(features, names);
      const problems = joined
        .filter((item) => !NOT_A_TERM.has(item.name.en as string))
        .flatMap((item) =>
          checkTerms(
            item.name.en as string,
            item.name.ru as string,
            glossary,
            rulesetOfPack(pack),
          ).map((problem) => `${item.id}: ${problem.message}`),
        );
      expect(problems).toEqual([]);
    });

    it('is found by a Russian name, a slip and the English name', async () => {
      const names = await loadRussianNames(pack);
      const index = buildSearchIndex(withRussianNames(features, names));
      const found = (query: string) => search(index, query).map((hit) => hit.id);
      const cases: [string, string][] = [
        ['второе дыхание', 'second-wind'],
        ['Скрытая атака', 'sneak-attack'],
        ['ярость', 'rage'],
        ['дикий облик', 'wild-shape'],
        ['sneak atta', 'sneak-attack'],
      ];
      for (const [query, slug] of cases) {
        const ids = found(query);
        expect(
          ids.some((id) => id.includes(slug)),
          `"${query}" in ${pack}`,
        ).toBe(true);
      }
    });
  });
}

describe('RU-21 a feature both SRDs share is named the same', () => {
  it('gives one name to one slug in both packs', async () => {
    const slug = (id: string) => id.slice(id.indexOf('/') + 1);
    const read = async (pack: string) => {
      const names = await loadRussianNames(pack);
      const map = new Map<string, string>();
      for (const item of withRussianNames(
        built(pack).filter((entity) => entity.type === 'feature'),
        names,
      ))
        map.set(slug(item.id), `${item.name.en} | ${item.name.ru}`);
      return map;
    };
    const old = await read('srd-2014');
    const next = await read('srd-2024');
    const split: string[] = [];
    for (const [key, value] of old) {
      const other = next.get(key);
      if (other !== undefined && value.split(' | ')[0] === other.split(' | ')[0]) {
        if (value !== other) split.push(`${key}: ${value} / ${other}`);
      }
    }
    expect(split).toEqual([]);
  });
});
