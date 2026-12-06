import { type Computed, compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-156: the move without provoking opportunity attacks of SRD 5.2.1 (Tactical Shift, the
// Fighter's level 5 feature; Remarkable Athlete, the Champion's level 3 feature): up to half the
// Speed. `speed.shift` reads 0 until a feature grants it, then half the walking speed rounded down.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;

function run(character: FifthEditionCharacter): Computed<FifthEditionEntity> {
  return compute(character, index, fifthEditionModule);
}

function fighter(level: number, subclass?: string): FifthEditionCharacter {
  return {
    ...goldenB,
    systemData: {
      ...goldenB.systemData,
      classes: [
        {
          id: 'srd-2024:class/fighter',
          level,
          hp: ['max', ...Array(level - 1).fill('avg')],
          ...(subclass === undefined ? {} : { subclass }),
        },
      ],
    },
  } as FifthEditionCharacter;
}

describe('CONT-156 the move without provoking', () => {
  it('builds with no problem and marks both features mechanized', () => {
    expect(built.problems).toEqual([]);
    expect([...built.mechanized]).toEqual(
      expect.arrayContaining([
        'srd-2024:feature/fighter-tactical-shift',
        'srd-2024:feature/champion-remarkable-athlete',
      ]),
    );
  });

  it('is 0 before level 5 and half the Speed from it (Speed 30 feet gives 15)', () => {
    const before = run(fighter(4));
    expect(before.values['speed.walk']).toBe(30);
    expect(before.values['speed.shift']).toBe(0);
    const at5 = run(fighter(5));
    expect(at5.values['speed.shift']).toBe(15);
  });

  it('gives a Champion the move from level 3 (Remarkable Athlete), a Fighter not', () => {
    expect(run(fighter(3)).values['speed.shift']).toBe(0);
    const champion = run(fighter(3, 'srd-2024:subclass/champion'));
    expect(champion.values['speed.shift']).toBe(15);
  });

  it('follows the Speed, rounded down', () => {
    const slow = run({
      ...fighter(5),
      overrides: [{ path: 'speed.walk', value: 25 }],
    });
    expect(slow.values['speed.walk']).toBe(25);
    expect(slow.values['speed.shift']).toBe(12);
  });
});
