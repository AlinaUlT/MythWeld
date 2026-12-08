// RU-07: how a die is written in the interface language. The parser reads `d` and `к` alike
// (`formula.ts`), so this only changes the SHOWN text: `2d6 + 3` reads `2к6 + 3` in Russian.
// English keeps `d`. The die letter is one table row per language, so a new language adds a row
// and no `if`. A stored roll keeps the text it was made with; it is converted when it is shown.
import { useTranslation } from 'react-i18next';
import type { Settings } from '../settings/settings';

type Language = Settings['language'];

/** The letter between a die's count and its faces. */
const DIE_LETTER: Record<Language, string> = { en: 'd', ru: 'к' };

// A die: an optional count, `d`, then the faces' first digit. Not inside a word or a path
// (`@abilities.d6`), so "Ad6" and "a.d6" stay as they are. A keep mark (`kh`) is not a die letter.
const DIE = /(?<![\p{L}\p{N}_.@])(\d*)d(?=\d)/gu;

/** `text` with every die written in the language's letter: "2к6 + 3" in Russian, unchanged in English. */
export function shownDice(text: string, language: string): string {
  const letter = DIE_LETTER[language in DIE_LETTER ? (language as Language) : 'en'];
  return text.replace(DIE, (_whole, count: string) => `${count}${letter}`);
}

/** `shownDice` for the language the interface is in now. */
export function useShownDice(): (text: string) => string {
  const { i18n } = useTranslation();
  return (text) => shownDice(text, i18n.language);
}
