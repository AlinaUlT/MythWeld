import { buildSearchIndex, normalizeForSearch, search } from '@grimoire/engine';
import { describe, expect, it } from 'vitest';
import { RULESETS } from '../src/import/frame.ts';
import { importedEntities } from './real.ts';

// CONT-17: the search over the real imported names. The expected lists are made by a plain filter
// over the imported names in this file (a name starts with the typed text, with its spaces left
// out, and is the shorter first), never by the search itself. The importers make no monster and no
// Russian name yet (CONT-20, OPS-35), so the lists hold spells and items, rules and features.

const FIREBALL = { '2014': 'srd-2014:spell/fireball', '2024': 'srd-2024:spell/fireball' } as const;

describe.each(RULESETS)('CONT-17 search over the names of SRD %s', (ruleset) => {
  const entities = importedEntities(ruleset);
  const index = buildSearchIndex(entities);
  const squashed = (name: string) => normalizeForSearch(name).replaceAll(' ', '');
  const words = (name: string) => normalizeForSearch(name).split(' ');

  it('finds Fireball by "fireb", first among the names that start so', () => {
    const hits = search(index, 'fireb');
    const starts = entities
      .filter((entity) => squashed(entity.name.en ?? '').startsWith('fireb'))
      .sort(
        (a, b) =>
          normalizeForSearch(a.name.en ?? '').length - normalizeForSearch(b.name.en ?? '').length ||
          a.id.localeCompare(b.id),
      )
      .map((entity) => entity.id);
    expect(starts).toContain(FIREBALL[ruleset]);
    expect(hits.slice(0, starts.length).map((hit) => hit.id)).toEqual(starts);
    expect(hits[0]?.id).toBe(FIREBALL[ruleset]);
    // The names with a word that starts so follow, as `words`.
    const later = entities
      .filter(
        (entity) =>
          !starts.includes(entity.id) &&
          words(entity.name.en ?? '').some((word) => word.startsWith('fireb')),
      )
      .map((entity) => entity.id);
    expect(later.length).toBeGreaterThan(0);
    const rest = hits.slice(starts.length);
    expect(new Set(rest.filter((hit) => hit.kind === 'words').map((hit) => hit.id))).toEqual(
      new Set(later),
    );
    // Then the names a letter short of it ("Fire Shield": "fireb" is "fire" and an extra letter).
    const kinds = rest.map((hit) => hit.kind);
    expect(kinds).toEqual([...kinds].sort((a, b) => (a === b ? 0 : a === 'words' ? -1 : 1)));
    expect(rest.some((hit) => hit.kind === 'typo')).toBe(true);
  });

  it('finds Fireball by a slip, in any case', () => {
    for (const typed of ['FIREBALL', 'fierball', 'firball', 'fireboll', 'Fire ball', 'fire-ball']) {
      expect(
        search(index, typed).map((hit) => hit.id),
        typed,
      ).toContain(FIREBALL[ruleset]);
    }
    expect(search(index, 'fierball')[0]).toMatchObject({ id: FIREBALL[ruleset], kind: 'typo' });
  });

  it('finds an item by its name, by its words in another order, and by a hyphen', () => {
    // SRD 5.1 writes it "Crossbow, hand"; SRD 5.2.1 "Hand Crossbow".
    const name = ruleset === '2014' ? 'Crossbow, hand' : 'Hand Crossbow';
    const crossbow = entities.find((entity) => entity.name.en === name);
    const hits = (typed: string) => search(index, typed).map((hit) => hit.id);
    expect(crossbow).toBeDefined();
    expect(hits('hand crossbow')[0]).toBe(crossbow?.id);
    expect(hits('crossbow hand')[0]).toBe(crossbow?.id);
    expect(hits('hand-crossbow')[0]).toBe(crossbow?.id);
    // Typed with no space, from the start of the name as it is written.
    expect(hits(ruleset === '2014' ? 'crossbowh' : 'handcross')[0]).toBe(crossbow?.id);
  });

  it('gives each entity once, and nothing for a name no entry has', () => {
    const ids = search(index, 'sword').map((hit) => hit.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(search(index, 'qzxjv')).toEqual([]);
  });
});
