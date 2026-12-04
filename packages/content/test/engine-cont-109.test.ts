import { compute, evaluateNumber, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  fifthEditionModule,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenA } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014 } from '../src/index.ts';

// CONT-109: Stonecunning and Artificer's Lore (SRD 5.1) double the proficiency bonus on an
// Intelligence (History) check about one subject. The subject is the effect's `situational` text;
// the effect is never applied to the skill's total, so History stays as the sheet computes it.
// Control numbers: SRD 5.1 (the traits' text) and SPEC §6.7 golden A (proficiency bonus +2 at
// level 1, +3 at level 5).

const built = buildEntities('2014');
const { entities: _mini, ...header } = srd2014;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

function person(race: string, lineage: string, level: number, history = false) {
  return withTrackers(
    goldenA,
    {},
    {
      choices: {
        'srd-2014:background/acolyte#languages': ['celestial', 'elvish'],
        'srd-2014:class/cleric#skills': history
          ? ['history', 'persuasion']
          : ['medicine', 'persuasion'],
        [`srd-2014:species/${race}#subrace`]: [`srd-2014:lineage/${lineage}`],
      },
      systemData: {
        ...goldenA.systemData,
        species: { id: `srd-2014:species/${race}` },
        classes: [
          {
            id: 'srd-2014:class/cleric',
            subclass: 'srd-2014:subclass/life',
            level,
            hp: ['max', ...Array(level - 1).fill('avg')],
          },
        ],
      },
    },
  );
}

const run = (character: ReturnType<typeof person>) => compute(character, index, fifthEditionModule);

const feature = (slug: string) => {
  const found = built.entities.find((each) => each.id === `srd-2014:feature/${slug}`);
  return found?.type === 'feature' ? found : undefined;
};

describe('CONT-109 a doubled proficiency on a History check about one thing', () => {
  it('merges both files with no problem', () => {
    expect(built.problems).toEqual([]);
    expect(built.mechanized).toEqual(
      expect.arrayContaining(
        ['stonecunning', 'artificers-lore'].map((s) => `srd-2014:feature/${s}`),
      ),
    );
  });

  it.each([
    ['stonecunning', 'dwarf', 'hill-dwarf', 'On a check about the origin of stonework'],
    [
      'artificers-lore',
      'gnome',
      'rock-gnome',
      'On a check about magic items, alchemical objects or technological devices',
    ],
  ])('keeps %s as a situational bonus on History', (slug, race, lineage, text) => {
    expect(feature(slug)?.effects).toMatchObject([
      { target: 'skills.history.bonus', op: 'add', situational: { en: text } },
    ]);
    for (const level of [1, 5]) {
      const result = run(person(race, lineage, level));
      expect(result.warnings, `level ${level}`).toEqual([]);
      // Never applied to the number: History is its stat only (INT +0 in golden A, no proficiency).
      expect(result.values['skills.history.bonus'] ?? 0).toBe(0);
      const history = run(person(race, lineage, level, true));
      expect(history.values['skills.history.prof']).toBe(1);
      expect(history.values['skills.history.bonus'] ?? 0).toBe(0);
    }
  });

  it('adds the proficiency bonus once more when proficient, twice when not, nothing past expertise', () => {
    // SRD 5.1: double the proficiency bonus instead of the normal one. Net of what the sheet
    // already counts: (2 - level) * bonus. Level 1: bonus 2; level 5: bonus 3 (SPEC §6.7).
    const formula = feature('stonecunning')?.effects?.[0]?.value;
    expect(formula).toBe(feature('artificers-lore')?.effects?.[0]?.value);
    const net = (prof: number, bonus: number) => {
      const read = (path: string) => (path === 'skills.history.prof' ? prof : bonus);
      return evaluateNumber(String(formula), (path) => read(path));
    };
    expect([net(0, 2).value, net(1, 2).value, net(2, 2).value]).toEqual([4, 2, 0]);
    expect([net(0, 3).value, net(1, 3).value]).toEqual([6, 3]);
    expect(net(0, 2).warnings).toEqual([]);
    // The sheet's own paths answer the same: the formula reads `prof` and `skills.history.prof`.
    const result = run(person('dwarf', 'hill-dwarf', 5, true));
    expect(result.values.prof).toBe(3);
    expect(result.values['skills.history.prof']).toBe(1);
  });
});
