import { compute, reverseEntry } from '@grimoire/engine';
import { fifthEditionModule, openFifthEditionCharacter, shortRest } from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenC2024 } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import type { Ruleset } from '../src/import/frame.ts';
import { importedIndex } from './real.ts';

// CONT-79: SRD 5.1's Song of Rest gives a creature that spends Hit Dice on a short rest an extra
// 1d6 hit points, 1d8 at Bard level 9, 1d10 at 13, 1d12 at 17. The die comes from the class table's
// `songOfRestDie`. Numbers below are worked out by hand: a Bard with CON 14 (+2), a d8 hit die.
// At 12 hit points: a d8 rolling 4 gives 4 + 2 = 6 and the extra roll 5 on a d6 gives 5, so
// 12 + 6 + 5 = 23. At 1 hit point, two d8 rolling 4 and 1 give 6 and 3, and the extra roll 6 once:
// 1 + 6 + 3 + 6 = 16. Without an extra roll: 12 + 6 = 18.

const PACK = { '2014': 'srd-2014', '2024': 'srd-2024' } as const;
const FIRST = { '2014': goldenC2014, '2024': goldenC2024 } as const;
const stamp = {
  id: '3f2b8c1d-9e4a-4b7c-8d6e-5a1f0c2b3d4f',
  at: '2026-12-05T10:00:00.000Z',
  by: { role: 'player' as const, name: 'Wren' },
};

const built = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => {
    const result = buildEntities(ruleset);
    const replacing = Object.fromEntries(result.entities.map((entity) => [entity.id, entity]));
    return [ruleset, importedIndex(ruleset, replacing).index];
  }),
) as Record<Ruleset, never>;

/** A Bard of `level` with CON 14 and `current` hit points. */
function bard(ruleset: Ruleset, level: number, current: number) {
  const base = FIRST[ruleset];
  const opened = openFifthEditionCharacter({
    ...base,
    abilities: { base: { str: 10, dex: 14, con: 14, int: 10, wis: 10, cha: 16 } },
    choices: {},
    systemData: {
      ...base.systemData,
      classes: [
        {
          id: `${PACK[ruleset]}:class/bard`,
          level,
          hp: Array.from({ length: level }, (_, at) => (at === 0 ? 'max' : 'avg')),
        },
      ],
      state: { ...base.systemData.state, hitDiceSpent: {}, hp: { current, temp: 0 } },
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return opened.value;
}

const dieOf = (ruleset: Ruleset, level: number) =>
  compute(bard(ruleset, level, 1), built[ruleset], fifthEditionModule).values['rest.shortBonusDie'];

describe('CONT-79 Song of Rest adds an extra roll to a short rest', () => {
  it('SRD 5.1 reads the die from the class table: 6, 8, 10, 12; level 1 and SRD 5.2.1 have none', () => {
    expect([1, 2, 8, 9, 12, 13, 16, 17, 20].map((level) => dieOf('2014', level))).toEqual([
      0, 6, 6, 8, 8, 10, 10, 12, 12,
    ]);
    expect([2, 9, 17].map((level) => dieOf('2024', level))).toEqual([0, 0, 0]);
  });

  it('adds the extra roll once to the hit dice spent, in one entry that undoes whole', () => {
    const character = bard('2014', 5, 12);
    const result = shortRest(
      character,
      built['2014'],
      { hitDice: [{ die: 8, roll: 4 }], bonusRoll: 5 },
      stamp,
    );
    if (!result.ok) throw new Error(result.message);
    expect(result.outcome.bonus).toEqual({ die: 6, roll: 5 });
    expect(result.character.systemData.state.hp.current).toBe(23);
    const undone = reverseEntry(result.character, result.entry);
    expect(undone.ok).toBe(true);
    if (undone.ok) expect(undone.character.systemData.state.hp.current).toBe(12);
  });

  it('adds it once when two hit dice are spent', () => {
    const result = shortRest(
      bard('2014', 5, 1),
      built['2014'],
      {
        hitDice: [
          { die: 8, roll: 4 },
          { die: 8, roll: 1 },
        ],
        bonusRoll: 6,
      },
      stamp,
    );
    if (!result.ok) throw new Error(result.message);
    expect(result.character.systemData.state.hp.current).toBe(16);
  });

  it('refuses a roll the die cannot show, with no hit die spent, and with no die at all', () => {
    const ask = (ruleset: Ruleset, level: number, extra: object) =>
      shortRest(bard(ruleset, level, 12), built[ruleset], extra, stamp);
    expect(ask('2014', 5, { hitDice: [{ die: 8, roll: 4 }], bonusRoll: 7 })).toMatchObject({
      ok: false,
      code: 'badBonusRoll',
      die: 6,
    });
    expect(ask('2014', 5, { bonusRoll: 3 })).toMatchObject({ ok: false, code: 'noHitDieSpent' });
    expect(ask('2014', 1, { hitDice: [{ die: 8, roll: 4 }], bonusRoll: 1 })).toMatchObject({
      ok: false,
      code: 'noBonusDie',
    });
    expect(ask('2024', 5, { hitDice: [{ die: 8, roll: 4 }], bonusRoll: 1 })).toMatchObject({
      ok: false,
      code: 'noBonusDie',
    });
  });

  it('gives the same hit points with no extra roll as before', () => {
    const result = shortRest(
      bard('2014', 5, 12),
      built['2014'],
      { hitDice: [{ die: 8, roll: 4 }] },
      stamp,
    );
    if (!result.ok) throw new Error(result.message);
    expect(result.character.systemData.state.hp.current).toBe(18);
    expect(result.outcome.bonus).toBeUndefined();
  });
});
