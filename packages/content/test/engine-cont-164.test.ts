import { type Computed, compute } from '@grimoire/engine';
import {
  damageFloorPath,
  type FifthEditionEntity,
  fifthEditionModule,
  fifthEditionSituational,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2024 } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-164: SRD 5.2.1's Great Weapon Fighting feat. Its text: "you can treat any 1 or 2 on a damage
// die as a 3. The weapon must have the Two-Handed or Versatile property". So the roll dialog is
// offered a floor of 3 on the weapon's own dice, for a melee weapon with either property. No die
// is rolled again (that is SRD 5.1's style, CONT-150).

const ID = 'srd-2024:feat/great-weapon-fighting';
const built = buildEntities('2024');
const entity = built.entities.find(({ id }) => id === ID);
const { index } = importedIndex('2024', { [ID]: entity as never });

function computed(feats: { id: string }[]): Computed<FifthEditionEntity> {
  const opened = openFifthEditionCharacter({
    ...goldenC2024,
    systemData: { ...goldenC2024.systemData, feats },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index, fifthEditionModule);
}

const floors = (
  result: Computed<FifthEditionEntity>,
  kind: 'melee' | 'ranged',
  properties: readonly string[],
) =>
  fifthEditionSituational(
    result,
    [],
    [],
    properties.map((property) => damageFloorPath(kind, property)),
  ).map((each) => ('floor' in each ? each.floor : undefined));

describe('CONT-164 Great Weapon Fighting (SRD 5.2.1 feat)', () => {
  it('offers a floor of 3 to a melee weapon that is two-handed or versatile', () => {
    const result = computed([{ id: ID }]);
    expect(floors(result, 'melee', ['twoHanded'])).toEqual([3]);
    expect(floors(result, 'melee', ['versatile'])).toEqual([3]);
  });

  it('offers nothing to a weapon without the property, to a ranged weapon, or without the feat', () => {
    const result = computed([{ id: ID }]);
    expect(floors(result, 'melee', ['finesse', 'light'])).toEqual([]);
    expect(floors(result, 'melee', [])).toEqual([]);
    expect(floors(result, 'ranged', ['twoHanded'])).toEqual([]);
    expect(floors(computed([]), 'melee', ['twoHanded'])).toEqual([]);
  });

  it('changes no number of the sheet, and the file builds with no problem and no manual mark', () => {
    expect(computed([{ id: ID }]).values['damage.weapon.melee.twoHanded.floor'] ?? 0).toBe(0);
    expect(built.problems).toEqual([]);
    expect(entity?.meta?.manual).toBeFalsy();
  });
});
