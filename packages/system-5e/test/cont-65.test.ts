import { averageOf } from '@grimoire/engine';
import { describe, expect, it } from 'vitest';
import { type SpellDef, spellDice } from '../src/index.ts';

type SpellInput = Pick<
  SpellDef,
  'id' | 'level' | 'damage' | 'healing' | 'healingEachTurn' | 'scaling' | 'upgrades'
>;

// CONT-65: a spell's growth and healing fields reach its dice. Each expected value is worked out by
// hand from the SRD numbers in CONT-05 §8 (5e-database `e6edf9a`, no text), never from a run.

const none = () => undefined;
/** The values every computed character has that a spell's dice read, at character `level`. */
function at(level: number) {
  return {
    level,
    'damage.spell.bonus': 0,
    'healing.spell.bonus': 0,
    'healing.spell.bonusPerLevel': 0,
    'healing.slot.bonus': 0,
    'healing.slot.bonusPerLevel': 0,
    'cantrip.upgrades': 0,
  } as const;
}
const formulas = (dice: { damage: readonly { formula: string }[] }) =>
  dice.damage.map(({ formula }) => formula);

/** SRD 5.1 Flame Blade: 3d6 at slot 2, and 1d6 more for every two slot levels above 2nd. */
const flameBlade: SpellInput = {
  id: 'srd-2014:spell/flame-blade',
  level: 2,
  damage: [{ formula: '3d6', type: 'fire' }],
  scaling: { kind: 'slot', formula: '1d6', every: 2 },
};

/** SRD 5.1 Flame Strike: 4d6 fire and 4d6 radiant at 5th; the caster picks which one grows. */
const flameStrike: SpellInput = {
  id: 'srd-2014:spell/flame-strike',
  level: 5,
  damage: [
    { formula: '4d6', type: 'fire' },
    { formula: '4d6', type: 'radiant' },
  ],
  scaling: {
    kind: 'slot',
    formula: '1d6',
    damageTypes: ['fire', 'radiant'],
    pickOne: true,
  },
};

const step = (atLevel: number, rest: object) => ({ atLevel, ...rest });
const AT = [5, 11, 17] as const;

describe('CONT-65 scaling.every', () => {
  it('joins once for every two slot levels above the spell: 3d6 at 2 and 3, 4d6 at 4, 6d6 at 8', () => {
    const rolled = (slot: number) => formulas(spellDice(flameBlade, at(5), { slot }));
    expect(rolled(2)).toEqual(['3d6']);
    expect(rolled(3)).toEqual(['3d6']);
    expect(rolled(4)).toEqual(['4d6']);
    expect(rolled(5)).toEqual(['4d6']);
    expect(rolled(6)).toEqual(['5d6']);
    expect(rolled(8)).toEqual(['6d6']);
    expect(rolled(9)).toEqual(['6d6']);
  });

  it('counts times as the steps taken, and 0 without a slot', () => {
    expect(spellDice(flameBlade, at(5), { slot: 8 }).times).toBe(3);
    expect(spellDice(flameBlade, at(5)).times).toBe(0);
  });

  it('is one step for each slot level without `every`', () => {
    const plain: SpellInput = { ...flameBlade, scaling: { kind: 'slot', formula: '1d6' } };
    expect(formulas(spellDice(plain, at(5), { slot: 4 }))).toEqual(['5d6']);
  });
});

describe('CONT-65 scaling.damageTypes and pickOne', () => {
  it('grows only the picked damage; the first listed one when none is picked', () => {
    const slot = 7;
    expect(formulas(spellDice(flameStrike, at(9), { slot }))).toEqual(['6d6', '4d6']);
    expect(formulas(spellDice(flameStrike, at(9), { slot, pick: 'fire' }))).toEqual(['6d6', '4d6']);
    const radiant = spellDice(flameStrike, at(9), { slot, pick: 'radiant' });
    expect(formulas(radiant)).toEqual(['4d6', '6d6']);
    expect(radiant.scaled).toEqual(['radiant']);
  });

  it('takes a pick that is not among the types as the first', () => {
    const dice = spellDice(flameStrike, at(9), { slot: 6, pick: 'cold' });
    expect(formulas(dice)).toEqual(['5d6', '4d6']);
    expect(dice.scaled).toEqual(['fire']);
  });

  it('grows every listed damage when the caster does not pick (SRD 5.2.1)', () => {
    const both: SpellInput = {
      ...flameStrike,
      scaling: { kind: 'slot', formula: '1d6', damageTypes: ['fire', 'radiant'] },
    };
    const dice = spellDice(both, at(9), { slot: 7 });
    expect(formulas(dice)).toEqual(['6d6', '6d6']);
    expect(dice.scaled).toEqual(['fire', 'radiant']);
  });

  it('warns when no damage has a listed type', () => {
    const dice = spellDice({ ...flameStrike, damage: [{ formula: '4d6', type: 'cold' }] }, at(9), {
      slot: 6,
    });
    expect(formulas(dice)).toEqual(['4d6']);
    expect(dice.warnings.map(({ code }) => code)).toEqual(['scalingWithoutRoll']);
  });
});

describe('CONT-65 a cantrip upgrades', () => {
  const eldritchBlast: SpellInput = {
    id: 'srd-2024:spell/eldritch-blast',
    level: 0,
    damage: [{ formula: '1d10', type: 'force' }],
    upgrades: AT.map((level, i) => step(level, { beams: i + 2 })),
  };
  it('gives 2, 3 and 4 beams at levels 5, 11 and 17, none before 5', () => {
    const beams = (level: number) => spellDice(eldritchBlast, at(level)).beams;
    expect([1, 4, 5, 10, 11, 16, 17, 20].map(beams)).toEqual([
      undefined,
      undefined,
      2,
      2,
      3,
      3,
      4,
      4,
    ]);
  });

  it("replaces Shillelagh's die: d10, d12, 2d6 at 5, 11, 17", () => {
    const shillelagh: SpellInput = {
      id: 'srd-2024:spell/shillelagh',
      level: 0,
      upgrades: AT.map((level, i) => step(level, { die: ['1d10', '1d12', '2d6'][i] })),
    };
    const die = (level: number) => spellDice(shillelagh, at(level)).die;
    expect([4, 5, 11, 17].map(die)).toEqual([undefined, '1d10', '1d12', '2d6']);
  });

  it("changes Spare the Dying's range: 30, 60, 120 feet from level 5", () => {
    const spare: SpellInput = {
      id: 'srd-2024:spell/spare-the-dying',
      level: 0,
      upgrades: AT.map((level, i) => step(level, { range: [30, 60, 120][i] })),
    };
    expect([4, 5, 11, 17].map((level) => spellDice(spare, at(level)).range)).toEqual([
      undefined,
      30,
      60,
      120,
    ]);
  });

  it("adds True Strike's radiant damage: nothing before 5, then 1d6, 2d6, 3d6", () => {
    const trueStrike: SpellInput = {
      id: 'srd-2024:spell/true-strike',
      level: 0,
      damage: [{ formula: '1d8', type: 'radiant' }],
      upgrades: AT.map((level, i) =>
        step(level, { extraDamage: { formula: `${i + 1}d6`, type: 'radiant' } }),
      ),
    };
    const rolled = (level: number) => formulas(spellDice(trueStrike, at(level)));
    expect(rolled(4)).toEqual(['1d8']);
    expect(rolled(5)).toEqual(['1d8', '1d6']);
    expect(rolled(10)).toEqual(['1d8', '1d6']);
    expect(rolled(11)).toEqual(['1d8', '2d6']);
    expect(rolled(17)).toEqual(['1d8', '3d6']);
  });

  it('reads the steps in the order of their levels, and each field from the last step that has it', () => {
    const mixed: SpellInput = {
      id: 'hb-test:spell/mixed',
      level: 0,
      upgrades: [step(11, { range: 60 }), step(5, { beams: 2, range: 30 })],
    };
    const dice = spellDice(mixed, at(12));
    expect([dice.beams, dice.range]).toEqual([2, 60]);
  });

  it('reads no upgrade, and warns, when the character has no level', () => {
    const { level: _, ...noLevel } = at(5);
    const dice = spellDice(eldritchBlast, noLevel);
    expect(dice.beams).toBeUndefined();
    expect(dice.warnings.map(({ code }) => code)).toContain('missingPath');
  });
});

describe('CONT-65 healing', () => {
  it("keeps Aid's hit point maximum kind and adds no hit point bonus to it", () => {
    const aid: SpellInput = {
      id: 'srd-2014:spell/aid',
      level: 2,
      healing: { formula: '5', kind: 'maxHp' },
      scaling: { kind: 'slot', formula: '5' },
    };
    const values = { ...at(5), 'healing.spell.bonus': 3, 'healing.slot.bonusPerLevel': 2 };
    const total = (slot: number) => {
      const { healing } = spellDice(aid, values, { slot });
      expect(healing?.kind).toBe('maxHp');
      return averageOf(healing?.formula ?? '', none).value;
    };
    // 5 at slot 2, then 5 more for each slot level above 2nd: 5, 10, 15, 40 at 2, 3, 4, 9.
    expect([2, 3, 4, 9].map(total)).toEqual([5, 10, 15, 40]);
  });

  it("passes Arcane Vigor's Hit Dice through", () => {
    const vigor: SpellInput = {
      id: 'srd-2024:spell/arcane-vigor',
      level: 2,
      healing: { formula: '2d6', kind: 'hp', hitDice: 2 },
    };
    expect(spellDice(vigor, at(5), { slot: 2 }).healing?.hitDice).toBe(2);
    expect(spellDice({ ...vigor, healing: { formula: '2d6', kind: 'hp' } }, at(5)).healing).toEqual(
      {
        formula: '2d6',
        kind: 'hp',
      },
    );
  });

  it("gives Regenerate's 1 hit point each turn beside its 4d8 + 15, and Heroism's modifier as temporary hit points", () => {
    const regenerate: SpellInput = {
      id: 'srd-2014:spell/regenerate',
      level: 7,
      healing: { formula: '4d8 + 15', kind: 'hp' },
      healingEachTurn: { formula: '1', kind: 'hp' },
    };
    const dice = spellDice(regenerate, at(13), { slot: 7 });
    expect(dice.healing?.formula).toBe('4d8 + 15');
    expect(dice.healingEachTurn).toEqual({ formula: '1', kind: 'hp' });
    const heroism: SpellInput = {
      id: 'srd-2014:spell/heroism',
      level: 1,
      healingEachTurn: { formula: '@mod', kind: 'tempHp' },
    };
    const each = spellDice(heroism, at(5), { slot: 1, stat: 'cha' }).healingEachTurn;
    expect(each).toEqual({ formula: '@abilities.cha.mod', kind: 'tempHp' });
    expect(spellDice(heroism, at(5)).warnings.map(({ code }) => code)).toEqual(['noCastingStat']);
  });
});
