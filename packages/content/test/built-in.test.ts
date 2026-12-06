import { loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SCHEMA_VERSION,
  FIFTH_EDITION_SYSTEM,
  type FifthEditionPack,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_PACKS } from '../src/index.ts';

// SHEET-08 made the app's built-in packs the golden fixtures; CONT-61 makes them the full SRD 5.1
// and SRD 5.2.1 packs (`built/*.json`), each under an open license the public build may carry
// (SPEC §3, ADR 003). The counts are measured on the files: 2058 and 2048 entities.

// SHEET-09: each SRD PDF's attribution statement, read from its legal page: SRD_CC_v5.1.pdf and
// SRD_CC_v5.2.1.pdf, page 1, as SHEET-09 §8 names them.
const ATTRIBUTION: Readonly<Record<string, string>> = {
  'srd-2014':
    'This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.',
  'srd-2024':
    'This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.',
};

/** A built-in pack opened as the app opens a file, or the test fails with why it did not open. */
function opened(file: unknown): FifthEditionPack {
  const result = openFifthEditionPack(file);
  if (!result.ok) throw new Error(result.message);
  return result.value;
}

describe('CONT-61 the built-in packs', () => {
  it('is the two SRD packs, each opening at the current version as it is', () => {
    for (const file of BUILT_IN_PACKS) {
      const result = openFifthEditionPack(file);
      expect(result.ok).toBe(true);
      expect(result.ok && result.value).toEqual(file);
      expect(result.ok && result.from).toEqual({
        schemaVersion: 2,
        systemSchemaVersion: FIFTH_EDITION_SCHEMA_VERSION,
      });
    }
    expect(BUILT_IN_PACKS.map((file) => opened(file).entities.length)).toEqual([2058, 2048]);
    expect(BUILT_IN_PACKS.map((file) => opened(file).id)).toEqual(['srd-2014', 'srd-2024']);
  });

  it('carries only CC-BY-4.0 packs the public build may carry', () => {
    for (const pack of BUILT_IN_PACKS.map(opened)) {
      expect(pack.license, pack.id).toEqual({
        spdx: 'CC-BY-4.0',
        name: 'Creative Commons Attribution 4.0 International',
        url: 'https://creativecommons.org/licenses/by/4.0/legalcode',
        attribution: ATTRIBUTION[pack.id],
        redistributable: true,
      });
    }
  });

  it('holds only its own entities, each of its own edition', () => {
    for (const pack of BUILT_IN_PACKS.map(opened)) {
      const others = pack.entities.filter(
        (entity) =>
          entity.source.pack !== pack.id ||
          !entity.id.startsWith(`${pack.id}:`) ||
          entity.ruleset !== pack.ruleset,
      );
      expect(others.map((entity) => entity.id)).toEqual([]);
    }
  });

  it('loads into one content index with nothing refused or warned', () => {
    const { index, refused, warnings } = loadContentIndex(
      FIFTH_EDITION_SYSTEM,
      BUILT_IN_PACKS.map(opened),
    );
    expect(refused).toEqual([]);
    expect(warnings).toEqual([]);
    expect(index.entities).toHaveLength(2058 + 2048);
  });

  it('SHEET-84 holds the 13 damage types of the SRD in each pack, name and key only', () => {
    // SRD 5.1 "Damage Types" and the SRD 5.2.1 Damage Types table list the same 13, A to Z.
    const keys = [
      'acid',
      'bludgeoning',
      'cold',
      'fire',
      'force',
      'lightning',
      'necrotic',
      'piercing',
      'poison',
      'psychic',
      'radiant',
      'slashing',
      'thunder',
    ];
    for (const pack of BUILT_IN_PACKS.map(opened)) {
      const types = pack.entities.filter((entity) => entity.type === 'damageType');
      expect(types.map((entity) => entity.key)).toEqual(keys);
      for (const type of types) {
        expect(type.id).toBe(`${pack.id}:damageType/${type.key}`);
        expect(type.name.en?.toLowerCase()).toBe(type.key);
        expect(type.source.pack).toBe(pack.id);
      }
    }
  });

  it('names each size, school, creature type and feat category its entities name', () => {
    const named = (pack: FifthEditionPack, type: string) =>
      pack.entities.filter((entity) => entity.type === type).map((entity) => entity.key);
    const [srd51, srd521] = BUILT_IN_PACKS.map(opened) as [FifthEditionPack, FifthEditionPack];
    const sizes = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];
    const schools = [
      'abjuration',
      'conjuration',
      'divination',
      'enchantment',
      'evocation',
      'illusion',
      'necromancy',
      'transmutation',
    ];
    for (const pack of [srd51, srd521]) {
      expect(named(pack, 'size')).toEqual(sizes);
      expect(named(pack, 'spellSchool')).toEqual(schools);
      expect(named(pack, 'creatureType')).toHaveLength(14);
    }
    expect(named(srd51, 'featCategory')).toEqual([]);
    expect(named(srd521, 'featCategory')).toEqual([
      'origin',
      'general',
      'fightingStyle',
      'epicBoon',
    ]);
  });
});
