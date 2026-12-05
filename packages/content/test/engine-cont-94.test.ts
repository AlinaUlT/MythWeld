import { compute, loadContentIndex } from '@grimoire/engine';
import {
  attackBonusPath,
  damageDicePath,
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

// CONT-94: what one chosen weapon's attack and what a hit adds, in the real built packs. Sacred
// Weapon adds the Charisma modifier (minimum +1) to the attacks of the weapon imbued (SRD 5.1: any
// weapon; SRD 5.2.1: a melee weapon); SRD 5.1's Divine Smite adds 2d8 for a 1st-level slot, 1d8 more
// for each level above, 5d8 at most, and 1d8 more against an undead or a fiend. Both are
// situational effects: the roll dialog offers them and the person switches them on.

function indexOf(ruleset: '2014' | '2024') {
  const built = buildEntities(ruleset);
  expect(built.problems).toEqual([]);
  const { entities: _mini, ...header } = ruleset === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({ ...header, entities: built.entities });
  if (!opened.ok) throw new Error(opened.message);
  return {
    built,
    index: loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index,
  };
}

const old = indexOf('2014');
const recent = indexOf('2024');

const hpFor = (level: number) => ['max', ...Array(level - 1).fill('avg')];

function paladin(ruleset: '2014' | '2024', level: number, cha: number): FifthEditionCharacter {
  const base = ruleset === '2014' ? goldenA : goldenB;
  const character = {
    ...base,
    abilities: { base: { ...base.abilities.base, cha } },
    systemData: {
      ...base.systemData,
      classes: [
        {
          id: `srd-${ruleset}:class/paladin`,
          ...(level >= 3 && {
            subclass:
              ruleset === '2014'
                ? 'srd-2014:subclass/devotion'
                : 'srd-2024:subclass/oath-of-devotion',
          }),
          level,
          hp: hpFor(level),
        },
      ],
    },
  };
  return character as FifthEditionCharacter;
}

function offered(
  ruleset: '2014' | '2024',
  level: number,
  cha: number,
  kind: 'melee' | 'ranged',
  to: 'attack' | 'damage',
) {
  const { index } = ruleset === '2014' ? old : recent;
  const computed = compute(paladin(ruleset, level, cha), index, fifthEditionModule);
  return fifthEditionSituational(
    computed,
    [],
    to === 'attack' ? [attackBonusPath(kind)] : [],
    to === 'damage' ? [damageDicePath(kind)] : [],
  );
}

describe('CONT-94 Sacred Weapon', () => {
  it('adds the Charisma modifier, at least 1, to a melee attack in both SRDs', () => {
    // CHA 16 is +3, CHA 10 is +0 and CHA 8 is -1: the minimum bonus is +1.
    for (const ruleset of ['2014', '2024'] as const) {
      const amounts = [16, 10, 8].map((cha) =>
        offered(ruleset, 3, cha, 'melee', 'attack').map((each) =>
          'amount' in each ? each.amount : undefined,
        ),
      );
      expect(amounts).toEqual([[3], [1], [1]]);
    }
  });

  it('reaches a ranged weapon in SRD 5.1 only, where any weapon is held', () => {
    expect(offered('2014', 3, 16, 'ranged', 'attack')).toHaveLength(1);
    expect(offered('2024', 3, 16, 'ranged', 'attack')).toHaveLength(0);
  });

  it('is not offered before the oath, and changes no number of the sheet', () => {
    expect(offered('2014', 2, 16, 'melee', 'attack')).toHaveLength(0);
    const computed = compute(paladin('2014', 3, 16), old.index, fifthEditionModule);
    expect(computed.values[attackBonusPath('melee')]).toBe(0);
  });
});

describe("CONT-94 SRD 5.1's Divine Smite", () => {
  it('offers 2d8 to 5d8 by the slot spent, and 1d8 against an undead or a fiend', () => {
    // CONT-151: the five slot levels are offered to a Paladin of level 17, who has all five.
    const dice = offered('2014', 17, 16, 'melee', 'damage').map((each) =>
      'dice' in each ? each.dice : undefined,
    );
    expect(dice).toEqual(['2d8', '3d8', '4d8', '5d8', '5d8', '1d8']);
  });

  it('is a melee weapon hit of a Paladin of level 2 or more', () => {
    expect(offered('2014', 2, 16, 'ranged', 'damage')).toHaveLength(0);
    expect(offered('2014', 1, 16, 'melee', 'damage')).toHaveLength(0);
  });

  it('is no hit rider in SRD 5.2.1, where Divine Smite is a spell', () => {
    expect(offered('2024', 5, 16, 'melee', 'damage')).toHaveLength(0);
  });
});
