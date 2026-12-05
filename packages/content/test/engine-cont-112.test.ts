import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenB } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-112: the conditions' rolls made against the creature and automatic failures, in the real
// built packs. Expected values come from the SRD text of each condition (§8): attack rolls against
// the creature have advantage (Blinded, Paralyzed, Petrified, Restrained, Stunned, Unconscious) or
// disadvantage (Invisible); Paralyzed and Unconscious make a hit within 5 feet a critical hit;
// Paralyzed, Petrified, Stunned and Unconscious fail Strength and Dexterity saves; Blinded fails
// checks that need sight, Deafened those that need hearing. Golden A (2014) and B (2024) have no
// condition of their own, so every path is 0 before.

const RULESETS = ['2014', '2024'] as const;
type Ruleset = (typeof RULESETS)[number];

const indexes = Object.fromEntries(
  RULESETS.map((ruleset) => {
    const built = buildEntities(ruleset);
    expect(built.problems).toEqual([]);
    return [
      ruleset,
      importedIndex(
        ruleset,
        Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
      ).index,
    ];
  }),
);

function having(ruleset: Ruleset, condition?: string): Computed<FifthEditionEntity> {
  const golden = ruleset === '2014' ? goldenA : goldenB;
  const conditions =
    condition === undefined ? [] : [{ id: `srd-${ruleset}:condition/${condition}` }];
  const opened = openFifthEditionCharacter({ ...golden, state: { ...golden.state, conditions } });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, indexes[ruleset] as never, fifthEditionModule);
}

interface Row {
  mode: number;
  crit: number;
  str: number;
  dex: number;
  sight: number;
  hearing: number;
}
const NONE: Row = { mode: 0, crit: 0, str: 0, dex: 0, sight: 0, hearing: 0 };
const rows: Record<string, Row> = {
  blinded: { ...NONE, mode: 1, sight: 1 },
  deafened: { ...NONE, hearing: 1 },
  invisible: { ...NONE, mode: -1 },
  paralyzed: { ...NONE, mode: 1, crit: 1, str: 1, dex: 1 },
  petrified: { ...NONE, mode: 1, str: 1, dex: 1 },
  restrained: { ...NONE, mode: 1 },
  stunned: { ...NONE, mode: 1, str: 1, dex: 1 },
  unconscious: { ...NONE, mode: 1, crit: 1, str: 1, dex: 1 },
};

function read(c: Computed<FifthEditionEntity>): Row {
  const at = (path: string) => Number(c.values[path] ?? Number.NaN);
  return {
    mode: at('attacked.mode'),
    crit: at('attacked.crit'),
    str: at('autoFail.throw.str'),
    dex: at('autoFail.throw.dex'),
    sight: at('autoFail.check.sight'),
    hearing: at('autoFail.check.hearing'),
  };
}

describe.each(RULESETS)('CONT-112 SRD %s', (ruleset) => {
  it('has every path at 0 with no condition', () => {
    const c = having(ruleset);
    expect(read(c)).toEqual(NONE);
    expect(c.values['autoFail.throw.con']).toBe(0);
  });

  it.each(Object.entries(rows))('%s gives its numbers', (condition, expected) => {
    // CONT-146: SRD 5.2.1 Unconscious also makes the creature Prone, whose disadvantage from an
    // attacker farther than 5 feet cancels Unconscious's advantage (the switch is off by default).
    const cancelled = ruleset === '2024' && condition === 'unconscious';
    expect(read(having(ruleset, condition))).toEqual(
      cancelled ? { ...expected, mode: 0 } : expected,
    );
  });

  it('leaves the other saves and Prone alone', () => {
    const paralyzed = having(ruleset, 'paralyzed');
    for (const stat of ['con', 'int', 'wis', 'cha']) {
      expect(paralyzed.values[`autoFail.throw.${stat}`]).toBe(0);
    }
    // CONT-146: Prone gives disadvantage against the creature while the attacker is not within 5 feet.
    expect(read(having(ruleset, 'prone'))).toEqual({ ...NONE, mode: -1 });
  });

  it('names the condition as the source of the advantage against the character', () => {
    const steps = having(ruleset, 'paralyzed').breakdown['attacked.mode'] ?? [];
    expect(steps.map((step) => ('source' in step ? step.source : undefined))).toContain(
      `srd-${ruleset}:condition/paralyzed`,
    );
  });
});

describe('CONT-112 two sources', () => {
  it('Blinded and Invisible cancel to a straight roll, and crits count once', () => {
    const opened = openFifthEditionCharacter({
      ...goldenB,
      state: {
        ...goldenB.state,
        conditions: ['blinded', 'invisible', 'paralyzed', 'unconscious'].map((slug) => ({
          id: `srd-2024:condition/${slug}`,
        })),
      },
    });
    if (!opened.ok) throw new Error(opened.message);
    const c = compute(opened.value, indexes['2024'] as never, fifthEditionModule);
    expect(c.values['attacked.crit']).toBe(1);
    expect(c.values['autoFail.throw.dex']).toBe(1);
    expect(c.values['attacked.mode']).toBe(0);
  });
});
