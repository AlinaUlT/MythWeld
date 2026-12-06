import { spellDice } from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { importedEntities } from './real.ts';

// CONT-158: `spellDice` reads a spell's `damageOptions` and `laterDamage`, on the spells as the
// import makes them. The expected rolls are the spells' own words (CONT-78 §8, CONT-158 §8): each
// slot level above the spell's own adds the growth the words name.

type Ruleset = '2014' | '2024';
type Imported = Parameters<typeof spellDice>[0];
const spell = (ruleset: Ruleset, index: string): Imported => {
  const found = importedEntities(ruleset).find((e) => e.id === `srd-${ruleset}:spell/${index}`);
  if (found === undefined || found.type !== 'spell') throw new Error(`${index} is not imported`);
  return found as unknown as Imported;
};
const rolls = (dice: ReturnType<typeof spellDice>) =>
  dice.damage.map(({ formula, type }) => `${formula} ${type}`);

describe('CONT-158: damage options', () => {
  it('Prismatic Spray rolls the color the cast names, 10d6 (SRD 5.1) and 12d6 (SRD 5.2.1)', () => {
    const old = spell('2014', 'prismatic-spray');
    expect(rolls(spellDice(old, {}, { slot: 7 }))).toEqual(['10d6 fire']);
    expect(rolls(spellDice(old, {}, { slot: 7, option: 'blue' }))).toEqual(['10d6 cold']);
    expect(rolls(spellDice(old, {}, { option: 'nonsense' }))).toEqual(['10d6 fire']);
    const dice = spellDice(spell('2024', 'prismatic-spray'), {}, { slot: 7, option: 'green' });
    expect(rolls(dice)).toEqual(['12d6 poison']);
    expect(dice.options).toEqual({
      pick: 'random',
      keys: ['red', 'orange', 'yellow', 'green', 'blue'],
      chosen: ['green'],
    });
  });

  it('Prismatic Wall rolls every layer in turn', () => {
    const dice = spellDice(spell('2014', 'prismatic-wall'), {}, { slot: 9, option: 'blue' });
    expect(rolls(dice)).toEqual([
      '10d6 fire',
      '10d6 acid',
      '10d6 lightning',
      '10d6 poison',
      '10d6 cold',
    ]);
    expect(dice.options?.chosen).toHaveLength(5);
  });

  it('Fire Shield rolls the shield chosen', () => {
    const shield = spell('2014', 'fire-shield');
    expect(rolls(spellDice(shield, {}, { slot: 4 }))).toEqual(['2d8 fire']);
    expect(rolls(spellDice(shield, {}, { slot: 4, option: 'chillShield' }))).toEqual(['2d8 cold']);
  });

  it('Arcane Hand grows each option by its own die for each slot level above 5th', () => {
    const hand = spell('2014', 'arcane-hand');
    expect(rolls(spellDice(hand, {}, { slot: 5 }))).toEqual(['4d8 force']);
    expect(rolls(spellDice(hand, {}, { slot: 7 }))).toEqual(['8d8 force']);
    const grasp = spellDice(hand, {}, { slot: 7, option: 'graspingHand', stat: 'int' });
    expect(rolls(grasp)).toEqual(['@abilities.int.mod + 6d6 bludgeoning']);
    expect(rolls(spellDice(spell('2024', 'arcane-hand'), {}, { slot: 6 }))).toEqual(['7d8 force']);
  });

  it('Conjure Elemental (SRD 5.2.1) grows both its dice, the damage and the later damage', () => {
    const dice = spellDice(spell('2024', 'conjure-elemental'), {}, { slot: 6, option: 'fire' });
    expect(rolls(dice)).toEqual(['9d8 fire']);
    expect(dice.later).toEqual([{ formula: '5d8', type: 'fire', when: 'eachTurn' }]);
  });
});

describe('CONT-158: later damage', () => {
  it('Acid Arrow: 2d4 on the next turn, 1d4 more for each slot level above 2nd', () => {
    const arrow = spell('2014', 'acid-arrow');
    expect(spellDice(arrow, {}, { slot: 2 }).later).toEqual([
      { formula: '2d4', type: 'acid', when: 'nextTurn' },
    ]);
    expect(spellDice(arrow, {}, { slot: 4 }).later).toEqual([
      { formula: '4d4', type: 'acid', when: 'nextTurn' },
    ]);
  });

  it('Weird, Vitriolic Sphere and Tsunami keep their roll, when and reduction', () => {
    expect(spellDice(spell('2014', 'weird'), {}, { slot: 9 }).later).toEqual([
      { formula: '4d10', type: 'psychic', when: 'eachTurn' },
    ]);
    expect(spellDice(spell('2024', 'vitriolic-sphere'), {}, { slot: 4 }).later).toEqual([
      { formula: '5d4', type: 'acid', when: 'nextTurn' },
    ]);
    expect(spellDice(spell('2024', 'tsunami'), {}, { slot: 8 }).later).toEqual([
      {
        formula: '5d10',
        type: 'bludgeoning',
        when: 'round',
        rounds: { from: 2 },
        reducedBy: '1d10',
      },
    ]);
  });

  it('a spell with neither field has neither in its dice', () => {
    const dice = spellDice(spell('2014', 'fireball'), {}, { slot: 3 });
    expect(dice.options).toBeUndefined();
    expect(dice.later).toBeUndefined();
  });
});
