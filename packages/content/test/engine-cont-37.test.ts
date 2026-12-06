import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionEntitySchema,
  fifthEditionModule,
  fifthEditionSpells,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-37: the feats of SRD 5.2.1 that have mechanics, on the real built entities (import plus the
// hand-written mechanics). Expected numbers are worked out by hand from the SRD text and SPEC §6.7
// golden B (Defense: armor class bonus 1 at fighter 1), never from a
// run. Golden B's scores are STR 15, DEX 13, CON 14, INT 8, WIS 12, CHA 10; proficiency is +2 at
// levels 1 to 4 and +3 at levels 5 to 8.

const P = 'srd-2024:feat';
const ASI = `${P}/ability-score-improvement`;
const SKILLED = `${P}/skilled`;
const MI = `${P}/magic-initiate`;
const GRAPPLER = `${P}/grappler`;
const STATS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

const built2024 = buildEntities('2024');
const built2014 = buildEntities('2014');
const found = built2024.entities.find((entity) => entity.id === 'srd-2024:class/fighter');
if (found === undefined) throw new Error('the fighter is not built');
const realFighter: FifthEditionEntity = found;
const replacing = Object.fromEntries(built2024.entities.map((entity) => [entity.id, entity]));

/** The index where the fighter gives `feat` at levels 4 and 8, as a class row will. */
function indexGiving(feat: string) {
  const fighter = fifthEditionEntitySchema.parse({
    ...realFighter,
    grants: [
      ...(realFighter.grants ?? []),
      { id: 'feat-4', kind: 'entity', atLevel: 4, fixed: [feat] },
      { id: 'feat-8', kind: 'entity', atLevel: 8, fixed: [feat] },
    ],
  });
  return importedIndex('2024', { ...replacing, [fighter.id]: fighter }).index;
}
const alertIndex = indexGiving(`${P}/alert`);
const asiIndex = indexGiving(ASI);
const skilledIndex = indexGiving(SKILLED);
const initiateIndex = indexGiving(MI);
const grapplerIndex = indexGiving(GRAPPLER);
const plainIndex = importedIndex('2024', replacing).index;

function open(level: number, picks: Record<string, string[]>) {
  const opened = openFifthEditionCharacter({
    ...goldenB,
    // CONT-61: golden B's Origin feat pick (Alert) is left out: these tests add each feat alone.
    choices: {
      ...Object.fromEntries(
        Object.entries(goldenB.choices).filter(
          ([part]) => part !== 'srd-2024:feature/versatile#origin-feat',
        ),
      ),
      ...picks,
    },
    systemData: {
      ...goldenB.systemData,
      classes: [
        {
          id: 'srd-2024:class/fighter',
          level,
          hp: ['max', ...Array(level - 1).fill('avg')],
        },
      ],
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return opened.value;
}

function computed(
  index: typeof plainIndex,
  level: number,
  picks: Record<string, string[]> = {},
): Computed<FifthEditionEntity> {
  return compute(open(level, picks), index, fifthEditionModule);
}

describe('CONT-37 the build', () => {
  it('has no problem, and mechanizes exactly these seventeen feats of SRD 5.2.1 (CONT-106 added the seven boons, CONT-161 Two-Weapon Fighting, CONT-164 Great Weapon Fighting, CONT-216 the activation of Savage Attacker)', () => {
    expect(built2024.problems).toEqual([]);
    const feats = built2024.mechanized.filter((id) => id.startsWith(`${P}/`)).sort();
    expect(feats).toEqual(
      [
        'ability-score-improvement',
        'alert',
        'archery',
        'boon-of-combat-prowess',
        'boon-of-dimensional-travel',
        'boon-of-fate',
        'boon-of-irresistible-offense',
        'boon-of-spell-recall',
        'boon-of-the-night-spirit',
        'boon-of-truesight',
        'defense',
        'grappler',
        'great-weapon-fighting',
        'magic-initiate',
        'savage-attacker',
        'skilled',
        'two-weapon-fighting',
      ].map((slug) => `${P}/${slug}`),
    );
  });

  it('leaves the other feats manual, and every feat of SRD 5.1', () => {
    const manual = (entities: typeof built2024.entities) =>
      entities.filter((entity) => entity.type === 'feat' && entity.meta?.manual === true);
    expect(manual(built2024.entities).map((entity) => entity.id)).toEqual(
      expect.arrayContaining([`${P}/savage-attacker`]),
    );
    // CONT-216: Savage Attacker has a file for its `activation`, and keeps its manual mark.
    expect(manual(built2024.entities)).toHaveLength(1);
    expect(built2014.problems).toEqual([]);
    expect(manual(built2014.entities).map((entity) => entity.id)).toEqual([
      'srd-2014:feat/grappler',
    ]);
  });
});

describe('CONT-37 Alert, Defense and Archery', () => {
  it('Alert adds the proficiency bonus to initiative: +2 at level 4, +3 at level 5, none before', () => {
    // The fighter gives Alert from level 4 here, as a class row will.
    expect(computed(alertIndex, 3).values['init.bonus']).toBe(0);
    expect(computed(alertIndex, 4).values['init.bonus']).toBe(2);
    expect(computed(alertIndex, 5).values['init.bonus']).toBe(3);
    expect(computed(plainIndex, 5).values['init.bonus']).toBe(0);
  });

  it("Defense adds 1 to armor class while armor is worn: golden B's bonus of 1", () => {
    expect(computed(plainIndex, 1).values['ac.bonus']).toBe(1);
    const other = computed(plainIndex, 1, {
      'srd-2024:feature/fighter-fighting-style#feat': [`${P}/archery`],
    });
    expect(other.values['ac.bonus']).toBe(0);
  });

  it('Archery adds 2 to attack rolls with ranged weapons, and none to melee', () => {
    const archer = computed(plainIndex, 1, {
      'srd-2024:feature/fighter-fighting-style#feat': [`${P}/archery`],
    });
    expect(archer.values['attack.weapon.ranged.bonus']).toBe(2);
    expect(archer.values['attack.weapon.melee.bonus']).toBe(0);
    expect(computed(plainIndex, 1).values['attack.weapon.ranged.bonus']).toBe(0);
  });
});

describe('CONT-37 Ability Score Improvement and Grappler', () => {
  const TAKE_1 = `${ASI}#ability-scores`;
  const TAKE_2 = `${ASI}#ability-scores-take-2`;
  const scores = (result: Computed<FifthEditionEntity>) =>
    Object.fromEntries(STATS.map((stat) => [stat, result.values[`abilities.${stat}.score`]]));
  const gains = (picks: Record<string, string[]>) => {
    const before = scores(computed(asiIndex, 8));
    const after = scores(computed(asiIndex, 8, picks));
    return Object.fromEntries(
      STATS.map((stat) => [stat, (after[stat] as number) - (before[stat] as number)]),
    );
  };

  it('is real: +2 to one score for the first take, +1 to each of two for the second', () => {
    expect(gains({ [TAKE_1]: ['str'], [TAKE_2]: ['dex', 'con'] })).toEqual({
      str: 2,
      dex: 1,
      con: 1,
      int: 0,
      wis: 0,
      cha: 0,
    });
  });

  it('asks for each take on its own', () => {
    const asked = computed(asiIndex, 8).pendingChoices.map(({ part }) => part);
    expect(asked).toEqual(expect.arrayContaining([TAKE_1, TAKE_2]));
    expect(computed(asiIndex, 4).pendingChoices.map(({ part }) => part)).not.toContain(TAKE_2);
  });

  it("adds up over two takes: golden B's STR 15 and the background's +2 is 17, then 20", () => {
    expect(computed(asiIndex, 8).values['abilities.str.score']).toBe(17);
    const raised = computed(asiIndex, 8, { [TAKE_1]: ['str'], [TAKE_2]: ['str', 'dex'] });
    expect(raised.values['abilities.str.score']).toBe(20);
  });

  it('Grappler adds 1 to Strength or Dexterity and offers no other stat', () => {
    const part = `${GRAPPLER}#ability-scores`;
    const pending = computed(grapplerIndex, 4).pendingChoices.find((entry) => entry.part === part);
    expect([...(pending?.options ?? [])].sort()).toEqual(['dex', 'str']);
    const before = computed(grapplerIndex, 4);
    const after = computed(grapplerIndex, 4, { [part]: ['dex'] });
    expect(
      (after.values['abilities.dex.score'] as number) -
        (before.values['abilities.dex.score'] as number),
    ).toBe(1);
    expect(after.values['abilities.str.score']).toBe(before.values['abilities.str.score']);
  });
});

describe('CONT-37 Skilled taken at levels 4 and 8', () => {
  const FIRST = `${SKILLED}#skills`;
  const SECOND = `${SKILLED}#skills-take-2`;
  const total = (result: Computed<FifthEditionEntity>, skill: string) =>
    result.values[`skills.${skill}.total`] as number;

  it('gives proficiency in three skills a take: each total rises by the proficiency bonus, +3', () => {
    const before = computed(skilledIndex, 8);
    const after = computed(skilledIndex, 8, {
      [FIRST]: ['acrobatics', 'arcana', 'history'],
      [SECOND]: ['deception', 'medicine', 'nature'],
    });
    for (const skill of ['acrobatics', 'arcana', 'history', 'deception', 'medicine', 'nature']) {
      expect(total(after, skill) - total(before, skill)).toBe(3);
    }
    expect(total(after, 'religion')).toBe(total(before, 'religion'));
  });

  it('asks for each take, and not for the second before level 8', () => {
    const asked = computed(skilledIndex, 8).pendingChoices.map(({ part }) => part);
    expect(asked).toEqual(expect.arrayContaining([FIRST, SECOND]));
    expect(computed(skilledIndex, 4).pendingChoices.map(({ part }) => part)).not.toContain(SECOND);
  });
});

describe('CONT-37 Magic Initiate taken at levels 4 and 8', () => {
  const CANTRIPS = `${MI}#cantrips`;
  const CANTRIPS_2 = `${MI}#cantrips-take-2`;
  const SPELL = `${MI}#level-1-spell`;
  const SPELL_2 = `${MI}#level-1-spell-take-2`;
  const S = 'srd-2024:spell';
  const picks = {
    [CANTRIPS]: [`${S}/guidance`, `${S}/light`],
    [SPELL]: [`${S}/bless`],
    [CANTRIPS_2]: [`${S}/fire-bolt`, `${S}/mage-hand`],
    [SPELL_2]: [`${S}/shield`],
  };

  it("offers a list's cantrips (24) and level 1 spells (48), none of the other levels", () => {
    const asked = computed(initiateIndex, 4).pendingChoices;
    const cantrips = asked.find(({ part }) => part === CANTRIPS);
    const spell = asked.find(({ part }) => part === SPELL);
    expect(cantrips?.options).toHaveLength(24);
    expect(spell?.options).toHaveLength(48);
    expect(cantrips?.options).toContain(`${S}/guidance`);
    expect(cantrips?.options).not.toContain(`${S}/bless`);
    expect(spell?.options).toContain(`${S}/bless`);
    expect(spell?.options).not.toContain(`${S}/guidance`);
  });

  it('gives each take its own picks: the cantrips and the level 1 spell, always prepared', () => {
    const result = computed(initiateIndex, 8, picks);
    const granted = fifthEditionSpells(open(8, picks), result).granted;
    expect(granted.map(({ spell }) => spell).sort()).toEqual(
      [
        `${S}/guidance`,
        `${S}/light`,
        `${S}/bless`,
        `${S}/fire-bolt`,
        `${S}/mage-hand`,
        `${S}/shield`,
      ].sort(),
    );
    expect(
      granted.filter(({ alwaysPrepared }) => alwaysPrepared).map(({ spell }) => spell),
    ).toEqual(expect.arrayContaining([`${S}/bless`, `${S}/shield`]));
  });

  it('casts the level 1 spell once, back on a long rest', () => {
    expect(computed(initiateIndex, 4, picks).values['resources.magicInitiate.max']).toBe(1);
    expect(computed(initiateIndex, 8, picks).values['resources.magicInitiate.max']).toBe(1);
    expect(computed(plainIndex, 4, picks).values['resources.magicInitiate.max']).toBeUndefined();
  });

  it('casts with the stat picked for each take: WIS +1 with +3 gives DC 12, CHA +0 gives DC 11', () => {
    const asked = computed(initiateIndex, 8).pendingChoices.map(({ part }) => part);
    expect(asked).toEqual(
      expect.arrayContaining([`${MI}#cantrips-ability`, `${MI}#cantrips-take-2-ability`]),
    );
    // Proficiency is +3 at level 8, so DC = 8 + modifier + 3: WIS 12 is +1 (12), CHA 10 is +0 (11).
    const result = computed(initiateIndex, 8, {
      [`${MI}#cantrips-ability`]: ['wis'],
      [`${MI}#cantrips-take-2-ability`]: ['cha'],
    });
    expect(result.values['abilities.wis.spell.dc']).toBe(12);
    expect(result.values['abilities.cha.spell.dc']).toBe(11);
  });
});
