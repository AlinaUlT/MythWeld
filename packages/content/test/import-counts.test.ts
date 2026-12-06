import { describe, expect, it } from 'vitest';
import { entityIdOf, PACK_OF, RULESETS, type Ruleset, slugOf } from '../src/import/frame.ts';
import { readSourceFile } from '../src/import/source.ts';
import { importedEntities, importedIndex } from './real.ts';

// CONT-21 (SPEC §12 stage 3 gate): the entry counts of the import match the pinned source. Every
// expected number below is computed from the fetched source files at `e6edf9a`, by the rule each
// importer's header states, or is a constant measured from the source (CONT-21 §8). None is read
// from the importer's output.

const read = (ruleset: Ruleset, file: string) => readSourceFile(ruleset, file);
const count = (ruleset: Ruleset, file: string) => read(ruleset, file).length;
const has = (ruleset: Ruleset, file: string) => {
  try {
    read(ruleset, file);
    return true;
  } catch {
    return false;
  }
};
const optional = (ruleset: Ruleset, file: string) =>
  has(ruleset, file) ? count(ruleset, file) : 0;

/** One source entry makes one entity: type to the source file it comes from, in either ruleset. */
const ONE_TO_ONE: Readonly<Record<Ruleset, Readonly<Record<string, string>>>> = {
  '2014': {
    spell: 'Spells',
    class: 'Classes',
    subclass: 'Subclasses',
    species: 'Races',
    lineage: 'Subraces',
    background: 'Backgrounds',
    feat: 'Feats',
    monster: 'Monsters',
    ability: 'Ability-Scores',
    skill: 'Skills',
    condition: 'Conditions',
    damageType: 'Damage-Types',
    language: 'Languages',
    weaponProperty: 'Weapon-Properties',
    spellSchool: 'Magic-Schools',
  },
  '2024': {
    spell: 'Spells',
    class: 'Classes',
    subclass: 'Subclasses',
    species: 'Species',
    lineage: 'Subspecies',
    background: 'Backgrounds',
    feat: 'Feats',
    monster: 'Monsters',
    ability: 'Ability-Scores',
    skill: 'Skills',
    condition: 'Conditions',
    damageType: 'Damage-Types',
    language: 'Languages',
    weaponProperty: 'Weapon-Properties',
    weaponMastery: 'Weapon-Mastery-Properties',
    spellSchool: 'Magic-Schools',
  },
};

const TOOL_GROUPS = new Set([
  "Artisan's Tools",
  'Gaming Sets',
  'Musical Instruments',
  'Other',
  'Tools',
  'Vehicles',
]);

/**
 * Types whose source is a fixed list, not a file. Measured from the source: 6 sizes and 7 rarities
 * (the 6 rarities of `Magic-Items` plus `Varies`); 14 creature types; the 5 area shapes of SRD 5.1's
 * `area_of_effect.type` and, in SRD 5.2.1, those and the Emanation its texts name; the 4 feat types
 * of SRD 5.2.1's `Feats`; the 15 topics of ADR 013 item 18 and the extra ones each ruleset needs.
 */
const FIXED: Readonly<Record<Ruleset, Readonly<Record<string, number>>>> = {
  '2014': { size: 6, creatureType: 14, itemRarity: 7, areaShape: 5, ruleTopic: 17 },
  '2024': {
    size: 6,
    creatureType: 14,
    itemRarity: 7,
    areaShape: 6,
    featCategory: 4,
    ruleTopic: 16,
  },
};

/** The count of each type the source's files give, by the rules in the importers' headers. */
function expectedCounts(ruleset: Ruleset): Record<string, number> {
  const expected: Record<string, number> = {};
  for (const [type, file] of Object.entries(ONE_TO_ONE[ruleset]))
    expected[type] = count(ruleset, file);
  // Class features, species and subspecies traits, the one background feature of SRD 5.1, and the
  // two bundles of SRD 5.2.1's Divine Order (CONT-77), the two of its Primal Order (CONT-172) and its four lands of the Circle of the
  // Land Spells (CONT-83) and the five damage types of its Elemental Affinity (CONT-159), which the importer makes entities of.
  expected.feature =
    count(ruleset, 'Features') +
    (ruleset === '2024' ? 2 + 2 + 4 + 5 + (2 + 2 + 3) + (2 + 3) : 0) +
    // CONT-160: the two options of Blessed Strikes and of Elemental Fury, the three cantrips of Agonizing Blast.
    // CONT-220: the two cantrips of Eldritch Spear, the three of Repelling Blast.
    // CONT-183: the 28 invocation options derived from the PDF.
    optional(ruleset, 'Eldritch-Invocations') +
    count(ruleset, 'Traits') +
    read(ruleset, 'Backgrounds').filter((entry) => entry.feature !== undefined).length;
  // Gear, magic items, and the poisons of SRD 5.2.1. CONT-122: SRD 5.2.1 writes three items as one
  // entity with the kinds in its words, and the import makes an item of each kind: the six belts
  // of giant strength (the table's five rows, one of them two giants), the fourteen ioun stones
  // and the ten Dragon Scale Mail colors. CONT-179: and the six potions of giant strength and the
  // ten potions of resistance.
  expected.item =
    count(ruleset, 'Equipment') +
    count(ruleset, 'Magic-Items') +
    optional(ruleset, 'Poisons') +
    (ruleset === '2024' ? 6 + 14 + 10 + 6 + 10 : 0);
  // Every rule but a chapter (its words are in its sections), and every alignment.
  expected.rule =
    read(ruleset, 'Rules').filter((entry) => entry.kind !== 'chapter').length +
    count(ruleset, 'Alignments');
  // One tool kind for each tool or vehicle the proficiencies name.
  expected.toolKind = new Set(
    read(ruleset, 'Proficiencies')
      .filter((entry) => TOOL_GROUPS.has(String(entry.type)))
      .map((entry) => (entry.reference as { index: string }).index),
  ).size;
  Object.assign(expected, FIXED[ruleset]);
  // CONT-84, CONT-111 (ADR 023): the languages SRD 5.1's text names and its `Languages` file lacks,
  // Druidic and Thieves' Cant.
  if (ruleset === '2014') expected.language = (expected.language ?? 0) + 2;
  return expected;
}

describe('CONT-21 the import matches the pinned source', () => {
  for (const ruleset of RULESETS) {
    describe(`SRD ${ruleset === '2014' ? '5.1' : '5.2.1'} (${ruleset})`, () => {
      const entities = importedEntities(ruleset);
      const found: Record<string, number> = {};
      for (const entity of entities) found[entity.type] = (found[entity.type] ?? 0) + 1;
      const expected = expectedCounts(ruleset);

      it('has the entries of each type the source gives, and no type besides', () => {
        expect(found).toEqual(expected);
      });

      it('has as many entities as the types add up to', () => {
        const total = Object.values(expected).reduce((sum, n) => sum + n, 0);
        expect(entities.length).toBe(total);
      });

      it('names every one-to-one source entry by its own id', () => {
        const ids = new Set<string>(entities.map((entity) => entity.id));
        for (const [type, file] of Object.entries(ONE_TO_ONE[ruleset])) {
          for (const entry of read(ruleset, file)) {
            expect(ids.has(entityIdOf(PACK_OF[ruleset], type, entry.index))).toBe(true);
          }
        }
        expect(slugOf('stone-of-good-luck-(luckstone)')).toBe('stone-of-good-luck-luckstone');
      });

      it('gives every entity a distinct id', () => {
        expect(new Set(entities.map((entity) => entity.id)).size).toBe(entities.length);
      });

      it('opens as a pack, every entity checked by the pack schema, with none lost', () => {
        const loaded = importedIndex(ruleset);
        expect(loaded.refused).toEqual([]);
        expect(loaded.warnings).toEqual([]);
        expect(loaded.index.entities.length).toBe(entities.length);
      });
    });
  }
});
