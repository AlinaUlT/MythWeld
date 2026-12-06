import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionPack,
  spellDice,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-222: SRD 5.2.1's Improved Blessed Strikes (Cleric level 14, Potent Spellcasting: a cantrip
// that damages a creature offers Temporary Hit Points equal to twice the Wisdom modifier) and
// Improved Elemental Fury (Druid level 15, Potent Spellcasting: a Druid cantrip with a range of 10
// feet or more gets 300 feet more range). Expected values come from the SRD text (pinned PDF) and
// the spells' own ranges: Wisdom 18 is a modifier of +4, so 8 temporary hit points.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;

type Spell = Extract<FifthEditionEntity, { type: 'spell' }>;
const spellOf = (slug: string) =>
  built.entities.find((entity) => entity.id === `srd-2024:spell/${slug}`) as Spell;

function caster(klass: 'cleric' | 'druid', level: number, option: string | undefined, wis = 18) {
  const feature = klass === 'cleric' ? 'cleric-blessed-strikes' : 'druid-elemental-fury';
  const character = {
    ...goldenB,
    abilities: { base: { str: 10, dex: 10, con: 10, int: 10, wis, cha: 10 } },
    choices: option
      ? {
          [`srd-2024:feature/${feature}#option`]: [`srd-2024:feature/${feature}-${option}`],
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
  return compute(character, index, fifthEditionModule).values;
}

const dice = (slug: string, values: ReturnType<typeof caster>) =>
  spellDice(spellOf(slug), values, {});

describe('CONT-222 Improved Blessed Strikes and Improved Elemental Fury', () => {
  it('builds with no problem', () => {
    expect(built.problems).toEqual([]);
  });

  it('Cleric level 14 with Potent Spellcasting: a damaging cantrip offers twice the Wisdom modifier', () => {
    expect(dice('sacred-flame', caster('cleric', 14, 'potent-spellcasting')).tempHp).toBe(8);
  });

  it('Cleric level 13 has no offer: the Improved feature is level 14', () => {
    expect(
      dice('sacred-flame', caster('cleric', 13, 'potent-spellcasting')).tempHp,
    ).toBeUndefined();
  });

  it('a cantrip that deals no damage offers nothing', () => {
    const values = caster('cleric', 14, 'potent-spellcasting');
    expect(dice('thaumaturgy', values).tempHp).toBeUndefined();
    expect(dice('guidance', values).tempHp).toBeUndefined();
  });

  it('a negative Wisdom modifier offers nothing', () => {
    expect(
      dice('sacred-flame', caster('cleric', 14, 'potent-spellcasting', 8)).tempHp,
    ).toBeUndefined();
  });

  it('Divine Strike and no pick offer nothing', () => {
    expect(dice('sacred-flame', caster('cleric', 14, 'divine-strike')).tempHp).toBeUndefined();
    expect(dice('sacred-flame', caster('cleric', 14, undefined)).tempHp).toBeUndefined();
  });

  it('Druid level 15 with Potent Spellcasting: +300 feet on a cantrip of 10 feet or more', () => {
    const values = caster('druid', 15, 'potent-spellcasting');
    expect(dice('poison-spray', values).range).toBe(330);
    // Spare the Dying: 15 feet, doubled at levels 5 and 11 (SRD): 60 feet at level 15.
    expect(dice('spare-the-dying', values).range).toBe(360);
    expect(dice('message', values).range).toBe(420);
    expect(dice('starry-wisp', values).range).toBe(360);
  });

  it('a Druid cantrip that is Touch or Self keeps its range and gains none', () => {
    const values = caster('druid', 15, 'potent-spellcasting');
    expect(dice('guidance', values).range).toBeUndefined();
    expect(dice('produce-flame', values).range).toBeUndefined();
  });

  it('a cantrip of another class is not changed', () => {
    const values = caster('druid', 15, 'potent-spellcasting');
    expect(dice('sacred-flame', values).range).toBeUndefined();
    expect(dice('thaumaturgy', values).range).toBeUndefined();
  });

  it('Druid level 14, Primal Strike, and no pick add no range', () => {
    expect(dice('poison-spray', caster('druid', 14, 'potent-spellcasting')).range).toBeUndefined();
    expect(dice('poison-spray', caster('druid', 15, 'primal-strike')).range).toBeUndefined();
    expect(dice('poison-spray', caster('druid', 15, undefined)).range).toBeUndefined();
  });
});
