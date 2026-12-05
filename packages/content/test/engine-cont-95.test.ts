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

// CONT-95: SRD 5.2.1's Blessed Warrior, the Paladin's Fighting Style alternative: "You learn two
// Cleric cantrips of your choice ... Charisma is your spellcasting ability for them." The Cleric's
// cantrips are the SRD 5.2.1 spell list's level 0 entries of the Cleric (read from
// `5e-SRD-Spells.json`, 5e-database e6edf9a): seven.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const part = 'srd-2024:feature/paladin-fighting-style#blessed-warrior';
const clericCantrips = [
  'guidance',
  'light',
  'mending',
  'resistance',
  'sacred-flame',
  'spare-the-dying',
  'thaumaturgy',
].map((slug) => `srd-2024:spell/${slug}`);

const paladin = (level: number, picks: Record<string, string[]> = {}) =>
  withTrackers(
    goldenB,
    { resources: {} },
    {
      choices: { ...goldenB.choices, ...picks },
      systemData: {
        ...goldenB.systemData,
        classes: [
          {
            id: 'srd-2024:class/paladin',
            level,
            hp: ['max', ...Array(level - 1).fill('avg')],
          },
        ],
      },
    },
  );

describe('CONT-95 Blessed Warrior', () => {
  it('builds without a problem', () => {
    expect(built.problems).toEqual([]);
  });

  it('offers the seven Cleric cantrips at level 2, none at level 1', () => {
    const at = (level: number) =>
      compute(paladin(level), index, fifthEditionModule).pendingChoices.find(
        (each) => each.part === part,
      );
    expect(at(1)).toBeUndefined();
    expect([...(at(2)?.options ?? [])].sort()).toEqual(clericCantrips);
  });

  it('gives the two picked cantrips, cast with Charisma', () => {
    const character = paladin(2, {
      [part]: [clericCantrips[0] ?? '', clericCantrips[4] ?? ''],
    });
    const result = compute(character, index, fifthEditionModule);
    expect(result.pendingChoices.some((each) => each.part === part)).toBe(false);
    expect(result.warnings.filter((each) => 'part' in each && each.part === part)).toEqual([]);
    const known = fifthEditionSpells(character, result).granted.filter(({ spell }) =>
      [clericCantrips[0], clericCantrips[4]].includes(spell),
    );
    expect(known.map(({ spell }) => spell)).toEqual([clericCantrips[0], clericCantrips[4]]);
  });
});
