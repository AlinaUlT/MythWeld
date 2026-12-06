import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  fifthEditionModule,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-154: SRD 5.2.1's Blessed Warrior and Druidic Warrior are taken "Instead of choosing one of
// those feats" (the Fighting Style): a pick in the feat sets the cantrips aside, and the reverse.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const cases = [
  {
    klass: 'paladin',
    feat: 'fighting-style',
    swap: 'blessed-warrior',
    cantrip: 'guidance',
  },
  {
    klass: 'ranger',
    feat: 'style',
    swap: 'druidic-warrior',
    cantrip: 'guidance',
  },
];

describe.each(cases)('CONT-154 $swap', ({ klass, feat, swap, cantrip }) => {
  const feature = `srd-2024:feature/${klass}-fighting-style`;
  const character = (picks: Record<string, string[]>) =>
    withTrackers(
      goldenB,
      { resources: {} },
      {
        choices: { ...goldenB.choices, ...picks },
        systemData: {
          ...goldenB.systemData,
          classes: [{ id: `srd-2024:class/${klass}`, level: 2, hp: ['max', 'avg'] }],
        },
      },
    );
  const pending = (picks: Record<string, string[]>) =>
    compute(character(picks), index, fifthEditionModule).pendingChoices.filter((each) =>
      each.part.startsWith(feature),
    );

  it('builds without a problem', () => {
    expect(built.problems).toEqual([]);
  });

  it('offers both, the cantrips marked as the alternative', () => {
    expect(pending({}).map((each) => [each.part, each.insteadOf])).toEqual([
      [`${feature}#${feat}`, undefined],
      [`${feature}#${swap}`, `${feature}#${feat}`],
    ]);
  });

  it('leaves no pending choice when the feat is picked', () => {
    const feats = pending({}).find((each) => each.part.endsWith(`#${feat}`))?.options ?? [];
    expect(pending({ [`${feature}#${feat}`]: [feats[0] ?? ''] })).toEqual([]);
  });

  it('leaves only the cantrips when one is picked', () => {
    const left = pending({
      [`${feature}#${swap}`]: [`srd-2024:spell/${cantrip}`],
    });
    expect(left.map((each) => each.part)).toEqual([`${feature}#${swap}`]);
  });
});
