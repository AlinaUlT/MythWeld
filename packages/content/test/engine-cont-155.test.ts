import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  featureHealOf,
  fifthEditionModule,
  healFormula,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA, goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-155: Second Wind (both SRDs) regains "1d10 plus your Fighter level" hit points. The heal is
// two situational effects on `heal.secondWind`; the Features tab's use button reads them.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;

function fighter(level: number): FifthEditionCharacter {
  return {
    ...goldenB,
    systemData: {
      ...goldenB.systemData,
      classes: [
        { id: 'srd-2024:class/fighter', level, hp: ['max', ...Array(level - 1).fill('avg')] },
      ],
    },
  } as FifthEditionCharacter;
}

const built14 = buildEntities('2014');
const { entities: _mini14, ...header14 } = srd2014;
const opened14 = openFifthEditionPack({ ...header14, entities: built14.entities });
if (!opened14.ok) throw new Error(opened14.message);
const index14 = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened14.value]).index;

describe('CONT-155 Second Wind heals', () => {
  it('heals 1d10 plus the Fighter level in SRD 5.1 too', () => {
    expect(built14.problems).toEqual([]);
    const character = {
      ...goldenA,
      systemData: {
        ...goldenA.systemData,
        classes: [{ id: 'srd-2014:class/fighter', level: 4, hp: ['max', 'avg', 'avg', 'avg'] }],
      },
    } as FifthEditionCharacter;
    const heal = featureHealOf(compute(character, index14, fifthEditionModule), 'secondWind');
    expect(heal && healFormula(heal)).toBe('1d10 + 4');
  });

  it('builds with no problem', () => {
    expect(built.problems).toEqual([]);
  });

  it('heals 1d10 plus the Fighter level, whatever the level', () => {
    for (const [level, formula] of [
      [1, '1d10 + 1'],
      [5, '1d10 + 5'],
      [11, '1d10 + 11'],
    ] as const) {
      const computed = compute(fighter(level), index, fifthEditionModule);
      const heal = featureHealOf(computed, 'secondWind');
      expect(heal && healFormula(heal), `level ${level}`).toBe(formula);
    }
  });

  it('names no heal for a resource no effect heals', () => {
    const computed = compute(fighter(3), index, fifthEditionModule);
    expect(featureHealOf(computed, 'actionSurge')).toBeUndefined();
  });

  it('adds nothing to the hit point maximum or any sheet number', () => {
    const computed = compute(fighter(5), index, fifthEditionModule);
    expect(Object.keys(computed.values).filter((path) => path.startsWith('heal.'))).toEqual([]);
  });
});
