import { compute, loadContentIndex } from '@grimoire/engine';
import {
  damageDicePath,
  damagePropertyDicePath,
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  fifthEditionSituational,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA, goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-110: what a hit adds in dice that grow with a level, in the real built packs. Sneak Attack
// (both SRDs) adds 1d6 at levels 1 and 2, 2d6 at 3 and 4, 3d6 at 5 (the Rogue table's column, read
// from the import); SRD 5.2.1's Cunning Strike spends one of those dice for an effect (Poison, Trip,
// Withdraw: cost 1d6 each), so it takes 1d6 away. Both are situational effects on the dice target
// CONT-94 made (CONT-152: the melee ones on the finesse weapon's path).

function indexOf(ruleset: '2014' | '2024') {
  const built = buildEntities(ruleset);
  expect(built.problems).toEqual([]);
  const { entities: _mini, ...header } = ruleset === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({ ...header, entities: built.entities });
  if (!opened.ok) throw new Error(opened.message);
  return loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;
}

const indexes = { '2014': indexOf('2014'), '2024': indexOf('2024') };

const hpFor = (level: number) => ['max', ...Array(level - 1).fill('avg')];

function rogue(ruleset: '2014' | '2024', level: number): FifthEditionCharacter {
  const base = ruleset === '2014' ? goldenA : goldenB;
  return {
    ...base,
    systemData: {
      ...base.systemData,
      classes: [{ id: `srd-${ruleset}:class/rogue`, level, hp: hpFor(level) }],
    },
  } as FifthEditionCharacter;
}

function offered(ruleset: '2014' | '2024', level: number, kind: 'melee' | 'ranged') {
  const computed = compute(rogue(ruleset, level), indexes[ruleset], fifthEditionModule);
  // CONT-152: a melee hit's dice are for a finesse weapon: the weapon's own path says so.
  const path = kind === 'melee' ? damagePropertyDicePath('finesse') : damageDicePath(kind);
  return fifthEditionSituational(computed, [], [], [path]).map((each) => ({
    label: each.label?.en ?? '',
    dice: 'dice' in each ? each.dice : undefined,
  }));
}

const sneak = (ruleset: '2014' | '2024', level: number, kind: 'melee' | 'ranged') =>
  offered(ruleset, level, kind).filter((each) => each.label === 'Sneak Attack');

describe('CONT-110 Sneak Attack', () => {
  it.each([
    [1, '1d6'],
    [2, '1d6'],
    [3, '2d6'],
    [4, '2d6'],
    [5, '3d6'],
  ])('at level %i adds %s, in both SRDs, to a finesse or ranged weapon hit', (level, dice) => {
    for (const ruleset of ['2014', '2024'] as const) {
      for (const kind of ['melee', 'ranged'] as const) {
        expect(sneak(ruleset, level, kind)).toEqual([{ label: 'Sneak Attack', dice }]);
      }
    }
  });

  it('is once per turn, and changes no number of the sheet', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      const computed = compute(rogue(ruleset, 5), indexes[ruleset], fifthEditionModule);
      expect(computed.values[damagePropertyDicePath('finesse')]).toBeUndefined();
    }
  });

  it('is not offered to a Fighter', () => {
    const computed = compute(goldenB, indexes['2024'], fifthEditionModule);
    expect(fifthEditionSituational(computed, [], [], [damagePropertyDicePath('finesse')])).toEqual(
      [],
    );
  });
});

describe("CONT-110 SRD 5.2.1's Cunning Strike", () => {
  it('takes 1d6 away for each of Poison, Trip and Withdraw, from level 5', () => {
    for (const kind of ['melee', 'ranged'] as const) {
      expect(
        offered('2024', 5, kind).filter((each) => each.label.startsWith('Cunning Strike')),
      ).toEqual([
        { label: 'Cunning Strike: Poison', dice: '-1d6' },
        { label: 'Cunning Strike: Trip', dice: '-1d6' },
        { label: 'Cunning Strike: Withdraw', dice: '-1d6' },
      ]);
    }
  });

  it('is not offered at level 4, and SRD 5.1 has none', () => {
    expect(offered('2024', 4, 'melee').map((each) => each.label)).toEqual(['Sneak Attack']);
    expect(offered('2014', 5, 'melee').map((each) => each.label)).toEqual(['Sneak Attack']);
  });
});
