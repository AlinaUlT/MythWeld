import { compute } from '@grimoire/engine';
import { fifthEditionModule, openFifthEditionCharacter } from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-174: SRD 5.1's Nature's Ward (Druid, Circle of the Land, level 10: "you can't be charmed or
// frightened by elementals or fey, and you are immune to poison and disease") and Purity of Body
// (Monk level 10: "immune to disease and poison"), 5e-database e6edf9a, `5e-SRD-Features.json`,
// `natures-ward` and `purity-of-body`. Poison is a damage and a condition immunity, as the Periapt
// of Proof against Poison has it (CONT-39); a disease is a note, as in Divine Health (CONT-96).

const built = buildEntities('2014');
const { index } = importedIndex(
  '2014',
  Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
);

function open(classId: string, level: number, subclass?: string) {
  const opened = openFifthEditionCharacter({
    ...goldenC2014,
    systemData: {
      ...goldenC2014.systemData,
      classes: [
        {
          id: classId,
          level,
          ...(subclass && { subclass }),
          hp: ['max', ...Array(level - 1).fill('avg')],
        },
      ],
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index as never, fifthEditionModule);
}

const druid = (level: number) =>
  open('srd-2014:class/druid', level, level >= 2 ? 'srd-2014:subclass/land' : undefined);
const monk = (level: number) => open('srd-2014:class/monk', level);
const has = (c: ReturnType<typeof open>, id: string) =>
  c.entities.some(({ entity }) => entity.id === id);

describe("CONT-174 Nature's Ward and Purity of Body", () => {
  it('builds without a problem', () => {
    expect(built.problems).toEqual([]);
  });

  it("Nature's Ward: poison is a damage and a condition immunity, disease and fey are notes", () => {
    const feature = built.entities.find((e) => e.id === 'srd-2014:feature/natures-ward');
    expect(feature?.effects?.map((e) => [e.id, e.target, e.op])).toEqual([
      ['poison-immunity', 'defenses.immune', 'append'],
      ['poisoned-immunity', 'defenses.conditionImmune', 'append'],
      ['disease-immunity', 'defenses.conditionImmune', 'note'],
      ['elemental-fey-immunity', 'defenses.conditionImmune', 'note'],
    ]);
  });

  it('Purity of Body: poison is a damage and a condition immunity, disease is a note', () => {
    const feature = built.entities.find((e) => e.id === 'srd-2014:feature/purity-of-body');
    expect(feature?.effects?.map((e) => [e.id, e.target, e.op])).toEqual([
      ['poison-immunity', 'defenses.immune', 'append'],
      ['poisoned-immunity', 'defenses.conditionImmune', 'append'],
      ['disease-immunity', 'defenses.conditionImmune', 'note'],
    ]);
  });

  it.each([9, 10])('a Land druid of level %i', (level) => {
    const c = druid(level);
    const on = level === 10 ? 1 : 0;
    expect(has(c, 'srd-2014:feature/natures-ward')).toBe(level === 10);
    expect(c.values['defenses.immune.poison'] ?? 0).toBe(on);
    expect(c.values['defenses.conditionImmune.poisoned'] ?? 0).toBe(on);
  });

  it.each([9, 10])('a monk of level %i', (level) => {
    const c = monk(level);
    const on = level === 10 ? 1 : 0;
    expect(has(c, 'srd-2014:feature/purity-of-body')).toBe(level === 10);
    expect(c.values['defenses.immune.poison'] ?? 0).toBe(on);
    expect(c.values['defenses.conditionImmune.poisoned'] ?? 0).toBe(on);
  });
});
