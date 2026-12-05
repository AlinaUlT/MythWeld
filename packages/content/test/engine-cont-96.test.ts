import { compute } from '@grimoire/engine';
import { fifthEditionModule, openFifthEditionCharacter } from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-96: SRD 5.1's Divine Health, "By 3rd level, the divine magic flowing through you makes you
// immune to disease" (5e-database e6edf9a, `5e-SRD-Features.json`, `divine-health`, Paladin
// level 3). SRD 5.1 has no disease among its 15 conditions and a disease is no entity (it is the
// rules text "Diseases"), so the immunity is a note on `defenses.conditionImmune`, which a person
// reads, and no key is appended: `defenses.conditionImmune.<key>` would name a condition that is
// not there.

const built = buildEntities('2014');
const { index } = importedIndex(
  '2014',
  Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
);
const part = 'srd-2014:feature/divine-health#disease-immunity';

function paladin(level: number) {
  const opened = openFifthEditionCharacter({
    ...goldenC2014,
    systemData: {
      ...goldenC2014.systemData,
      classes: [
        { id: 'srd-2014:class/paladin', level, hp: ['max', ...Array(level - 1).fill('avg')] },
      ],
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index as never, fifthEditionModule);
}

describe('CONT-96 Divine Health', () => {
  it('builds without a problem', () => {
    expect(built.problems).toEqual([]);
  });

  it('is a note on the condition immunities, carrying its words', () => {
    const feature = built.entities.find((e) => e.id === 'srd-2014:feature/divine-health');
    expect(feature?.effects).toEqual([
      {
        id: 'disease-immunity',
        target: 'defenses.conditionImmune',
        op: 'note',
        value: { en: 'Immune to disease' },
      },
    ]);
  });

  it.each([2, 3, 5])('adds no warning and no key at level %i', (level) => {
    const c = paladin(level);
    expect(c.warnings.filter((w) => JSON.stringify(w).includes(part))).toEqual([]);
    expect(Object.keys(c.values).filter((p) => p.startsWith('defenses.conditionImmune.'))).toEqual(
      [],
    );
  });

  it('gives the feature to the paladin from level 3', () => {
    const has = (level: number) =>
      paladin(level).entities.some(({ entity }) => entity.id === 'srd-2014:feature/divine-health');
    expect([has(2), has(3)]).toEqual([false, true]);
  });
});
