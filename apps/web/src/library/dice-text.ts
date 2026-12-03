// CONT-19: finds the dice in an entry's text ("1d10", "2d6 + 3", "1к6") so the window can make each
// one tappable (ADR 012 item 4). A piece counts as dice only when the engine's parser accepts it, so
// the window never offers a roll that would fail. The text is never changed: the pieces joined give
// the same text back.
import { parseRoll } from '@grimoire/engine';

/** A piece of text: plain, or dice with the formula a tap rolls. */
export type TextPiece =
  | { kind: 'text'; text: string }
  | { kind: 'dice'; text: string; formula: string };

// Optional count, `d` or `к`, the die's size, then an optional flat part. Not inside a longer word.
const DICE = /(?<![\p{L}\p{N}])\d*[dк]\d+(?:\s?[+-]\s?\d+)?(?![\p{L}\p{N}])/giu;

/** `text` cut into plain pieces and dice. */
export function splitDice(text: string): TextPiece[] {
  const pieces: TextPiece[] = [];
  let from = 0;
  for (const found of text.matchAll(DICE)) {
    const at = found.index;
    const formula = found[0].replace(/\s+/g, '');
    if (!parseRoll(formula).ok) continue;
    if (at > from) pieces.push({ kind: 'text', text: text.slice(from, at) });
    pieces.push({ kind: 'dice', text: found[0], formula });
    from = at + found[0].length;
  }
  if (from < text.length) pieces.push({ kind: 'text', text: text.slice(from) });
  return pieces;
}
