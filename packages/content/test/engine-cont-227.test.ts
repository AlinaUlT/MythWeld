import { compute, loadContentIndex } from '@grimoire/engine';
import {
  applyDamage,
  evasionOffered,
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014 } from '../src/index.ts';

// CONT-227: SRD 5.1's Hunter picks one of three defenses at level 15. The Evasion pick takes no
// damage from a half-damage save that succeeds and half from one that fails; Stand Against the
// Tide stays manual (a reaction against another creature's attack has no path yet).

const built = buildEntities('2014');
const { entities: _mini, ...header } = srd2014;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;

const PICK = 'srd-2014:feature/superior-hunters-defense#subfeatures';
const hunter = (level: number, pick?: string): FifthEditionCharacter =>
  ({
    ...goldenA,
    choices: pick ? { [PICK]: [`srd-2014:feature/superior-hunters-defense-${pick}`] } : {},
    systemData: {
      ...goldenA.systemData,
      classes: [
        {
          id: 'srd-2014:class/ranger',
          subclass: 'srd-2014:subclass/hunter',
          level,
          hp: ['max', ...Array(level - 1).fill('avg')],
        },
      ],
    },
  }) as unknown as FifthEditionCharacter;
const computed = (level: number, pick?: string) =>
  compute(hunter(level, pick), index, fifthEditionModule);

describe('CONT-227 Superior Hunter’s Defense: Evasion', () => {
  it('builds with no problem and has mechanics', () => {
    expect(built.problems).toEqual([]);
    expect(built.mechanized).toContain('srd-2014:feature/superior-hunters-defense-evasion');
    // CONT-229: Stand Against the Tide has a file (it says `reaction`) and is a table rule.
    expect(
      built.entities.find(
        (e) => e.id === 'srd-2014:feature/superior-hunters-defense-stand-against-the-tide',
      )?.meta?.tableRule,
    ).toBe(true);
  });

  it('has Evasion at level 15 with that pick, and the pad offers it', () => {
    const made = computed(15, 'evasion');
    expect(made.values['damage.taken.evasion']).toBe(1);
    expect(evasionOffered(made)).toEqual({
      label: { en: "Superior Hunter's Defense: Evasion" },
    });
  });

  it.each(['uncanny-dodge', 'stand-against-the-tide'])(
    'has no Evasion with the %s pick',
    (pick) => {
      expect(computed(15, pick).values['damage.taken.evasion'] ?? 0).toBe(0);
    },
  );

  it('has no Evasion before level 15', () => {
    expect(computed(14).values['damage.taken.evasion'] ?? 0).toBe(0);
  });
});

describe('CONT-227 the hit points pad applies a half-damage save with Evasion', () => {
  const stamp = { at: '2026-12-07T09:00:00.000Z', by: 'player' } as const;
  const hit = (pick: string, evasion: 'success' | 'failure') =>
    applyDamage(hunter(15, pick), index, { amount: 9, evasion }, stamp as never);

  it('takes half of 9, rounded down, on a failed save: 4', () => {
    const character = hunter(15, 'evasion');
    const result = applyDamage(character, index, { amount: 9, evasion: 'failure' }, stamp as never);
    if (!result.ok) throw new Error(result.message);
    const before = character.systemData.state.hp.current;
    expect(before - result.character.systemData.state.hp.current).toBe(4);
    expect(result.outcome.halved).toEqual({ from: 9, to: 4 });
  });

  it('takes none on a successful save', () => {
    const result = hit('evasion', 'success');
    expect(result).toMatchObject({ ok: false, code: 'evaded', amount: 9 });
  });

  it('ignores the save outcome without Evasion', () => {
    const result = hit('uncanny-dodge', 'success');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.outcome.halved).toBeUndefined();
  });
});
