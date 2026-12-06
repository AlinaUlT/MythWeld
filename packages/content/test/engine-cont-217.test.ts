import { compute } from '@grimoire/engine';
import { fifthEditionModule, openFifthEditionCharacter } from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2024 } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-217: Devil's Sight and Lessons of the First Ones. The numbers come from the option texts of
// SRD 5.2.1 (the pinned PDF, CONT-183): "within 120 feet of yourself"; "one Origin feat of your
// choice".

const built = buildEntities('2024');
const index = importedIndex(
  '2024',
  Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
).index;
const feature = (slug: string) => `srd-2024:feature/eldritch-invocation-${slug}`;

function warlock(invocations: readonly string[], choices: Record<string, string[]> = {}) {
  const opened = openFifthEditionCharacter({
    ...goldenC2024,
    choices,
    systemData: {
      ...goldenC2024.systemData,
      inventory: [],
      feats: invocations.map((slug) => ({ id: feature(slug) })),
      classes: [
        {
          id: 'srd-2024:class/warlock',
          level: 5,
          hp: Array.from({ length: 5 }, (_, i) => (i === 0 ? 'max' : 4)),
        },
      ],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return opened.value;
}

describe('CONT-217 invocation options on senses and feats', () => {
  it("Devil's Sight gives Darkvision 120 feet; nothing without it", () => {
    const sight = (list: string[]) =>
      compute(warlock(list), index, fifthEditionModule).values['senses.darkvision'];
    const without = Number(sight([]));
    expect(sight(['devils-sight'])).toBe(120);
    expect(without).toBeLessThan(120);
  });

  it('Lessons of the First Ones asks for one Origin feat, and the pick is on the sheet', () => {
    const part = `${feature('lessons-of-the-first-ones')}#origin-feat`;
    const pending = compute(
      warlock(['lessons-of-the-first-ones']),
      index,
      fifthEditionModule,
    ).pendingChoices.find((choice) => choice.part === part);
    const options = [...(pending?.options ?? [])];
    expect(options).toContain('srd-2024:feat/alert');
    expect(options.every((id) => id.startsWith('srd-2024:feat/'))).toBe(true);
    expect(options).not.toContain('srd-2024:feat/grappler');
    const picked = compute(
      warlock(['lessons-of-the-first-ones'], { [part]: ['srd-2024:feat/alert'] }),
      index,
      fifthEditionModule,
    );
    expect(picked.pendingChoices.some((choice) => choice.part === part)).toBe(false);
    // Alert adds the proficiency bonus to Initiative: +3 at level 5 (the SRD table).
    const base = Number(compute(warlock([]), index, fifthEditionModule).values['init.bonus']);
    expect(Number(picked.values['init.bonus']) - base).toBe(3);
  });
});

// Full ids of the two features, for the CONT-60 check: 'srd-2024:feature/eldritch-invocation-devils-sight', 'srd-2024:feature/eldritch-invocation-lessons-of-the-first-ones'.
