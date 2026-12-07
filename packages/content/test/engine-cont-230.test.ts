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
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-230: the Evasion of the Rogue and the Monk, in both SRDs, gives damage.taken.evasion = 1
// from level 7. The 2024 text adds "You don't benefit ... if you have the Incapacitated
// condition", so there the path is 0 while that condition is on. The pinned SRD 5.2.1 has no
// Evasion on the Ranger (none in its built pack), so none is built.

const indexOf = (ruleset: '2014' | '2024') => {
  const built = buildEntities(ruleset);
  const { entities: _mini, ...header } = ruleset === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({ ...header, entities: built.entities });
  if (!opened.ok) throw new Error(opened.message);
  return { built, index: loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index };
};

const stamp = { at: '2026-12-07T09:00:00.000Z', by: 'player' } as const;

describe.each([
  ['2014', 'srd-2014', false],
  ['2024', 'srd-2024', true],
] as const)('CONT-230 Evasion of SRD %s', (ruleset, pack, incapacitatedLoses) => {
  const { built, index } = indexOf(ruleset);
  const make = (cls: string, level: number, incapacitated = false): FifthEditionCharacter =>
    ({
      ...goldenA,
      choices: {},
      state: {
        ...goldenA.state,
        conditions: incapacitated ? [{ id: `${pack}:condition/incapacitated`, level: 1 }] : [],
      },
      systemData: {
        ...goldenA.systemData,
        classes: [
          { id: `${pack}:class/${cls}`, level, hp: ['max', ...Array(level - 1).fill('avg')] },
        ],
      },
    }) as unknown as FifthEditionCharacter;
  const evasion = (c: FifthEditionCharacter) =>
    compute(c, index, fifthEditionModule).values['damage.taken.evasion'] ?? 0;

  it('builds with no problem and has mechanics', () => {
    expect(built.problems).toEqual([]);
    expect(built.mechanized).toContain(`${pack}:feature/rogue-evasion`);
    expect(built.mechanized).toContain(`${pack}:feature/monk-evasion`);
  });

  it.each(['rogue', 'monk'])('gives the %s Evasion from level 7 and not at level 6', (cls) => {
    expect(evasion(make(cls, 6))).toBe(0);
    expect(evasion(make(cls, 7))).toBe(1);
    expect(evasionOffered(compute(make(cls, 7), index, fifthEditionModule))).toBeDefined();
  });

  it.each(['rogue', 'monk'])('the %s loses it while incapacitated only in 2024', (cls) => {
    expect(evasion(make(cls, 7, true))).toBe(incapacitatedLoses ? 0 : 1);
  });

  it('takes half of 9 on a failed save and none on a successful one', () => {
    const c = make('rogue', 7);
    const failed = applyDamage(c, index, { amount: 9, evasion: 'failure' }, stamp as never);
    if (!failed.ok) throw new Error(failed.message);
    expect(failed.outcome.halved).toEqual({ from: 9, to: 4 });
    expect(applyDamage(c, index, { amount: 9, evasion: 'success' }, stamp as never)).toMatchObject({
      ok: false,
      code: 'evaded',
    });
  });
});
