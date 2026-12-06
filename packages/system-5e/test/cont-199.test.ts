import { describe, expect, it } from 'vitest';
import { fifthEditionShift } from '../src/index.ts';

// CONT-199: the move without provoking is named only when it is above 0.
describe('CONT-199 the shift a sheet names', () => {
  it('names speed.shift when it is above 0', () => {
    expect(fifthEditionShift({ values: { 'speed.shift': 15 } })).toBe('speed.shift');
  });
  it('names nothing at 0 or when the path is missing', () => {
    expect(fifthEditionShift({ values: { 'speed.shift': 0 } })).toBeUndefined();
    expect(fifthEditionShift({ values: {} })).toBeUndefined();
  });
});
