import { compute, loadContentIndex } from '@grimoire/engine';
import {
  damageDicePath,
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  fifthEditionSituational,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014 } from '../src/index.ts';

// CONT-151: SRD 5.1's Divine Smite chips are offered only for a slot level the Paladin has (the
// effect's `when`), name the radiant damage, and say which slot the roll spends. The slots are
// SRD 5.1's Paladin table: level 2 has two 1st-level slots, level 5 adds two 2nd-level slots, level
// 9 adds two 3rd-level slots (3 in all), level 13 one 4th-level slot, level 17 one 5th-level slot.

const built = buildEntities('2014');
const { entities: _mini, ...header } = srd2014;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

function dice(level: number) {
  const character = {
    ...goldenA,
    systemData: {
      ...goldenA.systemData,
      classes: [
        {
          id: 'srd-2014:class/paladin',
          ...(level >= 3 && { subclass: 'srd-2014:subclass/devotion' }),
          level,
          hp: ['max', ...Array(level - 1).fill('avg')],
        },
      ],
    },
  } as FifthEditionCharacter;
  const computed = compute(character, index, fifthEditionModule);
  return fifthEditionSituational(computed, [], [], [damageDicePath('melee')]).flatMap((each) =>
    'dice' in each ? [each] : [],
  );
}

describe("CONT-151 SRD 5.1's Divine Smite is offered for the slots the Paladin has", () => {
  it('offers only the 1st-level slot and the undead die at level 2', () => {
    expect(dice(2).map((each) => each.dice)).toEqual(['2d8', '1d8']);
  });

  it('adds the 2nd-level slot at level 5 and the 3rd at level 9', () => {
    expect(dice(5).map((each) => each.dice)).toEqual(['2d8', '3d8', '1d8']);
    expect(dice(9).map((each) => each.dice)).toEqual(['2d8', '3d8', '4d8', '1d8']);
  });

  it('offers all five slot levels at level 17', () => {
    expect(dice(17).map((each) => each.dice)).toEqual(['2d8', '3d8', '4d8', '5d8', '5d8', '1d8']);
  });

  it('names the radiant damage on every die and the slot level on the five slot chips', () => {
    const all = dice(17);
    expect(all.every((each) => each.damageType === 'radiant')).toBe(true);
    expect(all.map((each) => each.spendsSlot)).toEqual([1, 2, 3, 4, 5, undefined]);
  });
});
