import { describe, expect, it } from 'vitest';
import { chooseKeysSchema } from '../src/grant.ts';

// CONT-111: a choice's `from` can be a list of filters, offering what any one of them finds; a
// filter's `givesAs` names the category its picks are given as.
describe('CONT-111 a choice offers the finds of several filters', () => {
  const skills = { type: 'skill', proficient: true };
  const tool = { type: 'toolKind', keys: ['thievesTools'], proficient: true, givesAs: 'tool' };

  it('accepts one filter, as before, and two', () => {
    expect(chooseKeysSchema.safeParse({ count: 2, from: skills }).success).toBe(true);
    expect(chooseKeysSchema.safeParse({ count: 2, from: [skills, tool] }).success).toBe(true);
  });

  it('refuses a list of one filter, an empty list, and a filter naming nothing', () => {
    expect(chooseKeysSchema.safeParse({ count: 2, from: [skills] }).success).toBe(false);
    expect(chooseKeysSchema.safeParse({ count: 2, from: [] }).success).toBe(false);
    expect(
      chooseKeysSchema.safeParse({ count: 2, from: [skills, { proficient: true }] }).success,
    ).toBe(false);
  });

  it('still refuses a count larger than a list of keys', () => {
    expect(chooseKeysSchema.safeParse({ count: 3, from: ['a', 'b'] }).success).toBe(false);
  });
});
