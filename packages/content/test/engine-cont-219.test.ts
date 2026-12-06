import { compute, finderOf, loadContentIndex } from '@grimoire/engine';
import {
  BOND_DICE_PATH,
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionAttacks,
  fifthEditionModule,
  fifthEditionRollTest,
  fifthEditionSituational,
  openFifthEditionPack,
  setPactWeapon,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenC2024 } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-219: SRD 5.2.1's pact weapon (pinned PDF, Warlock invocations). Pact of the Blade: the
// bonded weapon gives proficiency and takes the Charisma modifier for attack and damage rolls.
// Thirsting Blade: two attacks with it; Devouring Blade: three. Eldritch Smite: once per turn,
// 1d8 Force plus 1d8 per Pact Magic slot level. Lifedrinker: once per turn, 1d6 of a chosen type.
// Expected values are the texts' numbers and the sheet's own other numbers (a modifier, the
// proficiency bonus), never a run's output of the paths under test.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;

// The five features, by id: srd-2024:feature/eldritch-invocation-pact-of-the-blade,
// srd-2024:feature/eldritch-invocation-thirsting-blade, srd-2024:feature/eldritch-invocation-devouring-blade,
// srd-2024:feature/eldritch-invocation-eldritch-smite, srd-2024:feature/eldritch-invocation-lifedrinker.
const FEATURE = 'srd-2024:feature/eldritch-invocation-';
const FIGHTER_ROW = (uid: string, itemId: string) => ({
  uid,
  itemId: `srd-2024:item/${itemId}` as const,
  qty: 1,
  equipped: true,
  attuned: false,
});

function warlock(level: number, invocations: string[], extra: Partial<FifthEditionCharacter> = {}) {
  const base = goldenC2024;
  return withTrackers(
    base,
    {},
    {
      abilities: { base: { str: 8, dex: 10, con: 12, int: 10, wis: 10, cha: 16 } },
      choices: {
        ...base.choices,
        'srd-2024:feature/warlock-eldritch-invocations#invocations': invocations.map(
          (each) => `${FEATURE}${each}`,
        ),
      },
      systemData: {
        ...base.systemData,
        abilities: { method: 'standardArray', bonusSource: 'neither' },
        inventory: [
          FIGHTER_ROW('6a7b8c9d-0e1f-4a2b-9c3d-4e5f6a7b8c9d', 'longsword'),
          FIGHTER_ROW('7b8c9d0e-1f2a-4b3c-8d4e-5f6a7b8c9d0e', 'dagger'),
        ],
        classes: [
          {
            id: 'srd-2024:class/warlock',
            level,
            hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 4)),
          },
        ],
      },
      ...extra,
    },
  );
}

function sheet(level: number, invocations: string[], bond: string | undefined) {
  const character = warlock(level, invocations);
  const bonded: FifthEditionCharacter =
    bond === undefined
      ? character
      : { ...character, systemData: { ...character.systemData, pactWeapon: bond } };
  return { character: bonded, computed: compute(bonded, index, fifthEditionModule) };
}

const num = (values: Record<string, unknown>, path: string) => Number(values[path]);

describe('CONT-219 the built entities', () => {
  it('builds with no problem and gives the five invocations mechanics', () => {
    expect(built.problems).toEqual([]);
    for (const slug of [
      'pact-of-the-blade',
      'thirsting-blade',
      'devouring-blade',
      'eldritch-smite',
      'lifedrinker',
    ]) {
      expect(built.mechanized).toContain(`${FEATURE}${slug}`);
    }
  });
});

describe('CONT-219 Pact of the Blade', () => {
  it('gives the bonded weapon proficiency and the Charisma modifier; the other weapon keeps its own', () => {
    const { computed } = sheet(5, ['pact-of-the-blade'], 'longsword');
    const { values } = computed;
    const cha = num(values, 'abilities.cha.mod');
    const str = num(values, 'abilities.str.mod');
    const dex = num(values, 'abilities.dex.mod');
    const prof = num(values, 'prof');
    expect([str, dex, cha, prof]).toEqual([-1, 0, 3, 3]);
    // A Warlock is not proficient with a longsword (martial): the bond is.
    expect(values['attacks.longsword.prof']).toBe(1);
    expect(values['attacks.longsword.hit']).toBe(cha + prof);
    expect(values['attacks.longsword.damage']).toBe(cha);
    // The dagger is simple and finesse: Dexterity, as without the feature.
    expect(values['attacks.dagger.prof']).toBe(1);
    expect(values['attacks.dagger.hit']).toBe(dex + prof);
    expect(values['attacks.dagger.damage']).toBe(dex);
  });

  it('gives nothing while no weapon is bonded', () => {
    const { computed } = sheet(5, ['pact-of-the-blade'], undefined);
    const { values } = computed;
    expect(values['attacks.longsword.prof']).toBe(0);
    expect(values['attacks.longsword.hit']).toBe(num(values, 'abilities.str.mod'));
    expect(values['attacks.longsword.damage']).toBe(num(values, 'abilities.str.mod'));
  });

  it('gives nothing without the feature, bond or no bond', () => {
    const { computed } = sheet(5, ['devils-sight'], 'longsword');
    expect(computed.values['attacks.longsword.hit']).toBe(
      num(computed.values, 'abilities.str.mod'),
    );
    expect(computed.values['attack.bond.allowed']).toBe(0);
  });

  it('takes Charisma only when it is the higher modifier', () => {
    const character = warlock(5, ['pact-of-the-blade'], {
      abilities: { base: { str: 18, dex: 10, con: 12, int: 10, wis: 10, cha: 12 } },
    });
    const bonded = {
      ...character,
      systemData: { ...character.systemData, pactWeapon: 'longsword' },
    };
    const { values } = compute(bonded, index, fifthEditionModule);
    // Strength 18 is +4, Charisma 12 is +1: the weapon attacks with Strength.
    expect(values['attacks.longsword.hit']).toBe(4 + 3);
    expect(values['attacks.longsword.damage']).toBe(4);
  });

  it('names the bond on the Attacks list and offers it', () => {
    const { character, computed } = sheet(5, ['pact-of-the-blade'], 'longsword');
    const find = finderOf(character, index);
    const shown = fifthEditionAttacks(computed, character, find);
    expect(shown.map(({ key, bonded }) => [key, bonded])).toEqual([
      ['longsword', true],
      ['dagger', undefined],
    ]);
    expect(computed.values['attack.bond.allowed']).toBe(1);
  });

  it('rolls the bonded weapon with the Charisma modifier as its target', () => {
    const { computed } = sheet(5, ['pact-of-the-blade'], 'longsword');
    const test = fifthEditionRollTest(computed, 'attacks.longsword.hit');
    expect(test?.kind).toBe('weaponAttack');
    expect(test?.kind === 'weaponAttack' && test.targets.join(',')).toContain('cha');
    expect(test?.kind === 'weaponAttack' && test.damage?.bonusTargets).toContain(BOND_DICE_PATH);
    const other = fifthEditionRollTest(computed, 'attacks.dagger.hit');
    expect(other?.kind === 'weaponAttack' && other.damage?.bonusTargets).not.toContain(
      BOND_DICE_PATH,
    );
  });
});

describe('CONT-219 Thirsting Blade and Devouring Blade', () => {
  it.each([
    [5, ['pact-of-the-blade'], 1],
    [5, ['pact-of-the-blade', 'thirsting-blade'], 2],
    [12, ['pact-of-the-blade', 'thirsting-blade', 'devouring-blade'], 3],
  ] as const)(
    'level %i with %j: %i attacks with the pact weapon, one with the rest',
    (level, picks, count) => {
      const { computed } = sheet(level, [...picks], 'longsword');
      expect(computed.values['attack.bond.count']).toBe(count);
      expect(computed.values['attack.count']).toBe(1);
    },
  );
});

describe('CONT-219 Eldritch Smite and Lifedrinker', () => {
  const offered = (level: number, picks: string[]) => {
    const { computed } = sheet(level, picks, 'longsword');
    return fifthEditionSituational(computed, [], [], [BOND_DICE_PATH]).map((each) => ({
      label: each.label?.en ?? '',
      dice: 'dice' in each ? each.dice : undefined,
      type: 'damageType' in each ? each.damageType : undefined,
    }));
  };

  it('Eldritch Smite adds 1d8 plus 1d8 per Pact Magic slot level: 4d8 at level 5 (slots of level 3), 6d8 at level 9 (level 5)', () => {
    expect(offered(5, ['pact-of-the-blade', 'eldritch-smite'])).toEqual([
      { label: 'Eldritch Smite', dice: '4d8', type: 'force' },
    ]);
    expect(offered(9, ['pact-of-the-blade', 'eldritch-smite'])).toEqual([
      { label: 'Eldritch Smite', dice: '6d8', type: 'force' },
    ]);
  });

  it('Lifedrinker adds 1d6 of each of the three types', () => {
    const own = offered(9, ['pact-of-the-blade', 'lifedrinker']);
    expect(own.map((each) => each.dice)).toEqual(['1d6', '1d6', '1d6']);
    expect(own.map((each) => each.type)).toEqual(['necrotic', 'psychic', 'radiant']);
  });

  it('offers nothing with no features', () => {
    expect(offered(9, ['pact-of-the-blade'])).toEqual([]);
  });
});

describe('CONT-219 setPactWeapon', () => {
  const stamp = {
    id: 'e1',
    at: '2026-12-06T10:00:00.000Z',
    by: { role: 'player', name: 'x' },
  } as never;

  it('stores the weapon key, replaces it, and ends it', () => {
    const character = warlock(5, ['pact-of-the-blade']);
    const first = setPactWeapon(character, { key: 'longsword' }, stamp);
    expect(first.ok && first.character.systemData.pactWeapon).toBe('longsword');
    if (!first.ok) throw new Error('refused');
    const second = setPactWeapon(first.character, { key: 'dagger' }, stamp);
    expect(second.ok && second.character.systemData.pactWeapon).toBe('dagger');
    if (!second.ok) throw new Error('refused');
    const ended = setPactWeapon(second.character, { key: undefined }, stamp);
    expect(ended.ok && ended.character.systemData.pactWeapon).toBeUndefined();
  });

  it('refuses a bond that changes nothing', () => {
    const character = warlock(5, ['pact-of-the-blade']);
    expect(setPactWeapon(character, { key: undefined }, stamp)).toMatchObject({
      ok: false,
      code: 'unchanged',
    });
  });
});
