import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSearchIndex, search } from '@grimoire/engine';
import type { EntityId } from '@grimoire/schema';
import { describe, expect, it } from 'vitest';
import { NAMES_DIR } from '../src/build/names.ts';
import { loadGlossaryFile } from '../src/glossary/file.ts';
import { checkTerms, rulesetOfPack } from '../src/glossary/index.ts';
import { loadRussianNames, withRussianNames } from '../src/ru-names.ts';

// RU-22: every entity of the small types of both SRDs has a Russian name, spelled as the glossary and
// the interface spell it, and the search finds it (SPEC §9).
const PACKS = ['srd-2014', 'srd-2024'] as const;
// Counts measured from the built packs, see the ticket's §11.
const SHARED = {
  ability: 6,
  skill: 18,
  condition: 15,
  damageType: 13,
  spellSchool: 8,
  toolKind: 37,
  size: 6,
  creatureType: 14,
  itemRarity: 7,
};
const COUNTS: Record<(typeof PACKS)[number], Record<string, number>> = {
  'srd-2014': { ...SHARED, language: 18, weaponProperty: 11, areaShape: 5 },
  'srd-2024': {
    ...SHARED,
    language: 19,
    weaponProperty: 10,
    weaponMastery: 8,
    areaShape: 6,
    featCategory: 4,
  },
};

interface Entity {
  id: EntityId;
  type: string;
  name: { en?: string; ru?: string };
  abbr?: { en?: string; ru?: string };
}
const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const CONTENT = join(NAMES_DIR, '..', '..');
const built = (pack: string) =>
  readJson<{ entities: Entity[] }>(join(CONTENT, 'built', `${pack}.json`)).entities;
const locale = <T>(name: string) =>
  readJson<T>(join(CONTENT, '..', '..', 'apps', 'web', 'src', 'locales', 'ru', `${name}.json`));

const glossary = loadGlossaryFile();
const slugOf = (id: string) => id.slice(id.indexOf('/') + 1);
const joinedOf = async (pack: (typeof PACKS)[number]) =>
  withRussianNames(
    built(pack).filter((entity) => entity.type in COUNTS[pack]),
    await loadRussianNames(pack),
  );
/** Russian name by entity slug, for one type. */
const bySlug = (entities: readonly Entity[], type: string) =>
  Object.fromEntries(
    entities.filter((e) => e.type === type).map((e) => [slugOf(e.id), e.name.ru as string]),
  );

for (const pack of PACKS) {
  describe(`RU-22 ${pack} small type names`, () => {
    it('names every one in Cyrillic, and no two of a type share a name', async () => {
      const joined = await joinedOf(pack);
      for (const [type, count] of Object.entries(COUNTS[pack])) {
        const list = joined.filter((entity) => entity.type === type);
        expect(list, type).toHaveLength(count);
        for (const entity of list) {
          expect(entity.name.ru, entity.id).toMatch(/\p{Script=Cyrillic}/u);
          expect(entity.name.ru, entity.id).toBe(entity.name.ru?.trim());
        }
        expect(new Set(list.map((entity) => entity.name.ru)).size, type).toBe(count);
      }
    });

    it('agrees with the glossary, the ability abbreviations included', async () => {
      const joined = await joinedOf(pack);
      const problems = joined.flatMap((entity) =>
        [
          [entity.name.en, entity.name.ru],
          [entity.abbr?.en, entity.abbr?.ru],
        ].flatMap(([en, ru]) =>
          en === undefined
            ? []
            : checkTerms(en, ru ?? '', glossary, rulesetOfPack(pack)).map(
                (problem) => `${entity.id}: ${problem.message}`,
              ),
        ),
      );
      expect(problems).toEqual([]);
      expect(joined.filter((e) => e.type === 'ability' && e.abbr?.ru === undefined)).toEqual([]);
    });

    it('spells creature types, sizes, rarities and feat categories as the interface does', async () => {
      const joined = await joinedOf(pack);
      const monsters =
        locale<Record<'creatureType' | 'size', Record<string, string>>>('libMonsters');
      expect(bySlug(joined, 'creatureType')).toEqual(monsters.creatureType);
      expect(bySlug(joined, 'size')).toEqual(monsters.size);
      const items = locale<{ rarity: Record<string, string> }>('libMagicItems');
      expect(bySlug(joined, 'itemRarity')).toEqual(items.rarity);
      if (pack === 'srd-2024') {
        const category = locale<{ category: Record<string, string> }>('libFeats').category;
        const names = bySlug(joined, 'featCategory');
        expect(names).toEqual({
          origin: category.origin,
          general: category.general,
          'fighting-style': category.fightingStyle,
          'epic-boon': category.epicBoon,
        });
      }
    });

    it('names a tool kind as the item of the same id is named', async () => {
      const names = await loadRussianNames(pack);
      const tools = Object.entries(bySlug(await joinedOf(pack), 'toolKind'));
      const differ = tools.filter(([slug, ru]) => {
        const item = names[`${pack}:item/${slug}` as EntityId];
        return item !== undefined && item !== ru;
      });
      expect(differ).toEqual([]);
    });

    it('is found by a Russian name, a one-letter slip, е for ё and the English name', async () => {
      const index = buildSearchIndex(await joinedOf(pack));
      const cases: [string, string][] = [
        ['внимательность', 'skill/perception'],
        ['внимателность', 'skill/perception'],
        ['ошеломленный', 'condition/stunned'],
        ['нежить', 'creatureType/undead'],
        ['Некромантия', 'spellSchool/necromancy'],
        ['Perception', 'skill/perception'],
      ];
      for (const [query, tail] of cases) {
        const ids = search(index, query).map((hit) => hit.id);
        expect(ids, `"${query}" in ${pack}`).toContain(`${pack}:${tail}`);
      }
    });
  });
}

describe('RU-22 one entity of both SRDs has one name', () => {
  it('names an entity with the same id in both packs the same way', async () => {
    const [old, next] = await Promise.all(PACKS.map(joinedOf));
    const oldNames = new Map(old?.map((e) => [e.id.replace('srd-2014:', ''), e.name.ru]));
    const differ = (next ?? []).flatMap((e) => {
      const before = oldNames.get(e.id.replace('srd-2024:', ''));
      return before !== undefined && before !== e.name.ru ? [[e.id, before, e.name.ru]] : [];
    });
    expect(differ).toEqual([]);
  });
});
