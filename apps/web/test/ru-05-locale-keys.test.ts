// RU-05: the Russian interface files and how the app loads them.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import i18n from '../src/i18n';
import { setLanguage } from '../src/i18n/language';

const LOCALES = join(import.meta.dirname, '../src/locales');
const PLURAL = /_(zero|one|two|few|many|other)$/;
const RUSSIAN_FORMS = ['one', 'few', 'many', 'other'];

type Json = { [key: string]: Json | string };

function read(locale: string): Record<string, Json> {
  const out: Record<string, Json> = {};
  for (const file of readdirSync(join(LOCALES, locale)).filter((f) => f.endsWith('.json'))) {
    out[file.slice(0, -5)] = JSON.parse(readFileSync(join(LOCALES, locale, file), 'utf8')) as Json;
  }
  return out;
}

function leaves(tree: Json, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out.set(path, value);
    else for (const [p, v] of leaves(value, path)) out.set(p, v);
  }
  return out;
}

const placeholders = (text: string) => [...new Set(text.match(/\{\{[^}]+\}\}/g) ?? [])].sort();

/** The family of a key: `a.b_one` and `a.b_other` are the family `a.b`; a plain key is its own. */
function family(key: string): { base: string; form?: string } {
  const m = PLURAL.exec(key);
  return m ? { base: key.slice(0, m.index), form: m[1] } : { base: key };
}

/** Every problem of one Russian file against its English one. Pure, so the test can try it on made-up trees. */
export function compareNamespace(ns: string, en: Json, ru: Json): string[] {
  const problems: string[] = [];
  const enLeaves = leaves(en);
  const enFamilies = new Map<string, Map<string, string>>();
  for (const [key, text] of enLeaves) {
    const { base, form } = family(key);
    const forms = enFamilies.get(base) ?? new Map<string, string>();
    forms.set(form ?? '', text);
    enFamilies.set(base, forms);
  }
  for (const [key, text] of leaves(ru)) {
    const { base, form } = family(key);
    const forms = enFamilies.get(base);
    if (!forms) {
      problems.push(`${ns}.${key}: no English key`);
      continue;
    }
    if (form !== undefined) {
      // RU-08: `_zero` is i18next's own form for 0 in every language; it is allowed where the
      // English family has it.
      if (!RUSSIAN_FORMS.includes(form) && !(form === 'zero' && forms.has('zero'))) {
        problems.push(`${ns}.${key}: not a Russian plural form`);
      }
      if (!forms.has('other') && !forms.has('one')) {
        problems.push(`${ns}.${key}: English has no plural family`);
      }
    } else if (!forms.has('')) {
      problems.push(`${ns}.${key}: English has only plural forms`);
    }
    // A Russian form is compared with the English `_other` (the form that holds every placeholder).
    // RU-08: `_zero` is compared with the English `_zero`.
    const own = form === undefined ? '' : form === 'zero' ? 'zero' : 'other';
    const source = forms.get(own) ?? forms.get('one') ?? '';
    const want = placeholders(source);
    const got = placeholders(text);
    if (want.join() !== got.join()) {
      problems.push(
        `${ns}.${key}: placeholders ${JSON.stringify(got)}, English ${JSON.stringify(want)}`,
      );
    }
  }
  return problems;
}

/** English keys with no Russian one (a family counts once). Reported, not failed, until RU-70. */
export function missingInRussian(en: Json, ru: Json): string[] {
  const have = new Set([...leaves(ru).keys()].map((k) => family(k).base));
  return [...new Set([...leaves(en).keys()].map((k) => family(k).base))].filter(
    (b) => !have.has(b),
  );
}

describe('RU-05 the Russian files', () => {
  const en = read('en');
  const ru = read('ru');

  it('has one Russian file for each English one', () => {
    expect(Object.keys(ru).sort()).toEqual(Object.keys(en).sort());
    expect(Object.keys(ru)).toHaveLength(55);
  });

  it('holds only keys the English files hold, with the same placeholders', () => {
    const problems = Object.keys(ru).flatMap((ns) =>
      compareNamespace(ns, en[ns] ?? {}, ru[ns] ?? {}),
    );
    expect(problems).toEqual([]);
  });

  it('reports the English keys with no Russian one, and does not fail on them (until RU-70)', () => {
    const missing = Object.keys(en).flatMap((ns) => missingInRussian(en[ns] ?? {}, ru[ns] ?? {}));
    console.info(`RU-05: ${missing.length} English keys have no Russian one yet`);
    expect(missing.length).toBeGreaterThanOrEqual(0);
  });

  it('compares plural keys as families', () => {
    const enTree = {
      n: { cat_one: '{{count}} cat', cat_other: '{{count}} cats' },
      plain: 'a {{x}}',
    };
    const good = {
      n: {
        cat_one: '{{count}} к',
        cat_few: '{{count}} к',
        cat_many: '{{count}} к',
        cat_other: '{{count}} к',
      },
    };
    expect(compareNamespace('t', enTree, good)).toEqual([]);
    expect(compareNamespace('t', enTree, { plain: 'б {{x}}' })).toEqual([]);
    expect(compareNamespace('t', enTree, { extra: 'x' })).toEqual(['t.extra: no English key']);
    expect(compareNamespace('t', enTree, { plain: 'б {{y}}' })).toEqual([
      't.plain: placeholders ["{{y}}"], English ["{{x}}"]',
    ]);
    expect(compareNamespace('t', enTree, { n: { cat_few: 'без числа' } })).toEqual([
      't.n.cat_few: placeholders [], English ["{{count}}"]',
    ]);
    expect(compareNamespace('t', enTree, { plain_one: 'x {{x}}' })).toContain(
      't.plain_one: English has no plural family',
    );
  });

  it('takes a Russian _zero only where the English has one', () => {
    const enTree = { c_zero: 'none', c_one: '{{count}} c', c_other: '{{count}} cs' };
    expect(compareNamespace('t', enTree, { c_zero: 'нет' })).toEqual([]);
    expect(compareNamespace('t', { d_other: '{{count}} d' }, { d_zero: 'нет' })).toContain(
      't.d_zero: not a Russian plural form',
    );
  });

  it('lists the missing direction from made-up trees', () => {
    expect(missingInRussian({ a: 'x', b_one: 'y', b_other: 'z' }, { b_few: 'w' })).toEqual(['a']);
  });
});

describe('RU-05 loading Russian', () => {
  afterEach(async () => {
    await setLanguage('en');
  });

  it('starts in English with no Russian files loaded, and ru is supported', () => {
    expect(i18n.language).toBe('en');
    expect(i18n.options.supportedLngs).toEqual(['en', 'ru', 'cimode']);
    expect(i18n.hasResourceBundle('ru', 'common')).toBe(false);
  });

  it('switches to ru, falls back to English for a key with no Russian text, and switches back', async () => {
    await setLanguage('ru');
    expect(i18n.language).toBe('ru');
    expect(i18n.hasResourceBundle('ru', 'common')).toBe(true);
    expect(i18n.t('back')).toBe('Назад');
    // A key only the English has, made up for the test.
    i18n.addResource('en', 'common', 'onlyEnglish', 'Only English');
    expect(i18n.t('onlyEnglish' as 'back')).toBe('Only English');
    await setLanguage('en');
    expect(i18n.language).toBe('en');
    expect(i18n.t('back')).toBe('Back');
  });
});
