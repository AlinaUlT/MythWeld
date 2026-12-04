import { type Computed, compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenA, goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-103: a trait gives a sense, a Fly Speed or a larger carrying capacity. The numbers are the
// SRDs': Darkvision 60 feet (SRD 5.1) and 60 or 120 feet (SRD 5.2.1), Stonecunning's Tremorsense 60
// feet while it lasts, Draconic Flight's Fly Speed "equal to your Speed", Dragon Wings' 60 feet,
// and the carrying capacity: Strength × 15 pounds, doubled for each size above Medium, one size
// more for Powerful Build.

function open(ruleset: '2014' | '2024') {
  const built = buildEntities(ruleset);
  expect(built.problems).toEqual([]);
  const { entities: _mini, ...header } = ruleset === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({ ...header, entities: built.entities });
  if (!opened.ok) throw new Error(opened.message);
  return { built, index: loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index };
}
const pack2014 = open('2014');
const pack2024 = open('2024');

const run2014 = (character: FifthEditionCharacter): Computed<FifthEditionEntity> =>
  compute(character, pack2014.index, fifthEditionModule);
const run2024 = (character: FifthEditionCharacter): Computed<FifthEditionEntity> =>
  compute(character, pack2024.index, fifthEditionModule);

/** Golden A's person as a level 1 cleric of a 2014 race. */
function race(id: string, lineage?: string): FifthEditionCharacter {
  return withTrackers(
    goldenA,
    { resources: {} },
    {
      choices: {
        'srd-2014:background/acolyte#languages': ['celestial', 'elvish'],
        'srd-2014:class/cleric#skills': ['medicine', 'persuasion'],
        ...(lineage && { [`srd-2014:species/${id}#subrace`]: [`srd-2014:lineage/${lineage}`] }),
      },
      systemData: {
        ...goldenA.systemData,
        species: { id: `srd-2014:species/${id}` },
        classes: [
          {
            id: 'srd-2014:class/cleric',
            subclass: 'srd-2014:subclass/life',
            level: 1,
            hp: ['max'],
          },
        ],
      },
    },
  );
}

/** Golden B as a member of a 2024 species at `level`. */
function member(
  species: string,
  level: number,
  lineage?: string,
  toggles: Record<string, boolean> = {},
): FifthEditionCharacter {
  return withTrackers(
    goldenB,
    { resources: {} },
    {
      choices: {
        ...goldenB.choices,
        ...(lineage && {
          [`srd-2024:species/${species}#lineage`]: [`srd-2024:lineage/${lineage}`],
        }),
      },
      state: { ...goldenB.state, toggles },
      systemData: {
        ...goldenB.systemData,
        species: {
          id: `srd-2024:species/${species}`,
          size: species === 'human' ? 'medium' : undefined,
        },
        classes: [
          {
            id: 'srd-2024:class/fighter',
            level,
            hp: ['max', ...Array(level - 1).fill('avg')],
          },
        ],
      },
    },
  );
}

describe('CONT-103 senses', () => {
  it('gives each SRD 5.1 race with Darkvision 60 feet, and a human none', () => {
    for (const each of ['dwarf', 'elf', 'gnome', 'half-elf', 'half-orc', 'tiefling']) {
      expect(run2014(race(each)).values['senses.darkvision']).toBe(60);
    }
    expect(run2014(race('human')).values['senses.darkvision']).toBe(0);
  });

  it('gives SRD 5.2.1 species 60 or 120 feet, the larger of two sources', () => {
    expect(run2024(member('elf', 1, 'elven-lineage-high-elf')).values['senses.darkvision']).toBe(
      60,
    );
    expect(run2024(member('elf', 1, 'elven-lineage-drow')).values['senses.darkvision']).toBe(120);
    expect(run2024(member('dwarf', 1)).values['senses.darkvision']).toBe(120);
    expect(run2024(member('orc', 1)).values['senses.darkvision']).toBe(120);
    expect(
      run2024(member('gnome', 1, 'gnomish-lineage-rock-gnome')).values['senses.darkvision'],
    ).toBe(60);
    expect(run2024(member('human', 1)).values['senses.darkvision']).toBe(0);
  });

  it('names the trait in the breakdown of a sense', () => {
    const steps = run2024(member('dwarf', 1)).breakdown['senses.darkvision'] ?? [];
    expect(JSON.stringify(steps)).toContain('srd-2024:feature/darkvision-120');
  });

  it('gives Stonecunning’s Tremorsense of 60 feet only while it is switched on', () => {
    const stone = 'srd-2024:feature/stonecunning#tremorsense';
    expect(run2024(member('dwarf', 1)).values['senses.tremorsense']).toBe(0);
    expect(
      run2024(member('dwarf', 1, undefined, { [stone]: true })).values['senses.tremorsense'],
    ).toBe(60);
  });

  it('gives the Ranger’s Feral Senses 30 feet of Blindsight', () => {
    const feral = pack2024.built.entities.find(
      (e) => e.id === 'srd-2024:feature/ranger-feral-senses',
    );
    expect(feral?.effects?.map(({ target, op, value }) => [target, op, value])).toEqual([
      ['senses.blindsight', 'max', 30],
    ]);
  });
});

describe('CONT-103 Fly Speed', () => {
  const wings = 'srd-2024:feature/draconic-flight#fly';
  const dragonborn = (level: number, on = false) =>
    member('dragonborn', level, 'draconic-ancestor-red', on ? { [wings]: true } : {});

  it('makes Draconic Flight equal to the Speed, from level 5, while it is switched on', () => {
    const on = run2024(dragonborn(5, true));
    expect(on.values['speed.fly']).toBe(on.values['speed.walk']);
    expect(on.values['speed.fly']).toBeGreaterThan(0);
    expect(run2024(dragonborn(5)).values['speed.fly']).toBe(0);
    expect(run2024(dragonborn(4, true)).values['speed.fly']).toBe(0);
  });

  it('follows the Speed when it changes', () => {
    const base = run2024(dragonborn(5, true));
    const heavy = run2024({
      ...dragonborn(5, true),
      overrides: [{ path: 'speed.walk.bonus', value: 10 }],
    });
    expect(heavy.values['speed.fly']).toBe(Number(base.values['speed.fly']) + 10);
  });

  it('gives both editions’ Dragon Wings their Fly Speed while they are out', () => {
    const wings2014 = pack2014.built.entities.find((e) => e.id === 'srd-2014:feature/dragon-wings');
    expect(wings2014?.effects?.map(({ target, op, value }) => [target, op, value])).toEqual([
      ['speed.fly.match', 'set', 1],
    ]);
    const wings2024 = pack2024.built.entities.find(
      (e) => e.id === 'srd-2024:feature/draconic-sorcery-dragon-wings',
    );
    expect(wings2024?.effects?.map(({ target, op, value }) => [target, op, value])).toEqual([
      ['speed.fly.grant', 'set', 60],
    ]);
  });
});

describe('CONT-103 carrying capacity', () => {
  it('is Strength × 15 for a Medium creature', () => {
    const result = run2024(member('human', 1));
    expect(result.values['capacity.carry']).toBe(Number(result.values['abilities.str.score']) * 15);
  });

  it('is doubled for the Goliath, whose Powerful Build counts as one size larger', () => {
    const goliath = run2024(member('goliath', 1, 'giant-ancestry-stones-endurance'));
    expect(goliath.values['capacity.carry']).toBe(
      Number(goliath.values['abilities.str.score']) * 30,
    );
  });

  it('doubles again for each size above Medium, and halves for Tiny', () => {
    const steps = (size: string) => {
      const character = member('human', 1);
      const result = run2024({
        ...character,
        overrides: [{ path: 'size', value: size }],
      });
      return Number(result.values['capacity.carry']) / Number(result.values['abilities.str.score']);
    };
    expect(['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'].map(steps)).toEqual([
      7.5, 15, 15, 30, 60, 120,
    ]);
  });
});
