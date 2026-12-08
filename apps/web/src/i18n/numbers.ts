// RU-06: how a number is written in the interface language. A decimal point is a comma in Russian
// and a thousand is set off by a space; English keeps the plain form it always had. The style is
// one table row per language, so a new language adds a row and no `if`.
// Stored units stay feet and pounds (SPEC §7.5): only the shown text changes.
import type { Settings } from '../settings/settings';

type Language = Settings['language'];

interface NumberStyle {
  locale: string;
  grouping: boolean;
}

/** Digits after the point that are kept: enough for any stored number, never a silent rounding. */
const MOST_DIGITS = 20;

const STYLE: Record<Language, NumberStyle> = {
  en: { locale: 'en', grouping: false },
  ru: { locale: 'ru', grouping: true },
};

const formats = new Map<Language, Intl.NumberFormat>();

function formatFor(language: Language): Intl.NumberFormat {
  let format = formats.get(language);
  if (format === undefined) {
    const { locale, grouping } = STYLE[language];
    format = new Intl.NumberFormat(locale, {
      useGrouping: grouping,
      maximumFractionDigits: MOST_DIGITS,
    });
    formats.set(language, format);
  }
  return format;
}

/** The language's own spelling of `value`: "1,5" and "10 000" in Russian, "1.5" and "10000" in English. */
export function shownNumber(value: number, language: string): string {
  return formatFor(language in STYLE ? (language as Language) : 'en').format(value);
}

/**
 * The values a library text is filled with, each number written in the language. `count` stays a
 * number because i18next reads it to pick the plural form (Russian has four).
 */
export function shownValues(
  values: Record<string, unknown> | undefined,
  language: string,
): Record<string, unknown> | undefined {
  if (values === undefined) return undefined;
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      typeof value === 'number' && key !== 'count' ? shownNumber(value, language) : value,
    ]),
  );
}
