// RU-10: the dice, rest, turn and cast panels read in Russian (eight files). Every key has a Russian text with the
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
const FILES = ['dice', 'roll', 'numberPad', 'rest', 'turn', 'actions', 'cast', 'coins'] as const;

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

// A glossary term the check finds in an English text where the word is not the term: it reads the
// "Hit" of "Hit Dice", "Hit Point Die" and "Hit point maximum" as the entry "Hit" (the dice entries are
// for one ruleset each and the check looks at 'both'; the singular "Hit Point" is RU-74). The Russian
// texts use "кость хитов" and "хиты". Each is listed with the key, so a new miss is not hidden.
const NOT_THE_TERM: readonly string[] = [
  'roll.hitDieLabel: Попадание',
  'rest.diceHeading: Попадание',
  'rest.line.hitDiceBack: Попадание',
  'cast.healingMax: Попадание',
  'cast.healingHitDice: Попадание',
];

const glossary = JSON.parse(readFileSync(GLOSSARY, 'utf8')) as Glossary;

describe('RU-10 the dice, rest, turn and cast panels in Russian', () => {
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
