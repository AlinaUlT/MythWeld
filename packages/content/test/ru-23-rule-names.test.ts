import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSearchIndex, search } from '@grimoire/engine';
import type { EntityId } from '@grimoire/schema';
import { describe, expect, it } from 'vitest';
import { NAMES_DIR } from '../src/build/names.ts';
import { loadRussianNames, withRussianNames } from '../src/ru-names.ts';

// RU-23: every rule and rule topic of both SRDs has a Russian name, and the search finds it (SPEC §9).
const PACKS = ['srd-2014', 'srd-2024'] as const;
// Counts measured from the built packs, see the ticket's §11.
const COUNTS = {
  'srd-2014': { rule: 146, ruleTopic: 17 },
  'srd-2024': { rule: 275, ruleTopic: 16 },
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

for (const pack of PACKS) {
  for (const type of ['rule', 'ruleTopic'] as const) {
    describe(`RU-23 ${pack} ${type} names`, () => {
      const entities = built(pack).filter((entity) => entity.type === type);

      it('names every one in Cyrillic, and one English name has one Russian name', async () => {
        expect(entities).toHaveLength(COUNTS[pack][type]);
        const joined = withRussianNames(entities, await loadRussianNames(pack));
        expect(joined.filter((e) => e.name.ru === undefined).map((e) => e.id)).toEqual([]);
        const byRussian = new Map<string, Set<string>>();
        const byEnglish = new Map<string, Set<string>>();
        for (const entity of joined) {
          const ru = entity.name.ru as string;
          const en = entity.name.en as string;
          expect(ru, entity.id).toMatch(/\p{Script=Cyrillic}/u);
          expect(ru, entity.id).toBe(ru.trim());
          byRussian.set(ru, (byRussian.get(ru) ?? new Set()).add(en));
          byEnglish.set(en, (byEnglish.get(en) ?? new Set()).add(ru));
        }
        const sharedRussian = [...byRussian].filter(([, set]) => set.size > 1).map(([ru]) => ru);
        expect(sharedRussian, 'two English names with one Russian name').toEqual([]);
        const splitEnglish = [...byEnglish].filter(([, set]) => set.size > 1).map(([en]) => en);
        expect(splitEnglish, 'one English name with two Russian names').toEqual([]);
      });
    });
  }

  describe(`RU-23 ${pack} search`, () => {
    it('finds a rule by its Russian name, a slip and the English name', async () => {
      const names = await loadRussianNames(pack);
      const index = buildSearchIndex(
        withRussianNames(
          built(pack).filter((e) => e.type === 'rule' || e.type === 'ruleTopic'),
          names,
        ),
      );
      const ad = pack === 'srd-2014' ? 'advantage-and-disadvantage' : 'advantage-disadvantage';
      const bonus = pack === 'srd-2014' ? 'ruleTopic/bonus-action' : 'rule/bonus-actions';
      const cases: [string, string][] = [
        ['труднопроходимая местность', 'rule/difficult-terrain'],
        ['преимущество и помеха', `rule/${ad}`],
        ['продолжительный отдых', 'rule/long-rest'],
        ['укрытие', 'rule/cover'],
        ['Бонусное действие', bonus],
        ['difficult terr', 'rule/difficult-terrain'],
      ];
      for (const [query, tail] of cases) {
        const ids = search(index, query).map((hit) => hit.id);
        expect(ids, `"${query}" in ${pack}`).toContain(`${pack}:${tail}`);
      }
    });
  });
}
