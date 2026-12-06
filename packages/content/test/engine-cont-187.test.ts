import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  featurePoolOf,
  fifthEditionModule,
  openFifthEditionPack,
  poolShareLimit,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA, goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-187: Preserve Life (both SRDs) restores "a number of hit points equal to five times your
// cleric level", shared out. The pool is one situational effect on `pool.channelDivinity`.

function indexOf(ruleset: '2014' | '2024') {
  const built = buildEntities(ruleset);
  const { entities: _mini, ...header } = ruleset === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({ ...header, entities: built.entities });
  if (!opened.ok) throw new Error(opened.message);
  return { built, index: loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index };
}

function cleric(base: FifthEditionCharacter, ruleset: '2014' | '2024', level: number, sub: string) {
  return {
    ...base,
    systemData: {
      ...base.systemData,
      classes: [
        {
          id: `srd-${ruleset}:class/cleric`,
          subclass: sub,
          level,
          hp: ['max', ...Array(level - 1).fill('avg')],
        },
      ],
    },
  } as FifthEditionCharacter;
}

describe('CONT-187 Preserve Life shares out five times the Cleric level', () => {
  for (const [ruleset, base, sub] of [
    ['2014', goldenA, 'srd-2014:subclass/life'],
    ['2024', goldenB, 'srd-2024:subclass/life-domain'],
  ] as const) {
    it(`in SRD ${ruleset === '2014' ? '5.1' : '5.2.1'}, whatever the level`, () => {
      const { built, index } = indexOf(ruleset);
      expect(built.problems).toEqual([]);
      for (const level of [3, 5, 11]) {
        const computed = compute(cleric(base, ruleset, level, sub), index, fifthEditionModule);
        expect(featurePoolOf(computed, 'channelDivinity')?.total, `level ${level}`).toBe(5 * level);
      }
    });
  }

  it('names no pool for a resource no effect shares out', () => {
    const { index } = indexOf('2014');
    const computed = compute(
      cleric(goldenA, '2014', 5, 'srd-2014:subclass/life'),
      index,
      fifthEditionModule,
    );
    expect(featurePoolOf(computed, 'secondWind')).toBeUndefined();
  });

  it('gives one creature at most up to half its maximum', () => {
    const pool = { total: 25, labels: [] };
    expect(poolShareLimit(pool, 3, 30)).toBe(12);
    expect(poolShareLimit(pool, 15, 30)).toBe(0);
    expect(poolShareLimit(pool, 20, 30)).toBe(0);
    expect(poolShareLimit(pool, 0, 100)).toBe(25);
  });
});
