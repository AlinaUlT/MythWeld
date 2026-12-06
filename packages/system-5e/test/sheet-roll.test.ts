import { compute, loadContentIndex } from '@grimoire/engine';
import { describe, expect, it } from 'vitest';
import {
  FIFTH_EDITION_SYSTEM,
  fifthEditionModule,
  fifthEditionRollTest,
  fifthEditionSituational,
  openFifthEditionCharacter,
  openFifthEditionPack,
  ROLL_TARGETS,
} from '../src/index.ts';
import { opened } from './golden/checks.ts';
import { goldenB, goldenB4, srd2024 } from './golden/index.ts';

// SHEET-39: what the roll dialog asks of the module. Golden B (SPEC §6.7) is a human fighter 1 with
// a greatsword (2d6) and chain mail; golden B4 adds Remarkable Athlete, whose advantage on
// Athletics and on initiative is in the steps of their modes (ENG-34). The feat below is made up.

const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened(openFifthEditionPack(srd2024))]);
const source = { pack: 'character' };

function computedFor(golden: typeof goldenB | typeof goldenB4, localEntities: unknown[] = []) {
  const character = opened(
    openFifthEditionCharacter({
      ...golden,
      localEntities,
      systemData: {
        ...golden.systemData,
        feats: [
          ...golden.systemData.feats,
          ...(localEntities as { id: string }[]).map(({ id }) => ({ id })),
        ],
      },
    }),
  );
  return compute(character, index, fifthEditionModule);
}

describe('SHEET-39 the test a number is', () => {
  const b = computedFor(goldenB);

  it('names each d20 test by its number’s path, its mode path and its targets', () => {
    expect(fifthEditionRollTest(b, 'checks.str.total')).toEqual({
      kind: 'check',
      bonus: 'checks.str.total',
      mode: 'checks.str.mode',
      targets: ROLL_TARGETS.check('str'),
      bonusTargets: ['checks.str.bonus', 'd20.all.bonus', 'checks.all.dice'],
      senseChecks: [
        { sense: 'sight', path: 'autoFail.check.sight' },
        { sense: 'hearing', path: 'autoFail.check.hearing' },
      ],
    });
    expect(fifthEditionRollTest(b, 'abilities.con.save')).toEqual({
      kind: 'save',
      bonus: 'abilities.con.save',
      mode: 'abilities.con.saveMode',
      targets: ROLL_TARGETS.save('con'),
      bonusTargets: ['abilities.con.saveBonus', 'saves.all.bonus', 'd20.all.bonus'],
      autoFail: 'autoFail.throw.con',
    });
    expect(fifthEditionRollTest(b, 'skills.athletics.total')).toEqual({
      kind: 'skill',
      bonus: 'skills.athletics.total',
      mode: 'skills.athletics.mode',
      targets: ROLL_TARGETS.skill('athletics', 'str'),
      bonusTargets: [
        'skills.athletics.bonus',
        'skills.all.bonus',
        'checks.str.bonus',
        'd20.all.bonus',
        'checks.all.dice',
      ],
      senseChecks: [
        { sense: 'sight', path: 'autoFail.check.sight' },
        { sense: 'hearing', path: 'autoFail.check.hearing' },
      ],
    });
    expect(fifthEditionRollTest(b, 'init.total')).toEqual({
      kind: 'init',
      bonus: 'init.total',
      mode: 'init.mode',
      targets: ROLL_TARGETS.init(),
      bonusTargets: ['init.bonus', 'checks.dex.bonus', 'd20.all.bonus', 'checks.all.dice'],
    });
  });

  it('reads a skill’s stat from its key path, not the skill’s own', () => {
    const moved = computedFor({
      ...goldenB,
      overrides: [{ path: 'skills.athletics.ability', value: 'cha' }],
    } as typeof goldenB);
    expect(fifthEditionRollTest(moved, 'skills.athletics.total')?.targets).toEqual(
      ROLL_TARGETS.skill('athletics', 'cha'),
    );
  });

  it('gives the greatsword attack its critical range and its damage: 2d6 and the sheet’s bonus', () => {
    expect(fifthEditionRollTest(b, 'attacks.greatsword.hit')).toEqual({
      kind: 'weaponAttack',
      bonus: 'attacks.greatsword.hit',
      mode: 'attacks.greatsword.mode',
      targets: ROLL_TARGETS.weaponAttack('melee', 'str'),
      bonusTargets: ['attack.weapon.melee.bonus', 'd20.all.bonus'],
      critRange: 'crit.range',
      name: { en: 'Greatsword' },
      damage: {
        dice: '2d6',
        bonus: 'attacks.greatsword.damage',
        path: 'attacks.greatsword.damage',
        bonusTargets: [
          'damage.weapon.melee.bonus',
          'damage.weapon.stat.str.bonus',
          'damage.weapon.melee.dice',
          'damage.weapon.melee.reroll',
          'damage.weapon.melee.heavy.reroll',
          'damage.weapon.melee.twoHanded.reroll',
          'damage.weapon.melee.floor',
          'damage.weapon.melee.heavy.floor',
          'damage.weapon.melee.twoHanded.floor',
        ],
      },
    });
  });

  it('gives no test for a number that does not roll, or a name Object has', () => {
    for (const path of ['ac.total', 'abilities.str.score', 'toString', 'constructor', '', 'prof']) {
      expect(fifthEditionRollTest(b, path), path).toBeUndefined();
    }
    expect(fifthEditionRollTest(b, 'attacks.nothing.hit')).toBeUndefined();
    expect(fifthEditionRollTest(b, 'skills.nothing.total')).toBeUndefined();
  });

  it('keeps the sources of Remarkable Athlete in the mode steps the dialog adds to', () => {
    const b4 = computedFor(goldenB4);
    expect(b4.values['skills.athletics.mode']).toBe(1);
    expect(b4.breakdown['skills.athletics.mode']?.map((step) => step.value)).toEqual([1]);
    expect(b.values['skills.athletics.mode']).toBe(0);
  });
});

describe('SHEET-39 the situational effects of a test', () => {
  const feat = {
    id: 'character:feat/wary',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Wary' },
    source,
    effects: [
      {
        id: 'poison',
        target: 'roll.save.con',
        op: 'advantage',
        value: true,
        situational: { en: 'against poison' },
        label: { en: 'Hardy' },
      },
      {
        id: 'all-saves',
        target: 'roll.save.all',
        op: 'disadvantage',
        value: true,
        situational: { en: 'in darkness' },
      },
      {
        id: 'other',
        target: 'roll.save.wis',
        op: 'advantage',
        value: true,
        situational: { en: 'x' },
      },
      { id: 'always', target: 'roll.save.con', op: 'advantage', value: true },
      { id: 'bonus', target: 'checks.con.bonus', op: 'add', value: 1, situational: { en: 'y' } },
    ],
  };
  const withFeat = computedFor(goldenB, [feat]);

  it('lists those naming one of the targets, in order, with their sign and words', () => {
    const found = fifthEditionSituational(withFeat, ROLL_TARGETS.save('con'));
    expect(found).toEqual([
      {
        part: 'character:feat/wary#poison',
        label: { en: 'Hardy' },
        situation: { en: 'against poison' },
        sign: 1,
      },
      {
        part: 'character:feat/wary#all-saves',
        label: { en: 'Wary' },
        situation: { en: 'in darkness' },
        sign: -1,
      },
    ]);
  });

  it('never applies a situational effect to the sheet’s own number', () => {
    expect(withFeat.values['abilities.con.saveMode']).toBe(1);
    expect(withFeat.breakdown['abilities.con.saveMode']).toHaveLength(1);
    expect(fifthEditionSituational(computedFor(goldenB), ROLL_TARGETS.save('con'))).toEqual([]);
  });
});

describe('CONT-144 the situational bonuses of a test', () => {
  // Athletics is proficient for golden B, at proficiency +2 (SPEC §6.7): a doubled bonus is 4, so
  // the effect's value, (2 - 1) * 2, is 2. Dueling's +2 reaches the greatsword's damage.
  const feat = {
    id: 'character:feat/doubled',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Doubled' },
    source,
    effects: [
      {
        id: 'athletics',
        target: 'skills.athletics.bonus',
        op: 'add',
        value: '(2 - @skills.athletics.prof) * @prof',
        situational: { en: 'On a check about stone' },
      },
      {
        id: 'duel',
        target: 'damage.weapon.melee.bonus',
        op: 'add',
        value: 2,
        situational: { en: 'one hand' },
        label: { en: 'Dueling' },
      },
      {
        id: 'other',
        target: 'skills.stealth.bonus',
        op: 'add',
        value: 5,
        situational: { en: 'x' },
      },
      {
        id: 'set',
        target: 'skills.athletics.bonus',
        op: 'set',
        value: 1,
        situational: { en: 'y' },
      },
    ],
  };
  const withFeat = computedFor(goldenB, [feat]);
  const skill = fifthEditionRollTest(withFeat, 'skills.athletics.total');
  const attack = fifthEditionRollTest(withFeat, 'attacks.greatsword.hit');

  it('lists an add to a bonus path of the d20, with its value read from the sheet', () => {
    expect(
      fifthEditionSituational(withFeat, skill?.targets ?? [], skill?.bonusTargets ?? []),
    ).toEqual([
      {
        part: 'character:feat/doubled#athletics',
        label: { en: 'Doubled' },
        situation: { en: 'On a check about stone' },
        amount: 2,
        to: 'd20',
      },
    ]);
  });

  it('lists an add to a bonus path of the damage as damage, and not for the d20', () => {
    const damage = attack?.damage?.bonusTargets ?? [];
    expect(
      fifthEditionSituational(withFeat, attack?.targets ?? [], attack?.bonusTargets ?? []),
    ).toEqual([]);
    expect(fifthEditionSituational(withFeat, attack?.targets ?? [], [], damage)).toEqual([
      {
        part: 'character:feat/doubled#duel',
        label: { en: 'Dueling' },
        situation: { en: 'one hand' },
        amount: 2,
        to: 'damage',
      },
    ]);
  });

  it('leaves the sheet’s numbers as they were', () => {
    const bare = computedFor(goldenB);
    expect(withFeat.values['skills.athletics.total']).toBe(bare.values['skills.athletics.total']);
    expect(withFeat.values['attacks.greatsword.damage']).toBe(
      bare.values['attacks.greatsword.damage'],
    );
  });
});

describe('CONT-94 the dice a hit adds', () => {
  // A melee hit that adds 2d8 is a situational add on `damage.weapon.melee.dice`: the dice are
  // offered as they are written, a flat add on the same kind of path keeps its number, and the
  // sheet's own damage number does not change.
  const smite = {
    id: 'character:feat/smiting',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Smiting' },
    source,
    effects: [
      {
        id: 'smite',
        target: 'damage.weapon.melee.dice',
        op: 'add',
        value: '2d8',
        situational: { en: 'On a melee hit' },
        label: { en: 'Smite' },
      },
      {
        id: 'flat',
        target: 'damage.weapon.melee.dice',
        op: 'add',
        value: 3,
        situational: { en: 'flat' },
      },
      {
        id: 'ranged',
        target: 'damage.weapon.ranged.dice',
        op: 'add',
        value: '1d6',
        situational: { en: 'ranged' },
      },
    ],
  };
  const withSmite = computedFor(goldenB, [smite]);
  const attack = fifthEditionRollTest(withSmite, 'attacks.greatsword.hit');

  it('lists the dice of a situational add on the dice target of the weapon kind', () => {
    expect(fifthEditionSituational(withSmite, [], [], attack?.damage?.bonusTargets ?? [])).toEqual([
      {
        part: 'character:feat/smiting#smite',
        label: { en: 'Smite' },
        situation: { en: 'On a melee hit' },
        to: 'damage',
        dice: '2d8',
      },
      {
        part: 'character:feat/smiting#flat',
        label: { en: 'Smiting' },
        situation: { en: 'flat' },
        amount: 3,
        to: 'damage',
      },
    ]);
  });

  it('leaves the damage number of the sheet as it was', () => {
    const bare = computedFor(goldenB);
    expect(withSmite.values['attacks.greatsword.damage']).toBe(
      bare.values['attacks.greatsword.damage'],
    );
  });
});

describe('CONT-110 the dice a hit adds that grow with a number', () => {
  // A count of dice is digits, so a number in braces is worked out first: `{1 + 2}d6` is `3d6`.
  // A text that takes dice away keeps its minus.
  const rider = {
    id: 'character:feat/rider',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Rider' },
    source,
    effects: [
      {
        id: 'grows',
        target: 'damage.weapon.melee.dice',
        op: 'add',
        value: '{1 + 2}d{2 * 3}',
        situational: { en: 'grows' },
      },
      {
        id: 'less',
        target: 'damage.weapon.melee.dice',
        op: 'add',
        value: '-1d6',
        situational: { en: 'less' },
      },
    ],
  };

  it('puts the worked-out number in the dice, and keeps a minus', () => {
    const computed = computedFor(goldenB, [rider]);
    const found = fifthEditionSituational(computed, [], [], ['damage.weapon.melee.dice']);
    expect(found.map((each) => ('dice' in each ? each.dice : undefined))).toEqual(['3d6', '-1d6']);
  });
});
