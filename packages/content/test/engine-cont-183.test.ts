import { compute } from '@grimoire/engine';
import { fifthEditionModule, openFifthEditionCharacter } from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-183: SRD 5.2.1's Eldritch Invocations are features with the tag `eldritch-invocation`, and the
// Warlock's feature offers them by the table's column `eldritchInvocations`. The control numbers
// are SRD 5.2.1's Warlock Features table, read by hand from the PDF (page 69): 1 at level 1, 3 at
// levels 2 to 4, 5 at levels 5 and 6, 6 at levels 7 and 8. The 28 options are the headings of the
// PDF's pages 72 to 74, counted by hand.

const built = buildEntities('2024');
const index = importedIndex(
  '2024',
  Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
).index;
const PART = 'srd-2024:feature/warlock-eldritch-invocations#invocations';
const feature = (slug: string) => `srd-2024:feature/eldritch-invocation-${slug}`;

function warlock(level: number, picked: readonly string[]) {
  const opened = openFifthEditionCharacter({
    ...goldenB,
    choices: picked.length === 0 ? {} : { [PART]: picked.map(feature) },
    systemData: {
      ...goldenB.systemData,
      inventory: [],
      classes: [
        {
          id: 'srd-2024:class/warlock',
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index, fifthEditionModule);
}

const pending = (level: number, picked: readonly string[] = []) =>
  warlock(level, picked).pendingChoices.filter((choice) => choice.part === PART);

describe('CONT-183 SRD 5.2.1 Eldritch Invocations are a choice with the class table count', () => {
  it('asks for the table count at each level', () => {
    for (const [level, count] of [
      [1, 1],
      [2, 3],
      [4, 3],
      [5, 5],
      [7, 6],
    ] as const) {
      expect(pending(level)[0]?.grant).toMatchObject({ choose: { count } });
    }
  });

  it('offers the 28 options, each a tagged feature', () => {
    // CONT-160 adds features of the same id prefix (a cantrip of Agonizing Blast); only the 28 options are tagged.
    const options = built.entities.filter((entity) =>
      (entity as { tags?: string[] }).tags?.includes('eldritch-invocation'),
    );
    expect(options).toHaveLength(28);
    for (const option of options) {
      expect(option.id.startsWith('srd-2024:feature/eldritch-invocation-')).toBe(true);
    }
    expect([...(pending(2)[0]?.options ?? [])].sort()).toEqual(options.map((o) => o.id).sort());
  });

  it('reads an option from the PDF: its name, text and prerequisites', () => {
    const blade = built.entities.find((entity) => entity.id === feature('eldritch-smite')) as {
      name: { en: string };
      text: { en: string };
      prerequisites: unknown[];
    };
    expect(blade.name.en).toBe('Eldritch Invocation: Eldritch Smite');
    expect(blade.text.en).toContain('Prerequisite: Level 5+ Warlock, Pact of the Blade Invocation');
    expect(blade.text.en).toContain('extra 1d8 Force damage');
    expect(blade.prerequisites).toEqual([
      { kind: 'level', min: 5, class: 'warlock' },
      { kind: 'entity', id: feature('pact-of-the-blade') },
    ]);
  });

  it('is made once the three are picked at level 2', () => {
    const picked = ['agonizing-blast', 'armor-of-shadows', 'pact-of-the-tome'];
    expect(pending(2, picked)).toEqual([]);
    expect(warlock(2, picked).entities.map((entity) => entity.entity.id)).toContain(
      feature('pact-of-the-tome'),
    );
  });
});
