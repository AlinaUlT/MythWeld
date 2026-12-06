import { describe, expect, it } from 'vitest';
import {
  FIFTH_EDITION_CHARACTER_MIGRATIONS,
  FIFTH_EDITION_PACK_MIGRATIONS,
  FIFTH_EDITION_SCHEMA_VERSION,
  spellGrantSchema,
} from '../src/index.ts';

// CONT-170: a spell grant's `cost` may grow with the level the spell is cast at. `scaling` is new
// and optional, so the step from version 31 to 32 keeps a file as it is.

const grant = {
  id: 'cost-1',
  kind: 'spell',
  fixed: ['hb-test:spell/heal'],
  key: 'staff',
  cost: 1,
  uses: { max: '10', recovery: [{ on: 'dawn', amount: '1' }] },
} as const;

const issuePaths = (value: unknown) => {
  const result = spellGrantSchema.safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
};

describe('CONT-170 a grant may scale its cost', () => {
  it('takes `scaling` with from, perLevel and max', () => {
    const scaled = { ...grant, scaling: { from: 1, perLevel: 2, max: 4 } };
    expect(spellGrantSchema.parse(scaled)).toEqual(scaled);
    const bare = { ...grant, scaling: {} };
    expect(spellGrantSchema.parse(bare)).toEqual(bare);
  });

  it('refuses levels outside 1 to 9, a max below from, a zero step, and a stray field', () => {
    expect(issuePaths({ ...grant, scaling: { from: 0 } })).toEqual(['scaling.from']);
    expect(issuePaths({ ...grant, scaling: { max: 10 } })).toEqual(['scaling.max']);
    expect(issuePaths({ ...grant, scaling: { from: 5, max: 4 } })).toEqual(['scaling.max']);
    expect(issuePaths({ ...grant, scaling: { perLevel: 0 } })).toEqual(['scaling.perLevel']);
    expect(issuePaths({ ...grant, scaling: { by: 1 } })).toEqual(['scaling']);
  });

  it('needs `cost`', () => {
    const { cost: _, ...free } = grant;
    expect(issuePaths({ ...free, scaling: {} })).toEqual(['cost']);
  });

  it('moved the module to version 32, with a step that keeps a file as it is', () => {
    expect(FIFTH_EDITION_SCHEMA_VERSION).toBeGreaterThanOrEqual(32);
    for (const list of [FIFTH_EDITION_CHARACTER_MIGRATIONS, FIFTH_EDITION_PACK_MIGRATIONS]) {
      const step = list[31 - 1];
      const old = { schemaVersion: 3, systemSchemaVersion: 31 };
      const frozen = Object.freeze({ ...old });
      expect(step?.(frozen)).toEqual(old);
      expect(step?.(frozen)).not.toBe(frozen);
    }
  });
});
