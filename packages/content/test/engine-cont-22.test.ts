import { type Computed, compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionModule,
  longRest,
  openFifthEditionPack,
  shortRest,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import {
  done,
  refused,
  resource,
  stamp,
  withTrackers,
} from '../../system-5e/test/action-checks.ts';
import { goldenA, goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-22: the Barbarian's levels 1 to 5 in the real built packs. The numbers are the SRDs': Rage is
// 2 uses (3 from level 3) with +2 damage, back on a long rest (SRD 5.2.1: a short rest gives one
// back); Unarmored Defense is 10 + Dexterity + Constitution; Fast Movement is +10 feet without heavy
// armor; Danger Sense and Reckless Attack give advantage; SRD 5.2.1's weapon mastery is 2 kinds of
// melee weapons, 3 from level 4.

function indexOf(ruleset: '2014' | '2024') {
  const built = buildEntities(ruleset);
  expect(built.problems).toEqual([]);
  const { entities: _mini, ...header } = ruleset === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({ ...header, entities: built.entities });
  if (!opened.ok) throw new Error(opened.message);
  return { built, index: loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index };
}

const old = indexOf('2014');
const recent = indexOf('2024');

const hpFor = (level: number) => ['max', ...Array(level - 1).fill('avg')];

interface Options {
  /** Dexterity and Constitution base scores. */
  dex?: number;
  con?: number;
  /** Worn gear: the golden's own (chain mail, a shield, a weapon) unless `gear` is given. */
  gear?: 'none' | 'shield' | 'weapon';
  spent?: Record<string, number>;
  picks?: Record<string, string[]>;
  toggles?: Record<string, boolean>;
}

function barbarian(
  golden: typeof goldenA | typeof goldenB,
  ruleset: '2014' | '2024',
  level: number,
  { dex = 14, con = 14, gear, spent, picks, toggles }: Options = {},
) {
  const inventory =
    gear === undefined
      ? golden.systemData.inventory
      : golden.systemData.inventory.filter((row) =>
          gear === 'none'
            ? false
            : gear === 'shield'
              ? row.itemId?.endsWith('/shield') === true
              : !/\/(chain-mail|shield)$/.test(row.itemId ?? ''),
        );
  const base = withTrackers(
    golden,
    { resources: spent ?? {} },
    {
      abilities: { base: { ...golden.abilities.base, dex, con } },
      choices: { ...golden.choices, ...picks },
      state: { ...golden.state, toggles: toggles ?? {} },
      systemData: {
        ...golden.systemData,
        inventory,
        classes: [{ id: `srd-${ruleset}:class/barbarian`, level, hp: hpFor(level) }],
      },
    },
  );
  return base;
}

const barbarianA = (level: number, options?: Options) => barbarian(goldenA, '2014', level, options);
const barbarianB = (level: number, options?: Options) =>
  barbarian(goldenB, '2024', level, { con: 15, ...options });

const run = (character: FifthEditionCharacter, index: typeof old.index) =>
  compute(character, index, fifthEditionModule);

const max = (result: Computed<FifthEditionEntity>, key: string) =>
  result.values[`resources.${key}.max`];

const activationOf = (built: typeof old.built, id: string) => {
  const entity = built.entities.find((each) => each.id === id);
  return entity?.type === 'feature' ? entity.activation : undefined;
};

const RAGE_A = 'srd-2014:feature/rage';
const RAGE_B = 'srd-2024:feature/barbarian-rage';
const raging = (id: string) =>
  Object.fromEntries(
    [
      'resist-bludgeoning',
      'resist-piercing',
      'resist-slashing',
      'rage-damage',
      'strength-checks',
      'strength-saves',
    ].map((part) => [`${id}#${part}`, true]),
  );

describe('CONT-22 the Barbarian of SRD 5.1, levels 1 to 5', () => {
  it("starts from Dexterity 14 and Constitution 16 (base 14 and the hill dwarf's +2)", () => {
    const result = run(barbarianA(1), old.index);
    expect(result.values['abilities.dex.score']).toBe(14);
    expect(result.values['abilities.con.score']).toBe(16);
  });

  it('has 2 rages at levels 1 and 2 and 3 at levels 3 to 5, back on a long rest only', () => {
    expect([1, 2, 3, 4, 5].map((level) => max(run(barbarianA(level), old.index), 'rage'))).toEqual([
      2, 2, 3, 3, 3,
    ]);
    const spent = barbarianA(3, { spent: { rage: 2 } });
    expect(refused(shortRest(spent, old.index, {}, stamp))).toMatchObject({ code: 'unchanged' });
    const long = done(spent, longRest(spent, old.index, stamp));
    expect(long.entry.changes).toContainEqual({ path: resource('rage'), before: 2, after: 0 });
  });

  it('gives nothing while the rage is off: no resistance, no damage, no advantage', () => {
    const result = run(barbarianA(1, { gear: 'none' }), old.index);
    for (const type of ['bludgeoning', 'piercing', 'slashing']) {
      expect(result.values[`defenses.resist.${type}`] ?? 0).toBe(0);
    }
    expect(result.values['damage.weapon.stat.str.bonus']).toBe(0);
    expect(result.values['checks.str.mode'] ?? 0).toBe(0);
    expect(result.values['abilities.str.saveMode'] ?? 0).toBe(0);
  });

  it('gives the rage: resistance to the three physical types, +2 damage, Strength advantage', () => {
    const result = run(barbarianA(1, { gear: 'none', toggles: raging(RAGE_A) }), old.index);
    for (const type of ['bludgeoning', 'piercing', 'slashing']) {
      expect(result.values[`defenses.resist.${type}`], type).toBe(1);
    }
    expect(result.values['damage.weapon.stat.str.bonus']).toBe(2);
    expect(result.values['checks.str.mode']).toBe(1);
    expect(result.values['abilities.str.saveMode']).toBe(1);
  });

  it('gives the rage nothing in heavy armor (golden A wears chain mail)', () => {
    const result = run(barbarianA(1, { toggles: raging(RAGE_A) }), old.index);
    expect(result.values['armor.heavy']).toBe(1);
    expect(result.values['defenses.resist.slashing'] ?? 0).toBe(0);
    expect(result.values['damage.weapon.stat.str.bonus']).toBe(0);
    const off = run(barbarianA(1), old.index);
    expect(result.values['abilities.str.saveMode']).toBe(off.values['abilities.str.saveMode']);
    expect(result.values['checks.str.mode']).toBe(off.values['checks.str.mode']);
  });

  it('has Unarmored Defense: 10 + Dex 2 + Con 3 = 15, 17 with a shield, and nothing in armor', () => {
    const bare = run(barbarianA(1, { gear: 'none' }), old.index);
    expect(bare.values['abilities.dex.mod']).toBe(2);
    expect(bare.values['abilities.con.mod']).toBe(3);
    expect(bare.values['ac.total']).toBe(15);
    expect(
      bare.breakdown['ac.base']?.some(
        (step) =>
          'part' in step &&
          step.part === 'srd-2014:feature/barbarian-unarmored-defense#armor-class',
      ),
    ).toBe(true);
    expect(run(barbarianA(1, { gear: 'shield' }), old.index).values['ac.total']).toBe(17);
    // Chain mail (16) and a shield (+2): the armor's own number, the formula adds nothing.
    expect(run(barbarianA(1), old.index).values['ac.total']).toBe(18);
  });

  it('has Fast Movement at level 5: +10 feet, not in heavy armor', () => {
    const walk = (level: number, gear?: Options['gear']) =>
      run(barbarianA(level, { gear }), old.index).values['speed.walk'];
    const base = Number(walk(4, 'none'));
    expect(walk(5, 'none')).toBe(base + 10);
    expect(walk(5)).toBe(Number(walk(4)));
  });

  it('has Reckless Attack from level 2: melee attack advantage once the person says so', () => {
    const toggles = { 'srd-2014:feature/reckless-attack#attacks': true };
    expect(
      run(barbarianA(1, { gear: 'weapon', toggles }), old.index).values['attacks.warhammer.mode'] ??
        0,
    ).toBe(0);
    expect(
      run(barbarianA(2, { gear: 'weapon' }), old.index).values['attacks.warhammer.mode'] ?? 0,
    ).toBe(0);
    expect(
      run(barbarianA(2, { gear: 'weapon', toggles }), old.index).values['attacks.warhammer.mode'],
    ).toBe(1);
    // CONT-99: and attack rolls against the Barbarian have advantage, by the second switch.
    const against = { 'srd-2014:feature/reckless-attack#attacked': true };
    expect(run(barbarianA(2, { toggles }), old.index).values['attacked.mode'] ?? 0).toBe(0);
    expect(run(barbarianA(2, { toggles: against }), old.index).values['attacked.mode']).toBe(1);
  });

  it('has Danger Sense from level 2 as a situational Dexterity-save advantage', () => {
    const effects = (id: string) => {
      const entity = old.built.entities.find((each) => each.id === id);
      return entity?.type === 'feature' ? entity.effects : undefined;
    };
    expect(effects('srd-2014:feature/danger-sense')).toMatchObject([
      { target: 'roll.save.dex', op: 'advantage', situational: expect.anything() },
    ]);
  });

  it('keeps the activations: Rage is a bonus action', () => {
    expect(activationOf(old.built, RAGE_A)).toBe('bonus');
  });

  it('mechanizes the features of levels 1, 2 and 5 that have words to compute', () => {
    const manual = old.built.entities
      .filter((each) => each.type === 'feature' && each.meta?.manual !== true)
      .map((each) => each.id);
    expect(manual).toEqual(
      expect.arrayContaining([
        RAGE_A,
        'srd-2014:feature/barbarian-unarmored-defense',
        'srd-2014:feature/reckless-attack',
        'srd-2014:feature/danger-sense',
        'srd-2014:feature/fast-movement',
      ]),
    );
  });
});

describe('CONT-22 the Barbarian of SRD 5.2.1, levels 1 to 5', () => {
  it('has 2 rages at levels 1 and 2 and 3 at levels 3 to 5', () => {
    expect(
      [1, 2, 3, 4, 5].map((level) => max(run(barbarianB(level), recent.index), 'rage')),
    ).toEqual([2, 2, 3, 3, 3]);
  });

  it('gives one rage back on a short rest and all of them on a long rest', () => {
    const spent = barbarianB(3, { spent: { rage: 3 } });
    const short = done(spent, shortRest(spent, recent.index, {}, stamp));
    expect(short.entry.changes).toEqual([{ path: resource('rage'), before: 3, after: 2 }]);
    const long = done(spent, longRest(spent, recent.index, stamp));
    expect(long.entry.changes).toContainEqual({ path: resource('rage'), before: 3, after: 0 });
  });

  it('gives the rage: resistance, +2 damage, Strength advantage, none in heavy armor', () => {
    const on = run(barbarianB(1, { gear: 'none', toggles: raging(RAGE_B) }), recent.index);
    for (const type of ['bludgeoning', 'piercing', 'slashing']) {
      expect(on.values[`defenses.resist.${type}`], type).toBe(1);
    }
    expect(on.values['damage.weapon.stat.str.bonus']).toBe(2);
    expect(on.values['checks.str.mode']).toBe(1);
    expect(on.values['abilities.str.saveMode']).toBe(1);
    const heavy = run(barbarianB(1, { toggles: raging(RAGE_B) }), recent.index);
    expect(heavy.values['armor.heavy']).toBe(1);
    expect(heavy.values['damage.weapon.stat.str.bonus']).toBe(0);
    expect(heavy.values['defenses.resist.piercing'] ?? 0).toBe(0);
  });

  it("has Unarmored Defense: 10 + Dex 2 + Con 3 = 15, and the armor's own number in armor", () => {
    const bare = run(barbarianB(1, { gear: 'none' }), recent.index);
    expect(bare.values['abilities.dex.score']).toBe(14);
    expect(bare.values['abilities.con.score']).toBe(16);
    expect(bare.values['ac.total']).toBe(15);
    // Chain mail's 16, which the formula does not add to.
    expect(run(barbarianB(1), recent.index).values['ac.total']).toBe(16);
  });

  it('has Fast Movement at level 5: +10 feet, not in heavy armor', () => {
    const walk = (level: number, gear?: Options['gear']) =>
      run(barbarianB(level, { gear }), recent.index).values['speed.walk'];
    const base = Number(walk(4, 'none'));
    expect(walk(5, 'none')).toBe(base + 10);
    expect(walk(5)).toBe(Number(walk(4)));
  });

  it('has Reckless Attack from level 2 behind a switch', () => {
    const toggles = { 'srd-2024:feature/barbarian-reckless-attack#attacks': true };
    expect(
      run(barbarianB(2, { gear: 'weapon' }), recent.index).values['attacks.greatsword.mode'] ?? 0,
    ).toBe(0);
    expect(
      run(barbarianB(2, { gear: 'weapon', toggles }), recent.index).values[
        'attacks.greatsword.mode'
      ],
    ).toBe(1);
    const against = { 'srd-2024:feature/barbarian-reckless-attack#attacked': true };
    expect(run(barbarianB(2, { toggles }), recent.index).values['attacked.mode'] ?? 0).toBe(0);
    expect(run(barbarianB(2, { toggles: against }), recent.index).values['attacked.mode']).toBe(1);
  });

  it('has Danger Sense: Dexterity-save advantage from level 2, gone while incapacitated', () => {
    const bare = (level: number) => barbarianB(level, { gear: 'none' });
    expect(run(bare(1), recent.index).values['abilities.dex.saveMode'] ?? 0).toBe(0);
    expect(run(bare(2), recent.index).values['abilities.dex.saveMode']).toBe(1);
    const down = bare(2);
    const incapacitated = {
      ...down,
      state: {
        ...down.state,
        conditions: [{ id: 'srd-2024:condition/incapacitated', level: 1 }],
      },
    } as FifthEditionCharacter;
    expect(run(incapacitated, recent.index).values['abilities.dex.saveMode'] ?? 0).toBe(0);
  });

  it('offers two weapon masteries from the melee weapons, a third from level 4', () => {
    const part = 'srd-2024:feature/barbarian-weapon-mastery#kinds';
    const result = run(barbarianB(1), recent.index);
    const choice = result.pendingChoices.find((each) => each.part === part);
    const melee = recent.built.entities.filter(
      (each) => each.type === 'item' && each.tags?.includes('melee') && each.category === 'weapon',
    );
    // 10 simple and 18 martial melee weapons, counted by hand from the SRD's weapon table.
    expect(melee).toHaveLength(28);
    expect(choice?.options).toHaveLength(28);
    expect(choice?.options).toContain('greataxe');
    expect(choice?.options).not.toContain('longbow');
    const picked = run(barbarianB(1, { picks: { [part]: ['greataxe', 'handaxe'] } }), recent.index);
    expect(picked.pendingChoices.some((each) => each.part === part)).toBe(false);
    expect(
      picked.proficiencies.filter(({ category }) => category === 'mastery').map(({ key }) => key),
    ).toEqual(['greataxe', 'handaxe']);
    const more = 'srd-2024:feature/barbarian-weapon-mastery#more-kinds';
    expect(run(barbarianB(3), recent.index).pendingChoices.some((each) => each.part === more)).toBe(
      false,
    );
    expect(run(barbarianB(4), recent.index).pendingChoices.some((each) => each.part === more)).toBe(
      true,
    );
  });

  it('keeps the activation: Rage is a bonus action', () => {
    expect(activationOf(recent.built, RAGE_B)).toBe('bonus');
  });
});
