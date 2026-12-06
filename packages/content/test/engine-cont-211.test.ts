import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  halveOffered,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014 } from '../src/index.ts';

// CONT-211: SRD 5.1's Hunter picks one of three defenses at level 15. The Uncanny Dodge pick halves
// one hit taken, as the Rogue's Uncanny Dodge does (CONT-152); the other two picks stay manual.

const built = buildEntities('2014');
const { entities: _mini, ...header } = srd2014;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;

const PICK = 'srd-2014:feature/superior-hunters-defense#subfeatures';
const hunter = (level: number, pick?: string) =>
  compute(
    {
      ...goldenA,
      choices: pick ? { [PICK]: [`srd-2014:feature/superior-hunters-defense-${pick}`] } : {},
      systemData: {
        ...goldenA.systemData,
        classes: [
          {
            id: 'srd-2014:class/ranger',
            subclass: 'srd-2014:subclass/hunter',
            level,
            hp: ['max', ...Array(level - 1).fill('avg')],
          },
        ],
      },
    } as unknown as FifthEditionCharacter,
    index,
    fifthEditionModule,
  );

describe('CONT-211 Superior Hunter’s Defense: Uncanny Dodge', () => {
  it('builds with no problem and has mechanics', () => {
    expect(built.problems).toEqual([]);
    expect(built.mechanized).toContain('srd-2014:feature/superior-hunters-defense-uncanny-dodge');
  });

  it('halves one hit at level 15 when that pick is made', () => {
    const computed = hunter(15, 'uncanny-dodge');
    expect(computed.values['damage.taken.halve']).toBe(1);
    expect(halveOffered(computed)).toEqual({
      label: { en: "Superior Hunter's Defense: Uncanny Dodge" },
    });
  });

  it.each(['evasion', 'stand-against-the-tide'])('does not halve with the %s pick', (pick) => {
    expect(hunter(15, pick).values['damage.taken.halve'] ?? 0).toBe(0);
  });

  it('does not halve before level 15', () => {
    expect(hunter(14).values['damage.taken.halve'] ?? 0).toBe(0);
  });
});
