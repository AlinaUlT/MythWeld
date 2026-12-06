import { describe, expect, it } from 'vitest';
import {
  FIFTH_EDITION_CHARACTER_MIGRATIONS,
  FIFTH_EDITION_PACK_MIGRATIONS,
  FIFTH_EDITION_SCHEMA_VERSION,
  spellGrantSchema,
} from '../src/index.ts';

// CONT-171: a resource's uses may say what a roll made when the last use goes does. `depletion` is
// new and optional, so the step from version 32 to 33 keeps a file as it is.

const grant = (depletion: unknown) =>
  ({
    id: 'cost-1',
    kind: 'spell',
    fixed: ['hb-test:spell/heal'],
    key: 'staff',
    cost: 1,
    uses: { max: '10', recovery: [{ on: 'dawn', amount: '1d6 + 4' }], depletion },
  }) as const;

const issuePaths = (depletion: unknown) => {
  const result = spellGrantSchema.safeParse(grant(depletion));
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
};

describe('CONT-171 a resource may say what its last use rolls', () => {
  it('takes a die with a destroying face and a regaining face', () => {
    const depletion = {
      die: 20,
      outcomes: [
        { on: 1, effect: 'stripped' },
        { on: 20, effect: 'regain', regain: '1d8 + 2' },
      ],
    };
    expect(spellGrantSchema.parse(grant(depletion))).toEqual(grant(depletion));
  });

  it('refuses a regain without a roll, a roll on another effect, and a stray field', () => {
    expect(issuePaths({ die: 20, outcomes: [{ on: 20, effect: 'regain' }] })).toEqual([
      'uses.depletion.outcomes.0',
    ]);
    expect(
      issuePaths({ die: 20, outcomes: [{ on: 1, effect: 'destroyed', regain: '1' }] }),
    ).toEqual(['uses.depletion.outcomes.0']);
    expect(issuePaths({ die: 20, outcomes: [{ on: 1, effect: 'melts' }] })).toEqual([
      'uses.depletion.outcomes.0.effect',
    ]);
    expect(issuePaths({ die: 20, outcomes: [{ on: 1, effect: 'destroyed' }], by: 1 })).toEqual([
      'uses.depletion',
    ]);
  });

  it('refuses a face the die lacks, a face twice, no outcome and a die of 1', () => {
    expect(issuePaths({ die: 6, outcomes: [{ on: 7, effect: 'destroyed' }] })).toEqual([
      'uses.depletion',
    ]);
    expect(
      issuePaths({
        die: 20,
        outcomes: [
          { on: 1, effect: 'destroyed' },
          { on: 1, effect: 'stripped' },
        ],
      }),
    ).toEqual(['uses.depletion.outcomes']);
    expect(issuePaths({ die: 20, outcomes: [] })).toEqual(['uses.depletion.outcomes']);
    expect(issuePaths({ die: 1, outcomes: [{ on: 1, effect: 'destroyed' }] })).toEqual([
      'uses.depletion.die',
    ]);
  });

  it('moved the module to version 33, with a step that keeps a file as it is', () => {
    expect(FIFTH_EDITION_SCHEMA_VERSION).toBeGreaterThanOrEqual(33);
    for (const list of [FIFTH_EDITION_CHARACTER_MIGRATIONS, FIFTH_EDITION_PACK_MIGRATIONS]) {
      const step = list[32 - 1];
      const old = { schemaVersion: 3, systemSchemaVersion: 32 };
      const frozen = Object.freeze({ ...old });
      expect(step?.(frozen)).toEqual(old);
      expect(step?.(frozen)).not.toBe(frozen);
    }
  });
});
