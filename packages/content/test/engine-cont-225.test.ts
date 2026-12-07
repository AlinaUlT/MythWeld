import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  fifthEditionSituational,
  openFifthEditionPack,
  spendOnHit,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenC2024 } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-225: what a pact weapon hit spends (SRD 5.2.1, pinned PDF, Warlock invocations). Eldritch
// Smite: "expending a Pact Magic spell slot"; Lifedrinker: "you can expend one of your Hit Point
// Dice to regain Hit Points equal to the die roll plus your Constitution modifier (minimum of 1)".
// Expected values are the texts' numbers and the sheet's own modifiers: Constitution 12 is +1, a
// level 5 Warlock has 5 d8 and 2 Pact Magic slots, never a run's output of the action under test.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;

const FEATURE = 'srd-2024:feature/eldritch-invocation-';
const STAMP = { at: '2026-12-06T12:00:00.000Z', by: 'player' } as never;

function warlock(
  trackers: Parameters<typeof withTrackers>[1] = {},
  invocations = ['eldritch-smite', 'lifedrinker'],
): FifthEditionCharacter {
  const base = goldenC2024;
  return withTrackers(base, trackers, {
    abilities: { base: { str: 8, dex: 10, con: 12, int: 10, wis: 10, cha: 16 } },
    choices: {
      ...base.choices,
      'srd-2024:feature/warlock-eldritch-invocations#invocations': invocations.map(
        (each) => `${FEATURE}${each}`,
      ),
    },
    systemData: {
      ...base.systemData,
      abilities: { method: 'standardArray', bonusSource: 'neither' },
      classes: [
        {
          id: 'srd-2024:class/warlock',
          level: 5,
          hp: Array.from({ length: 5 }, (_, i) => (i === 0 ? 'max' : 4)),
        },
      ],
    },
  });
}

describe('CONT-225 the built effects', () => {
  it('Eldritch Smite spends a Pact slot, Lifedrinker a Hit Point Die in each of its three types', () => {
    const character = warlock();
    const computed = compute(character, index, fifthEditionModule);
    const offered = fifthEditionSituational(computed, [], [], ['damage.bond.dice']) as {
      part: string;
      spendsPact?: true;
      spendsHitDie?: true;
      dice: string;
    }[];
    const smite = offered.filter((each) => each.part.includes('eldritch-smite'));
    const drinks = offered.filter((each) => each.part.includes('lifedrinker'));
    expect(smite).toHaveLength(1);
    expect(smite[0]?.spendsPact).toBe(true);
    expect(smite[0]?.spendsHitDie).toBeUndefined();
    expect(drinks).toHaveLength(3);
    expect(drinks.every((each) => each.spendsHitDie === true && each.dice === '1d6')).toBe(true);
  });
});

describe('CONT-225 spending a Pact slot', () => {
  it('spends one Pact slot, and the third of two is refused', () => {
    const one = spendOnHit(warlock(), index, { slot: 'pact' }, STAMP);
    expect(one.ok).toBe(true);
    if (!one.ok) return;
    expect(one.character.systemData.state.pactSlotsSpent).toBe(1);
    const two = spendOnHit(one.character, index, { slot: 'pact' }, STAMP);
    expect(two.ok && two.character.systemData.state.pactSlotsSpent).toBe(2);
    if (!two.ok) return;
    const three = spendOnHit(two.character, index, { slot: 'pact' }, STAMP);
    expect(three).toMatchObject({ ok: false, code: 'noSlotLeft' });
  });
});

describe('CONT-225 spending a Hit Point Die', () => {
  it('spends one d8 and heals the roll plus Constitution (12 is +1)', () => {
    const done = spendOnHit(
      warlock({ current: 10 }),
      index,
      { hitDie: { die: 8, roll: 5 } },
      STAMP,
    );
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.character.systemData.state.hitDiceSpent).toEqual({ d8: 1 });
    expect(done.character.systemData.state.hp.current).toBe(16);
  });

  it('never gives less than the edition minimum and never passes the maximum', () => {
    const low = spendOnHit(warlock({ current: 10 }), index, { hitDie: { die: 8, roll: 1 } }, STAMP);
    expect(low.ok && low.character.systemData.state.hp.current).toBe(12);
    const max = compute(warlock(), index, fifthEditionModule).values['hp.max'];
    const nearly = spendOnHit(
      warlock({ current: Number(max) - 2 }),
      index,
      { hitDie: { die: 8, roll: 8 } },
      STAMP,
    );
    expect(nearly.ok && nearly.character.systemData.state.hp.current).toBe(Number(max));
  });

  it('is refused for a die no class has, an impossible roll and a die none is left of', () => {
    expect(spendOnHit(warlock(), index, { hitDie: { die: 7, roll: 3 } }, STAMP)).toMatchObject({
      ok: false,
      code: 'badDie',
    });
    expect(spendOnHit(warlock(), index, { hitDie: { die: 8, roll: 9 } }, STAMP)).toMatchObject({
      ok: false,
      code: 'badRoll',
    });
    expect(
      spendOnHit(
        warlock({ hitDiceSpent: { d8: 5 } }),
        index,
        { hitDie: { die: 8, roll: 3 } },
        STAMP,
      ),
    ).toMatchObject({ ok: false, code: 'noHitDieLeft' });
  });
});

describe('CONT-225 both on one hit', () => {
  it('spends the Pact slot and the die in one entry', () => {
    const done = spendOnHit(
      warlock({ current: 10 }),
      index,
      { slot: 'pact', hitDie: { die: 8, roll: 2 } },
      STAMP,
    );
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    const { state } = done.character.systemData;
    expect([state.pactSlotsSpent, state.hitDiceSpent.d8, state.hp.current]).toEqual([1, 1, 13]);
    expect(done.entry.changes).toHaveLength(3);
  });
});
