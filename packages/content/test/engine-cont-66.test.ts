import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionEntitySchema,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { importedEntity, importedIndex } from './real.ts';

// CONT-66: a feat taken twice has choices of its own for each take. The feat is the real imported
// SRD 5.2.1 Ability Score Improvement (`repeatable`); the grant that raises scores ("Increase one
// ability score of your choice by 2, or increase two ability scores of your choice by 1") and the
// class grants that give the feat at levels 4 and 8 are written by hand, as a mechanics row will
// merge them. The expected changes are the SRD's: +2 to one score, +1 to each of two.

const ASI = 'srd-2024:feat/ability-score-improvement';
const STATS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

const feat = fifthEditionEntitySchema.parse({
  ...importedEntity('2024', ASI),
  grants: [
    {
      id: 'ability-scores',
      kind: 'abilityScore',
      mode: 'distribute',
      from: STATS,
      patterns: [[2], [1, 1]],
    },
  ],
});
const MI = 'srd-2024:feat/magic-initiate';
const initiate = fifthEditionEntitySchema.parse({
  ...importedEntity('2024', MI),
  grants: [
    {
      id: 'cantrips',
      kind: 'spell',
      fixed: ['srd-2024:spell/guidance'],
      abilityFrom: ['int', 'wis', 'cha'],
    },
  ],
});
const realFighter = importedEntity('2024', 'srd-2024:class/fighter');
const fighter = fifthEditionEntitySchema.parse({
  ...realFighter,
  grants: [
    ...(realFighter.grants ?? []),
    { id: 'feat-4', kind: 'entity', atLevel: 4, fixed: [ASI] },
    { id: 'feat-8', kind: 'entity', atLevel: 8, fixed: [ASI] },
    { id: 'spells-4', kind: 'entity', atLevel: 4, fixed: [MI] },
    { id: 'spells-8', kind: 'entity', atLevel: 8, fixed: [MI] },
  ],
});
const { index } = importedIndex('2024', {
  [ASI]: feat,
  [MI]: initiate,
  [fighter.id]: fighter,
});

const TAKE_1 = `${ASI}#ability-scores`;
const TAKE_2 = `${ASI}#ability-scores-take-2`;

/** Golden B as a fighter 8 on the real packs, with these picks. */
function computed(
  level: number,
  picks: Record<string, string[]> = {},
): Computed<FifthEditionEntity> {
  const opened = openFifthEditionCharacter({
    ...goldenB,
    choices: { ...goldenB.choices, ...picks },
    systemData: {
      ...goldenB.systemData,
      classes: [{ id: fighter.id, level, hp: ['max', ...Array(level - 1).fill('avg')] }],
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index, fifthEditionModule);
}

/** Each stat's score. */
const scores = (result: Computed<FifthEditionEntity>) =>
  Object.fromEntries(STATS.map((stat) => [stat, result.values[`abilities.${stat}.score`]]));

/** The score each stat gains by `picks`, against the same character with no picks. */
const gains = (picks: Record<string, string[]>) => {
  const before = scores(computed(8));
  const after = scores(computed(8, picks));
  return Object.fromEntries(
    STATS.map((stat) => [stat, (after[stat] as number) - (before[stat] as number)]),
  );
};

describe('CONT-66 Ability Score Improvement taken at levels 4 and 8', () => {
  it('is the imported feat, repeatable, given by the class once at level 4 and twice by 8', () => {
    expect(feat.type === 'feat' && feat.repeatable).toBe(true);
    const four = computed(4);
    const eight = computed(8);
    expect(four.grants.filter(({ source }) => source === ASI).map(({ part }) => part)).toEqual([
      TAKE_1,
    ]);
    expect(eight.grants.filter(({ source }) => source === ASI).map(({ part }) => part)).toEqual([
      TAKE_1,
      TAKE_2,
    ]);
    expect(eight.entities.filter(({ entity }) => entity.id === ASI)).toHaveLength(1);
  });

  it('asks for each take separately', () => {
    const asked = computed(8).pendingChoices.map(({ part }) => part);
    expect(asked).toContain(TAKE_1);
    expect(asked).toContain(TAKE_2);
    expect(computed(8, { [TAKE_1]: ['str'] }).pendingChoices.map(({ part }) => part)).not.toContain(
      TAKE_1,
    );
    expect(computed(4).pendingChoices.map(({ part }) => part)).not.toContain(TAKE_2);
  });

  it('adds +2 to one score for the first take and +1 to two for the second', () => {
    expect(gains({ [TAKE_1]: ['str'], [TAKE_2]: ['dex', 'con'] })).toEqual({
      str: 2,
      dex: 1,
      con: 1,
      int: 0,
      wis: 0,
      cha: 0,
    });
  });

  it("keeps the first take's gain when the second take's picks change", () => {
    expect(gains({ [TAKE_1]: ['cha'], [TAKE_2]: ['int'] })).toMatchObject({ cha: 2, int: 2 });
    expect(gains({ [TAKE_1]: ['cha'], [TAKE_2]: ['wis', 'int'] })).toMatchObject({
      cha: 2,
      wis: 1,
      int: 1,
    });
    expect(gains({ [TAKE_1]: ['cha'] })).toMatchObject({ cha: 2, wis: 0, int: 0 });
  });
});

describe('CONT-66 Magic Initiate taken at levels 4 and 8', () => {
  const FIRST = `${MI}#cantrips-ability`;
  const SECOND = `${MI}#cantrips-take-2-ability`;

  it('asks for the casting stat of each take', () => {
    const asked = computed(8).pendingChoices.map(({ part }) => part);
    expect(asked).toContain(FIRST);
    expect(asked).toContain(SECOND);
  });

  it('casts with the stat picked for each take: WIS 12 and CHA 10 at level 8 (+3)', () => {
    // DC = 8 + modifier + 3, attack = modifier + 3: WIS +1 gives 12 and 4, CHA +0 gives 11 and 3.
    const result = computed(8, { [FIRST]: ['wis'], [SECOND]: ['cha'] });
    expect(result.values).toMatchObject({
      'abilities.wis.spell.dc': 12,
      'abilities.wis.spell.attack': 4,
      'abilities.cha.spell.dc': 11,
      'abilities.cha.spell.attack': 3,
    });
    expect(result.pendingChoices.map(({ part }) => part)).not.toContain(FIRST);
    expect(result.pendingChoices.map(({ part }) => part)).not.toContain(SECOND);
  });
});
