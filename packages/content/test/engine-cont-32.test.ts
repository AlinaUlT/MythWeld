import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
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

// CONT-32: the Warlock's levels 1 to 5 in the real built packs. Expected values come from the SRD
// text (§8): SRD 5.1's Beguiling Influence gives proficiency in Deception and Persuasion, Pact of
// the Chain gives find familiar; SRD 5.2.1's Magical Cunning is one use a long rest brings back,
// and Fiend Spells are always prepared from Warlock level 3 (four) and 5 (two more).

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
const run = (character: FifthEditionCharacter, index: typeof old.index) =>
  compute(character, index, fifthEditionModule);

/** Golden A as a fiend warlock of SRD 5.1 at `level`, with these invocations and pact by hand. */
function warlockA(level: number, given: string[] = []): FifthEditionCharacter {
  return withTrackers(
    goldenA,
    {},
    {
      systemData: {
        ...goldenA.systemData,
        feats: given.map((slug) => ({ id: `srd-2014:feature/${slug}` })),
        classes: [
          {
            id: 'srd-2014:class/warlock',
            subclass: 'srd-2014:subclass/fiend',
            level,
            hp: hpFor(level),
          },
        ],
      },
    },
  );
}

/** Golden B as a Fiend Patron warlock of SRD 5.2.1 at `level`, or with no subclass. */
function warlockB(
  level: number,
  fiend = true,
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
            id: 'srd-2024:class/warlock',
            ...(fiend && { subclass: 'srd-2024:subclass/fiend-patron' }),
            level,
            hp: hpFor(level),
          },
        ],
      },
    },
  );
}

const preparedOf = (character: FifthEditionCharacter, index: typeof old.index, prefix: string) =>
  fifthEditionSpells(character, run(character, index))
    .granted.filter(({ alwaysPrepared }) => alwaysPrepared)
    .map(({ spell }) => spell.replace(prefix, ''));

describe('CONT-32 the Warlock of SRD 5.1, levels 1 to 5', () => {
  it('gives Beguiling Influence as proficiency in Deception and Persuasion', () => {
    const slug = 'eldritch-invocation-beguiling-influence';
    const gives = (level: number, given: string[]) =>
      run(warlockA(level, given), old.index)
        .proficiencies.filter(({ category }) => category === 'skill')
        .map(({ key, from }) => `${key} ← ${from}`);
    expect(gives(2, [slug])).toEqual(
      expect.arrayContaining([
        `deception ← srd-2014:feature/${slug}#skills`,
        `persuasion ← srd-2014:feature/${slug}#skills`,
      ]),
    );
    expect(gives(2, []).filter((line) => line.includes(slug))).toEqual([]);
    const total = run(warlockA(2, [slug]), old.index).values;
    const bare = run(warlockA(2, []), old.index).values;
    // Level 2: proficiency +2. A level 1 proficiency adds it once to each skill.
    expect(
      (total['skills.deception.total'] as number) - (bare['skills.deception.total'] as number),
    ).toBe(2);
    expect(
      (total['skills.persuasion.total'] as number) - (bare['skills.persuasion.total'] as number),
    ).toBe(2);
    // Golden A wears armor its class lacks, so the warnings it has are not the feature's.
    const warned = run(warlockA(2, [slug]), old.index).warnings.map(({ code }) => code);
    expect(warned).toEqual(run(warlockA(2, []), old.index).warnings.map(({ code }) => code));
  });

  it('gives Pact of the Chain as find familiar, always prepared', () => {
    const slug = 'pact-of-the-chain';
    expect(preparedOf(warlockA(3, [slug]), old.index, 'srd-2014:spell/')).toEqual([
      'find-familiar',
    ]);
    expect(preparedOf(warlockA(3, []), old.index, 'srd-2014:spell/')).toEqual([]);
  });

  it('mechanizes these two features', () => {
    expect([...old.built.mechanized].sort()).toEqual(
      expect.arrayContaining([
        'srd-2014:feature/eldritch-invocation-beguiling-influence',
        'srd-2014:feature/pact-of-the-chain',
      ]),
    );
  });
});

describe('CONT-32 the Warlock of SRD 5.2.1, levels 1 to 5', () => {
  it('has one Magical Cunning use from level 2 to 5, none at level 1, back on a long rest only', () => {
    expect(run(warlockB(1), recent.index).values['resources.magicalCunning.max']).toBeUndefined();
    for (const level of [2, 3, 4, 5]) {
      expect(run(warlockB(level), recent.index).values['resources.magicalCunning.max']).toBe(1);
    }
    const spent = warlockB(2, true, { magicalCunning: 1 });
    const short = shortRest(spent, recent.index, {}, stamp);
    expect(short).toMatchObject({ ok: false, code: 'unchanged' });
    const long = done(spent, longRest(spent, recent.index, stamp));
    expect(long.entry.changes).toContainEqual({
      path: resource('magicalCunning'),
      before: 1,
      after: 0,
    });
  });

  it('prepares the Fiend spells, four at level 3 and two more at level 5', () => {
    const at = (level: number, fiend = true) =>
      preparedOf(warlockB(level, fiend), recent.index, 'srd-2024:spell/');
    expect(at(2)).toEqual([]);
    expect(at(3)).toEqual(['burning-hands', 'command', 'scorching-ray', 'suggestion']);
    expect(at(5)).toEqual([
      'burning-hands',
      'command',
      'scorching-ray',
      'suggestion',
      'fireball',
      'stinking-cloud',
    ]);
    expect(at(5, false)).toEqual([]);
  });

  it('mechanizes these two features', () => {
    expect([...recent.built.mechanized].sort()).toEqual(
      expect.arrayContaining([
        'srd-2024:feature/fiend-patron-fiend-spells',
        'srd-2024:feature/warlock-magical-cunning',
      ]),
    );
  });
});
