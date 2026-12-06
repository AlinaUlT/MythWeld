import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA, goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-36: the backgrounds on the real built entities. A background's whole effect is its grants
// (CONT-10 imported them), so its mechanics file is empty and marks it as carrying mechanics. The
// expected numbers are worked out by hand from the SRD text and SPEC §6.7 golden B (standard array
// 15, 13, 14, 8, 12, 10; proficiency +2 at level 1; a score's modifier is the score minus 10,
// halved, rounded down) and golden A (WIS 15 and the hill dwarf's +1).

const built2024 = buildEntities('2024');
const built2014 = buildEntities('2014');
const indexOf = (built: typeof built2024, ruleset: '2014' | '2024') =>
  importedIndex(ruleset, Object.fromEntries(built.entities.map((entity) => [entity.id, entity])))
    .index;
const index2024 = indexOf(built2024, '2024');
const index2014 = indexOf(built2014, '2014');

const B = 'srd-2024:background';
const LANGUAGES = ['elvish', 'orc'];

/** Golden B at fighter 1 with `slug` as its background and the two picks of its scores. */
function personB(slug: string, scores: string[], extra: Record<string, string[]> = {}) {
  const background = `${B}/${slug}`;
  const choices = Object.fromEntries(
    // CONT-61: golden B's Origin feat pick (Alert) is left out too, so only the background's feat
    // gives one.
    Object.entries(goldenB.choices).filter(
      ([part]) => !part.startsWith(`${B}/`) && part !== 'srd-2024:feature/versatile#origin-feat',
    ),
  );
  const opened = openFifthEditionCharacter({
    ...goldenB,
    choices: {
      ...choices,
      [`${background}#ability-scores`]: scores,
      [`${background}#languages`]: LANGUAGES,
      ...extra,
    },
    systemData: { ...goldenB.systemData, background: { id: background } },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index2024, fifthEditionModule);
}

const given = (computed: Computed<FifthEditionEntity>, category: string) =>
  computed.proficiencies
    .filter((proficiency) => proficiency.category === category)
    .map(({ key, from }) => `${key} ← ${from}`);

describe('CONT-36 the build', () => {
  it('has no problem, and mechanizes the backgrounds of both SRDs', () => {
    expect(built2024.problems).toEqual([]);
    expect(built2014.problems).toEqual([]);
    expect(built2024.mechanized.filter((id) => id.includes(':background/'))).toEqual(
      ['acolyte', 'criminal', 'sage', 'soldier'].map((slug) => `${B}/${slug}`),
    );
    expect(built2014.mechanized.filter((id) => id.includes(':background/'))).toEqual([
      'srd-2014:background/acolyte',
    ]);
  });

  it('carries no manual mark on a background, and keeps it on SRD 5.1 Acolyte’s feature', () => {
    const manual = (built: typeof built2024) =>
      built.entities
        .filter((entity) => entity.id.includes('background/') && entity.meta?.manual === true)
        .map((entity) => entity.id);
    expect(manual(built2024)).toEqual([]);
    expect(manual(built2014)).toEqual([]);
    const feature = built2014.entities.find(
      (entity) => entity.id === 'srd-2014:feature/shelter-of-the-faithful',
    );
    expect(feature?.meta?.manual).toBe(true);
  });
});

describe('CONT-36 the 2024 backgrounds, on golden B', () => {
  it('Soldier: STR 15 + 2 = 17 and CON 14 + 1 = 15; Athletics 3 + 2 = 5, Intimidation 0 + 2 = 2', () => {
    const soldier = personB('soldier', ['str', 'con'], {
      [`${B}/soldier#tools`]: ['playingCards'],
    });
    expect(soldier.values['abilities.str.score']).toBe(17);
    expect(soldier.values['abilities.con.score']).toBe(15);
    expect(soldier.values['skills.athletics.total']).toBe(5);
    expect(soldier.values['skills.intimidation.total']).toBe(2);
    expect(given(soldier, 'tool')).toEqual([`playingCards ← ${B}/soldier#tools`]);
  });

  it('Soldier: the gaming set is a pending choice of the four sets until it is made', () => {
    const pending = personB('soldier', ['str', 'con']).pendingChoices.find(
      (choice) => choice.part === `${B}/soldier#tools`,
    );
    expect(pending?.options.map(String).sort()).toEqual([
      'dice',
      'dragonchess',
      'playingCards',
      'threeDragonAnte',
    ]);
  });

  it('Criminal: DEX 13 + 2 = 15 and INT 8 + 1 = 9; Sleight of Hand and Stealth 2 + 2 = 4', () => {
    const criminal = personB('criminal', ['dex', 'int']);
    expect(criminal.values['abilities.dex.score']).toBe(15);
    expect(criminal.values['abilities.int.score']).toBe(9);
    expect(criminal.values['skills.sleightOfHand.total']).toBe(4);
    expect(criminal.values['skills.stealth.total']).toBe(4);
    expect(given(criminal, 'tool')).toEqual([`thievesTools ← ${B}/criminal#tools`]);
  });

  it('Criminal: its feat is Alert, so initiative gains the proficiency bonus of +2', () => {
    const criminal = personB('criminal', ['dex', 'int']);
    expect(criminal.entities.map((had) => had.entity.id)).toContain('srd-2024:feat/alert');
    expect(criminal.values['init.bonus']).toBe(2);
    expect(personB('soldier', ['str', 'con']).values['init.bonus']).toBe(0);
  });

  it('Sage: INT 8 + 2 = 10 and WIS 12 + 1 = 13; Arcana and History 0 + 2 = 2', () => {
    const sage = personB('sage', ['int', 'wis']);
    expect(sage.values['abilities.int.score']).toBe(10);
    expect(sage.values['abilities.wis.score']).toBe(13);
    expect(sage.values['skills.arcana.total']).toBe(2);
    expect(sage.values['skills.history.total']).toBe(2);
    expect(given(sage, 'tool')).toEqual([`calligraphersSupplies ← ${B}/sage#tools`]);
  });

  it('Acolyte: WIS 12 + 2 = 14 and CHA 10 + 1 = 11; Religion -1 + 2 = 1, Insight 2 + 2 = 4', () => {
    const acolyte = personB('acolyte', ['wis', 'cha']);
    expect(acolyte.values['abilities.wis.score']).toBe(14);
    expect(acolyte.values['abilities.cha.score']).toBe(11);
    expect(acolyte.values['skills.religion.total']).toBe(1);
    expect(acolyte.values['skills.insight.total']).toBe(4);
    expect(given(acolyte, 'tool')).toEqual([`calligraphersSupplies ← ${B}/acolyte#tools`]);
  });

  it.each([
    ['acolyte', ['wis', 'cha']],
    ['criminal', ['dex', 'int']],
    ['sage', ['int', 'wis']],
    ['soldier', ['str', 'con']],
  ] as const)('%s: Common, and the two languages of the pick', (slug, scores) => {
    const person = personB(slug, [...scores]);
    const languages = given(person, 'language');
    expect(languages).toEqual([
      `common ← ${B}/${slug}#languages`,
      `elvish ← ${B}/${slug}#languages`,
      `orc ← ${B}/${slug}#languages`,
    ]);
  });

  it('the Acolyte and the Sage get Magic Initiate, whose spells are choices still to make', () => {
    for (const slug of ['acolyte', 'sage']) {
      const person = personB(slug, slug === 'sage' ? ['int', 'wis'] : ['wis', 'cha']);
      expect(person.entities.map((had) => had.entity.id)).toContain('srd-2024:feat/magic-initiate');
      expect(person.pendingChoices.map((choice) => choice.part)).toContain(
        'srd-2024:feat/magic-initiate#cantrips',
      );
    }
  });
});

describe('CONT-36 SRD 5.1’s Acolyte, on golden A', () => {
  const opened = openFifthEditionCharacter(goldenA);
  if (!opened.ok) throw new Error(opened.message);
  const acolyte = compute(opened.value, index2014, fifthEditionModule);

  it('gives Insight 3 + 2 = 5 (WIS 15 + 1 = 16) and Religion -1 + 2 = 1', () => {
    expect(acolyte.values['abilities.wis.score']).toBe(16);
    expect(acolyte.values['skills.insight.total']).toBe(5);
    expect(acolyte.values['skills.religion.total']).toBe(1);
  });

  it('gives the two languages of the pick and its feature', () => {
    expect(given(acolyte, 'language')).toEqual(
      expect.arrayContaining([
        'celestial ← srd-2014:background/acolyte#languages',
        'elvish ← srd-2014:background/acolyte#languages',
      ]),
    );
    expect(acolyte.entities.map((had) => had.entity.id)).toContain(
      'srd-2014:feature/shelter-of-the-faithful',
    );
  });
});
