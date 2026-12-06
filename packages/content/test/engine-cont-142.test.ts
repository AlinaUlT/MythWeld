import { type Computed, compute, finderOf } from '@grimoire/engine';
import {
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionAttacks,
  fifthEditionModule,
  fifthEditionRollTest,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenB } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-142: Shillelagh on the real built entities. SRD 5.1: a club or quarterstaff attacks and
// damages with the spellcasting ability (Wisdom for the Druid) instead of Strength, and its die
// becomes a d8. SRD 5.2.1: the same, and the die is d8, d10 at level 5, d12 at 11, 2d6 at 17.
// Golden A (hill dwarf cleric 1): STR 13 (+1), WIS 15 + 1 = 16 (+3), proficiency +2, a cleric is
// proficient with simple weapons: the club's hit is 1 + 2 = 3 and, with the spell, 3 + 2 = 5; its
// damage is +1 and, with the spell, +3. Club 1d4, quarterstaff 1d6 (SRD equipment).

type Ruleset = '2014' | '2024';
const built = { '2014': buildEntities('2014'), '2024': buildEntities('2024') } as const;
const indexes = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => [
    ruleset,
    importedIndex(
      ruleset,
      Object.fromEntries(built[ruleset].entities.map((entity) => [entity.id, entity])),
    ).index,
  ]),
);
const golden = { '2014': goldenA, '2024': goldenB } as const;
const CLASS = { '2014': 'srd-2014:class/cleric', '2024': 'srd-2024:class/fighter' } as const;

/** What each computed sheet was made from, for the attack list that reads the equipped items. */
const madeFrom = new WeakMap<object, { ruleset: Ruleset; character: FifthEditionCharacter }>();

function sheet(ruleset: Ruleset, on: boolean, level = 1): Computed<FifthEditionEntity> {
  const character = golden[ruleset];
  const id = `srd-${ruleset}:spell/shillelagh`;
  const entity = built[ruleset].entities.find((each) => each.id === id);
  const toggles = Object.fromEntries((entity?.effects ?? []).map((e) => [`${id}#${e.id}`, on]));
  const opened = openFifthEditionCharacter({
    ...character,
    state: { ...character.state, toggles },
    systemData: {
      ...character.systemData,
      ...(level > 1 && {
        classes: [
          { id: CLASS[ruleset], level, hp: ['max', ...Array<string>(level - 1).fill('avg')] },
        ],
      }),
      spells: { [CLASS[ruleset]]: { known: [id] } },
      inventory: ['club', 'quarterstaff', 'dagger'].map((slug, index) => ({
        uid: `5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b${String(index).padStart(2, '0')}`,
        itemId: `srd-${ruleset}:item/${slug}`,
        qty: 1,
        equipped: true,
        attuned: false,
      })),
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  const computed = compute(opened.value, indexes[ruleset] as never, fifthEditionModule);
  madeFrom.set(computed, { ruleset, character: opened.value });
  return computed;
}

const attack = (computed: Computed<FifthEditionEntity>, key: string) => {
  const from = madeFrom.get(computed);
  if (from === undefined) throw new Error('not made by sheet()');
  const find = finderOf(from.character, indexes[from.ruleset] as never);
  return fifthEditionAttacks(computed, from.character, find).find((each) => each.key === key);
};

describe('CONT-142 Shillelagh', () => {
  it('builds with no problem', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      expect(built[ruleset].problems, ruleset).toEqual([]);
    }
  });

  it('SRD 5.1: the club attacks and damages with Wisdom, and rolls a d8', () => {
    const off = sheet('2014', false);
    const on = sheet('2014', true);
    expect(off.values['attacks.club.hit']).toBe(3);
    expect(on.values['attacks.club.hit']).toBe(5);
    expect(off.values['attacks.club.damage']).toBe(1);
    expect(on.values['attacks.club.damage']).toBe(3);
    expect(attack(off, 'club')?.damage?.dice).toBe('1d4');
    expect(attack(on, 'club')?.damage?.dice).toBe('1d8');
    expect(attack(on, 'quarterstaff')?.damage?.dice).toBe('1d8');
    expect(on.values['attacks.quarterstaff.damage']).toBe(3);
  });

  it('changes no other weapon', () => {
    const on = sheet('2014', true);
    const off = sheet('2014', false);
    expect(on.values['attacks.dagger.hit']).toBe(off.values['attacks.dagger.hit']);
    expect(on.values['attacks.dagger.damage']).toBe(off.values['attacks.dagger.damage']);
    expect(attack(on, 'dagger')?.damage?.dice).toBe('1d4');
  });

  it('SRD 5.2.1: the die is d8, d10 at level 5, d12 at 11, 2d6 at 17', () => {
    const dice = (level: number) => attack(sheet('2024', true, level), 'club')?.damage?.dice;
    expect(dice(1)).toBe('1d8');
    expect(dice(4)).toBe('1d8');
    expect(dice(5)).toBe('1d10');
    expect(dice(10)).toBe('1d10');
    expect(dice(11)).toBe('1d12');
    expect(dice(16)).toBe('1d12');
    expect(dice(17)).toBe('2d6');
    expect(attack(sheet('2024', false, 17), 'club')?.damage?.dice).toBe('1d4');
  });

  it('SRD 5.2.1: the stat swap is Wisdom minus Strength', () => {
    const off = sheet('2024', false);
    const on = sheet('2024', true);
    const swap =
      (on.values['abilities.wis.mod'] as number) - (off.values['abilities.str.mod'] as number);
    expect(on.values['attacks.club.hit'] as number).toBe(
      (off.values['attacks.club.hit'] as number) + swap,
    );
    expect(on.values['attacks.club.damage'] as number).toBe(
      (off.values['attacks.club.damage'] as number) + swap,
    );
  });

  // CONT-162: SRD 5.1: "The weapon also becomes magical, if it isn't already." SRD 5.2.1: the hit
  // "can be Force damage or the weapon's normal damage type". The roll reads the swapped stat, so
  // Rage's Strength-only bonus and Reckless Attack's Strength advantage do not reach it.
  it('SRD 5.1: the club and the quarterstaff become magical, the dagger does not', () => {
    const off = sheet('2014', false);
    const on = sheet('2014', true);
    expect(attack(off, 'club')?.magical).toBeUndefined();
    expect(attack(on, 'club')?.magical).toBe(true);
    expect(attack(on, 'quarterstaff')?.magical).toBe(true);
    expect(attack(on, 'dagger')?.magical).toBeUndefined();
  });

  it('SRD 5.2.1: the damage can be Force', () => {
    expect(attack(sheet('2024', false), 'club')?.damage?.type).toBe('bludgeoning');
    expect(attack(sheet('2024', true), 'club')?.damage?.type).toBe('force');
    expect(attack(sheet('2024', true), 'dagger')?.damage?.type).toBe('piercing');
  });

  it('the weapon roll reads Wisdom for its mode and its stat bonus while the spell is on', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      const off = fifthEditionRollTest(sheet(ruleset, false), 'attacks.club.hit');
      const on = fifthEditionRollTest(sheet(ruleset, true), 'attacks.club.hit');
      if (off?.kind !== 'weaponAttack' || on?.kind !== 'weaponAttack') throw new Error('no roll');
      expect(off.targets).toContain('roll.attack.weapon.stat.str');
      expect(on.targets).toContain('roll.attack.weapon.stat.wis');
      expect(on.targets).not.toContain('roll.attack.weapon.stat.str');
      expect(on.damage?.bonusTargets).toContain('damage.weapon.stat.wis.bonus');
      expect(on.damage?.bonusTargets).not.toContain('damage.weapon.stat.str.bonus');
    }
  });
});
