import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionModule,
  fifthEditionSituational,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2024 } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-161: SRD 5.2.1's Two-Weapon Fighting feat. Its text: the extra attack made with a Light
// weapon adds the ability modifier to its damage if it is not already added. Hand-worked:
// STR 16 is +3, DEX 8 is -1 (offers 0, as a negative modifier is already applied), DEX 14 is +2.

const ID = 'srd-2024:feat/two-weapon-fighting';
const built = buildEntities('2024');
const entity = built.entities.find(({ id }) => id === ID);
const { index } = importedIndex('2024', { [ID]: entity as never });

function computed(str: number, dex: number, feats: { id: string }[]): Computed<FifthEditionEntity> {
  const opened = openFifthEditionCharacter({
    ...goldenC2024,
    abilities: { base: { str, dex, con: 12, int: 10, wis: 10, cha: 10 } },
    systemData: { ...goldenC2024.systemData, feats },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index, fifthEditionModule);
}

const amounts = (result: Computed<FifthEditionEntity>, stat: 'str' | 'dex') =>
  fifthEditionSituational(result, [], [], [`damage.weapon.stat.${stat}.bonus`]).map((each) =>
    'amount' in each ? each.amount : undefined,
  );

describe('CONT-161 Two-Weapon Fighting (SRD 5.2.1 feat)', () => {
  it('offers the Strength modifier +3 and, for Dexterity 8, 0 rather than a negative', () => {
    const result = computed(16, 8, [{ id: ID }]);
    expect(amounts(result, 'str')).toEqual([3]);
    expect(amounts(result, 'dex')).toEqual([0]);
  });

  it('offers the Dexterity modifier +2 at Dexterity 14', () => {
    expect(amounts(computed(10, 14, [{ id: ID }]), 'dex')).toEqual([2]);
  });

  it('offers nothing without the feat, and changes no number of the sheet', () => {
    expect(amounts(computed(16, 14, []), 'str')).toEqual([]);
    expect(computed(16, 14, [{ id: ID }]).values['damage.weapon.stat.str.bonus'] ?? 0).toBe(0);
  });

  it('builds with no problem and no manual mark', () => {
    expect(built.problems).toEqual([]);
    expect(entity?.meta?.manual).toBeFalsy();
  });
});
