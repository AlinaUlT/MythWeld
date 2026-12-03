import { type Computed, compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionModule,
  fifthEditionSpells,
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

// CONT-28: the Paladin's levels 1 to 5 in the real built packs (the import merged with the files in
// `mechanics/`). The numbers are the SRDs': Divine Sense is 1 + the Charisma modifier uses (SRD 5.1,
// a long rest gives them back); Lay on Hands is a pool of 5 x the Paladin level (both editions);
// Channel Divinity is 1 use in SRD 5.1 (a short or long rest) and 2 in SRD 5.2.1 (a short rest gives
// one back, a long rest all); SRD 5.2.1's Paladin's Smite and Faithful Steed are one free cast each.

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
  cha?: number;
  oath?: boolean;
  spent?: Record<string, number>;
  picks?: Record<string, string[]>;
  toggles?: Record<string, boolean>;
}

/** Golden A's person as a paladin of SRD 5.1 at `level`, with the Oath of Devotion from level 3. */
function paladinA(level: number, { cha, oath = true, spent, picks, toggles }: Options = {}) {
  const base = withTrackers(
    goldenA,
    { resources: spent ?? {} },
    {
      abilities: { base: { ...goldenA.abilities.base, ...(cha !== undefined && { cha }) } },
      choices: { ...goldenA.choices, ...picks },
      systemData: {
        ...goldenA.systemData,
        classes: [
          {
            id: 'srd-2014:class/paladin',
            ...(oath && level >= 3 && { subclass: 'srd-2014:subclass/devotion' }),
            level,
            hp: hpFor(level),
          },
        ],
      },
    },
  );
  return withToggles(base, toggles);
}

/** Golden B's person as a paladin of SRD 5.2.1 at `level`, with the Oath of Devotion from level 3. */
function paladinB(level: number, { cha, spent, picks, toggles }: Options = {}) {
  const base = withTrackers(
    goldenB,
    { resources: spent ?? {} },
    {
      abilities: { base: { ...goldenB.abilities.base, ...(cha !== undefined && { cha }) } },
      choices: { ...goldenB.choices, ...picks },
      systemData: {
        ...goldenB.systemData,
        classes: [
          {
            id: 'srd-2024:class/paladin',
            ...(level >= 3 && { subclass: 'srd-2024:subclass/oath-of-devotion' }),
            level,
            hp: hpFor(level),
          },
        ],
      },
    },
  );
  return withToggles(base, toggles);
}

function withToggles(character: FifthEditionCharacter, toggles: Record<string, boolean> = {}) {
  return { ...character, state: { ...character.state, toggles } };
}

const run = (character: FifthEditionCharacter, index: typeof old.index) =>
  compute(character, index, fifthEditionModule);

const max = (result: Computed<FifthEditionEntity>, key: string) =>
  result.values[`resources.${key}.max`];

const preparedAt = (character: FifthEditionCharacter, index: typeof old.index) =>
  fifthEditionSpells(character, run(character, index))
    .granted.filter(({ alwaysPrepared }) => alwaysPrepared)
    .map(({ spell }) => spell.replace(/^srd-\d{4}:spell\//, ''));

const activationOf = (built: typeof old.built, id: string) => {
  const entity = built.entities.find((each) => each.id === id);
  return entity?.type === 'feature' ? entity.activation : undefined;
};

describe('CONT-28 the Paladin of SRD 5.1, levels 1 to 5', () => {
  it('starts from a Charisma the test sets: 16, 8 and 10', () => {
    for (const cha of [16, 8, 10]) {
      expect(run(paladinA(1, { cha }), old.index).values['abilities.cha.score']).toBe(cha);
    }
  });

  it("has Divine Sense's 1 + the Charisma modifier uses: 4 at 16, 0 at 8, 1 at 10", () => {
    expect(max(run(paladinA(1, { cha: 16 }), old.index), 'divineSense')).toBe(4);
    expect(max(run(paladinA(1, { cha: 8 }), old.index), 'divineSense')).toBe(0);
    expect(max(run(paladinA(1, { cha: 10 }), old.index), 'divineSense')).toBe(1);
  });

  it('gives Divine Sense back on a long rest only', () => {
    const spent = paladinA(1, { cha: 16, spent: { divineSense: 3 } });
    expect(refused(shortRest(spent, old.index, {}, stamp))).toMatchObject({ code: 'unchanged' });
    const long = done(spent, longRest(spent, old.index, stamp));
    expect(long.entry.changes).toContainEqual({
      path: resource('divineSense'),
      before: 3,
      after: 0,
    });
  });

  it("has Lay on Hands' pool of 5 hit points a level: 5 at level 1, 10 at 2, 25 at 5", () => {
    expect(max(run(paladinA(1), old.index), 'layOnHands')).toBe(5);
    expect(max(run(paladinA(2), old.index), 'layOnHands')).toBe(10);
    expect(max(run(paladinA(5), old.index), 'layOnHands')).toBe(25);
    const spent = paladinA(5, { spent: { layOnHands: 20 } });
    const long = done(spent, longRest(spent, old.index, stamp));
    expect(long.entry.changes).toContainEqual({
      path: resource('layOnHands'),
      before: 20,
      after: 0,
    });
  });

  it('has one Channel Divinity use from level 3, back on a short rest, and its options act', () => {
    for (const level of [1, 2]) {
      expect(max(run(paladinA(level), old.index), 'channelDivinity')).toBeUndefined();
    }
    for (const level of [3, 4, 5]) {
      expect(max(run(paladinA(level), old.index), 'channelDivinity'), `level ${level}`).toBe(1);
    }
    const spent = paladinA(3, { spent: { channelDivinity: 1 } });
    const rested = done(spent, shortRest(spent, old.index, {}, stamp));
    expect(rested.entry.changes).toEqual([
      { path: resource('channelDivinity'), before: 1, after: 0 },
    ]);
    for (const slug of ['channel-divinity-sacred-weapon', 'channel-divinity-turn-the-unholy']) {
      expect(activationOf(old.built, `srd-2014:feature/${slug}`)).toBe('action');
    }
    expect(activationOf(old.built, 'srd-2014:feature/divine-sense')).toBe('action');
    expect(activationOf(old.built, 'srd-2014:feature/lay-on-hands')).toBe('action');
  });

  it('prepares the Oath of Devotion spells from the oath: two at level 3, two more at 5', () => {
    expect(preparedAt(paladinA(2), old.index)).toEqual([]);
    expect(preparedAt(paladinA(3), old.index)).toEqual([
      'protection-from-evil-and-good',
      'sanctuary',
    ]);
    expect(preparedAt(paladinA(5), old.index)).toEqual([
      'protection-from-evil-and-good',
      'sanctuary',
      'lesser-restoration',
      'zone-of-truth',
    ]);
  });

  it('gives the Defense style +1 to Armor Class while armor is worn', () => {
    const key = 'srd-2014:feature/paladin-fighting-style#subfeatures';
    const pick = (slug: string) => ({
      picks: { [key]: [`srd-2014:feature/fighting-style-${slug}`] },
    });
    const none = run(paladinA(2), old.index);
    const defense = run(paladinA(2, pick('defense')), old.index);
    expect(none.values['armor.worn']).toBe(1);
    expect(defense.values['ac.total']).toBe(Number(none.values['ac.total']) + 1);
    expect(
      defense.breakdown['ac.bonus']?.map((step) => ('part' in step ? step.part : '')),
    ).toContain('srd-2014:feature/fighting-style-defense#armor-class');
    const other = run(paladinA(2, pick('protection')), old.index);
    expect(other.values['ac.total']).toBe(none.values['ac.total']);
  });

  it('gives the Dueling style +2 damage once the person says one hand, and not before', () => {
    const key = 'srd-2014:feature/paladin-fighting-style#subfeatures';
    const picks = { [key]: ['srd-2014:feature/fighting-style-dueling'] };
    const off = run(paladinA(2, { picks }), old.index);
    expect(off.values['damage.weapon.melee.bonus']).toBe(0);
    const on = run(
      paladinA(2, {
        picks,
        toggles: { 'srd-2014:feature/fighting-style-dueling#damage': true },
      }),
      old.index,
    );
    expect(on.values['damage.weapon.melee.bonus']).toBe(2);
  });

  it('mechanizes these features of the class', () => {
    expect([...old.built.mechanized].sort()).toEqual(
      expect.arrayContaining([
        'srd-2014:feature/channel-divinity',
        'srd-2014:feature/channel-divinity-sacred-weapon',
        'srd-2014:feature/channel-divinity-turn-the-unholy',
        'srd-2014:feature/divine-sense',
        'srd-2014:feature/fighting-style-defense',
        'srd-2014:feature/fighting-style-dueling',
        'srd-2014:feature/lay-on-hands',
      ]),
    );
  });
});

describe('CONT-28 the Paladin of SRD 5.2.1, levels 1 to 5', () => {
  it("has Lay on Hands' pool of 5 hit points a level: 5 at level 1, 25 at 5, back on a long rest", () => {
    expect(max(run(paladinB(1), recent.index), 'layOnHands')).toBe(5);
    expect(max(run(paladinB(5), recent.index), 'layOnHands')).toBe(25);
    const spent = paladinB(2, { spent: { layOnHands: 7 } });
    const long = done(spent, longRest(spent, recent.index, stamp));
    expect(long.entry.changes).toContainEqual({
      path: resource('layOnHands'),
      before: 7,
      after: 0,
    });
    expect(activationOf(recent.built, 'srd-2024:feature/paladin-lay-on-hands')).toBe('bonus');
  });

  it('offers two weapon masteries from the 38 weapons the Paladin is proficient with', () => {
    const part = 'srd-2024:feature/paladin-weapon-mastery#weapon-mastery';
    const result = run(paladinB(1), recent.index);
    const choice = result.pendingChoices.find((each) => each.part === part);
    expect(choice?.options).toHaveLength(38);
    expect(choice?.options).toContain('longsword');
    expect(choice?.options).toContain('javelin');
    const picked = run(paladinB(1, { picks: { [part]: ['longsword', 'javelin'] } }), recent.index);
    expect(picked.pendingChoices.some((each) => each.part === part)).toBe(false);
    expect(
      picked.proficiencies.filter(({ category }) => category === 'mastery').map(({ key }) => key),
    ).toEqual(['longsword', 'javelin']);
  });

  it('offers the four Fighting Style feats at level 2, none at level 1', () => {
    const part = 'srd-2024:feature/paladin-fighting-style#fighting-style';
    const at = (level: number) =>
      run(paladinB(level), recent.index).pendingChoices.find((each) => each.part === part);
    expect(at(1)).toBeUndefined();
    expect([...(at(2)?.options ?? [])].sort()).toEqual([
      'srd-2024:feat/archery',
      'srd-2024:feat/defense',
      'srd-2024:feat/great-weapon-fighting',
      'srd-2024:feat/two-weapon-fighting',
    ]);
  });

  it("always prepares Divine Smite from level 2, one cast without a slot a long rest (Paladin's Smite)", () => {
    expect(preparedAt(paladinB(1), recent.index)).toEqual([]);
    expect(preparedAt(paladinB(2), recent.index)).toEqual(['divine-smite']);
    expect(max(run(paladinB(1), recent.index), 'paladinsSmite')).toBeUndefined();
    expect(max(run(paladinB(2), recent.index), 'paladinsSmite')).toBe(1);
    const spent = paladinB(2, { spent: { paladinsSmite: 1 } });
    expect(refused(shortRest(spent, recent.index, {}, stamp))).toMatchObject({ code: 'unchanged' });
    const long = done(spent, longRest(spent, recent.index, stamp));
    expect(long.entry.changes).toContainEqual({
      path: resource('paladinsSmite'),
      before: 1,
      after: 0,
    });
  });

  it('has two Channel Divinity uses from level 3: a short rest gives one, a long rest all', () => {
    for (const level of [1, 2]) {
      expect(max(run(paladinB(level), recent.index), 'channelDivinity')).toBeUndefined();
    }
    for (const level of [3, 4, 5]) {
      expect(max(run(paladinB(level), recent.index), 'channelDivinity'), `level ${level}`).toBe(2);
    }
    const spent = paladinB(3, { spent: { channelDivinity: 2 } });
    const short = done(spent, shortRest(spent, recent.index, {}, stamp));
    expect(short.entry.changes).toEqual([
      { path: resource('channelDivinity'), before: 2, after: 1 },
    ]);
    const long = done(spent, longRest(spent, recent.index, stamp));
    expect(long.entry.changes).toContainEqual({
      path: resource('channelDivinity'),
      before: 2,
      after: 0,
    });
    expect(activationOf(recent.built, 'srd-2024:feature/paladin-channel-divinity')).toBe('bonus');
    expect(activationOf(recent.built, 'srd-2024:feature/devotion-sacred-weapon')).toBe('free');
  });

  it('always prepares Find Steed from level 5, one free cast a long rest (Faithful Steed)', () => {
    expect(preparedAt(paladinB(4), recent.index)).not.toContain('find-steed');
    expect(preparedAt(paladinB(5), recent.index)).toContain('find-steed');
    expect(max(run(paladinB(4), recent.index), 'faithfulSteed')).toBeUndefined();
    expect(max(run(paladinB(5), recent.index), 'faithfulSteed')).toBe(1);
  });

  it('prepares the Oath of Devotion spells: two at level 3, two more at 5', () => {
    const oath = (level: number) =>
      preparedAt(paladinB(level), recent.index).filter(
        (spell) => !['divine-smite', 'find-steed'].includes(spell),
      );
    expect(oath(2)).toEqual([]);
    expect(oath(3)).toEqual(['protection-from-evil-and-good', 'shield-of-faith']);
    expect(oath(5)).toEqual([
      'protection-from-evil-and-good',
      'shield-of-faith',
      'aid',
      'zone-of-truth',
    ]);
  });

  it('mechanizes these features of the class', () => {
    expect([...recent.built.mechanized].sort()).toEqual(
      expect.arrayContaining([
        'srd-2024:feature/devotion-oath-of-devotion-spells',
        'srd-2024:feature/devotion-sacred-weapon',
        'srd-2024:feature/paladin-channel-divinity',
        'srd-2024:feature/paladin-faithful-steed',
        'srd-2024:feature/paladin-fighting-style',
        'srd-2024:feature/paladin-lay-on-hands',
        'srd-2024:feature/paladin-paladins-smite',
        'srd-2024:feature/paladin-weapon-mastery',
      ]),
    );
  });
});
