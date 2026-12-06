import { FIXTURE_PACKS } from '@grimoire/content';
import 'fake-indexeddb/auto';
import { search } from '@grimoire/engine';
import { afterEach, describe, expect, it } from 'vitest';
import { indexRowsOf, loadSearchIndex, syncEntityIndex } from '../src/content/entityIndex';
import { type InstalledPack, installBuiltInPacks } from '../src/content/packs';
import { GrimoireDb } from '../src/db/db';

// CONT-41. Counts are SHEET-08 §7's: 86 entries in srd-2014, 78 in srd-2024. The first entry of
// srd-2014 is the ability Strength, id `srd-2014:ability/str` (read from the pack file).
const { packs } = installBuiltInPacks(FIXTURE_PACKS);
const [p2014, p2024] = packs as [InstalledPack, InstalledPack];
const opened: GrimoireDb[] = [];
let n = 0;
function fresh(): GrimoireDb {
  const database = new GrimoireDb(`entity-index-${n++}`);
  opened.push(database);
  return database;
}
afterEach(async () => {
  for (const database of opened.splice(0)) await database.delete();
});

describe('CONT-41 the entity index rows', () => {
  it('has one row per entity, with its pack, version, type, ruleset, key and name', () => {
    const rows = indexRowsOf(p2014.pack);
    expect(rows).toHaveLength(86);
    expect(rows[0]).toEqual({
      id: 'srd-2014:ability/str',
      packId: 'srd-2014',
      packVersion: '0.1.0',
      type: 'ability',
      ruleset: '2014',
      key: 'str',
      name: { en: 'Strength' },
    });
  });

  it('carries aliases in both languages when an entity has them', () => {
    const pack = {
      ...p2014.pack,
      entities: [{ ...p2014.pack.entities[0], aliases: [{ en: 'Might', ru: 'Мощь' }] }],
    } as InstalledPack['pack'];
    expect(indexRowsOf(pack)[0]?.aliases).toEqual([{ en: 'Might', ru: 'Мощь' }]);
  });
});

describe('CONT-41 the sync at start', () => {
  it('fills an empty table from both packs: 86 + 78 rows', async () => {
    const database = fresh();
    const result = await syncEntityIndex(packs, database);
    expect(result).toEqual({ rebuilt: ['srd-2014', 'srd-2024'], kept: [], dropped: [] });
    expect(await database.entityIndex.where('packId').equals('srd-2014').count()).toBe(86);
    expect(await database.entityIndex.where('packId').equals('srd-2024').count()).toBe(78);
    expect(await database.entityIndex.where('type').equals('ability').count()).toBeGreaterThan(0);
  });

  it('leaves unchanged packs alone on the next start', async () => {
    const database = fresh();
    await syncEntityIndex(packs, database);
    await database.entityIndex.update('srd-2014:ability/str', { name: { en: 'Marker' } });
    const result = await syncEntityIndex(packs, database);
    expect(result).toEqual({ rebuilt: [], kept: ['srd-2014', 'srd-2024'], dropped: [] });
    expect((await database.entityIndex.get('srd-2014:ability/str'))?.name).toEqual({
      en: 'Marker',
    });
  });

  it('rewrites only the pack whose version changed', async () => {
    const database = fresh();
    await syncEntityIndex(packs, database);
    await database.entityIndex.update('srd-2014:ability/str', { name: { en: 'Marker' } });
    const newer = { ...p2024, pack: { ...p2024.pack, version: '0.2.0' } } as InstalledPack;
    const result = await syncEntityIndex([p2014, newer], database);
    expect(result).toEqual({ rebuilt: ['srd-2024'], kept: ['srd-2014'], dropped: [] });
    expect((await database.entityIndex.get('srd-2014:ability/str'))?.name).toEqual({
      en: 'Marker',
    });
    const row = await database.entityIndex.where('packId').equals('srd-2024').first();
    expect(row?.packVersion).toBe('0.2.0');
  });

  it('rewrites a pack whose rows are fewer than its entities, and drops a pack no longer in use', async () => {
    const database = fresh();
    await syncEntityIndex(packs, database);
    await database.entityIndex.delete('srd-2014:ability/str');
    const result = await syncEntityIndex([p2014], database);
    expect(result).toEqual({ rebuilt: ['srd-2014'], kept: [], dropped: ['srd-2024'] });
    expect(await database.entityIndex.count()).toBe(86);
  });
});

describe('CONT-41 the search index of the stored rows', () => {
  it('finds an entry by its name, from the rows alone', async () => {
    const database = fresh();
    await syncEntityIndex(packs, database);
    const hits = search(await loadSearchIndex(database), 'strength');
    expect(hits.map((hit) => hit.id)).toContain('srd-2014:ability/str');
  });
});
