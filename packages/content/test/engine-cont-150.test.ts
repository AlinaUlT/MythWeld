import { type Computed, compute } from '@grimoire/engine';
import {
  damageRerollPath,
  type FifthEditionEntity,
  fifthEditionModule,
  fifthEditionSituational,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-150: SRD 5.1's Great Weapon Fighting rerolls a 1 or a 2 on a damage die of a two-handed or
// versatile melee weapon, so the roll dialog offers a reroll of faces up to 2 on the weapon's own
// dice; Protection is a reaction (the Turn tab lists it) and changes no number of the sheet. Both
// are options of the Fighter's Fighting Style (level 1) and of the Paladin's (level 2).

const built = buildEntities('2014');
const index = importedIndex(
  '2014',
  Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
).index;

function styled(cls: 'fighter' | 'paladin', style: string): Computed<FifthEditionEntity> {
  const level = cls === 'fighter' ? 1 : 2;
  const feature = cls === 'fighter' ? 'fighter-fighting-style' : 'paladin-fighting-style';
  const base = goldenC2014;
  const opened = openFifthEditionCharacter({
    ...base,
    choices: { [`srd-2014:feature/${feature}#subfeatures`]: [`srd-2014:feature/${style}`] },
    systemData: {
      ...base.systemData,
      classes: [{ id: `srd-2014:class/${cls}`, level, hp: ['max', 'avg'].slice(0, level) }],
      inventory: [],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index as never, fifthEditionModule);
}

// CONT-165: the reroll is offered only to a weapon with the two-handed or the versatile property.
const rerolls = (
  computed: Computed<FifthEditionEntity>,
  kind: 'melee' | 'ranged',
  properties: readonly string[] = ['twoHanded'],
) =>
  fifthEditionSituational(
    computed,
    [],
    [],
    properties.map((property) => damageRerollPath(kind, property)),
  ).map((each) => ('reroll' in each ? each.reroll : undefined));

describe('CONT-150 Great Weapon Fighting (SRD 5.1)', () => {
  it('offers a reroll of a 1 or 2 on melee damage to a Fighter and to a Paladin', () => {
    expect(
      rerolls(styled('fighter', 'fighter-fighting-style-great-weapon-fighting'), 'melee'),
    ).toEqual([2]);
    expect(rerolls(styled('paladin', 'fighting-style-great-weapon-fighting'), 'melee')).toEqual([
      2,
    ]);
  });

  it('is offered for a weapon with the property it names, and not for one without', () => {
    const fighter = styled('fighter', 'fighter-fighting-style-great-weapon-fighting');
    expect(rerolls(fighter, 'melee', ['twoHanded'])).toEqual([2]);
    expect(rerolls(fighter, 'melee', ['versatile'])).toEqual([2]);
    expect(rerolls(fighter, 'melee', ['finesse', 'light'])).toEqual([]);
    expect(rerolls(fighter, 'melee', [])).toEqual([]);
    // A longbow is two-handed, and ranged.
    expect(rerolls(fighter, 'ranged', ['twoHanded'])).toEqual([]);
  });

  it('does not reach a ranged weapon, and is not offered without the style', () => {
    expect(
      rerolls(styled('fighter', 'fighter-fighting-style-great-weapon-fighting'), 'ranged'),
    ).toEqual([]);
    expect(rerolls(styled('fighter', 'fighter-fighting-style-dueling'), 'melee')).toEqual([]);
  });

  it('changes no number of the sheet', () => {
    const plain = styled('fighter', 'fighter-fighting-style-dueling');
    const style = styled('fighter', 'fighter-fighting-style-great-weapon-fighting');
    expect(style.values[damageRerollPath('melee')]).toBeUndefined();
    expect(style.values['damage.weapon.melee.bonus'] ?? 0).toBe(
      plain.values['damage.weapon.melee.bonus'] ?? 0,
    );
  });
});

describe('CONT-150 Protection (SRD 5.1)', () => {
  it('is a reaction in the Fighter and the Paladin, with nothing to roll', () => {
    for (const slug of ['fighter-fighting-style-protection', 'fighting-style-protection']) {
      const entity = built.entities.find(({ id }) => id === `srd-2014:feature/${slug}`);
      expect(entity?.type === 'feature' ? entity.activation : undefined).toBe('reaction');
    }
    const computed = styled('fighter', 'fighter-fighting-style-protection');
    expect(rerolls(computed, 'melee')).toEqual([]);
  });

  // CONT-60: Protection's rule imposes disadvantage on another creature's attack, which is neither
  // a number nor a switch on this sheet, so its two files carry `meta.manual: true` beside the label.
  it('builds with no problem and no manual mark on the two Great Weapon Fighting files', () => {
    expect(built.problems).toEqual([]);
    for (const slug of [
      'fighter-fighting-style-great-weapon-fighting',
      'fighting-style-great-weapon-fighting',
    ])
      expect(
        built.entities.find(({ id }) => id === `srd-2014:feature/${slug}`)?.meta?.manual,
      ).toBeFalsy();
  });
});
