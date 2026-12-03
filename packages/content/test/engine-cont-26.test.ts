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

// CONT-26: the Fighter's levels 1 to 5 in the real built packs (the import merged with the files in
// `mechanics/`). The numbers are the SRDs': Second Wind is one use back on a short rest (SRD 5.1) or
// 2 uses, 3 from level 4, a short rest giving one back and a long rest all (SRD 5.2.1); Action Surge
// is one use back on a short rest from level 2; Improved Critical is a critical hit on 19 or 20.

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
  champion?: boolean;
  spent?: Record<string, number>;
  picks?: Record<string, string[]>;
  /** Choices of golden B to take away, so the choice is pending again. */
  clear?: string[];
  toggles?: Record<string, boolean>;
}

/** Golden A's person as a fighter of SRD 5.1 at `level`, a Champion from level 3 when asked. */
function fighterA(level: number, { champion, spent, picks, toggles }: Options = {}) {
  const base = withTrackers(
    goldenA,
    { resources: spent ?? {} },
    {
      choices: { ...goldenA.choices, ...picks },
      systemData: {
        ...goldenA.systemData,
        classes: [
          {
            id: 'srd-2014:class/fighter',
            ...(champion && level >= 3 && { subclass: 'srd-2014:subclass/champion' }),
            level,
            hp: hpFor(level),
          },
        ],
      },
    },
  );
  return withToggles(base, toggles);
}

/** Golden B's person (a fighter of SRD 5.2.1) at `level`, a Champion from level 3 when asked. */
function fighterB(level: number, { champion, spent, picks, clear = [], toggles }: Options = {}) {
  const base = withTrackers(
    goldenB,
    { resources: spent ?? {} },
    {
      choices: {
        ...Object.fromEntries(
          Object.entries(goldenB.choices).filter(([key]) => !clear.includes(key)),
        ),
        ...picks,
      },
      systemData: {
        ...goldenB.systemData,
        classes: [
          {
            id: 'srd-2024:class/fighter',
            ...(champion && level >= 3 && { subclass: 'srd-2024:subclass/champion' }),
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

const activationOf = (built: typeof old.built, id: string) => {
  const entity = built.entities.find((each) => each.id === id);
  return entity?.type === 'feature' ? entity.activation : undefined;
};

const partsOf = (result: Computed<FifthEditionEntity>, path: string) =>
  result.breakdown[path]?.map((step) => ('part' in step ? step.part : ''));

describe('CONT-26 the Fighter of SRD 5.1, levels 1 to 5', () => {
  it('has Second Wind: 1 use at levels 1 to 5, back on a short rest, a bonus action', () => {
    for (const level of [1, 2, 3, 4, 5]) {
      expect(max(run(fighterA(level), old.index), 'secondWind'), `level ${level}`).toBe(1);
    }
    const spent = fighterA(1, { spent: { secondWind: 1 } });
    const rested = done(spent, shortRest(spent, old.index, {}, stamp));
    expect(rested.entry.changes).toEqual([{ path: resource('secondWind'), before: 1, after: 0 }]);
    expect(activationOf(old.built, 'srd-2014:feature/second-wind')).toBe('bonus');
  });

  it('has Action Surge from level 2: 1 use, back on a short rest, a free activation', () => {
    expect(max(run(fighterA(1), old.index), 'actionSurge')).toBeUndefined();
    for (const level of [2, 3, 4, 5]) {
      expect(max(run(fighterA(level), old.index), 'actionSurge'), `level ${level}`).toBe(1);
    }
    const spent = fighterA(2, { spent: { actionSurge: 1 } });
    const rested = done(spent, shortRest(spent, old.index, {}, stamp));
    expect(rested.entry.changes).toEqual([{ path: resource('actionSurge'), before: 1, after: 0 }]);
    const none = fighterA(2, { spent: { actionSurge: 0 } });
    expect(refused(shortRest(none, old.index, {}, stamp))).toMatchObject({ code: 'unchanged' });
    expect(activationOf(old.built, 'srd-2014:feature/action-surge-1-use')).toBe('free');
  });

  it("gives the Defense style +1 to Armor Class while armor is worn, and only that pick's", () => {
    const key = 'srd-2014:feature/fighter-fighting-style#subfeatures';
    const pick = (slug: string) => ({
      picks: { [key]: [`srd-2014:feature/fighter-fighting-style-${slug}`] },
    });
    const none = run(fighterA(1), old.index);
    const defense = run(fighterA(1, pick('defense')), old.index);
    expect(none.values['armor.worn']).toBe(1);
    expect(defense.values['ac.total']).toBe(Number(none.values['ac.total']) + 1);
    expect(partsOf(defense, 'ac.bonus')).toContain(
      'srd-2014:feature/fighter-fighting-style-defense#armor-class',
    );
    const other = run(fighterA(1, pick('archery')), old.index);
    expect(other.values['ac.total']).toBe(none.values['ac.total']);
  });

  it('gives the Archery style +2 to ranged attacks, and the Dueling style +2 once switched on', () => {
    const key = 'srd-2014:feature/fighter-fighting-style#subfeatures';
    const archery = {
      [key]: ['srd-2014:feature/fighter-fighting-style-archery'],
    };
    expect(run(fighterA(1), old.index).values['attack.weapon.ranged.bonus']).toBe(0);
    expect(
      run(fighterA(1, { picks: archery }), old.index).values['attack.weapon.ranged.bonus'],
    ).toBe(2);
    const picks = { [key]: ['srd-2014:feature/fighter-fighting-style-dueling'] };
    const off = run(fighterA(1, { picks }), old.index);
    expect(off.values['damage.weapon.melee.bonus']).toBe(0);
    const on = run(
      fighterA(1, {
        picks,
        toggles: { 'srd-2014:feature/fighter-fighting-style-dueling#damage': true },
      }),
      old.index,
    );
    expect(on.values['damage.weapon.melee.bonus']).toBe(2);
  });

  it("scores a Champion's critical hit on 19 or 20 from level 3, and on 20 before", () => {
    expect(run(fighterA(2, { champion: true }), old.index).values['crit.range']).toBe(20);
    expect(run(fighterA(3), old.index).values['crit.range']).toBe(20);
    const champion = run(fighterA(3, { champion: true }), old.index);
    expect(champion.values['crit.range']).toBe(19);
    expect(partsOf(champion, 'crit.range')).toContain(
      'srd-2014:feature/improved-critical#critical-range',
    );
  });

  it('mechanizes these features of the class', () => {
    expect([...old.built.mechanized].sort()).toEqual(
      expect.arrayContaining([
        'srd-2014:feature/action-surge-1-use',
        'srd-2014:feature/fighter-fighting-style-archery',
        'srd-2014:feature/fighter-fighting-style-defense',
        'srd-2014:feature/fighter-fighting-style-dueling',
        'srd-2014:feature/improved-critical',
        'srd-2014:feature/second-wind',
      ]),
    );
  });
});

describe('CONT-26 the Fighter of SRD 5.2.1, levels 1 to 5', () => {
  it('has Second Wind: 2 uses, 3 from level 4; a short rest gives one back, a long rest all', () => {
    for (const level of [1, 2, 3]) {
      expect(max(run(fighterB(level), recent.index), 'secondWind'), `level ${level}`).toBe(2);
    }
    for (const level of [4, 5]) {
      expect(max(run(fighterB(level), recent.index), 'secondWind'), `level ${level}`).toBe(3);
    }
    const spent = fighterB(4, { spent: { secondWind: 3 } });
    const short = done(spent, shortRest(spent, recent.index, {}, stamp));
    expect(short.entry.changes).toEqual([{ path: resource('secondWind'), before: 3, after: 2 }]);
    const long = done(spent, longRest(spent, recent.index, stamp));
    expect(long.entry.changes).toContainEqual({
      path: resource('secondWind'),
      before: 3,
      after: 0,
    });
    expect(activationOf(recent.built, 'srd-2024:feature/fighter-second-wind')).toBe('bonus');
  });

  it('has Action Surge from level 2: 1 use, back on a short rest', () => {
    expect(max(run(fighterB(1), recent.index), 'actionSurge')).toBeUndefined();
    for (const level of [2, 3, 4, 5]) {
      expect(max(run(fighterB(level), recent.index), 'actionSurge'), `level ${level}`).toBe(1);
    }
    const spent = fighterB(2, { spent: { actionSurge: 1 } });
    const rested = done(spent, shortRest(spent, recent.index, {}, stamp));
    expect(rested.entry.changes).toEqual([{ path: resource('actionSurge'), before: 1, after: 0 }]);
    expect(activationOf(recent.built, 'srd-2024:feature/fighter-action-surge')).toBe('free');
  });

  it('offers the four Fighting Style feats at level 1', () => {
    const part = 'srd-2024:feature/fighter-fighting-style#feat';
    const choice = run(fighterB(1, { clear: [part] }), recent.index).pendingChoices.find(
      (each) => each.part === part,
    );
    expect([...(choice?.options ?? [])].sort()).toEqual([
      'srd-2024:feat/archery',
      'srd-2024:feat/defense',
      'srd-2024:feat/great-weapon-fighting',
      'srd-2024:feat/two-weapon-fighting',
    ]);
  });

  it('offers 3 weapon masteries from the 38 weapons at level 1, and a fourth at level 4', () => {
    const part = 'srd-2024:feature/fighter-weapon-mastery#kinds';
    const part4 = 'srd-2024:feature/fighter-weapon-mastery#kinds-4';
    const at1 = run(fighterB(1, { clear: [part] }), recent.index);
    expect(at1.pendingChoices.find((each) => each.part === part)?.options).toHaveLength(38);
    expect(at1.pendingChoices.some((each) => each.part === part4)).toBe(false);
    const picks = { [part]: ['longsword', 'javelin', 'halberd'] };
    const at3 = run(fighterB(3, { picks, clear: [part4] }), recent.index);
    expect(at3.pendingChoices.some((each) => each.part === part)).toBe(false);
    const at4 = run(fighterB(4, { picks, clear: [part4] }), recent.index);
    expect(at4.pendingChoices.find((each) => each.part === part4)?.options).toHaveLength(38);
    const done4 = run(fighterB(4, { picks: { ...picks, [part4]: ['greatsword'] } }), recent.index);
    expect(
      done4.proficiencies.filter(({ category }) => category === 'mastery').map(({ key }) => key),
    ).toEqual(['longsword', 'javelin', 'halberd', 'greatsword']);
  });

  it("scores a Champion's critical hit on 19 or 20 from level 3, and on 20 before", () => {
    expect(run(fighterB(2, { champion: true }), recent.index).values['crit.range']).toBe(20);
    expect(run(fighterB(3), recent.index).values['crit.range']).toBe(20);
    const champion = run(fighterB(3, { champion: true }), recent.index);
    expect(champion.values['crit.range']).toBe(19);
    expect(partsOf(champion, 'crit.range')).toContain(
      'srd-2024:feature/champion-improved-critical#critical-range',
    );
  });

  it('gives a Champion advantage on initiative and Athletics from level 3', () => {
    const without = run(fighterB(3), recent.index);
    const champion = run(fighterB(3, { champion: true }), recent.index);
    expect(without.values['init.mode']).toBe(0);
    expect(champion.values['init.mode']).toBe(1);
    expect(without.values['skills.athletics.mode']).toBe(0);
    expect(champion.values['skills.athletics.mode']).toBe(1);
    expect(champion.values['skills.perception.mode']).toBe(0);
  });

  it('mechanizes these features of the class', () => {
    expect([...recent.built.mechanized].sort()).toEqual(
      expect.arrayContaining([
        'srd-2024:feature/champion-improved-critical',
        'srd-2024:feature/champion-remarkable-athlete',
        'srd-2024:feature/fighter-action-surge',
        'srd-2024:feature/fighter-fighting-style',
        'srd-2024:feature/fighter-second-wind',
        'srd-2024:feature/fighter-weapon-mastery',
      ]),
    );
  });
});
