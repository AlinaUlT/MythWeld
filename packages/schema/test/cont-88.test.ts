import { describe, expect, it } from 'vitest';
import { chooseEntitiesSchema } from '../src/grant.ts';

// CONT-88: a choice's `count` is a number, or the column of a table at the level the grant is reached.
describe('CONT-88 a choice counts by a table column', () => {
  const from = { type: 'feature', tag: 'eldritch-invocation' };

  it('accepts a number, as before, and a column', () => {
    expect(chooseEntitiesSchema.safeParse({ count: 2, from }).success).toBe(true);
    expect(
      chooseEntitiesSchema.safeParse({ count: { of: 'warlock', column: 'invocationsKnown' }, from })
        .success,
    ).toBe(true);
  });

  it('refuses a column with no class, an extra field, and a count of 0', () => {
    expect(
      chooseEntitiesSchema.safeParse({ count: { column: 'invocationsKnown' }, from }).success,
    ).toBe(false);
    expect(
      chooseEntitiesSchema.safeParse({ count: { of: 'warlock', column: 'x', more: 1 }, from })
        .success,
    ).toBe(false);
    expect(chooseEntitiesSchema.safeParse({ count: 0, from }).success).toBe(false);
  });

  it('still refuses a number larger than the list it names', () => {
    const list = ['a:b/c', 'a:b/d'];
    expect(chooseEntitiesSchema.safeParse({ count: 3, from: list }).success).toBe(false);
    expect(
      chooseEntitiesSchema.safeParse({ count: { of: 'warlock', column: 'x' }, from: list }).success,
    ).toBe(true);
  });
});
