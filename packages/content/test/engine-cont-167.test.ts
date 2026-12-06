import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionEntitySchema,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2024 } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-167: SRD 5.2.1's Skilled gives "proficiency in any combination of three skills or tools".
// Expected values come from that text: 18 skills and 37 tool kinds to pick from, three picks in
// any mix, each given as the proficiency of its own category.

const built = buildEntities('2024');
const replacing = Object.fromEntries(built.entities.map((entity) => [entity.id, entity]));
const fighter = built.entities.find((entity) => entity.id === 'srd-2024:class/fighter');
if (fighter === undefined) throw new Error('the fighter is not built');
// The fighter gives Skilled at level 4, as a class row will (the pattern of CONT-37's test).
const giving = fifthEditionEntitySchema.parse({
  ...fighter,
  grants: [
    ...(fighter.grants ?? []),
    { id: 'feat-4', kind: 'entity', atLevel: 4, fixed: ['srd-2024:feat/skilled'] },
  ],
});
const index = importedIndex('2024', { ...replacing, [giving.id]: giving }).index;
const PART = 'srd-2024:feat/skilled#skills';

function withSkilled(picks: string[]): Computed<FifthEditionEntity> {
  const opened = openFifthEditionCharacter({
    ...goldenC2024,
    choices: {
      ...Object.fromEntries(
        Object.entries(goldenC2024.choices).filter(
          ([part]) => part !== 'srd-2024:feature/versatile#origin-feat',
        ),
      ),
      ...(picks.length > 0 && { [PART]: picks }),
    },
    systemData: {
      ...goldenC2024.systemData,
      classes: [{ id: 'srd-2024:class/fighter', level: 4, hp: ['max', 'max', 'max', 'max'] }],
      inventory: [],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index as never, fifthEditionModule);
}

describe('CONT-167 Skilled offers a skill or a tool', () => {
  it('builds with no problem', () => {
    expect(built.problems).toEqual([]);
  });

  it('offers the 18 skills and the 37 tool kinds', () => {
    const options = withSkilled([]).pendingChoices.find(({ part }) => part === PART)?.options;
    expect(options).toHaveLength(18 + 37);
    expect(options).toContain('arcana');
    expect(options).toContain('thievesTools');
  });

  it('gives a mix of skill and tool picks, each as its own category', () => {
    const result = withSkilled(['arcana', 'thievesTools', 'history']);
    expect(result.warnings.filter((w) => w.code === 'notAnOption')).toEqual([]);
    expect(result.pendingChoices.some(({ part }) => part === PART)).toBe(false);
    expect(result.proficiencies).toContainEqual(
      expect.objectContaining({ category: 'skill', key: 'arcana' }),
    );
    expect(result.proficiencies).toContainEqual(
      expect.objectContaining({ category: 'tool', key: 'thievesTools' }),
    );
    expect(result.proficiencies).not.toContainEqual(
      expect.objectContaining({ category: 'skill', key: 'thievesTools' }),
    );
  });
});
