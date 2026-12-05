import { compute, loadContentIndex } from '@grimoire/engine';
import { describe, expect, it } from 'vitest';
import {
  aimedBonusPath,
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  openFifthEditionCharacter,
  openFifthEditionPack,
  type SpellDef,
  spellDice,
  spellPathKey,
} from '../src/index.ts';
import { opened } from './golden/checks.ts';
import { goldenA, srd2014 } from './golden/index.ts';

// CONT-86: a bonus to a spell's damage aimed at one spell, a school, a damage type, or a class's
// cantrips. The rules are ENG-55 §8's (one bonus, added once to one damage roll) with the aim of
// SRD 5.1's Agonizing Blast and Empowered Evocation and SRD 5.2.1's Elemental Affinity (§8). The
// values are worked out by hand: a path's number is added once, in the formula, as `@<path>`.

type SpellInput = Pick<SpellDef, 'id' | 'level' | 'damage' | 'scaling'> &
  Partial<Pick<SpellDef, 'school' | 'classes'>>;

const eldritchBlast: SpellInput = {
  id: 'srd-2014:spell/eldritch-blast',
  level: 0,
  school: 'evocation',
  classes: ['warlock'],
  damage: [{ formula: '1d10', type: 'force' }],
};
/** Two damages of two types, as Flame Strike has them. */
const flameStrike: SpellInput = {
  id: 'srd-2014:spell/flame-strike',
  level: 5,
  school: 'evocation',
  classes: ['cleric'],
  damage: [
    { formula: '4d6', type: 'fire' },
    { formula: '4d6', type: 'radiant' },
  ],
};
const formulas = (spell: SpellInput, values: Record<string, number | string>, slot?: number) =>
  spellDice(spell, { 'damage.spell.bonus': 0, ...values }, slot === undefined ? {} : { slot });

describe('CONT-86 a narrower damage bonus', () => {
  it('writes a spell id as its slug in camelCase and a path by its aim', () => {
    expect(spellPathKey('srd-2014:spell/eldritch-blast')).toBe('eldritchBlast');
    expect(spellPathKey('srd-2024:spell/eldritch-blast')).toBe('eldritchBlast');
    expect(spellPathKey('hb-local:spell/fire-bolt-2')).toBe('fireBolt2');
    expect(aimedBonusPath('school', 'evocation')).toBe('damage.spell.school.evocation.bonus');
  });

  it('adds a spell id’s bonus to that spell only', () => {
    const values = { 'damage.spell.id.eldritchBlast.bonus': 3 };
    expect(formulas(eldritchBlast, values).damage).toEqual([
      { formula: '1d10 + @damage.spell.id.eldritchBlast.bonus', type: 'force' },
    ]);
    expect(formulas(flameStrike, values).damage.map(({ formula }) => formula)).toEqual([
      '4d6',
      '4d6',
    ]);
  });

  it('adds a school’s bonus to the first damage of each spell of the school', () => {
    const values = { 'damage.spell.school.evocation.bonus': -1 };
    expect(formulas(flameStrike, values).damage.map(({ formula }) => formula)).toEqual([
      '4d6 + @damage.spell.school.evocation.bonus',
      '4d6',
    ]);
    const abjuration = { ...flameStrike, school: 'abjuration' };
    expect(formulas(abjuration, values).damage.map(({ formula }) => formula)).toEqual([
      '4d6',
      '4d6',
    ]);
  });

  it('adds a type’s bonus to the first damage of that type', () => {
    const values = { 'damage.spell.type.radiant.bonus': 2 };
    expect(formulas(flameStrike, values).damage.map(({ formula }) => formula)).toEqual([
      '4d6',
      '4d6 + @damage.spell.type.radiant.bonus',
    ]);
    expect(formulas(eldritchBlast, values).damage[0]?.formula).toBe('1d10');
  });

  it('adds a class’s cantrip bonus to its cantrips only', () => {
    const values = { 'damage.spell.cantrip.warlock.bonus': 2 };
    expect(formulas(eldritchBlast, values).damage[0]?.formula).toBe(
      '1d10 + @damage.spell.cantrip.warlock.bonus',
    );
    const warlockSpell = { ...flameStrike, classes: ['warlock'] };
    expect(formulas(warlockSpell, values).damage[0]?.formula).toBe('4d6');
    expect(formulas({ ...eldritchBlast, classes: ['wizard'] }, values).damage[0]?.formula).toBe(
      '1d10',
    );
  });

  it('adds each bonus once, with the general one, after the scaling', () => {
    const values = {
      'damage.spell.bonus': 1,
      'damage.spell.school.evocation.bonus': 2,
      'damage.spell.type.fire.bonus': 3,
    };
    const scaled = { ...flameStrike, scaling: { kind: 'slot' as const, formula: '1d6' } };
    expect(spellDice(scaled, values, { slot: 6 }).damage.map(({ formula }) => formula)).toEqual([
      '5d6 + @damage.spell.bonus + @damage.spell.school.evocation.bonus + @damage.spell.type.fire.bonus',
      '4d6',
    ]);
  });

  it('adds nothing for 0 or for a path no effect names, and warns for what is not a number', () => {
    expect(formulas(eldritchBlast, { 'damage.spell.id.eldritchBlast.bonus': 0 }).damage[0]).toEqual(
      { formula: '1d10', type: 'force' },
    );
    expect(formulas(eldritchBlast, {})).toMatchObject({ warnings: [] });
    const bad = formulas(eldritchBlast, { 'damage.spell.id.eldritchBlast.bonus': 'x' });
    expect(bad.damage[0]?.formula).toBe('1d10');
    expect(bad.warnings.map(({ message: _, ...rest }) => rest)).toEqual([
      { code: 'missingPath', path: 'damage.spell.id.eldritchBlast.bonus' },
    ]);
  });
});

describe('CONT-86 the paths a character computes', () => {
  const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened(openFifthEditionPack(srd2014))]);
  const feat = (id: string, target: string, value: string | number, toggle = false) => ({
    id: `character:feat/${id}`,
    type: 'feat' as const,
    ruleset: 'any' as const,
    name: { en: id },
    source: { pack: 'character' },
    effects: [
      {
        id: 'more',
        target,
        op: 'add' as const,
        value,
        ...(toggle && { toggle: { label: { en: id }, default: false } }),
      },
    ],
  });
  const run = (feats: ReturnType<typeof feat>[]): ReturnType<typeof compute> => {
    const character = opened(
      openFifthEditionCharacter({
        ...goldenA,
        localEntities: feats,
        systemData: { ...goldenA.systemData, feats: feats.map(({ id }) => ({ id })) },
      }),
    ) as FifthEditionCharacter;
    return compute(character, index.index, fifthEditionModule);
  };

  it('has a path for each aimed target an effect names, with its breakdown, and none else', () => {
    // Golden A: Charisma 12 gives +1, Intelligence 8 gives -1.
    const result = run([
      feat('blast', 'damage.spell.id.eldritchBlast.bonus', '@abilities.cha.mod'),
      feat('evoke', 'damage.spell.school.evocation.bonus', '@abilities.int.mod'),
    ]);
    expect(result.values['damage.spell.id.eldritchBlast.bonus']).toBe(1);
    expect(result.values['damage.spell.school.evocation.bonus']).toBe(-1);
    expect(result.breakdown['damage.spell.id.eldritchBlast.bonus']).toEqual([
      expect.objectContaining({ kind: 'effect', part: 'character:feat/blast#more', change: 1 }),
    ]);
    expect(result.values['damage.spell.type.fire.bonus']).toBeUndefined();
    expect(run([]).values['damage.spell.id.eldritchBlast.bonus']).toBeUndefined();
  });

  it('is 0 while the effect’s switch is off', () => {
    const off = run([feat('blast', 'damage.spell.type.fire.bonus', 2, true)]);
    expect(off.values['damage.spell.type.fire.bonus']).toBe(0);
    expect(off.breakdown['damage.spell.type.fire.bonus']).toEqual([]);
  });
});
