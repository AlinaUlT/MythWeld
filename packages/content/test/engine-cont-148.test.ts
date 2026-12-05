import { compute } from '@grimoire/engine';
import {
  fifthEditionModule,
  fifthEditionRestBonusDie,
  fifthEditionRestLines,
  openFifthEditionCharacter,
  shortRest,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-148: the Rest panel's data. A Bard of level 5 (SRD 5.1 class table: Song of Rest 1d6 at
// levels 2 to 8; hit die d8) with CON 14 (+2) and 12 hit points. A d8 rolling 4 gives 6, and the
// extra roll 5 gives 5, so the rest adds 11 hit points to 12 and the list holds the extra line.
// Level 1 has no Song of Rest: the die is 0 and the panel asks for no roll.

const stamp = {
  id: '3f2b8c1d-9e4a-4b7c-8d6e-5a1f0c2b3d4f',
  at: '2026-12-05T10:00:00.000Z',
  by: { role: 'player' as const, name: 'Wren' },
};
const result = buildEntities('2014');
const index = importedIndex(
  '2014',
  Object.fromEntries(result.entities.map((entity) => [entity.id, entity])),
).index;

function bard(level: number, current: number) {
  const opened = openFifthEditionCharacter({
    ...goldenC2014,
    abilities: { base: { str: 10, dex: 14, con: 14, int: 10, wis: 10, cha: 16 } },
    choices: {},
    systemData: {
      ...goldenC2014.systemData,
      classes: [
        {
          id: 'srd-2014:class/bard',
          level,
          hp: Array.from({ length: level }, (_, at) => (at === 0 ? 'max' : 'avg')),
        },
      ],
      state: { ...goldenC2014.systemData.state, hitDiceSpent: {}, hp: { current, temp: 0 } },
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return opened.value;
}

describe('CONT-148 what the Rest panel reads for the extra roll', () => {
  it('gives the die the panel rolls: 6 at level 5, none at level 1', () => {
    const at = (level: number) =>
      fifthEditionRestBonusDie(compute(bard(level, 1), index, fifthEditionModule));
    expect(at(5)).toBe(6);
    expect(at(1)).toBe(0);
  });

  it('adds a line for the extra roll, after the hit die it follows', () => {
    const character = bard(5, 12);
    const rest = shortRest(
      character,
      index,
      { hitDice: [{ die: 8, roll: 4 }], bonusRoll: 5 },
      stamp,
    );
    if (!rest.ok) throw new Error(rest.message);
    const lines = fifthEditionRestLines(
      character,
      compute(character, index, fifthEditionModule),
      rest,
    );
    const kinds = lines.map((line) => line.kind);
    expect(lines).toContainEqual({ kind: 'bonusDie', die: 6, roll: 5 });
    expect(kinds.indexOf('bonusDie')).toBeGreaterThan(kinds.indexOf('hitDie'));
  });

  it('has no extra line when no roll was asked', () => {
    const character = bard(5, 12);
    const rest = shortRest(character, index, { hitDice: [{ die: 8, roll: 4 }] }, stamp);
    if (!rest.ok) throw new Error(rest.message);
    const lines = fifthEditionRestLines(
      character,
      compute(character, index, fifthEditionModule),
      rest,
    );
    expect(lines.some((line) => line.kind === 'bonusDie')).toBe(false);
  });
});
