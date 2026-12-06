import { compute, loadContentIndex } from '@grimoire/engine';
import {
  applyDamage,
  damagePropertyDicePath,
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  fifthEditionSituational,
  halveOffered,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA, goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-152: what a hit does besides its damage, in the real built packs. Cunning Strike (SRD 5.2.1)
// names the save its target makes (DC 8 + Dexterity modifier + proficiency bonus) and the condition
// a failure gives; Uncanny Dodge (both SRDs) halves one hit taken; Steady Aim (SRD 5.2.1) sets the
// Speed to 0 with its advantage; Sneak Attack's melee dice are offered for a finesse weapon only.

function indexOf(ruleset: '2014' | '2024') {
  const built = buildEntities(ruleset);
  expect(built.problems).toEqual([]);
  const { entities: _mini, ...header } = ruleset === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({ ...header, entities: built.entities });
  if (!opened.ok) throw new Error(opened.message);
  return loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;
}

const indexes = { '2014': indexOf('2014'), '2024': indexOf('2024') };

function rogue(ruleset: '2014' | '2024', level: number): FifthEditionCharacter {
  const base = ruleset === '2014' ? goldenA : goldenB;
  return {
    ...base,
    systemData: {
      ...base.systemData,
      classes: [
        {
          id: `srd-${ruleset}:class/rogue`,
          level,
          hp: ['max', ...Array(level - 1).fill('avg')],
        },
      ],
    },
  } as FifthEditionCharacter;
}

const withToggle = (
  character: FifthEditionCharacter,
  part: string,
  on: boolean,
): FifthEditionCharacter =>
  ({
    ...character,
    systemData: { ...character.systemData, state: { ...character.systemData.state } },
    state: { ...character.state, toggles: { ...character.state.toggles, [part]: on } },
  }) as FifthEditionCharacter;

describe("CONT-152 SRD 5.2.1's Cunning Strike names its save and its condition", () => {
  const computed = compute(rogue('2024', 5), indexes['2024'], fifthEditionModule);
  // Golden B's Dexterity is 13 (SPEC §6.7; the Soldier's bonus goes to Strength and Constitution): +1.
  const dc = 8 + 1 + 3;

  it('has a DC of 8 plus the Dexterity modifier plus the proficiency bonus (3 at level 5)', () => {
    expect(computed.values['hit.dc.cunningStrike']).toBe(12);
    const steps = computed.breakdown['hit.dc.cunningStrike'] ?? [];
    expect(steps.map((step) => step.kind)).toEqual(['effect']);
  });

  it('gives Poison a Constitution save and Poisoned, Trip a Dexterity save and Prone', () => {
    const riders = fifthEditionSituational(
      computed,
      [],
      [],
      [damagePropertyDicePath('finesse')],
    ).flatMap((each) =>
      'onHit' in each && each.onHit !== undefined
        ? [[each.label.en, each.onHit.save, each.onHit.condition] as const]
        : [],
    );
    const path = 'hit.dc.cunningStrike';
    expect(riders).toEqual([
      ['Cunning Strike: Poison', { ability: 'con', dc, path }, 'poisoned'],
      ['Cunning Strike: Trip', { ability: 'dex', dc, path }, 'prone'],
      ['Cunning Strike: Withdraw', undefined, undefined],
    ]);
  });

  it('has no save DC before level 5, and SRD 5.1 has none', () => {
    expect(
      compute(rogue('2024', 4), indexes['2024'], fifthEditionModule).values,
    ).not.toHaveProperty('hit.dc.cunningStrike');
    expect(
      compute(rogue('2014', 5), indexes['2014'], fifthEditionModule).values,
    ).not.toHaveProperty('hit.dc.cunningStrike');
  });
});

describe('CONT-152 Uncanny Dodge halves one hit', () => {
  it.each(['2014', '2024'] as const)(
    'is a number of the sheet at level 5 in %s, not before',
    (ruleset) => {
      const at = (level: number) =>
        compute(rogue(ruleset, level), indexes[ruleset], fifthEditionModule).values[
          'damage.taken.halve'
        ];
      expect(at(5)).toBe(1);
      expect(at(4)).toBe(0);
    },
  );
});

describe('CONT-152 the hit points pad halves one hit with Uncanny Dodge', () => {
  const stamp = { at: '2026-12-06T09:00:00.000Z', by: 'player' } as const;
  const taken = (ruleset: '2014' | '2024', level: number, amount: number, halve: boolean) => {
    const character = rogue(ruleset, level);
    const result = applyDamage(
      character,
      indexes[ruleset],
      { amount, ...(halve && { halve }) },
      stamp as never,
    );
    if (!result.ok) throw new Error(result.message);
    return {
      lost: character.systemData.state.hp.current - result.character.systemData.state.hp.current,
      halved: result.outcome.halved,
    };
  };

  it.each(['2014', '2024'] as const)('takes half of 9, rounded down, in %s: 4', (ruleset) => {
    expect(taken(ruleset, 5, 9, true)).toEqual({ lost: 4, halved: { from: 9, to: 4 } });
    expect(taken(ruleset, 5, 9, false)).toEqual({ lost: 9, halved: undefined });
  });

  it('offers the pad a switch named Uncanny Dodge at level 5 only', () => {
    const offer = (level: number) =>
      halveOffered(compute(rogue('2024', level), indexes['2024'], fifthEditionModule));
    expect(offer(5)).toEqual({ label: { en: 'Uncanny Dodge' } });
    expect(offer(4)).toBeUndefined();
  });

  it('ignores the switch for a Rogue without Uncanny Dodge (level 4)', () => {
    expect(taken('2024', 4, 9, true)).toEqual({ lost: 9, halved: undefined });
  });

  it('refuses a hit of 1, which half leaves at 0', () => {
    const result = applyDamage(
      rogue('2024', 5),
      indexes['2024'],
      { amount: 1, halve: true },
      stamp as never,
    );
    expect(result).toMatchObject({ ok: false, code: 'halvedAway' });
  });
});

describe('CONT-152 Steady Aim makes the Speed 0 while its switch is on', () => {
  const part = 'srd-2024:feature/rogue-steady-aim#attack';
  const speed = (on: boolean) =>
    compute(withToggle(rogue('2024', 3), part, on), indexes['2024'], fifthEditionModule).values[
      'speed.walk'
    ];

  it('keeps the Speed with the switch off and sets it to 0 with the switch on', () => {
    expect(speed(false)).toBeGreaterThan(0);
    expect(speed(true)).toBe(0);
  });

  it("names Steady Aim in the breakdown of the Speed's multiplier", () => {
    const steps = compute(
      withToggle(rogue('2024', 3), part, true),
      indexes['2024'],
      fifthEditionModule,
    ).breakdown['speed.all.mul'];
    expect(JSON.stringify(steps)).toContain('rogue-steady-aim');
  });
});

describe("CONT-152 Sneak Attack's melee dice are for a finesse weapon", () => {
  it('is offered on the finesse path and not on the plain melee path', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      const computed = compute(rogue(ruleset, 1), indexes[ruleset], fifthEditionModule);
      const labels = (path: string) =>
        fifthEditionSituational(computed, [], [], [path]).map((each) => each.label.en);
      expect(labels(damagePropertyDicePath('finesse'))).toEqual(['Sneak Attack']);
      expect(labels('damage.weapon.melee.dice')).toEqual([]);
    }
  });
});
