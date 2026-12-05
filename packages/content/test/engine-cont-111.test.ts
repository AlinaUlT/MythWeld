import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-111: SRD 5.1's Rogue Expertise: "two of your skill proficiencies, or one of your skill
// proficiencies and your proficiency with thieves' tools". And its Thieves' Cant language. The
// expected values are worked out by hand from the SRD text: the Rogue is proficient with thieves'
// tools and has Stealth and Sleight of Hand from its skill list (test data picks).

const built = buildEntities('2014');
const index = importedIndex(
  '2014',
  Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
).index;

const PART = 'srd-2014:feature/rogue-expertise-1#expertise';
const SKILLS = ['stealth', 'sleightOfHand', 'perception', 'acrobatics'];

function rogue(expertise: string[]): Computed<FifthEditionEntity> {
  const opened = openFifthEditionCharacter({
    ...goldenC2014,
    abilities: { base: { str: 10, dex: 14, con: 12, int: 10, wis: 10, cha: 10 } },
    choices: {
      'srd-2014:class/rogue#skills': SKILLS,
      ...(expertise.length > 0 && { [PART]: expertise }),
    },
    systemData: {
      ...goldenC2014.systemData,
      classes: [{ id: 'srd-2014:class/rogue', level: 1, hp: ['max'] }],
      inventory: [],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index as never, fifthEditionModule);
}

describe("CONT-111 SRD 5.1's Expertise offers a skill or Thieves' Tools", () => {
  it('builds with no problem', () => {
    expect(built.problems).toEqual([]);
  });

  it("offers the four skills and Thieves' Tools", () => {
    const choice = rogue([]).pendingChoices.find(({ part }) => part === PART);
    expect([...(choice?.options ?? [])].sort()).toEqual([...SKILLS, 'thievesTools'].sort());
  });

  it("gives Expertise in a skill and in Thieves' Tools as the proficiency of its own category", () => {
    const result = rogue(['stealth', 'thievesTools']);
    expect(result.warnings.filter((w) => w.code === 'notAnOption')).toEqual([]);
    expect(result.proficiencies).toContainEqual(
      expect.objectContaining({ category: 'skill', key: 'stealth', level: 2 }),
    );
    expect(result.proficiencies).toContainEqual(
      expect.objectContaining({ category: 'tool', key: 'thievesTools', level: 2 }),
    );
    expect(result.proficiencies).not.toContainEqual(
      expect.objectContaining({ category: 'skill', key: 'thievesTools' }),
    );
  });

  it('still takes two skills', () => {
    const result = rogue(['stealth', 'sleightOfHand']);
    expect(result.pendingChoices.some(({ part }) => part === PART)).toBe(false);
    expect(result.warnings.filter((w) => w.code === 'notAnOption')).toEqual([]);
  });

  it('warns, and uses it, for a tool the Rogue is not proficient with', () => {
    const result = rogue(['stealth', 'smithsTools']);
    expect(result.warnings.filter((w) => w.code === 'notAnOption')).toHaveLength(1);
  });
});

describe("CONT-111 SRD 5.1's Thieves' Cant language", () => {
  it('is a language of the pack, added by hand', () => {
    const entity = built.entities.find((each) => each.id === 'srd-2014:language/thieves-cant');
    expect(entity).toMatchObject({ type: 'language', key: 'thievesCant' });
  });

  it('is given by the Rogue at level 1', () => {
    expect(rogue([]).proficiencies).toContainEqual(
      expect.objectContaining({ category: 'language', key: 'thievesCant' }),
    );
  });
});
