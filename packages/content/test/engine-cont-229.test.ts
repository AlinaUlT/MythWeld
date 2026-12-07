import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  fifthEditionTurn,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014 } from '../src/index.ts';

// CONT-229: SRD 5.1's Stand Against the Tide (a pick of Superior Hunter's Defense) acts on another
// creature's attack, which no number of the character can say. It is marked as a table rule (CONT-231), and the Turn tab
// lists it under reactions, as the SRD's text says ("use your reaction").

const built = buildEntities('2014');
const { entities: _mini, ...header } = srd2014;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;

const ID = 'srd-2014:feature/superior-hunters-defense-stand-against-the-tide';
const hunter = (level: number, pick: string): FifthEditionCharacter =>
  ({
    ...goldenA,
    choices: {
      'srd-2014:feature/superior-hunters-defense#subfeatures': [
        `srd-2014:feature/superior-hunters-defense-${pick}`,
      ],
    },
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
  }) as unknown as FifthEditionCharacter;
const reactions = (level: number, pick: string) => {
  const character = hunter(level, pick);
  const computed = compute(character, index, fifthEditionModule);
  return (
    fifthEditionTurn(character, computed)
      .find((group) => group.timing === 'reaction')
      ?.rows.map((row) => row.id) ?? []
  );
};

describe('CONT-229 Superior Hunter’s Defense: Stand Against the Tide', () => {
  it('builds with no problem, says reaction, and is a table rule', () => {
    expect(built.problems).toEqual([]);
    const entity = built.entities.find((e) => e.id === ID);
    expect(entity).toMatchObject({ activation: 'reaction', meta: { tableRule: true } });
    expect(built.mechanized).toContain(ID);
  });

  it('lists the pick under reactions at level 15, and not before or with another pick', () => {
    expect(reactions(15, 'stand-against-the-tide')).toContain(ID);
    expect(reactions(14, 'stand-against-the-tide')).not.toContain(ID);
    expect(reactions(15, 'evasion')).not.toContain(ID);
  });

  it('has no Evasion and no halving, which are other picks', () => {
    const values = compute(hunter(15, 'stand-against-the-tide'), index, fifthEditionModule).values;
    expect(values['damage.taken.evasion'] ?? 0).toBe(0);
    expect(values['damage.taken.halve'] ?? 0).toBe(0);
  });
});
