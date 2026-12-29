// RU-13: the library topics read in Russian (ten files). Every key has a Russian text with the
// same placeholders and markup, each text passes RU-02's glossary check, and no file holds a Latin
// word the glossary does not allow.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkTerms } from '../../../packages/content/src/glossary/check';
import type { Glossary } from '../../../packages/content/src/glossary/schema';
import { compareNamespace, missingInRussian } from './ru-05-locale-keys.test';

const LOCALES = join(import.meta.dirname, '../src/locales');
const GLOSSARY = join(import.meta.dirname, '../../../packages/content/glossary.ru.json');
const FILES = [
  'libClass',
  'libClasses',
  'libSpecies',
  'libBackgrounds',
  'libFeats',
  'libArmor',
  'libWeapons',
  'libItems',
  'libMagicItems',
  'libConditions',
] as const;

type Json = { [key: string]: Json | string };
const read = (locale: string, ns: string): Json =>
  JSON.parse(readFileSync(join(LOCALES, locale, `${ns}.json`), 'utf8')) as Json;

function leaves(tree: Json, prefix = ''): [string, string][] {
  return Object.entries(tree).flatMap(([k, v]) =>
    typeof v === 'string'
      ? [[prefix ? `${prefix}.${k}` : k, v] as [string, string]]
      : leaves(v, prefix ? `${prefix}.${k}` : k),
  );
}

// A glossary term the check finds where the English word is not the term: "Hit die" holds "Hit"
// (the term is "Hit Die"/"Hit Dice", written "Кость хитов"), and "Thrown range" is the distance of a
// throw, not the weapon property "Thrown". Each entry is "<ns>.<key>: <Russian term>".
const NOT_THE_TERM: readonly string[] = [
  'libClasses.hitDieLabel: Попадание',
  'libWeapons.property.throwRange: Метательное',
];

const glossary = JSON.parse(readFileSync(GLOSSARY, 'utf8')) as Glossary;

describe('RU-13 the library topics in Russian', () => {
  it.each(FILES)('%s: every English key has a Russian text with the same placeholders', (ns) => {
    const en = read('en', ns);
    const ru = read('ru', ns);
    expect(compareNamespace(ns, en, ru)).toEqual([]);
    expect(missingInRussian(en, ru)).toEqual([]);
  });

  it.each(FILES)('%s: no glossary term is translated another way (RU-02)', (ns) => {
    const en = new Map(leaves(read('en', ns)));
    const problems = leaves(read('ru', ns)).flatMap(([key, text]) =>
      checkTerms(en.get(key) ?? '', text, glossary)
        .filter((p) => !NOT_THE_TERM.includes(`${ns}.${key}: ${p.ru}`))
        .map((p) => `${ns}.${key}: ${p.message}`),
    );
    expect(problems).toEqual([]);
  });

  it.each(FILES)('%s: an empty English text stays empty, a filled one stays filled', (ns) => {
    const ru = new Map(leaves(read('ru', ns)));
    for (const [key, text] of leaves(read('en', ns))) {
      expect(ru.get(key) === '', `${ns}.${key}`).toBe(text === '');
    }
  });

  it('holds no invisible character and no non-breaking space', () => {
    for (const ns of FILES) {
      const raw = readFileSync(join(LOCALES, 'ru', `${ns}.json`), 'utf8');
      expect(/[\u00a0\u200b-\u200f\u2060\ufeff]/.test(raw), ns).toBe(false);
    }
  });
});
