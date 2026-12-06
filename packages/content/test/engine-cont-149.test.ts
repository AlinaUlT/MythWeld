import { openFifthEditionCharacter, shortRest } from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenC2024 } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import type { Ruleset } from '../src/import/frame.ts';
import { importedIndex } from './real.ts';

// CONT-149: a friendly Bard who is not on the sheet sang during the short rest, and the person
// names the die of that Bard (`partyBonusDie`). Numbers are worked out by hand with the character
// of CONT-79 (CON 14 gives +2, hit die d8): at 12 hit points a d8 rolling 4 gives 6 and an extra
// roll of 5 gives 5, so 12 + 6 + 5 = 23.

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

const spent = [{ die: 8, roll: 4 }];

describe('CONT-149 a short rest takes the die of a Bard who is not on the sheet', () => {
  it('gives a character with no Song of Rest the extra roll, in both editions', () => {
    // SRD 5.2.1 Bard of level 5 at 12 hit points: 12 + 6 + 5 = 23.
    const later = shortRest(
      bard('2024', 5, 12),
      built['2024'],
      { hitDice: spent, bonusRoll: 5, partyBonusDie: 8 },
      stamp,
    );
    if (!later.ok) throw new Error(later.message);
    expect(later.outcome.bonus).toEqual({ die: 8, roll: 5 });
    expect(later.character.systemData.state.hp.current).toBe(23);
    // SRD 5.1 Bard of level 1 (own die 0, maximum 8 + 2 = 10) at 1 hit point: a d8 rolling 1
    // gives 3, the extra roll 4 gives 4, so 1 + 3 + 4 = 8.
    const first = shortRest(
      bard('2014', 1, 1),
      built['2014'],
      { hitDice: [{ die: 8, roll: 1 }], bonusRoll: 4, partyBonusDie: 8 },
      stamp,
    );
    if (!first.ok) throw new Error(first.message);
    expect(first.character.systemData.state.hp.current).toBe(8);
  });

  it("uses the larger of the sheet's own die and the party Bard's, once", () => {
    const roll = (level: number, partyBonusDie: number, bonusRoll: number) =>
      shortRest(
        bard('2014', level, 12),
        built['2014'],
        { hitDice: spent, bonusRoll, partyBonusDie },
        stamp,
      );
    const bigger = roll(5, 10, 9);
    if (!bigger.ok) throw new Error(bigger.message);
    expect(bigger.outcome.bonus).toEqual({ die: 10, roll: 9 });
    expect(bigger.character.systemData.state.hp.current).toBe(27);
    const own = roll(9, 6, 8);
    if (!own.ok) throw new Error(own.message);
    expect(own.outcome.bonus).toEqual({ die: 8, roll: 8 });
    expect(roll(9, 6, 9)).toMatchObject({ ok: false, code: 'badBonusRoll', die: 8 });
  });

  it('still needs a hit die spent and a whole die, and changes nothing without a roll', () => {
    const ask = (extra: object) => shortRest(bard('2024', 5, 12), built['2024'], extra, stamp);
    expect(ask({ bonusRoll: 3, partyBonusDie: 6 })).toMatchObject({
      ok: false,
      code: 'noHitDieSpent',
    });
    expect(ask({ hitDice: spent, bonusRoll: 1, partyBonusDie: 0 })).toMatchObject({
      ok: false,
      code: 'badPartyDie',
    });
    expect(ask({ hitDice: spent, bonusRoll: 1, partyBonusDie: 6.5 })).toMatchObject({
      ok: false,
      code: 'badPartyDie',
    });
    expect(ask({ hitDice: spent, bonusRoll: 1 })).toMatchObject({ ok: false, code: 'noBonusDie' });
    const plain = ask({ hitDice: spent, partyBonusDie: 6 });
    if (!plain.ok) throw new Error(plain.message);
    expect(plain.outcome.bonus).toBeUndefined();
    expect(plain.character.systemData.state.hp.current).toBe(18);
  });
});
