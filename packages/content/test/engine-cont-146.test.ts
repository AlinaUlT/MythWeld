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

// CONT-146: Prone's rule against the creature, in the real built packs. Both SRDs: a Prone
// creature's attacker has advantage on an attack roll from within 5 feet and disadvantage otherwise
// (§8). One switch, "the attacker is within 5 feet", gives advantage with it on; with it off the
// other effect gives disadvantage (`attacked.mode` is 1 or -1). Golden A (2014) and B (2024) have
// no condition of their own, so the path is 0 before.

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

function having(
  ruleset: Ruleset,
  conditions: string[],
  near?: boolean,
): Computed<FifthEditionEntity> {
  const golden = ruleset === '2014' ? goldenA : goldenB;
  const part = `srd-${ruleset}:condition/prone#attacker-near`;
  const opened = openFifthEditionCharacter({
    ...golden,
    state: {
      ...golden.state,
      conditions: conditions.map((id) => ({ id: `srd-${ruleset}:condition/${id}` })),
      toggles: near === undefined ? {} : { [part]: near },
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, indexes[ruleset] as never, fifthEditionModule);
}

const mode = (c: Computed<FifthEditionEntity>) => Number(c.values['attacked.mode'] ?? Number.NaN);

describe.each(RULESETS)('CONT-146 Prone against the creature (%s)', (ruleset) => {
  it('is 0 with no condition', () => {
    expect(mode(having(ruleset, []))).toBe(0);
  });

  it('gives disadvantage with the switch off, the default', () => {
    expect(mode(having(ruleset, ['prone']))).toBe(-1);
    expect(mode(having(ruleset, ['prone'], false))).toBe(-1);
  });

  it('gives advantage with the switch on, and never both', () => {
    const on = having(ruleset, ['prone'], true);
    expect(mode(on)).toBe(1);
    const parts = on.entities.flatMap(({ entity }) =>
      (entity.effects ?? []).map(({ id }) => `${entity.id}#${id}`),
    );
    expect(parts).toContain(`srd-${ruleset}:condition/prone#attacker-far`);
  });

  it('names the condition in the breakdown, whichever way the switch is', () => {
    for (const near of [false, true]) {
      const step = having(ruleset, ['prone'], near).breakdown['attacked.mode'];
      expect(JSON.stringify(step), String(near)).toContain('prone');
    }
  });

  it('adds up with another condition: Restrained with the switch off cancels, on stays advantage', () => {
    expect(mode(having(ruleset, ['prone', 'restrained'], false))).toBe(0);
    expect(mode(having(ruleset, ['prone', 'restrained'], true))).toBe(1);
  });

  it('changes nothing else: no critical hit, no failed save, its own attacks stay at disadvantage', () => {
    const c = having(ruleset, ['prone'], true);
    for (const path of ['attacked.crit', 'autoFail.throw.str', 'autoFail.throw.dex']) {
      expect(Number(c.values[path] ?? 0), path).toBe(0);
    }
    expect(JSON.stringify(c.warnings)).not.toContain('toggleGone');
  });
});

describe('CONT-146 Unconscious in the 2024 rules makes the creature Prone', () => {
  it('has advantage against it from within 5 feet, and a straight roll otherwise', () => {
    // Unconscious gives advantage and Prone, so Prone's disadvantage from farther away cancels it.
    expect(mode(having('2024', ['unconscious']))).toBe(0);
    const part = 'srd-2024:condition/prone#attacker-near';
    const opened = openFifthEditionCharacter({
      ...goldenB,
      state: {
        ...goldenB.state,
        conditions: [{ id: 'srd-2024:condition/unconscious' }],
        toggles: { [part]: true },
      },
    });
    if (!opened.ok) throw new Error(opened.message);
    const on = compute(opened.value, indexes['2024'] as never, fifthEditionModule);
    expect(mode(on)).toBe(1);
  });
});
