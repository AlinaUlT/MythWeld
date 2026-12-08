import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  entriesForRuleset,
  glossaryConflicts,
  readGlossary,
  termsInEnglish,
} from '../src/glossary/index.ts';

// RU-03: the glossary holds the rules terms the SRD texts use most. The English terms are measured
// in the built packs below; the Russian spellings are drafts from the glossary (open, for the owner).
const read = (url: string): unknown =>
  JSON.parse(readFileSync(new URL(url, import.meta.url), 'utf8'));
const { glossary, problems } = readGlossary(read('../glossary.ru.json'));
const entries = glossary?.entries ?? [];
const added = entries.filter((e) => e.note.includes('Not yet checked against the reference'));

interface Built {
  entities: { text?: { en?: string }; summary?: { en?: string } }[];
}
const englishTexts = (pack: string): string[] =>
  (read(`../built/${pack}.json`) as Built).entities.flatMap((e) =>
    [e.text?.en, e.summary?.en].filter((t): t is string => typeof t === 'string'),
  );

describe('RU-03 the glossary holds the most-used rules terms', () => {
  it('still reads with no problem and no two English terms share a Russian spelling', () => {
    expect(problems).toEqual([]);
    expect(glossary).toBeDefined();
    if (glossary) expect(glossaryConflicts(glossary)).toEqual([]);
  });

  it('holds the 144 added terms, each open, none marked for the reference check', () => {
    expect(added).toHaveLength(144);
    for (const e of added) {
      expect(e.check, e.id).toBe('open');
      expect(e.note, e.id).not.toContain('[ПРОВЕРИТЬ]');
    }
  });

  it('every added English term is used in the built texts of its ruleset', () => {
    if (!glossary) throw new Error('the glossary did not read');
    const used = new Set<string>();
    for (const [pack, ruleset] of [
      ['srd-2014', '2014'],
      ['srd-2024', '2024'],
    ] as const) {
      const scope = entriesForRuleset(glossary, ruleset);
      for (const text of englishTexts(pack)) {
        for (const term of termsInEnglish(text, scope)) used.add(term.id);
      }
    }
    expect(added.filter((e) => !used.has(e.id)).map((e) => e.id)).toEqual([]);
  });

  it('holds the anchor terms as written', () => {
    const ru = (en: string) => entries.find((e) => e.en === en)?.ru;
    expect(ru('Bonus Action')).toBe('Бонусное действие');
    expect(ru('Reaction')).toBe('Реакция');
    expect(ru('Attack Roll')).toBe('Бросок атаки');
    expect(ru('Ability Check')).toBe('Проверка характеристики');
    expect(ru('Difficult Terrain')).toBe('Труднопроходимая местность');
    expect(ru('Temporary Hit Points')).toBe('Временные хиты');
    expect(ru('Wondrous Item')).toBe('Чудесный предмет');
    expect(ru('Frightened')).toBe('Испуганный');
    expect(ru('Darkvision')).toBe('Тёмное зрение');
    expect(ru('GM')).toBe('Мастер');
  });
});
