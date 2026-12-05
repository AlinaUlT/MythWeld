import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionEntitySchema,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-106: the epic boons of SRD 5.2.1, on the real built entities. Each one raises one score of
// the person's choice by 1, "to a maximum of 30" (SRD 5.2.1, Epic Boons). Expected numbers are
// worked out by hand from that text and golden B (STR 15, DEX 13, CON 14, INT 8, WIS 12, CHA 10;
// the background's +2 is on STR, as CONT-37's test shows: STR 17). A base STR of 19 gives 21,
// which the usual maximum of 20 cuts to 20.

const P = 'srd-2024:feat';
const BOONS = [
  'boon-of-combat-prowess',
  'boon-of-dimensional-travel',
  'boon-of-fate',
  'boon-of-irresistible-offense',
  'boon-of-spell-recall',
  'boon-of-the-night-spirit',
  'boon-of-truesight',
];
const STATS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

const built = buildEntities('2024');
const found = built.entities.find((entity) => entity.id === 'srd-2024:class/fighter');
if (found === undefined) throw new Error('the fighter is not built');
const replacing = Object.fromEntries(built.entities.map((entity) => [entity.id, entity]));

/** The index where the fighter gives `feats` at level 19, as a class row will. */
function indexGiving(...feats: string[]) {
  const fighter = fifthEditionEntitySchema.parse({
    ...found,
    grants: [
      ...(found?.grants ?? []),
      ...feats.map((feat, at) => ({
        id: `boon-${at}`,
        kind: 'entity',
        atLevel: 19,
        fixed: [`${P}/${feat}`],
      })),
    ],
  });
  return importedIndex('2024', { ...replacing, [fighter.id]: fighter }).index;
}

function computed(
  index: ReturnType<typeof indexGiving>,
  picks: Record<string, string[]>,
  str = 19,
): Computed<FifthEditionEntity> {
  const opened = openFifthEditionCharacter({
    ...goldenB,
    abilities: { base: { ...goldenB.abilities.base, str } },
    choices: { ...goldenB.choices, ...picks },
    systemData: {
      ...goldenB.systemData,
      classes: [
        {
          id: 'srd-2024:class/fighter',
          level: 19,
          hp: ['max', ...Array(18).fill('avg')],
        },
      ],
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index, fifthEditionModule);
}

describe('CONT-106 the build', () => {
  it('has no problem, and mechanizes all seven boons', () => {
    expect(built.problems).toEqual([]);
    for (const boon of BOONS) expect(built.mechanized).toContain(`${P}/${boon}`);
    const manual = built.entities.filter(
      (entity) => entity.type === 'feat' && entity.meta?.manual === true,
    );
    expect(manual.map((entity) => entity.id)).not.toEqual(
      expect.arrayContaining(BOONS.map((boon) => `${P}/${boon}`)),
    );
    expect(manual.some((entity) => entity.id.includes('/boon-of-'))).toBe(false);
  });
});

describe('CONT-106 a boon raises the maximum of the stat it was put on', () => {
  const index = indexGiving('boon-of-fate');
  const part = `${P}/boon-of-fate#ability-scores`;

  it('offers the six stats, one pick', () => {
    const pending = computed(index, {}).pendingChoices.find((entry) => entry.part === part);
    expect([...(pending?.options ?? [])].sort()).toEqual([...STATS].sort());
  });

  it('with no pick, STR is cut to 20 and every maximum stays 20', () => {
    const result = computed(index, {});
    expect(result.values['abilities.str.score']).toBe(20);
    for (const stat of STATS) expect(result.values[`abilities.${stat}.max`]).toBe(20);
  });

  it('on STR: score 19 + 2 + 1 = 22 with maximum 30; the other five maximums stay 20', () => {
    const result = computed(index, { [part]: ['str'] });
    expect(result.values['abilities.str.score']).toBe(22);
    expect(result.values['abilities.str.max']).toBe(30);
    for (const stat of STATS.filter((each) => each !== 'str')) {
      expect(result.values[`abilities.${stat}.max`]).toBe(20);
    }
  });

  it('on DEX: STR stays cut to 20, and DEX has maximum 30 and score 14', () => {
    const result = computed(index, { [part]: ['dex'] });
    expect(result.values['abilities.str.score']).toBe(20);
    expect(result.values['abilities.str.max']).toBe(20);
    expect(result.values['abilities.dex.max']).toBe(30);
    expect(result.values['abilities.dex.score']).toBe(14);
  });

  it("writes the raise in the maximum's breakdown, naming the boon", () => {
    const steps = computed(index, { [part]: ['str'] }).breakdown['abilities.str.max'] ?? [];
    expect(steps.map((step) => step.change)).toEqual([20, 10]);
    expect(steps[1]).toMatchObject({ kind: 'grant', source: `${P}/boon-of-fate`, value: 30 });
  });

  it('a stat that is not one the character has is warned and left alone', () => {
    const result = computed(index, { [part]: ['san'] });
    expect(result.values['abilities.str.max']).toBe(20);
  });
});

describe('CONT-106 every boon does the same, and Truesight gives its sense', () => {
  it.each(BOONS)('%s: STR 22, maximum 30', (boon) => {
    const result = computed(indexGiving(boon), { [`${P}/${boon}#ability-scores`]: ['str'] });
    expect(result.values['abilities.str.score']).toBe(22);
    expect(result.values['abilities.str.max']).toBe(30);
  });

  it('Boon of Truesight gives truesight 60 feet, and no other boon does', () => {
    expect(computed(indexGiving('boon-of-truesight'), {}).values['senses.truesight']).toBe(60);
    expect(computed(indexGiving('boon-of-fate'), {}).values['senses.truesight']).toBe(0);
  });

  it('two boons on two stats raise both maximums', () => {
    const result = computed(indexGiving('boon-of-fate', 'boon-of-truesight'), {
      [`${P}/boon-of-fate#ability-scores`]: ['str'],
      [`${P}/boon-of-truesight#ability-scores`]: ['dex'],
    });
    expect(result.values['abilities.str.max']).toBe(30);
    expect(result.values['abilities.dex.max']).toBe(30);
    expect(result.values['abilities.con.max']).toBe(20);
  });
});
