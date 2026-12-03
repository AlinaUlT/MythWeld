import { describe, expect, it } from 'vitest';
import { splitDice } from '../src/library/dice-text';

// CONT-19: which pieces of an entry's text are dice. The texts are invented here, never rules text.

const dice = (text: string) =>
  splitDice(text)
    .filter((piece) => piece.kind === 'dice')
    .map((piece) => (piece.kind === 'dice' ? [piece.text, piece.formula] : []));

describe('CONT-19 dice in a text', () => {
  it('finds a die, with its count and its flat part', () => {
    expect(dice('Deal 1d10 fire damage.')).toEqual([['1d10', '1d10']]);
    expect(dice('Heal 2d4 + 2 hit points.')).toEqual([['2d4 + 2', '2d4+2']]);
    expect(dice('It rises: 2d10 at 5, 3d10-1 at 11.')).toEqual([
      ['2d10', '2d10'],
      ['3d10-1', '3d10-1'],
    ]);
  });

  it('takes a bare die and the Cyrillic к', () => {
    expect(dice('Roll a d20.')).toEqual([['d20', 'd20']]);
    expect(dice('Бросьте 1к6.')).toEqual([['1к6', '1к6']]);
  });

  it('leaves out what only looks like a die', () => {
    expect(dice('A mad dash, a d-pad, the d4th floor, 5d, d.')).toEqual([]);
    expect(dice('Version 3d6x, the word add10 and ad20.')).toEqual([]);
  });

  it('gives the same text back when its pieces are joined', () => {
    const text = 'Take 1d6 + 3 damage, or 2d8 if the target is prone.\nThen d20.';
    expect(
      splitDice(text)
        .map((piece) => piece.text)
        .join(''),
    ).toBe(text);
    expect(splitDice('')).toEqual([]);
    expect(splitDice('No dice here.')).toEqual([{ kind: 'text', text: 'No dice here.' }]);
  });
});
