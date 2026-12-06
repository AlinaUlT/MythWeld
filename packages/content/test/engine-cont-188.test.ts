import { compute } from '@grimoire/engine';
import {
  damageDicePath,
  type FifthEditionCharacter,
  fifthEditionModule,
  fifthEditionSituational,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-188: Colossus Slayer (SRD 5.1, the Hunter's pick at level 3) adds 1d8 to a weapon hit on a
// creature below its hit point maximum, once a turn. The SRD text says 1d8, so the expected dice
// are 1d8 on a melee and on a ranged hit, with the condition in the switch's line.

const built = buildEntities('2014');
const index = importedIndex(
  '2014',
  Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
).index;

function offered(picked: boolean, kind: 'melee' | 'ranged') {
  const opened = openFifthEditionCharacter({
    ...goldenC2014,
    choices: picked
      ? {
          'srd-2014:feature/hunters-prey#subfeatures': [
            'srd-2014:feature/hunters-prey-colossus-slayer',
          ],
        }
      : {},
    systemData: {
      ...goldenC2014.systemData,
      classes: [
        {
          id: 'srd-2014:class/ranger',
          subclass: 'srd-2014:subclass/hunter',
          level: 3,
          hp: ['max', 'avg', 'avg'],
        },
      ],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  const computed = compute(
    opened.value as FifthEditionCharacter,
    index as never,
    fifthEditionModule,
  );
  return fifthEditionSituational(computed, [], [], [damageDicePath(kind)]).map((each) => ({
    label: each.label?.en ?? '',
    dice: 'dice' in each ? each.dice : undefined,
    when: each.situation?.en,
  }));
}

describe('CONT-188 Colossus Slayer', () => {
  it('builds with no problem', () => {
    expect(built.problems).toEqual([]);
  });

  it.each(['melee', 'ranged'] as const)('offers 1d8 on a %s weapon hit once picked', (kind) => {
    expect(offered(true, kind)).toEqual([
      {
        label: 'Colossus Slayer',
        dice: '1d8',
        when: 'On a weapon hit against a creature below its hit point maximum',
      },
    ]);
  });

  it('offers nothing when the Hunter picked no Colossus Slayer', () => {
    expect(offered(false, 'melee')).toEqual([]);
  });
});
