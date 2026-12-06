import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  fifthEditionModule,
  fifthEditionSpells,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-153: SRD 5.2.1 Druidic Warrior, the Ranger's Fighting Style alternative: "You learn two
// Druid cantrips of your choice ... Wisdom is your spellcasting ability for them." The Druid's
// cantrips are the SRD 5.2.1 spell list's level 0 entries of the Druid (read from
// `5e-SRD-Spells.json`, 5e-database e6edf9a): eleven.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const part = 'srd-2024:feature/ranger-fighting-style#druidic-warrior';
const druidCantrips = [
  'druidcraft',
  'elementalism',
  'guidance',
  'mending',
  'message',
  'poison-spray',
  'produce-flame',
  'resistance',
  'shillelagh',
  'spare-the-dying',
  'starry-wisp',
].map((slug) => `srd-2024:spell/${slug}`);

const ranger = (level: number, picks: Record<string, string[]> = {}) =>
  withTrackers(
    goldenB,
    { resources: {} },
    {
      choices: { ...goldenB.choices, ...picks },
      systemData: {
        ...goldenB.systemData,
        classes: [
          {
            id: 'srd-2024:class/ranger',
            level,
            hp: ['max', ...Array(level - 1).fill('avg')],
          },
        ],
      },
    },
  );

describe('CONT-153 Druidic Warrior', () => {
  it('builds without a problem', () => {
    expect(built.problems).toEqual([]);
  });

  it('offers the eleven Druid cantrips at level 2, none at level 1', () => {
    const at = (level: number) =>
      compute(ranger(level), index, fifthEditionModule).pendingChoices.find(
        (each) => each.part === part,
      );
    expect(at(1)).toBeUndefined();
    expect([...(at(2)?.options ?? [])].sort()).toEqual(druidCantrips);
  });

  it('gives the two picked cantrips, cast with Wisdom', () => {
    const character = ranger(2, {
      [part]: [druidCantrips[0] ?? '', druidCantrips[4] ?? ''],
    });
    const result = compute(character, index, fifthEditionModule);
    expect(result.pendingChoices.some((each) => each.part === part)).toBe(false);
    expect(result.warnings.filter((each) => 'part' in each && each.part === part)).toEqual([]);
    const known = fifthEditionSpells(character, result).granted.filter(({ spell }) =>
      [druidCantrips[0], druidCantrips[4]].includes(spell),
    );
    expect(known.map(({ spell }) => spell)).toEqual([druidCantrips[0], druidCantrips[4]]);
  });
});
