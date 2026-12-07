import { buildSearchIndex, search } from '@grimoire/engine';
import { describe, expect, it } from 'vitest';
import { RULESETS, type Ruleset } from '../src/import/frame.ts';
import { BUILT_IN_PACKS } from '../src/index.ts';
import { importedEntities } from './real.ts';

// CONT-62 (SPEC §12 stage 3 gate, as ADR 000 and OPS-35 read it), on the BUILT packs: the two files
// `built/srd-2014.json` and `built/srd-2024.json` that `BUILT_IN_PACKS` holds, not the mini-packs and
// not the importers' output alone. The expected numbers are measured from the pinned source by
// `import-counts.test.ts` (CONT-21), so each count here is compared with the importers' own output,
// and the importers' output with the source there.

interface BuiltEntity {
  readonly id: string;
  readonly type: string;
  readonly name: { readonly en: string };
  readonly effects?: readonly unknown[];
  readonly grants?: unknown;
  readonly activation?: string;
  readonly meta?: { readonly manual?: boolean; readonly tableRule?: boolean };
}

const HEADS: Readonly<Record<Ruleset, string>> = { '2014': 'srd-2014', '2024': 'srd-2024' };

const built = (ruleset: Ruleset): readonly BuiltEntity[] => {
  const file = BUILT_IN_PACKS.find((pack) => (pack as { id: string }).id === HEADS[ruleset]);
  return (file as unknown as { entities: BuiltEntity[] }).entities;
};

const byType = (entities: readonly { readonly type: string }[]): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const entity of entities) counts[entity.type] = (counts[entity.type] ?? 0) + 1;
  return counts;
};

describe('CONT-62 the phase 3 gate on the built packs', () => {
  for (const ruleset of RULESETS) {
    describe(`SRD ${ruleset === '2014' ? '5.1' : '5.2.1'}`, () => {
      const entities = built(ruleset);

      it('holds every entity the import makes, of each type, no more and no fewer', () => {
        const imported = importedEntities(ruleset);
        expect(entities.length).toBe(imported.length);
        expect(byType(entities)).toEqual(byType(imported));
        expect(entities.map((entity) => entity.id).sort()).toEqual(
          imported.map((entity) => entity.id).sort(),
        );
      });

      it('has every feature mechanized or marked manual, with none left over', () => {
        const features = entities.filter((entity) => entity.type === 'feature');
        const manual = features.filter((entity) => entity.meta?.manual === true);
        const tableRule = features.filter(
          (entity) => entity.meta?.manual !== true && entity.meta?.tableRule === true,
        );
        const mechanized = features.filter(
          (entity) =>
            entity.meta?.manual !== true &&
            entity.meta?.tableRule !== true &&
            ((entity.effects?.length ?? 0) > 0 ||
              (Array.isArray(entity.grants) && entity.grants.length > 0) ||
              entity.activation !== undefined),
        );
        const left = features.filter(
          (entity) =>
            !manual.includes(entity) && !tableRule.includes(entity) && !mechanized.includes(entity),
        );
        expect(left.map((entity) => entity.id)).toEqual([]);
        expect(mechanized.length + manual.length + tableRule.length).toBe(features.length);
      });

      it('finds Fireball by "fireb" among the spells it holds', () => {
        const spells = entities.filter((entity) => entity.type === 'spell');
        const hits = search(buildSearchIndex(spells as never), 'fireb');
        const first = hits[0];
        expect(first?.id).toBe(`${HEADS[ruleset]}:spell/fireball`);
      });
    });
  }
});
