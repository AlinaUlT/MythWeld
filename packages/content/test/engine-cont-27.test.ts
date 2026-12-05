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

// CONT-27: the Monk's levels 1 to 5 in the real built packs. The numbers are the SRDs': Unarmored
// Defense is 10 + Dexterity + Wisdom with no armor and no shield; Unarmored Movement is +10 feet
// from level 2 with the same limit; the pool is 2, 3, 4, 5 points at levels 2 to 5 (ki in SRD 5.1,
// Focus Points in SRD 5.2.1), back on a short or long rest; Uncanny Metabolism is one use, long rest.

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
  wis?: number;
  gear?: 'none' | 'shield' | 'armor';
  spent?: Record<string, number>;
}

function monk(
  golden: typeof goldenA | typeof goldenB,
  ruleset: '2014' | '2024',
  level: number,
  { wis = 16, gear = 'none', spent }: Options = {},
) {
  const rows = golden.systemData.inventory;
  const shield = {
    uid: '7b8c9d0e-1f2a-4b3c-8d4e-5f6a7b8c9d0e',
    itemId: `srd-${ruleset}:item/shield` as const,
    qty: 1,
    equipped: true,
    attuned: false,
  };
  // Golden B holds no shield, so a shield row is added to it.
  const inventory =
    gear === 'none'
      ? []
      : gear === 'shield'
        ? [shield]
        : rows.filter((row) => row.itemId?.endsWith('/chain-mail') === true);
  return withTrackers(
    golden,
    { resources: spent ?? {} },
    {
      abilities: { base: { ...golden.abilities.base, dex: 14, wis } },
      choices: { ...golden.choices },
      state: { ...golden.state, toggles: {} },
      systemData: {
        ...golden.systemData,
        inventory,
        classes: [{ id: `srd-${ruleset}:class/monk`, level, hp: hpFor(level) }],
      },
    },
  );
}

const monkA = (level: number, options?: Options) => monk(goldenA, '2014', level, options);
const monkB = (level: number, options?: Options) => monk(goldenB, '2024', level, options);

const run = (character: FifthEditionCharacter, index: typeof old.index) =>
  compute(character, index, fifthEditionModule);

const max = (result: Computed<FifthEditionEntity>, key: string) =>
  result.values[`resources.${key}.max`];

const activationOf = (built: typeof old.built, id: string) => {
  const entity = built.entities.find((each) => each.id === id);
  return entity?.type === 'feature' ? entity.activation : undefined;
};

const levels = [1, 2, 3, 4, 5];

describe.each([
  [
    'SRD 5.1',
    '2014',
    old,
    monkA,
    'ki',
    'srd-2014:feature/monk-unarmored-defense',
    'srd-2014:feature/unarmored-movement-1',
  ],
  [
    'SRD 5.2.1',
    '2024',
    recent,
    monkB,
    'focusPoints',
    'srd-2024:feature/monk-unarmored-defense',
    'srd-2024:feature/monk-unarmored-movement',
  ],
] as const)(
  'CONT-27 the Monk of %s, levels 1 to 5',
  (_name, _ruleset, edition, make, pool, defenseId, movementId) => {
    const poolOf = (level: number, options?: Options) =>
      max(run(make(level, options), edition.index), pool);

    it('has no pool at level 1 and 2, 3, 4, 5 points at levels 2 to 5', () => {
      expect(levels.map((level) => poolOf(level) ?? 0)).toEqual([0, 2, 3, 4, 5]);
    });

    it('gives the pool back on a short rest and on a long rest, all of it', () => {
      const spent = make(3, { spent: { [pool]: 3 } });
      const short = done(spent, shortRest(spent, edition.index, {}, stamp));
      expect(short.entry.changes).toContainEqual({ path: resource(pool), before: 3, after: 0 });
      const long = done(spent, longRest(spent, edition.index, stamp));
      expect(long.entry.changes).toContainEqual({ path: resource(pool), before: 3, after: 0 });
    });

    it('has Unarmored Defense: 10 + Dex 2 + Wis 3 = 15, and nothing with a shield or armor', () => {
      const bare = run(make(1), edition.index);
      expect(bare.values['abilities.dex.mod']).toBe(2);
      expect(bare.values['abilities.wis.mod']).toBe(3);
      expect(bare.values['ac.total']).toBe(15);
      expect(
        bare.breakdown['ac.base']?.some(
          (step) => 'part' in step && step.part === `${defenseId}#armor-class`,
        ),
      ).toBe(true);
      // Shield only: the formula is off, so the base is 10 + Dex 2 = 12. SRD 5.1 adds the shield's
      // +2 (14). SRD 5.2.1 gives a Shield's Armor Class only with training, which the Monk lacks, so
      // it stays 12 and the breakdown of `ac.bonus` says `untrainedShield` (CONT-105).
      const shield = run(make(1, { gear: 'shield' }), edition.index);
      expect(shield.values['ac.base']).toBe(12);
      expect(shield.values['ac.total']).toBe(_ruleset === '2014' ? 14 : 12);
      expect(
        shield.breakdown['ac.bonus']?.some(
          (step) => 'rule' in step && step.rule === 'untrainedShield',
        ),
      ).toBe(_ruleset === '2024');
      expect(
        shield.breakdown['ac.base']?.some(
          (step) => 'part' in step && step.part === `${defenseId}#armor-class`,
        ) ?? false,
      ).toBe(false);
      // Chain mail: the armor's own 16.
      expect(run(make(1, { gear: 'armor' }), edition.index).values['ac.total']).toBe(16);
    });

    it('has Unarmored Movement: +10 feet from level 2, not with a shield or armor', () => {
      const walk = (level: number, gear?: Options['gear']) =>
        run(make(level, { gear }), edition.index).values['speed.walk'];
      const base = Number(walk(1));
      expect(levels.map((level) => Number(walk(level)) - base)).toEqual([0, 10, 10, 10, 10]);
      expect(walk(5, 'shield')).toBe(walk(1, 'shield'));
      expect(walk(5, 'armor')).toBe(walk(1, 'armor'));
      expect(
        run(make(2), edition.index).breakdown['speed.walk.bonus']?.some(
          (step) => 'part' in step && step.part === `${movementId}#speed`,
        ),
      ).toBe(true);
    });
  },
);

describe('CONT-27 what is only in one edition', () => {
  it('SRD 5.2.1 has Uncanny Metabolism from level 2: one use, back on a long rest only', () => {
    expect(
      [1, 2, 3].map((level) => max(run(monkB(level), recent.index), 'uncannyMetabolism') ?? 0),
    ).toEqual([0, 1, 1]);
    const spent = monkB(2, { spent: { uncannyMetabolism: 1 } });
    expect(refused(shortRest(spent, recent.index, {}, stamp))).toMatchObject({ code: 'unchanged' });
    expect(done(spent, longRest(spent, recent.index, stamp)).entry.changes).toContainEqual({
      path: resource('uncannyMetabolism'),
      before: 1,
      after: 0,
    });
  });

  it('marks the activations: bonus actions and reactions', () => {
    for (const id of ['flurry-of-blows', 'patient-defense', 'step-of-the-wind']) {
      expect(activationOf(old.built, `srd-2014:feature/${id}`), id).toBe('bonus');
    }
    for (const id of ['deflect-missiles', 'slow-fall']) {
      expect(activationOf(old.built, `srd-2014:feature/${id}`), id).toBe('reaction');
    }
    for (const id of ['monk-deflect-attacks', 'monk-slow-fall']) {
      expect(activationOf(recent.built, `srd-2024:feature/${id}`), id).toBe('reaction');
    }
  });

  // CONT-60: Flurry of Blows and Patient Defense are an action the person takes, neither a number
  // nor a switch, so their files carry `meta.manual: true` beside the label; the rest are not manual.
  it('turns the mechanized features off manual', () => {
    const manual = (built: typeof old.built, id: string) => {
      const entity = built.entities.find((each) => each.id === id);
      return entity?.meta?.manual === true;
    };
    for (const id of [
      'monk-unarmored-defense',
      'ki',
      'unarmored-movement-1',
      'step-of-the-wind',
      'deflect-missiles',
      'slow-fall',
    ]) {
      expect(manual(old.built, `srd-2014:feature/${id}`), id).toBe(false);
    }
    for (const id of [
      'monk-unarmored-defense',
      'monk-monks-focus',
      'monk-unarmored-movement',
      'monk-uncanny-metabolism',
      'monk-deflect-attacks',
      'monk-slow-fall',
    ]) {
      expect(manual(recent.built, `srd-2024:feature/${id}`), id).toBe(false);
    }
  });
});
