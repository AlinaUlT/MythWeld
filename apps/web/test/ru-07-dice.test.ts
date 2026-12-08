// RU-07: a die is shown with the language's letter; the parser reads both.
import { diceOf, parseRoll } from '@grimoire/engine';
import { describe, expect, it } from 'vitest';
import { shownDice } from '../src/i18n/dice';

describe('RU-07 shownDice', () => {
  it('writes к in Russian and keeps d in English', () => {
    expect(shownDice('2d6 + 3', 'ru')).toBe('2к6 + 3');
    expect(shownDice('d20', 'ru')).toBe('к20');
    expect(shownDice('1d20 + 1d4 - 1', 'ru')).toBe('1к20 + 1к4 - 1');
    expect(shownDice('2d6 + 3', 'en')).toBe('2d6 + 3');
    expect(shownDice('2d6', 'de')).toBe('2d6');
  });
  it('keeps the keep marks, and leaves words and paths alone', () => {
    expect(shownDice('4d6kh3', 'ru')).toBe('4к6kh3');
    expect(shownDice('Add6 @a.d6 Dagger', 'ru')).toBe('Add6 @a.d6 Dagger');
    expect(shownDice('Hit die d8', 'ru')).toBe('Hit die к8');
  });
  it('shows text the parser still reads, to the same roll', () => {
    const shown = shownDice('2d8 + 4d6kh3', 'ru');
    const a = parseRoll(shown);
    const b = parseRoll('2d8 + 4d6kh3');
    expect(a.ok && b.ok).toBe(true);
    if (a.ok && b.ok)
      expect(diceOf(a.formula)).toEqual(
        diceOf(b.formula).map((d) => ({ ...d, text: d.text.replace('d', 'к') })),
      );
  });
});
