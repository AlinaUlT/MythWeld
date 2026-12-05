import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  fifthEditionModule,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-98: SRD 5.2.1's Primal Knowledge (Barbarian, level 3): "You gain proficiency in another skill
// of your choice from the skill list available to Barbarians at level 1. In addition, while your
// Rage is active ... you can make it as a Strength check ... Acrobatics, Intimidation, Perception,
// Stealth, or Survival." The Barbarian's level 1 list is read from `5e-SRD-Classes.json`
// (5e-database e6edf9a): Animal Handling, Athletics, Intimidation, Nature, Perception, Survival.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const feature = 'srd-2024:feature/barbarian-primal-knowledge';
const part = `${feature}#skill`;
const classList = [
  'animalHandling',
  'athletics',
  'intimidation',
  'nature',
  'perception',
  'survival',
].sort();
const strong = ['acrobatics', 'intimidation', 'perception', 'stealth', 'survival'];

const barbarian = (level: number, picks: Record<string, string[]> = {}, on = false) =>
  withTrackers(
    goldenB,
    { resources: {} },
    {
      choices: { ...goldenB.choices, ...picks },
      state: {
        ...goldenB.state,
        toggles: Object.fromEntries(strong.map((skill) => [`${feature}#${skill}`, on])),
      },
      systemData: {
        ...goldenB.systemData,
        classes: [
          {
            id: 'srd-2024:class/barbarian',
            level,
            hp: ['max', ...Array(level - 1).fill('avg')],
          },
        ],
      },
    },
  );

const run = (level: number, picks?: Record<string, string[]>, on?: boolean) =>
  compute(barbarian(level, picks, on), index, fifthEditionModule);

describe('CONT-98 Primal Knowledge', () => {
  it('builds without a problem', () => {
    expect(built.problems).toEqual([]);
  });

  it("offers the Barbarian's six skills at level 3, none at level 2", () => {
    const at = (level: number) => run(level).pendingChoices.find((each) => each.part === part);
    expect(at(2)).toBeUndefined();
    expect([...(at(3)?.options ?? [])].sort()).toEqual(classList);
  });

  it('takes a pick on the list and warns on one off it', () => {
    const good = run(3, { [part]: ['nature'] });
    expect(good.pendingChoices.some((each) => each.part === part)).toBe(false);
    expect(good.warnings.filter((each) => 'part' in each && each.part === part)).toEqual([]);
    for (const skill of ['arcana']) {
      const bad = run(3, { [part]: [skill] });
      expect(
        bad.warnings.some((each) => 'part' in each && each.part === part),
        skill,
      ).toBe(true);
    }
  });

  it('turns the five skills to Strength only while the switch is on', () => {
    const off = run(3).keys;
    const on = run(3, {}, true).keys;
    for (const skill of strong) {
      expect(on[`skills.${skill}.ability`]?.key, skill).toBe('str');
    }
    expect(off['skills.stealth.ability']?.key).toBe('dex');
    expect(on['skills.sleightOfHand.ability']?.key).toBe('dex');
    expect(run(2, {}, true).keys['skills.stealth.ability']?.key).toBe('dex');
  });
});
