// RU-15: a name or a title shows in the chosen language, with the other as the fallback.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import i18n from '../src/i18n';
import { setLanguage } from '../src/i18n/language';
import { nameOf } from '../src/library/list';
import { nameIn } from '../src/sheet/names';

const SRC = join(import.meta.dirname, '../src');

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return entry === 'create' ? [] : sources(path);
    return /\.(ts|tsx)$/.test(entry) ? [path] : [];
  });
}

afterEach(async () => {
  await setLanguage('en');
});

describe('nameIn', () => {
  const both = { en: 'Fireball', ru: 'Огненный шар' };

  it('reads the interface language', async () => {
    expect(nameIn(both)).toBe('Fireball');
    await setLanguage('ru');
    expect(i18n.language).toBe('ru');
    expect(nameIn(both)).toBe('Огненный шар');
  });

  it('takes the language a caller passes', () => {
    expect(nameIn(both, 'ru')).toBe('Огненный шар');
    expect(nameIn(both, 'en')).toBe('Fireball');
  });

  it('falls back to the other language, then to an empty string', async () => {
    await setLanguage('ru');
    expect(nameIn({ en: 'Fireball' })).toBe('Fireball');
    expect(nameIn({ ru: 'Огненный шар' }, 'en')).toBe('Огненный шар');
    expect(nameIn({})).toBe('');
  });

  it('is what the library list shows', async () => {
    const entity = { name: both } as Parameters<typeof nameOf>[0];
    expect(nameOf(entity)).toBe('Fireball');
    await setLanguage('ru');
    expect(nameOf(entity)).toBe('Огненный шар');
  });
});

describe('no screen outside the wizard reads a name or a title in English only', () => {
  it('has no `.name.en`, `.title.en` or `name.en ?? name.ru` in apps/web/src', () => {
    const found: string[] = [];
    for (const file of sources(SRC)) {
      if (file.endsWith('sheet/names.ts')) continue; // the helper itself
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          if (/\b(name|title)\.en\b/.test(line)) found.push(`${file}:${index + 1}`);
        });
    }
    // Stored data (a pact weapon's label) is not a shown name.
    expect(found.map((each) => each.replace(`${SRC}/`, ''))).toEqual([
      'sheet/sections/Attacks.tsx:116',
    ]);
  });
});
