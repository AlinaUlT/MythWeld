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
import { done, resource, stamp, withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenA, goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-24: the Cleric's levels 1 to 5 in the real built packs (the import merged with the files in
// `mechanics/`). The numbers are the SRDs': SRD 5.1's Disciple of Life gives a healing spell 2 + the
// spell's level (any cast); SRD 5.2.1's gives 2 + the slot's level (a cast with a slot); Channel
// Divinity is 1 use in SRD 5.1 (a short or long rest gives it back) and 2 in SRD 5.2.1 (a short
// rest gives one back, a long rest all); SRD 5.2.1's Life Domain Spells are prepared at 3 and 5.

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

/** Golden A, the Life cleric of SRD 5.1, at `level`, with `spent` uses of its resources. */
function clericA(level: number, spent: Record<string, number> = {}): FifthEditionCharacter {
  return withTrackers(
    goldenA,
    { resources: spent },
    {
      systemData: {
        ...goldenA.systemData,
        classes: [
          {
            id: 'srd-2014:class/cleric',
            subclass: 'srd-2014:subclass/life',
            level,
            hp: hpFor(level),
          },
        ],
      },
    },
  );
}

/** Golden B's person as a cleric of SRD 5.2.1 at `level`, with or without the Life Domain. */
function clericB(
  level: number,
  life = true,
  spent: Record<string, number> = {},
): FifthEditionCharacter {
  return withTrackers(
    goldenB,
    { resources: spent },
    {
      systemData: {
        ...goldenB.systemData,
        classes: [
          {
            id: 'srd-2024:class/cleric',
            ...(life && { subclass: 'srd-2024:subclass/life-domain' }),
            level,
            hp: hpFor(level),
          },
        ],
      },
    },
  );
}

const run = (character: FifthEditionCharacter, index: typeof old.index) =>
  compute(character, index, fifthEditionModule);

const HEALING = [
  'healing.spell.bonus',
  'healing.spell.bonusPerLevel',
  'healing.slot.bonus',
  'healing.slot.bonusPerLevel',
];
const healingOf = (result: Computed<FifthEditionEntity>) =>
  HEALING.map((path) => result.values[path]);

const effectOf = (result: Computed<FifthEditionEntity>, path: string) =>
  result.breakdown[path]?.map((step) => ('part' in step ? step.part : undefined));

describe('CONT-24 the Cleric of SRD 5.1, levels 1 to 5', () => {
  it("gives Disciple of Life's 2 and 1 per level to any spell, from level 1", () => {
    const result = run(clericA(1), old.index);
    expect(healingOf(result)).toEqual([2, 1, 0, 0]);
    const id = 'srd-2014:feature/disciple-of-life';
    expect(effectOf(result, 'healing.spell.bonus')).toEqual([`${id}#healing`]);
    expect(effectOf(result, 'healing.spell.bonusPerLevel')).toEqual([`${id}#healing-per-level`]);
    expect(healingOf(run(clericA(5), old.index))).toEqual([2, 1, 0, 0]);
  });

  it("gives the Life domain's heavy armor, with the part that gave it", () => {
    const given = run(clericA(1), old.index).proficiencies.map(
      ({ category, key, from }) => `${category} ${key} ← ${from}`,
    );
    expect(given).toContain('armor heavy ← srd-2014:feature/bonus-proficiency#armor');
  });

  it('has one Channel Divinity use from level 2 to 5, none at level 1, back on a short rest', () => {
    expect(run(clericA(1), old.index).values['resources.channelDivinity.max']).toBeUndefined();
    for (const level of [2, 3, 4, 5]) {
      const result = run(clericA(level), old.index);
      expect(result.values['resources.channelDivinity.max'], `level ${level}`).toBe(1);
    }
    const spent = clericA(2, { channelDivinity: 1 });
    const rested = done(spent, shortRest(spent, old.index, {}, stamp));
    expect(rested.entry.changes).toEqual([
      { path: resource('channelDivinity'), before: 1, after: 0 },
    ]);
  });

  it('marks Turn Undead and Preserve Life as actions', () => {
    const named = (id: string) => old.built.entities.find((entity) => entity.id === id);
    for (const slug of ['channel-divinity-turn-undead', 'channel-divinity-preserve-life']) {
      const entity = named(`srd-2014:feature/${slug}`);
      expect(entity?.type === 'feature' && entity.activation).toBe('action');
    }
  });

  it('mechanizes these five features of the class', () => {
    // CONT-23: other classes' rows add their own files, so the list is what must be there.
    expect([...old.built.mechanized].sort()).toEqual(
      expect.arrayContaining([
        'srd-2014:feature/bonus-proficiency',
        'srd-2014:feature/channel-divinity-1-rest',
        'srd-2014:feature/channel-divinity-preserve-life',
        'srd-2014:feature/channel-divinity-turn-undead',
        'srd-2014:feature/disciple-of-life',
      ]),
    );
  });
});

describe('CONT-24 the Cleric of SRD 5.2.1, levels 1 to 5', () => {
  it("gives Disciple of Life's 2 and 1 per slot level from level 3, with the Life Domain only", () => {
    expect(healingOf(run(clericB(3), recent.index))).toEqual([0, 0, 2, 1]);
    expect(healingOf(run(clericB(5), recent.index))).toEqual([0, 0, 2, 1]);
    expect(healingOf(run(clericB(2), recent.index))).toEqual([0, 0, 0, 0]);
    expect(healingOf(run(clericB(5, false), recent.index))).toEqual([0, 0, 0, 0]);
    const id = 'srd-2024:feature/life-disciple-of-life';
    expect(effectOf(run(clericB(3), recent.index), 'healing.slot.bonus')).toEqual([
      `${id}#healing`,
    ]);
  });

  it('prepares the Life Domain spells, four at level 3 and two more at level 5', () => {
    const preparedAt = (level: number) =>
      fifthEditionSpells(clericB(level), run(clericB(level), recent.index))
        .granted.filter(({ alwaysPrepared }) => alwaysPrepared)
        .map(({ spell }) => spell.replace('srd-2024:spell/', ''));
    expect(preparedAt(2)).toEqual([]);
    expect(preparedAt(3)).toEqual(['aid', 'bless', 'cure-wounds', 'lesser-restoration']);
    expect(preparedAt(5)).toEqual([
      'aid',
      'bless',
      'cure-wounds',
      'lesser-restoration',
      'mass-healing-word',
      'revivify',
    ]);
  });

  it('has two Channel Divinity uses from level 2 to 5: a short rest gives one, a long rest all', () => {
    expect(run(clericB(1), recent.index).values['resources.channelDivinity.max']).toBeUndefined();
    for (const level of [2, 3, 4, 5]) {
      const result = run(clericB(level), recent.index);
      expect(result.values['resources.channelDivinity.max'], `level ${level}`).toBe(2);
    }
    const spent = clericB(3, true, { channelDivinity: 2 });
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
  });

  it('marks Preserve Life as an action, and mechanizes these four features', () => {
    const preserve = recent.built.entities.find(
      ({ id }) => id === 'srd-2024:feature/life-preserve-life',
    );
    expect(preserve?.type === 'feature' && preserve.activation).toBe('action');
    expect([...recent.built.mechanized].sort()).toEqual(
      expect.arrayContaining([
        'srd-2024:feature/cleric-channel-divinity',
        'srd-2024:feature/life-disciple-of-life',
        'srd-2024:feature/life-domain-spells',
        'srd-2024:feature/life-preserve-life',
      ]),
    );
  });
});
