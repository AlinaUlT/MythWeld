import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readGlossary } from '../src/glossary/index.ts';

// RU-01: the glossary file is valid, and holds the terms of SPEC Appendix B (Приложение Б) as written there.
const raw = readFileSync(new URL('../glossary.ru.json', import.meta.url), 'utf8');
const read = readGlossary(JSON.parse(raw));
const entries = read.glossary?.entries ?? [];
const ru = (en: string, ruleset?: string) =>
  entries.find((e) => e.en === en && (ruleset === undefined || e.ruleset === ruleset))?.ru;

describe('RU-01 the glossary file', () => {
  it('reads with no problem', () => {
    expect(read.problems).toEqual([]);
    expect(read.glossary).toBeDefined();
  });

  it('holds no invisible character', () => {
    // SPEC Appendix B rows use ordinary spaces; the file must too.
    expect(
      [...raw].some((ch) =>
        [0xa0, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x2060, 0x202f, 0xfeff].includes(
          ch.codePointAt(0) ?? 0,
        ),
      ),
    ).toBe(false);
  });

  it('holds the Appendix B terms as written there', () => {
    const expected: Record<string, string> = {
      Strength: 'Сила',
      Dexterity: 'Ловкость',
      Constitution: 'Телосложение',
      Intelligence: 'Интеллект',
      Wisdom: 'Мудрость',
      Charisma: 'Харизма',
      'Hit Points': 'Хиты',
      'Armor Class': 'Класс доспеха',
      'Proficiency Bonus': 'Бонус мастерства',
      'Saving Throw': 'Спасбросок',
      Proficiency: 'Владение',
      Expertise: 'Компетентность',
      Advantage: 'Преимущество',
      Disadvantage: 'Помеха',
      Initiative: 'Инициатива',
      'Passive Perception': 'Пассивная внимательность',
      'Short Rest': 'Короткий отдых',
      'Long Rest': 'Продолжительный отдых',
      Cantrip: 'Заговор',
      'Spell Slot': 'Ячейка заклинаний',
      Concentration: 'Концентрация',
      Feat: 'Черта',
      Background: 'Предыстория',
      Exhaustion: 'Истощение',
    };
    for (const [en, value] of Object.entries(expected)) expect(ru(en), en).toBe(value);
    expect(ru('Hit Point Dice', '2024')).toBe('Кость хитов');
    expect(ru('Hit Dice', '2014')).toBe('Кость хитов');
    expect(ru('Heroic Inspiration', '2024')).toBe('Героическое вдохновение');
    expect(ru('Species', '2024')).toBe('Вид');
    expect(ru('Race', '2014')).toBe('Раса');
  });

  it('holds the 18 skills of Appendix B, and the six ability abbreviations', () => {
    const skills = [
      'Акробатика',
      'Анализ',
      'Атлетика',
      'Внимательность',
      'Выживание',
      'Выступление',
      'Запугивание',
      'История',
      'Ловкость рук',
      'Магия',
      'Медицина',
      'Обман',
      'Природа',
      'Проницательность',
      'Религия',
      'Скрытность',
      'Убеждение',
      'Уход за животными',
    ];
    const held = entries
      .filter((e) => e.id.startsWith('skill-'))
      .map((e) => e.ru)
      .sort();
    expect(held).toEqual([...skills].sort());
    const abbr = entries.filter((e) => e.id.endsWith('-abbr') && e.en !== 'AC').map((e) => e.ru);
    expect(abbr).toEqual(['СИЛ', 'ЛОВ', 'ТЕЛ', 'ИНТ', 'МДР', 'ХАР']);
  });

  it('records an answer for every [ПРОВЕРИТЬ] term', () => {
    const marked = entries.filter((e) => e.note.includes('[ПРОВЕРИТЬ]'));
    expect(marked.length).toBe(6 + 1 + 1 + 1 + 18);
    for (const entry of marked) {
      expect(entry.check, entry.id).toBe('open');
      expect(entry.note, entry.id).toContain('Recorded answer:');
    }
  });
});

describe('RU-01 the reader refuses a bad file', () => {
  const base = { schemaVersion: 1, language: 'ru' };
  const entry = {
    id: 'a',
    en: 'A',
    ru: 'А',
    forms: [],
    ruleset: 'both',
    note: '',
    check: 'confirmed',
  };
  const messages = (value: unknown) => readGlossary(value).problems.map((p) => p.message);

  it('refuses a wrong shape', () => {
    const r = readGlossary({ ...base, entries: [{ ...entry, extra: 1 }] });
    expect(r.glossary).toBeUndefined();
    expect(r.problems.length).toBeGreaterThan(0);
    expect(readGlossary({ ...base, schemaVersion: 2, entries: [] }).glossary).toBeUndefined();
  });

  it('refuses a repeated id, a repeated English term, a repeated form and a form equal to the base', () => {
    expect(messages({ ...base, entries: [entry, { ...entry, en: 'B' }] })).toContain(
      'the id is used twice',
    );
    expect(messages({ ...base, entries: [entry, { ...entry, id: 'b' }] }).join()).toContain(
      'written twice',
    );
    expect(messages({ ...base, entries: [{ ...entry, forms: ['Б', 'Б'] }] }).join()).toContain(
      'listed twice',
    );
    expect(messages({ ...base, entries: [{ ...entry, forms: ['А'] }] }).join()).toContain(
      'repeats the base form',
    );
  });

  it('allows the same English term for the two single rulesets', () => {
    const entries = [
      { ...entry, ruleset: '2014' },
      { ...entry, id: 'b', ruleset: '2024' },
    ];
    expect(messages({ ...base, entries })).toEqual([]);
  });

  it('refuses invisible characters, extra spaces and non-Cyrillic Russian', () => {
    expect(
      messages({ ...base, entries: [{ ...entry, ru: `А${String.fromCodePoint(0xa0)}Б` }] }).join(),
    ).toContain('invisible');
    expect(messages({ ...base, entries: [{ ...entry, ru: 'А  Б' }] }).join()).toContain(
      'extra spaces',
    );
    expect(messages({ ...base, entries: [{ ...entry, ru: 'abc' }] }).join()).toContain(
      'no Cyrillic',
    );
  });
});
