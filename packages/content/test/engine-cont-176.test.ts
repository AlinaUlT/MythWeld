import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  fifthEditionModule,
  openFifthEditionCharacter,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-176: the Circle of the Land Spells tables at Druid levels 7 and 9, and Natural Recovery's
// once-per-long-rest use. Lists from the SRD (5e-database e6edf9a, `2024/5e-SRD-Features.json`,
// `land-circle-of-the-land-spells`, `land-natural-recovery`).

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const feature = 'srd-2024:feature/land-circle-of-the-land-spells';
const land = `${feature}#land`;
const landId = (name: string) => `${feature}-${name}`;
const LANDS = ['arid', 'polar', 'temperate', 'tropical'];

const LISTS: Record<string, { 7: string; 9: string }> = {
  arid: { 7: 'blight', 9: 'wall-of-stone' },
  polar: { 7: 'ice-storm', 9: 'cone-of-cold' },
  temperate: { 7: 'freedom-of-movement', 9: 'tree-stride' },
  tropical: { 7: 'polymorph', 9: 'insect-plague' },
};

function druid(level: number, picks: Record<string, string[]> = {}) {
  const base = goldenB;
  const character = openFifthEditionCharacter({
    ...base,
    choices: { ...base.choices, ...picks },
    systemData: {
      ...base.systemData,
      classes: [
        {
          id: 'srd-2024:class/druid',
          subclass: 'srd-2024:subclass/circle-of-the-land',
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
    },
  } as never);
  if (!character.ok) throw new Error(character.message);
  return compute(character.value, index, fifthEditionModule);
}

const spellsOf = (result: ReturnType<typeof druid>) =>
  result.grants.flatMap(({ grant }) =>
    grant.kind === 'spell' && grant.alwaysPrepared === true ? (grant.fixed ?? []) : [],
  );

describe('CONT-176 Circle of the Land levels 7 and 9, Natural Recovery', () => {
  it('builds without a problem', () => {
    expect(built.problems).toEqual([]);
    expect(built.mechanized).toContain('srd-2024:feature/land-natural-recovery');
  });

  for (const [name, list] of Object.entries(LISTS)) {
    it(`${name}: its level 7 spell from level 7 and its level 9 spell from level 9`, () => {
      const picks = { [land]: [`${feature}-${name}`] };
      const has = (level: number, slug: string) =>
        spellsOf(druid(level, picks)).includes(`srd-2024:spell/${slug}`);
      expect(has(5, list[7])).toBe(false);
      expect(has(7, list[7])).toBe(true);
      expect(has(7, list[9])).toBe(false);
      expect(has(9, list[9])).toBe(true);
      expect(has(9, list[7])).toBe(true);
    });
  }

  it('Natural Recovery is a resource of one use at Druid level 6, absent at level 5', () => {
    const resources = (level: number) =>
      druid(level, { [land]: [`${feature}-arid`] }).grants.filter(
        ({ grant }) => grant.kind === 'resource' && grant.key === 'naturalRecovery',
      );
    expect(resources(5)).toHaveLength(0);
    expect(resources(6)).toHaveLength(1);
  });
});
