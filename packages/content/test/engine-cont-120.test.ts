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

// CONT-120: an item makes a speed at least a value, and gives a sense. The numbers are the SRDs':
// Boots of Striding and Springing, "your walking speed becomes 30 feet, unless your walking speed
// is higher", and the speed isn't reduced by heavy armor; Goggles of Night, Darkvision 60 feet,
// "if you already have darkvision, wearing the goggles increases its range by 60 feet". Species
// speeds: SRD 5.1 Dwarf 25, Human 30; SRD 5.2.1 Human 30, the Wood Elf 35. Darkvision: the SRD 5.1
// Dwarf 60, the Human none; SRD 5.2.1 High Elf 60.

function open(ruleset: '2014' | '2024') {
  const built = buildEntities(ruleset);
  expect(built.problems).toEqual([]);
  const { entities: _mini, ...header } = ruleset === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({ ...header, entities: built.entities });
  if (!opened.ok) throw new Error(opened.message);
  return loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;
}
const index = { '2014': open('2014'), '2024': open('2024') } as const;

type Row = readonly [slug: string, attuned?: boolean];

/** A level 1 character of `species` (and lineage) carrying exactly `rows`, all equipped, computed. */
function carrying(
  ruleset: '2014' | '2024',
  species: string,
  rows: readonly Row[],
  { lineage, str }: { lineage?: string; str?: number } = {},
): Computed<FifthEditionEntity> {
  const golden = ruleset === '2014' ? goldenA : goldenB;
  const klass = ruleset === '2014' ? 'srd-2014:class/cleric' : 'srd-2024:class/fighter';
  const choices: Record<string, string[]> = { ...golden.choices };
  const prefix = `srd-${ruleset}:species/${species}`;
  if (lineage !== undefined) {
    choices[`${prefix}#${ruleset === '2014' ? 'subrace' : 'lineage'}`] = [
      `srd-${ruleset}:lineage/${lineage}`,
    ];
  }
  const character: FifthEditionCharacter = withTrackers(
    golden,
    { resources: {} },
    {
      choices,
      abilities: { base: { ...golden.abilities.base, ...(str !== undefined && { str }) } },
      systemData: {
        ...golden.systemData,
        species: {
          id: prefix as `${string}:${string}/${string}`,
          ...(ruleset === '2024' && { size: 'medium' as const }),
        },
        classes: [
          {
            id: klass,
            ...(ruleset === '2014' && { subclass: 'srd-2014:subclass/life' }),
            level: 1,
            hp: ['max'],
          },
        ],
        inventory: rows.map(([slug, attuned = false], at) => ({
          uid: `5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b${String(at).padStart(2, '0')}`,
          itemId: `srd-${ruleset}:item/${slug}`,
          qty: 1,
          equipped: true,
          attuned,
        })),
      },
    },
  );
  return compute(character, index[ruleset], fifthEditionModule);
}

describe('CONT-120 Boots of Striding and Springing', () => {
  it('makes a slower speed 30 feet, and leaves a faster one alone', () => {
    const boots: Row[] = [['boots-of-striding-and-springing', true]];
    // SRD 5.1 Dwarf 25 → 30; Human 30 stays 30.
    expect(carrying('2014', 'dwarf', [], { lineage: 'hill-dwarf' }).values['speed.walk']).toBe(25);
    expect(carrying('2014', 'dwarf', boots, { lineage: 'hill-dwarf' }).values['speed.walk']).toBe(
      30,
    );
    expect(carrying('2014', 'human', boots).values['speed.walk']).toBe(30);
    // SRD 5.2.1 Wood Elf 35 stays 35, "unless your speed is higher".
    const wood = { lineage: 'elven-lineage-wood-elf' };
    expect(carrying('2024', 'elf', [], wood).values['speed.walk']).toBe(35);
    expect(carrying('2024', 'elf', boots, wood).values['speed.walk']).toBe(35);
    expect(carrying('2024', 'human', boots).values['speed.walk']).toBe(30);
  });

  it('gives nothing until it is attuned, in both rulesets', () => {
    const loose: Row[] = [['boots-of-striding-and-springing']];
    expect(carrying('2014', 'dwarf', loose, { lineage: 'hill-dwarf' }).values['speed.walk']).toBe(
      25,
    );
    expect(
      carrying('2024', 'human', [['boots-of-striding-and-springing', false]]).values['speed.walk'],
    ).toBe(30);
  });

  it('does not reduce the speed for heavy armor', () => {
    // SRD 5.1: chain mail needs Strength 13; a human with 8 loses 10 feet: 30 − 10 = 20. The boots
    // give 30 and no reduction.
    const mail: Row = ['chain-mail'];
    expect(carrying('2014', 'human', [mail], { str: 8 }).values['speed.walk']).toBe(20);
    expect(
      carrying('2014', 'human', [mail, ['boots-of-striding-and-springing', true]], { str: 8 })
        .values['speed.walk'],
    ).toBe(30);
  });

  it('shows the floor as a step of the speed', () => {
    const run = carrying('2014', 'dwarf', [['boots-of-striding-and-springing', true]], {
      lineage: 'hill-dwarf',
    });
    const steps = run.breakdown['speed.walk'] ?? [];
    expect(steps.some((step) => step.kind === 'path' && step.path === 'speed.walk.min')).toBe(true);
  });
});

describe('CONT-120 Goggles of Night', () => {
  it('gives Darkvision 60 feet to a character without it', () => {
    expect(carrying('2014', 'human', []).values['senses.darkvision']).toBe(0);
    expect(carrying('2014', 'human', [['goggles-of-night']]).values['senses.darkvision']).toBe(60);
    expect(carrying('2024', 'human', [['goggles-of-night']]).values['senses.darkvision']).toBe(60);
  });

  it('adds 60 feet to a Darkvision the character already has', () => {
    const hill = { lineage: 'hill-dwarf' };
    expect(carrying('2014', 'dwarf', [], hill).values['senses.darkvision']).toBe(60);
    expect(
      carrying('2014', 'dwarf', [['goggles-of-night']], hill).values['senses.darkvision'],
    ).toBe(120);
    const high = { lineage: 'elven-lineage-high-elf' };
    expect(carrying('2024', 'elf', [], high).values['senses.darkvision']).toBe(60);
    expect(carrying('2024', 'elf', [['goggles-of-night']], high).values['senses.darkvision']).toBe(
      120,
    );
  });
});

describe('CONT-120 the 2024 Belt of Dwarvenkind', () => {
  it('gives Darkvision 60 feet, and a Darkvision of 120 feet stays', () => {
    const belt: Row[] = [['belt-of-dwarvenkind', true]];
    expect(carrying('2024', 'human', belt).values['senses.darkvision']).toBe(60);
    // Not attuned, the belt gives nothing.
    expect(
      carrying('2024', 'human', [['belt-of-dwarvenkind', false]]).values['senses.darkvision'],
    ).toBe(0);
    // SRD 5.2.1 Dwarf: Darkvision 120 feet; the belt does not lower it.
    expect(carrying('2024', 'dwarf', belt).values['senses.darkvision']).toBe(120);
  });
});
