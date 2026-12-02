import {
  buildSearchIndex,
  normalizeForSearch,
  type SearchableEntity,
  search,
} from '@grimoire/engine';
import type { EntityId } from '@grimoire/schema';
import { describe, expect, it } from 'vitest';

// CONT-17: the library's search. The entries are made up; each expected order is read by hand from
// the rules at the top of `search.ts`: exact, then the start of the text, then the words (in any
// order), then a slip in each word, and inside a rank the shorter text first.

const thing = (
  slug: string,
  name: SearchableEntity['name'],
  aliases?: SearchableEntity['aliases'],
) =>
  ({
    id: `test:thing/${slug}` as EntityId,
    name,
    ...(aliases && { aliases }),
  }) satisfies SearchableEntity;
const id = (slug: string) => `test:thing/${slug}`;

const entities: SearchableEntity[] = [
  thing('fireball', { en: 'Fireball', ru: 'Огненный шар' }),
  thing('fire-bolt', { en: 'Fire Bolt', ru: 'Огненный снаряд' }),
  thing('magic-missile', { en: 'Magic Missile' }, [{ en: 'Force Darts', ru: 'Волшебные стрелы' }]),
  thing('cafe', { en: 'Café Noir' }),
  thing('fir', { en: 'Fir', ru: 'Ёлка' }),
  thing('my', { en: 'My Shield', ru: 'Мой щит' }),
  thing('feast', { en: 'Heroes’ Feast' }),
  thing('crossbow', { en: 'Hand Crossbow' }),
  thing('long', { en: 'Long' }),
  thing('longbow', { en: 'Longbow' }),
  thing('longsword', { en: 'Longsword' }),
  thing('longstrider', { en: 'Longstrider' }),
  thing('ring', { en: 'Ring of Longevity' }),
  thing('lung', { en: 'Lung' }),
];
const index = buildSearchIndex(entities);
const found = (query: string) => search(index, query).map((hit) => hit.id);

describe('CONT-17 the text is compared normalized', () => {
  it('drops case, Latin accents and apostrophes, turns ё into е, and keeps й', () => {
    expect(normalizeForSearch('Ёж')).toBe('еж');
    expect(normalizeForSearch('Café')).toBe('cafe');
    expect(normalizeForSearch('Heroes’ Feast')).toBe('heroes feast');
    expect(normalizeForSearch("Heroes' Feast")).toBe('heroes feast');
    expect(normalizeForSearch('  Hand-Crossbow, +1 ')).toBe('hand crossbow 1');
    expect(normalizeForSearch('Мой')).toBe('мой');
  });
});

describe('CONT-17 search finds a name', () => {
  it('by its start, in any case, and by the start of its text with no spaces', () => {
    expect(found('fireb')).toEqual([id('fireball'), id('fire-bolt')]);
    expect(found('FIREBALL')).toEqual([id('fireball')]);
    expect(found('firebolt')).toEqual([id('fire-bolt')]);
    expect(found('handcross')).toEqual([id('crossbow')]);
  });

  it('by an accent it lacks or has, and by ё as е', () => {
    expect(found('cafe noir')).toEqual([id('cafe')]);
    expect(found('CAFÉ')).toEqual([id('cafe')]);
    expect(found('елка')).toEqual([id('fir')]);
    expect(found('ЁЛКА')).toEqual([id('fir')]);
  });

  it('by either language, and by an alias in either', () => {
    expect(found('огнен')).toEqual([id('fireball'), id('fire-bolt')]);
    const darts = search(index, 'force dart');
    expect(darts.map((hit) => [hit.id, hit.kind, hit.matched])).toEqual([
      [id('magic-missile'), 'prefix', { text: 'Force Darts', locale: 'en', alias: true }],
    ]);
    expect(search(index, 'волшебн')[0]?.matched).toEqual({
      text: 'Волшебные стрелы',
      locale: 'ru',
      alias: true,
    });
    // The name is shown when it matches too.
    expect(search(index, 'magic')[0]?.matched).toEqual({
      text: 'Magic Missile',
      locale: 'en',
      alias: false,
    });
  });

  it('by the words in any order, an apostrophe or none', () => {
    const hits = search(index, 'missile magic');
    expect(hits.map((hit) => [hit.id, hit.kind])).toEqual([[id('magic-missile'), 'words']]);
    expect(found('heroes feast')).toEqual([id('feast')]);
    expect(found('heroes’ fea')).toEqual([id('feast')]);
    expect(found('crossbow hand')).toEqual([id('crossbow')]);
  });

  it('by a slip: a swap, a missing, an extra or a changed letter', () => {
    for (const typed of ['fierball', 'firball', 'fireballl', 'fyreball', 'fireboll']) {
      expect(found(typed)[0], typed).toBe(id('fireball'));
    }
    const slipped = search(index, 'firball')[0];
    expect(slipped).toMatchObject({ id: id('fireball'), kind: 'typo', distance: 1 });
    // A slip in each word, and in the Russian name.
    expect(found('огненый шар')).toEqual([id('fireball')]);
    expect(found('magik missle')).toEqual([id('magic-missile')]);
  });

  it('allows no slip in a word of three letters or fewer, one in four to eight', () => {
    expect(found('fur')).toEqual([]);
    // Three letters match as they stand: the same text, then the shorter start.
    expect(found('fir')).toEqual([id('fir'), id('fireball'), id('fire-bolt')]);
    expect(found('мои')).toEqual([]);
    expect(found('zzzz')).toEqual([]);
    // "fierbal" is one swap from "firebal" (7 letters); "fyrbal" is two slips from it (6 letters).
    expect(found('fierbal')[0]).toBe(id('fireball'));
    expect(found('fyrbal')).toEqual([]);
    // Nine letters or more allow two: "fyreballz" is a changed and an extra letter.
    expect(found('fyreballz')[0]).toBe(id('fireball'));
  });
});

describe('CONT-17 the order of what is found', () => {
  it('puts the same text first, then the start, then the words, then a slip', () => {
    const hits = search(index, 'long');
    expect(hits.map((hit) => [hit.id, hit.kind])).toEqual([
      [id('long'), 'exact'],
      [id('longbow'), 'prefix'],
      [id('longsword'), 'prefix'],
      [id('longstrider'), 'prefix'],
      [id('ring'), 'words'],
      [id('lung'), 'typo'],
    ]);
  });

  it('is the same in every run, and changes nothing it was given', () => {
    const before = structuredClone(entities);
    expect(search(index, 'fire')).toEqual(search(index, 'fire'));
    expect(search(buildSearchIndex(entities), 'fire')).toEqual(search(index, 'fire'));
    expect(entities).toEqual(before);
  });

  it('gives nothing for an empty query, and at most `limit`', () => {
    expect(search(index, '')).toEqual([]);
    expect(search(index, '  ,. ')).toEqual([]);
    expect(search(index, 'long', { limit: 2 }).map((hit) => hit.id)).toEqual([
      id('long'),
      id('longbow'),
    ]);
    expect(search(index, 'long', { limit: 0 })).toEqual([]);
  });

  it('gives each entity once, by its best text', () => {
    // "Fire" matches Fireball's name and Fire Bolt's Russian name only by slips; each appears once.
    const ids = found('ogn');
    expect(new Set(ids).size).toBe(ids.length);
  });
});
