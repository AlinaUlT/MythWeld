import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenC2024 } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import type { Ruleset } from '../src/import/frame.ts';
import { importedIndex } from './real.ts';

// CONT-89: Extra Attack on the real built entities of both SRDs. The numbers are the SRD text's:
// "you can attack twice, instead of once" from level 5 for the Barbarian, Fighter, Monk, Paladin
// and Ranger; the Fighter's number rises to three at level 11 and four at level 20 (SRD 5.1:
// Extra Attack (2) and (3); SRD 5.2.1: Two Extra Attacks and Three Extra Attacks). The features
// do not add up: a second source gives its own whole number, the highest counts.

const PACK = { '2014': 'srd-2014', '2024': 'srd-2024' } as const;
const FIRST = { '2014': goldenC2014, '2024': goldenC2024 } as const;
const PATH = 'attack.count';

const built = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => {
    const result = buildEntities(ruleset);
    const replacing = Object.fromEntries(result.entities.map((entity) => [entity.id, entity]));
    return [ruleset, { result, index: importedIndex(ruleset, replacing).index }];
  }),
) as Record<Ruleset, { result: ReturnType<typeof buildEntities>; index: never }>;

const SCORES = { str: 14, dex: 14, con: 12, int: 10, wis: 12, cha: 10 };

/** A character with the classes given, `[class, level]`, and no subclass or pick made. */
function computedOf(
  ruleset: Ruleset,
  classes: ReadonlyArray<readonly [string, number]>,
): Computed<FifthEditionEntity> {
  const pack = PACK[ruleset];
  const base = FIRST[ruleset];
  const opened = openFifthEditionCharacter({
    ...base,
    abilities: { base: SCORES },
    systemData: {
      ...base.systemData,
      classes: classes.map(([name, level]) => ({
        id: `${pack}:class/${name}`,
        level,
        hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
      })),
      inventory: [],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value as FifthEditionCharacter, built[ruleset].index, fifthEditionModule);
}

const count = (ruleset: Ruleset, classes: ReadonlyArray<readonly [string, number]>) =>
  computedOf(ruleset, classes).values[PATH];

const EVERY = ['barbarian', 'fighter', 'monk', 'paladin', 'ranger'] as const;

describe.each(['2014', '2024'] as const)('CONT-89 Extra Attack in SRD %s', (ruleset) => {
  it('builds with no problem and has no Extra Attack left manual', () => {
    expect(built[ruleset].result.problems).toEqual([]);
    const extra = built[ruleset].result.entities.filter((entity) =>
      /extra attacks?/i.test(entity.name.en ?? ''),
    );
    // Five classes, and the Fighter has two more in each SRD: seven in all.
    expect(extra).toHaveLength(7);
    for (const entity of extra) expect(entity.meta?.manual, entity.id).toBeUndefined();
  });

  it.each(EVERY)('the %s attacks once before level 5 and twice at level 5', (name) => {
    expect(count(ruleset, [[name, 4]])).toBe(1);
    expect(count(ruleset, [[name, 5]])).toBe(2);
    expect(count(ruleset, [[name, 10]])).toBe(2);
  });

  it('the Fighter attacks three times at level 11 and four at level 20', () => {
    expect(count(ruleset, [['fighter', 10]])).toBe(2);
    expect(count(ruleset, [['fighter', 11]])).toBe(3);
    expect(count(ruleset, [['fighter', 19]])).toBe(3);
    expect(count(ruleset, [['fighter', 20]])).toBe(4);
  });

  it('is not added up across classes, and the highest counts', () => {
    expect(
      count(ruleset, [
        ['fighter', 5],
        ['barbarian', 5],
      ]),
    ).toBe(2);
    expect(
      count(ruleset, [
        ['ranger', 5],
        ['monk', 5],
      ]),
    ).toBe(2);
    expect(
      count(ruleset, [
        ['fighter', 11],
        ['paladin', 5],
      ]),
    ).toBe(3);
  });

  it('keeps a class level too low out: Fighter 4 with Ranger 4 attacks once', () => {
    expect(
      count(ruleset, [
        ['fighter', 4],
        ['ranger', 4],
      ]),
    ).toBe(1);
  });

  it('names the feature that raised it in the breakdown', () => {
    const result = computedOf(ruleset, [['ranger', 5]]);
    const steps = result.breakdown[PATH] ?? [];
    expect(steps.map((step) => [step.kind, step.change])).toEqual([
      ['rule', 1],
      ['effect', 1],
    ]);
    expect(steps[1]).toMatchObject({ source: `${PACK[ruleset]}:feature/ranger-extra-attack` });
  });
});
