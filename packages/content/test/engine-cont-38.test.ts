import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenB } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-38: the spells whose effects change the sheet while they last, on the real built entities
// (import plus the hand-written mechanics). A spell counts while its switch is on (ADR 021). The
// expected numbers are worked out by hand from the SRD text and SPEC §6.7, never from a run.
// Golden A (2014 hill dwarf cleric 1): DEX 10 (+0), walking speed 25, no darkvision beyond the
// dwarf's 60 feet. Golden B (2024 human fighter 1): DEX 13 (+1), speed 30. With no gear, AC is
// 10 + DEX: 10 for A, 11 for B. Chain mail is AC 16 and a shield +2.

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

interface Options {
  /** The inventory slugs, all equipped. */
  readonly gear?: readonly string[];
  /** The spell the character knows, by slug, and whether its switches are on. */
  readonly spell?: { readonly slug: string; readonly on: boolean };
}

function sheet(ruleset: Ruleset, { gear = [], spell }: Options = {}): Computed<FifthEditionEntity> {
  const character = golden[ruleset];
  const id = spell === undefined ? undefined : `srd-${ruleset}:spell/${spell.slug}`;
  const entity = built[ruleset].entities.find((each) => each.id === id);
  const toggles = Object.fromEntries(
    (entity?.effects ?? []).map((effect) => [`${id}#${effect.id}`, spell?.on ?? false]),
  );
  const opened = openFifthEditionCharacter({
    ...character,
    state: { ...character.state, toggles },
    systemData: {
      ...character.systemData,
      spells: id === undefined ? {} : { [CLASS[ruleset]]: { known: [id] } },
      inventory: gear.map((slug, index) => ({
        uid: `5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b${String(index).padStart(2, '0')}`,
        itemId: `srd-${ruleset}:item/${slug}`,
        qty: 1,
        equipped: true,
        attuned: false,
      })),
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, indexes[ruleset] as never, fifthEditionModule);
}

const on = (slug: string): Options => ({ spell: { slug, on: true } });
const off = (slug: string): Options => ({ spell: { slug, on: false } });
const BOTH = ['2014', '2024'] as const;

describe('CONT-38 the build', () => {
  it('has no problem, and each spell file is merged', () => {
    for (const ruleset of BOTH) {
      expect(built[ruleset].problems, ruleset).toEqual([]);
      for (const slug of ['mage-armor', 'shield', 'longstrider', 'barkskin', 'haste']) {
        const spell = built[ruleset].entities.find((e) => e.id === `srd-${ruleset}:spell/${slug}`);
        expect(spell?.meta?.manual, `${ruleset} ${slug}`).toBeUndefined();
        expect(spell?.effects?.length, `${ruleset} ${slug}`).toBeGreaterThan(0);
      }
    }
  });

  it('puts every effect behind a switch that is off by default', () => {
    for (const ruleset of BOTH) {
      const spells = built[ruleset].entities.filter(
        (e) => e.type === 'spell' && (e.effects ?? []).length > 0,
      );
      expect(spells.length, ruleset).toBeGreaterThanOrEqual(11);
      for (const spell of spells) {
        for (const effect of spell.effects ?? []) {
          expect(effect.toggle?.default, `${spell.id}#${effect.id}`).toBe(false);
        }
      }
    }
  });
});

describe('CONT-38 armor class', () => {
  it('Mage Armor makes the base AC 13 + DEX, only with no armor worn', () => {
    // A: 13 + 0 = 13 against 10. B: 13 + 1 = 14 against 11.
    expect(sheet('2014').values['ac.total']).toBe(10);
    expect(sheet('2014', on('mage-armor')).values['ac.total']).toBe(13);
    expect(sheet('2014', off('mage-armor')).values['ac.total']).toBe(10);
    expect(sheet('2024', on('mage-armor')).values['ac.total']).toBe(14);
    // Chain mail is worn: the spell ends, and AC is the chain mail's 16 (A), 16 (B).
    expect(sheet('2014', { ...on('mage-armor'), gear: ['chain-mail'] }).values['ac.total']).toBe(
      16,
    );
    expect(sheet('2024', { ...on('mage-armor'), gear: ['chain-mail'] }).values['ac.total']).toBe(
      17,
    );
  });

  it('Shield gives +5 and Shield of Faith +2', () => {
    for (const ruleset of BOTH) {
      const base = ruleset === '2014' ? 10 : 11;
      expect(sheet(ruleset, on('shield')).values['ac.total'], ruleset).toBe(base + 5);
      expect(sheet(ruleset, off('shield')).values['ac.total'], ruleset).toBe(base);
      expect(sheet(ruleset, on('shield-of-faith')).values['ac.total'], ruleset).toBe(base + 2);
    }
  });

  it('Barkskin sets a floor: 16 (2014) or 17 (2024), never lowering a higher AC', () => {
    expect(sheet('2014', on('barkskin')).values['ac.total']).toBe(16);
    expect(sheet('2024', on('barkskin')).values['ac.total']).toBe(17);
    // Chain mail alone is 16: the 2014 floor of 16 changes nothing, the 2024 floor of 17 lifts it.
    // Plate armor is 18 (no DEX): both floors are below it.
    expect(sheet('2014', { ...on('barkskin'), gear: ['plate-armor'] }).values['ac.total']).toBe(18);
    expect(sheet('2024', { ...on('barkskin'), gear: ['plate-armor'] }).values['ac.total']).toBe(19);
  });
});

describe('CONT-38 speed', () => {
  it('Longstrider adds 10 feet', () => {
    expect(sheet('2014').values['speed.walk']).toBe(25);
    expect(sheet('2014', on('longstrider')).values['speed.walk']).toBe(35);
    expect(sheet('2024').values['speed.walk']).toBe(30);
    expect(sheet('2024', on('longstrider')).values['speed.walk']).toBe(40);
    expect(sheet('2024', off('longstrider')).values['speed.walk']).toBe(30);
  });

  it('Haste doubles speed, adds +2 AC and gives advantage on DEX saves', () => {
    expect(sheet('2014', on('haste')).values['speed.walk']).toBe(50);
    expect(sheet('2024', on('haste')).values['speed.walk']).toBe(60);
    expect(sheet('2014', on('haste')).values['ac.total']).toBe(12);
    expect(sheet('2024', on('haste')).values['ac.total']).toBe(13);
    expect(sheet('2024').values['abilities.dex.saveMode'] ?? 0).toBe(0);
    expect(sheet('2024', on('haste')).values['abilities.dex.saveMode']).toBe(1);
  });

  it('Fly gives a 60-foot flying speed and Spider Climb a climbing speed equal to walking', () => {
    for (const ruleset of BOTH) {
      expect(sheet(ruleset).values['speed.fly'] ?? 0, ruleset).toBe(0);
      expect(sheet(ruleset, on('fly')).values['speed.fly'], ruleset).toBe(60);
      expect(sheet(ruleset, on('spider-climb')).values['speed.climb'], ruleset).toBe(
        ruleset === '2014' ? 25 : 30,
      );
    }
  });
});

describe('CONT-38 defenses, senses and skills', () => {
  it('Stoneskin gives resistance to bludgeoning, piercing and slashing only', () => {
    for (const ruleset of BOTH) {
      const none = sheet(ruleset);
      const stone = sheet(ruleset, on('stoneskin'));
      for (const type of ['bludgeoning', 'piercing', 'slashing']) {
        expect(none.values[`defenses.resist.${type}`] ?? 0, type).toBe(0);
        expect(stone.values[`defenses.resist.${type}`], `${ruleset} ${type}`).toBe(1);
      }
      expect(stone.values['defenses.resist.fire'] ?? 0, ruleset).toBe(0);
    }
  });

  it('Darkvision gives 60 feet (2014) or 150 feet (2024)', () => {
    // A is a hill dwarf: 60 already, the spell's 60 does not stack. B is a human: none.
    expect(sheet('2014', on('darkvision')).values['senses.darkvision']).toBe(60);
    expect(sheet('2024').values['senses.darkvision'] ?? 0).toBe(0);
    expect(sheet('2024', on('darkvision')).values['senses.darkvision']).toBe(150);
    expect(sheet('2024', off('darkvision')).values['senses.darkvision'] ?? 0).toBe(0);
  });

  it('Pass without Trace adds 10 to Stealth', () => {
    for (const ruleset of BOTH) {
      const before = sheet(ruleset).values['skills.stealth.total'] as number;
      expect(sheet(ruleset, on('pass-without-trace')).values['skills.stealth.total'], ruleset).toBe(
        before + 10,
      );
    }
  });
});
