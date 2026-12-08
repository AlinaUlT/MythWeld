// RU-06: a shown number takes its Russian plural, unit label or decimal comma.
// Expected texts come from the Russian plural rule (CLDR: one 1, 21; few 2 to 4, 22; many 0, 5 to 20,
// 25; other for a fraction) and from the units' own definitions (SPEC §7.5), not from a run.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import i18n from '../src/i18n';
import { setLanguage } from '../src/i18n/language';
import { shownNumber, shownValues } from '../src/i18n/numbers';
import { typedNumber } from '../src/shared/OverrideEditor';
import { formatNumber } from '../src/sheet/SheetNumber';

const NBSP = String.fromCharCode(0xa0);
const LOCALES = join(import.meta.dirname, '../src/locales');

describe('RU-06 numbers, plurals and units', () => {
  beforeAll(async () => {
    await setLanguage('ru');
  });
  afterAll(async () => {
    await setLanguage('en');
  });

  it('writes a decimal comma and a space between thousands in Russian, and keeps English as it was', () => {
    expect(shownNumber(1.5, 'ru')).toBe('1,5');
    expect(shownNumber(10000, 'ru')).toBe(`10${NBSP}000`);
    expect(shownNumber(25, 'ru')).toBe('25');
    expect(shownNumber(1.5, 'en')).toBe('1.5');
    expect(shownNumber(10000, 'en')).toBe('10000');
    expect(shownNumber(0.0625, 'en')).toBe('0.0625');
  });

  it('turns the numbers of a library text into text, and leaves count a number', () => {
    expect(shownValues({ weight: 2.5, count: 2, unit: 'gp' }, 'ru')).toEqual({
      weight: '2,5',
      count: 2,
      unit: 'gp',
    });
    expect(shownValues(undefined, 'ru')).toBeUndefined();
  });

  it('picks the Russian plural form of 0, 1, 2, 5, 11, 21, 22, 25 and 1.5', () => {
    i18n.addResourceBundle(
      'ru',
      'ru06test',
      {
        item_one: 'one {{count, number}}',
        item_few: 'few {{count, number}}',
        item_many: 'many {{count, number}}',
        item_other: 'other {{count, number}}',
      },
      true,
      true,
    );
    const forms = [0, 1, 2, 5, 11, 21, 22, 25, 1.5].map((count) =>
      (i18n.t as (key: string, options: object) => string)('item', { ns: 'ru06test', count }),
    );
    expect(forms).toEqual([
      'many 0',
      'one 1',
      'few 2',
      'many 5',
      'many 11',
      'one 21',
      'few 22',
      'many 25',
      'other 1,5',
    ]);
  });

  it('shows a distance and a weight with the Russian unit and a decimal comma', () => {
    const t = i18n.getFixedT('ru', 'sheet');
    // 30 ft is 9 m and 45 ft is 13.5 m at the table's rate (units.ts); 10 lb is 4.5 kg.
    expect(formatNumber(30, 'distance', t, 'ft')).toBe(`30 фт`);
    expect(formatNumber(45, 'distance', t, 'm')).toBe(`13,5 м`);
    expect(formatNumber(30, 'distance', t, 'sq')).toBe(`6 кл.`);
    expect(formatNumber(10, 'weight', t, 'ft', 'lb')).toBe(`10 фнт`);
    expect(formatNumber(10, 'weight', t, 'ft', 'kg')).toBe(`4,5 кг`);
  });

  it('reads a number typed with a comma or a point', () => {
    expect(typedNumber('1,5')).toBe(1.5);
    expect(typedNumber('1.5')).toBe(1.5);
    expect(typedNumber('1,')).toBeUndefined();
    expect(typedNumber('1,5,2')).toBeUndefined();
  });

  it('gives every Russian plural family all four forms', () => {
    const PLURAL = /^(.*)_(one|few|many|other)$/;
    const problems: string[] = [];
    const walk = (ns: string, tree: Record<string, unknown>, prefix: string) => {
      const forms = new Map<string, Set<string>>();
      for (const [key, value] of Object.entries(tree)) {
        const m = PLURAL.exec(key);
        if (typeof value === 'object' && value !== null) {
          walk(ns, value as Record<string, unknown>, `${prefix}${key}.`);
        } else if (m?.[1] !== undefined && m[2] !== undefined) {
          forms.set(m[1], (forms.get(m[1]) ?? new Set()).add(m[2]));
        }
      }
      for (const [base, have] of forms) {
        for (const form of ['one', 'few', 'many', 'other']) {
          if (!have.has(form)) problems.push(`${ns}.${prefix}${base}: no _${form}`);
        }
      }
    };
    for (const file of readdirSync(join(LOCALES, 'ru')).filter((f) => f.endsWith('.json'))) {
      const tree = JSON.parse(readFileSync(join(LOCALES, 'ru', file), 'utf8')) as Record<
        string,
        unknown
      >;
      walk(file.slice(0, -5), tree, '');
    }
    expect(problems).toEqual([]);
  });
});
