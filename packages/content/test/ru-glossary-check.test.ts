import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { glossaryTextCheck } from '../src/glossary/file.ts';
import {
  checkTerms,
  type Glossary,
  glossaryConflicts,
  readGlossary,
  rulesetOfPack,
  termsInEnglish,
} from '../src/glossary/index.ts';
import { runOverlays } from '../src/overlay/files.ts';

// RU-02: the glossary check. Fixture glossary below is made up; the spellings in the last blocks
// come from `glossary.ru.json` (SPEC Appendix B).
const entry = (
  id: string,
  en: string,
  ru: string,
  forms: string[] = [],
  ruleset: 'both' | '2014' | '2024' = 'both',
) => ({ id, en, ru, forms, ruleset, note: '', check: 'confirmed' as const });

const fixture: Glossary = {
  schemaVersion: 1,
  language: 'ru',
  entries: [
    entry('perception', 'Perception', 'Внимательность', ['Внимательности']),
    entry('passive-perception', 'Passive Perception', 'Пассивная внимательность'),
    entry('hit-points', 'Hit Points', 'Хиты', ['Хитов']),
    entry('nature', 'Nature', 'Природа', ['Природы']),
    entry('hit-dice', 'Hit Dice', 'Кость хитов', [], '2014'),
    entry('hit-point-dice', 'Hit Point Dice', 'Кость хитов', [], '2024'),
  ],
};

describe('RU-02 checkTerms', () => {
  it('reports nothing when each term is in the Russian text, in the base form or a listed form', () => {
    expect(checkTerms('Roll Perception.', 'Бросьте Внимательность.', fixture)).toEqual([]);
    expect(checkTerms('Add to Perception.', 'Добавьте к Внимательности.', fixture)).toEqual([]);
    expect(checkTerms('Hit Points.', 'хиты.', fixture)).toEqual([]);
  });

  it('reports a term whose Russian spelling is missing, with the entry id', () => {
    const problems = checkTerms('Your Hit Points drop.', 'Ваши очки здоровья падают.', fixture);
    expect(problems.map((p) => [p.entryId, p.en, p.ru])).toEqual([
      ['hit-points', 'Hit Points', 'Хиты'],
    ]);
    expect(problems[0]?.message).toMatch(/Hit Points/);
  });

  it('reports a term translated another way', () => {
    const problems = checkTerms('Roll Perception.', 'Бросьте Восприятие.', fixture);
    expect(problems.map((p) => p.entryId)).toEqual(['perception']);
  });

  it('finds a multi-word term in any letter case, a one-word term only as written', () => {
    expect(
      checkTerms('you lose hit points', 'вы теряете что-то', fixture).map((p) => p.entryId),
    ).toEqual(['hit-points']);
    expect(checkTerms('the nature of the thing', 'суть вещи', fixture)).toEqual([]);
    expect(checkTerms('a Nature check', 'проверка', fixture).map((p) => p.entryId)).toEqual([
      'nature',
    ]);
  });

  it('takes a longer term out of a shorter one inside it', () => {
    const found = termsInEnglish('Your Passive Perception is 12.', fixture.entries).map(
      (e) => e.id,
    );
    expect(found).toEqual(['passive-perception']);
    expect(checkTerms('Passive Perception 12', 'Пассивная внимательность 12', fixture)).toEqual([]);
  });

  it('matches an English plural and a whole Russian word only', () => {
    expect(termsInEnglish('Two Hit Points', fixture.entries)).toHaveLength(1);
    expect(termsInEnglish('Perceptions', fixture.entries)).toHaveLength(1);
    expect(termsInEnglish('Imperception', fixture.entries)).toHaveLength(0);
    // "Хитовый" holds "Хит" + letters: not the whole word "Хитов".
    expect(checkTerms('Hit Points', 'хитовый', fixture)).toHaveLength(1);
  });

  it('looks only for the entries of the text ruleset', () => {
    const text = 'Spend a Hit Die. Hit Dice and Hit Point Dice.';
    expect(checkTerms(text, 'x', fixture, '2014').map((p) => p.entryId)).toEqual(['hit-dice']);
    expect(checkTerms(text, 'x', fixture, '2024').map((p) => p.entryId)).toEqual([
      'hit-point-dice',
    ]);
    expect(checkTerms(text, 'x', fixture, 'both')).toEqual([]);
  });

  it('never changes the texts or the glossary', () => {
    const before = JSON.stringify(fixture);
    checkTerms('Hit Points', 'x', fixture);
    expect(JSON.stringify(fixture)).toBe(before);
  });
});

describe('RU-02 glossaryConflicts', () => {
  it('reports one Russian spelling used for two English terms of one ruleset', () => {
    const two: Glossary = {
      ...fixture,
      entries: [entry('a', 'Rest', 'Отдых'), entry('b', 'Break', 'Отдых', [], '2024')],
    };
    const [conflict] = glossaryConflicts(two);
    expect(conflict?.entryIds).toEqual(['a', 'b']);
    expect(conflict?.spelling).toBe('отдых');
  });

  it('does not report the same Russian term for two rulesets, nor the same English term', () => {
    expect(glossaryConflicts(fixture)).toEqual([]);
  });

  it('reports a form shared by two terms', () => {
    const two: Glossary = {
      ...fixture,
      entries: [entry('a', 'One', 'Раз', ['Общая']), entry('b', 'Two', 'Два', ['общая'])],
    };
    expect(glossaryConflicts(two)).toHaveLength(1);
  });
});

describe('RU-02 the real glossary', () => {
  const raw = JSON.parse(readFileSync(new URL('../glossary.ru.json', import.meta.url), 'utf8'));
  const { glossary } = readGlossary(raw);

  it('has no Russian spelling used for two English terms', () => {
    expect(glossary).toBeDefined();
    expect(glossaryConflicts(glossary as Glossary)).toEqual([]);
  });

  it('checks a text with the terms of SPEC Appendix B', () => {
    const g = glossary as Glossary;
    expect(
      checkTerms(
        'You have Advantage on a Saving Throw.',
        'У вас Преимущество на Спасбросок.',
        g,
        '2014',
      ),
    ).toEqual([]);
    expect(
      checkTerms('You have Advantage on a Saving Throw.', 'Вы бросаете дважды.', g, '2014').map(
        (p) => p.en,
      ),
    ).toEqual(['Saving Throw', 'Advantage']);
  });

  it('knows the ruleset of a pack', () => {
    expect(rulesetOfPack('srd-2014')).toBe('2014');
    expect(rulesetOfPack('srd-2024')).toBe('2024');
    expect(rulesetOfPack('home-pack')).toBe('both');
  });

  it('makes the text check the overlay build runs', () => {
    const check = glossaryTextCheck('srd-2014', glossary as Glossary);
    expect(check('id', 'text', 'Преимущество.', 'Advantage.')).toEqual([]);
    expect(check('id', 'text', 'Бонус.', 'Advantage.')).toHaveLength(1);
  });
});

describe('RU-02 the committed overlays', () => {
  it('pass the glossary check: runOverlays reports no term problem', () => {
    const run = runOverlays();
    const problems = run.files.flatMap((f) =>
      f.problems.map((p) => `${f.pack}/${f.group} ${p.id ?? ''}: ${p.message}`),
    );
    expect(problems).toEqual([]);
  });
});

describe('RU-02 the overlay build runs the check', () => {
  const root = mkdtempSync(join(tmpdir(), 'ru-02-'));
  const dirs = {
    sources: join(root, 'src'),
    built: join(root, 'built'),
    packs: join(root, 'packs'),
  };
  mkdirSync(join(dirs.sources, 'srd-2014'), { recursive: true });
  mkdirSync(dirs.packs, { recursive: true });
  const id = 'srd-2014:rule/made-up';
  writeFileSync(
    join(dirs.packs, 'srd-2014.json'),
    JSON.stringify({ entities: [{ id, type: 'rule', text: { en: 'You have Advantage.' } }] }),
  );

  it('refuses a text that lacks the glossary term, and passes one that has it', () => {
    const file = join(dirs.sources, 'srd-2014', 'rules.json');
    writeFileSync(file, JSON.stringify({ [id]: { text: 'У вас бросок.' } }));
    const bad = runOverlays(dirs).files[0]?.problems ?? [];
    expect(bad.map((p) => p.id)).toEqual([id]);
    expect(bad[0]?.message).toMatch(/Advantage/);
    writeFileSync(file, JSON.stringify({ [id]: { text: 'У вас Преимущество.' } }));
    expect(runOverlays(dirs).files[0]?.problems).toEqual([]);
  });
});
