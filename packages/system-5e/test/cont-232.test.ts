import { describe, expect, it } from 'vitest';
import { fifthEditionSurprise } from '../src/index.ts';

// CONT-232: the header names "cannot be surprised" only when the path is above 0.
describe('CONT-232 the surprise flag a sheet names', () => {
  it('names init.cannotBeSurprised when it is 1', () => {
    expect(fifthEditionSurprise({ values: { 'init.cannotBeSurprised': 1 } })).toBe(
      'init.cannotBeSurprised',
    );
  });
  it('names nothing at 0 or when the path is missing', () => {
    expect(fifthEditionSurprise({ values: { 'init.cannotBeSurprised': 0 } })).toBeUndefined();
    expect(fifthEditionSurprise({ values: {} })).toBeUndefined();
  });
});
