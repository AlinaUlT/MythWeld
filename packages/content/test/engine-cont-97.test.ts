import { compute, loadContentIndex } from '@grimoire/engine';
import {
  CHECK_DICE_PATH,
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  fifthEditionRollTest,
  fifthEditionSituational,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-97: SRD 5.2.1's Tactical Mind: when the Fighter fails an ability check, they can spend a use
// of Second Wind and roll 1d10 into the check. It is a situational effect on the check dice path,
// which the roll dialog adds to the d20 of a check, a skill check and an initiative roll.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;

function fighter(level: number): FifthEditionCharacter {
  return {
    ...goldenB,
    systemData: {
      ...goldenB.systemData,
      classes: [
        { id: 'srd-2024:class/fighter', level, hp: ['max', ...Array(level - 1).fill('avg')] },
      ],
    },
  } as FifthEditionCharacter;
}

const mind = (level: number, path: string) => {
  const computed = compute(fighter(level), index, fifthEditionModule);
  const test = fifthEditionRollTest(computed, path);
  return {
    test,
    offered: fifthEditionSituational(computed, [], test?.bonusTargets ?? []).filter(
      (each) => each.label?.en === 'Tactical Mind',
    ),
  };
};

describe('CONT-97 Tactical Mind', () => {
  it('builds with no problem', () => {
    expect(built.problems).toEqual([]);
  });

  it('offers a 1d10 on the d20 of a check, a skill check and an initiative roll at level 2', () => {
    for (const path of ['checks.str.total', 'skills.athletics.total', 'init.total']) {
      const { test, offered } = mind(2, path);
      expect(test?.bonusTargets).toContain(CHECK_DICE_PATH);
      expect(offered.map((each) => ('dice' in each ? [each.dice, each.to] : []))).toEqual([
        ['1d10', 'd20'],
      ]);
    }
  });

  it('offers nothing on a saving throw or before the Fighter has the feature', () => {
    expect(mind(2, 'abilities.str.save').offered).toEqual([]);
    expect(mind(1, 'checks.str.total').offered).toEqual([]);
  });
});
