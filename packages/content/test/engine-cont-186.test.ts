import { compute, loadContentIndex } from '@grimoire/engine';
import {
  applyDamage,
  damageReductionsOf,
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  openFifthEditionPack,
  reductionFormula,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA, goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-186: Deflect Missiles (SRD 5.1) and Deflect Attacks (SRD 5.2.1) take "1d10 + Dexterity
// modifier + Monk level" off the damage of one hit; Slow Fall (both) takes five times the Monk
// level off falling damage. Each is a group of situational effects on `damage.taken.reduce.<key>`.

function indexOf(ruleset: '2014' | '2024') {
  const built = buildEntities(ruleset);
  expect(built.problems).toEqual([]);
  const { entities: _mini, ...header } = ruleset === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({ ...header, entities: built.entities });
  if (!opened.ok) throw new Error(opened.message);
  return loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;
}

const indexes = { '2014': indexOf('2014'), '2024': indexOf('2024') };

function monk(ruleset: '2014' | '2024', level: number): FifthEditionCharacter {
  const base = ruleset === '2014' ? goldenA : goldenB;
  return {
    ...base,
    systemData: {
      ...base.systemData,
      classes: [
        { id: `srd-${ruleset}:class/monk`, level, hp: ['max', ...Array(level - 1).fill('avg')] },
      ],
    },
  } as FifthEditionCharacter;
}

const stamp = { at: '2026-01-01T00:00:00.000Z', by: { role: 'player', name: 'Test' } };

for (const ruleset of ['2014', '2024'] as const) {
  describe(`CONT-186 a Monk's reductions in SRD ${ruleset === '2014' ? '5.1' : '5.2.1'}`, () => {
    const computed = compute(monk(ruleset, 5), indexes[ruleset], fifthEditionModule);
    const dex = computed.values['abilities.dex.mod'] as number;
    const reductions = damageReductionsOf(computed);

    it('has a deflect reduction of 1d10 plus the Dexterity modifier and the Monk level', () => {
      const deflect = reductions.find((each) => each.key === 'deflect');
      expect(deflect?.dice).toEqual(['1d10']);
      expect(deflect?.bonus).toBe(dex + 5);
      expect(deflect && reductionFormula(deflect)).toBe(`1d10 + ${dex + 5}`);
    });

    it('has a slow fall reduction of five times the Monk level', () => {
      const fall = reductions.find((each) => each.key === 'slowFall');
      expect(fall?.dice).toEqual([]);
      expect(fall && reductionFormula(fall)).toBe('25');
    });

    it('has neither before level 3, and adds nothing to any sheet number', () => {
      const low = compute(monk(ruleset, 2), indexes[ruleset], fifthEditionModule);
      expect(damageReductionsOf(low)).toEqual([]);
      expect(
        Object.keys(computed.values).filter((p) => p.startsWith('damage.taken.reduce')),
      ).toEqual([]);
    });

    it('takes the rolled reduction off the hit before the hit points', () => {
      const character = monk(ruleset, 5);
      const before = character.systemData.state.hp.current;
      const result = applyDamage(
        character,
        indexes[ruleset],
        { amount: 10, reduce: 7 },
        stamp as never,
      );
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.outcome.reduced).toEqual({ from: 10, by: 7, to: 3 });
      expect(result.outcome.hp).toBe(3);
      expect(result.character.systemData.state.hp.current).toBe(before - 3);
    });

    it('refuses a hit the reduction takes to 0', () => {
      const result = applyDamage(
        monk(ruleset, 5),
        indexes[ruleset],
        { amount: 6, reduce: 6 },
        stamp as never,
      );
      expect(result).toMatchObject({ ok: false, code: 'reducedAway' });
    });
  });
}
