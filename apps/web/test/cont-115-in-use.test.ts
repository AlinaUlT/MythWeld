import { describe, expect, it } from 'vitest';
import { type InstalledPack, installBuiltInPacks } from '../src/content/packs';
import { packsInUse } from '../src/content/sources';
import { listedFor } from '../src/library/list';
import { topicDef } from '../src/library/topic';
import { ruleHits, topicCards } from '../src/quickRules/topics';

// CONT-115: the lists leave out the books switched off on Sources. The pack ids are the two built-in
// SRDs; the Quick rules packs are small invented ones (the built-in packs carry no rules yet).

const built = installBuiltInPacks().packs;
const make = (id: string, name: string): InstalledPack =>
  ({
    origin: 'builtIn',
    pack: {
      id,
      ruleset: id === 'p-old' ? '2014' : '2024',
      title: { en: id },
      entities: [
        { id: `${id}:ruleTopic/alpha`, type: 'ruleTopic', key: 'alpha', name: { en: 'Alpha' } },
        { id: `${id}:rule/${name}`, type: 'rule', topic: 'alpha', name: { en: name } },
      ],
    },
  }) as unknown as InstalledPack;

describe('CONT-115 the packs in use', () => {
  it('are both SRDs on a fresh device, and a pack never switched is in use', () => {
    expect(packsInUse(built, {}).map(({ pack }) => pack.id)).toEqual(['srd-2014', 'srd-2024']);
  });

  it('leave out a pack switched off, and take it back when it is switched on', () => {
    expect(packsInUse(built, { 'srd-2014': false }).map(({ pack }) => pack.id)).toEqual([
      'srd-2024',
    ]);
    expect(packsInUse(built, { 'srd-2014': false, 'srd-2024': false })).toEqual([]);
    expect(packsInUse(built, { 'srd-2014': true }).length).toBe(2);
  });
});

describe('CONT-115 what the lists hold', () => {
  it('the library topic lists only the entries of the books in use', () => {
    const def = topicDef('classes');
    const ids = (packs: readonly InstalledPack[]) =>
      listedFor(def, packs).map(({ entity }) => entity.id);
    const both = ids(built);
    const only2024 = ids(packsInUse(built, { 'srd-2014': false }));
    expect(only2024.length).toBeGreaterThan(0);
    expect(only2024.length).toBeLessThan(both.length);
    expect(only2024.every((id) => id.startsWith('srd-2024:'))).toBe(true);
    expect(ids(packsInUse(built, { 'srd-2014': false, 'srd-2024': false }))).toEqual([]);
  });

  it('Quick rules topics and search hold only the books in use', () => {
    const old = make('p-old', 'Sneaking');
    const recent = make('p-new', 'Sneaking');
    const off = packsInUse([old, recent], { 'p-old': false });
    expect(off).toEqual([recent]);
    expect(topicCards(off).map((card) => card.key)).toEqual(['alpha']);
    expect(ruleHits(off, 'sneak').map((hit) => hit.entity.id)).toEqual(['p-new:rule/Sneaking']);
    expect(ruleHits(packsInUse([old], { 'p-old': false }), 'sneak')).toEqual([]);
    expect(topicCards(packsInUse([old], { 'p-old': false }))).toEqual([]);
  });
});
