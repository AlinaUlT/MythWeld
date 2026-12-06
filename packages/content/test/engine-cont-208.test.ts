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
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-208: SRD 5.2.1's Divine Strike (Cleric, Blessed Strikes) and Primal Strike (Druid, Elemental
// Fury): once on each of your turns, a weapon hit adds 1d8 of a chosen type; the class's Improved
// feature (Cleric level 14, Druid level 15) makes it 2d8. Expected values come from the SRD text.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;

const CASES = [
  [
    'cleric',
    'cleric-blessed-strikes',
    'divine-strike',
    'Divine Strike',
    14,
    ['radiant', 'necrotic'],
  ],
  [
    'druid',
    'druid-elemental-fury',
    'primal-strike',
    'Primal Strike',
    15,
    ['cold', 'fire', 'lightning', 'thunder'],
  ],
] as const;

function offered(
  klass: string,
  level: number,
  choice: string | undefined,
  kind: 'melee' | 'ranged',
) {
  const feature = `${klass === 'cleric' ? 'cleric-blessed-strikes' : 'druid-elemental-fury'}`;
  const character = {
    ...goldenB,
    choices: choice
      ? {
          [`srd-2024:feature/${feature}#option`]: [`srd-2024:feature/${choice}`],
        }
      : {},
    systemData: {
      ...goldenB.systemData,
      classes: [
        {
          id: `srd-2024:class/${klass}`,
          level,
          hp: ['max', ...Array(level - 1).fill('avg')],
        },
      ],
    },
  } as unknown as FifthEditionCharacter;
  const computed = compute(character, index, fifthEditionModule);
  return fifthEditionSituational(computed, [], [], [damageDicePath(kind)]).map((each) => ({
    label: each.label?.en ?? '',
    dice: 'dice' in each ? each.dice : undefined,
    type: 'damageType' in each ? each.damageType : undefined,
  }));
}

describe('CONT-208 Divine Strike and Primal Strike', () => {
  it('builds with no problem and has mechanics', () => {
    expect(built.problems).toEqual([]);
    expect(built.mechanized).toContain('srd-2024:feature/cleric-blessed-strikes-divine-strike');
    expect(built.mechanized).toContain('srd-2024:feature/druid-elemental-fury-primal-strike');
  });

  it.each(CASES)(
    '%s: 1d8 of each type on a melee and a ranged hit before the Improved level',
    (klass, feature, slug, label, level, types) => {
      for (const kind of ['melee', 'ranged'] as const) {
        const own = offered(klass, level - 1, `${feature}-${slug}`, kind).filter(
          (e) => e.label === label,
        );
        expect(own.map((e) => e.dice)).toEqual(types.map(() => '1d8'));
        expect(own.map((e) => e.type)).toEqual([...types]);
      }
    },
  );

  it.each(CASES)('%s: 2d8 from the Improved level', (klass, feature, slug, label, level, types) => {
    const own = offered(klass, level, `${feature}-${slug}`, 'melee').filter(
      (e) => e.label === label,
    );
    expect(own.map((e) => e.dice)).toEqual(types.map(() => '2d8'));
  });

  it.each(CASES)(
    '%s: nothing with Potent Spellcasting or with no pick',
    (klass, feature, _slug, label, level) => {
      expect(
        offered(klass, level, `${feature}-potent-spellcasting`, 'melee').filter(
          (e) => e.label === label,
        ),
      ).toEqual([]);
      expect(offered(klass, level, undefined, 'melee').filter((e) => e.label === label)).toEqual(
        [],
      );
    },
  );
});
