// CONT-41: the device keeps the search index. Each entity of a pack in use has one `entityIndex`
// row: its id, pack, type, ruleset, key, name and aliases in both languages (ADR 014 item 4). At
// start the rows are brought in line with the packs: a pack whose rows are missing, at another
// version or of another size is dropped and written again, and the rows of a pack no longer in use
// are dropped. A pack that has not changed is not touched. The search itself stays in the engine
// (`buildSearchIndex`, CONT-17); this file only keeps the rows it is built from.
import { buildSearchIndex, type SearchableEntity, type SearchIndex } from '@grimoire/engine';
import type { EntityId } from '@grimoire/schema';
import { db, type EntityIndexRow, type GrimoireDb } from '../db/db';
import type { InstalledPack } from './packs';

/** The rows of one pack, in its entity order. Pure. */
export function indexRowsOf(pack: InstalledPack['pack']): EntityIndexRow[] {
  return pack.entities.map((entity) => {
    const row: EntityIndexRow = {
      id: entity.id,
      packId: pack.id,
      packVersion: pack.version,
      type: entity.type,
      ruleset: entity.ruleset,
      name: entity.name,
    };
    if (entity.key !== undefined) row.key = entity.key;
    if (entity.aliases !== undefined && entity.aliases.length > 0)
      row.aliases = [...entity.aliases];
    return row;
  });
}

/** What a sync did: the packs it wrote again, and those whose rows it left as they were. */
export interface IndexSync {
  rebuilt: string[];
  kept: string[];
  dropped: string[];
}

/** Brings `entityIndex` in line with the packs in use. One transaction: it all happens or none. */
export async function syncEntityIndex(
  packs: readonly InstalledPack[],
  database: GrimoireDb = db,
): Promise<IndexSync> {
  const result: IndexSync = { rebuilt: [], kept: [], dropped: [] };
  await database.transaction('rw', database.entityIndex, async () => {
    const stored = new Map<string, EntityIndexRow[]>();
    for (const row of await database.entityIndex.toArray()) {
      const list = stored.get(row.packId);
      if (list === undefined) stored.set(row.packId, [row]);
      else list.push(row);
    }
    const inUse = new Set(packs.map(({ pack }) => pack.id));
    for (const packId of stored.keys()) {
      if (inUse.has(packId)) continue;
      await database.entityIndex.where('packId').equals(packId).delete();
      result.dropped.push(packId);
    }
    for (const { pack } of packs) {
      const rows = stored.get(pack.id) ?? [];
      const current =
        rows.length === pack.entities.length &&
        rows.every((row) => row.packVersion === pack.version);
      if (current) {
        result.kept.push(pack.id);
        continue;
      }
      await database.entityIndex.where('packId').equals(pack.id).delete();
      await database.entityIndex.bulkPut(indexRowsOf(pack));
      result.rebuilt.push(pack.id);
    }
  });
  return result;
}

/** The search index of the stored rows, optionally only the rows of one type. */
export async function loadSearchIndex(
  database: GrimoireDb = db,
  type?: string,
): Promise<SearchIndex> {
  const rows =
    type === undefined
      ? await database.entityIndex.toArray()
      : await database.entityIndex.where('type').equals(type).toArray();
  return buildSearchIndex(
    rows.map(
      (row): SearchableEntity => ({
        id: row.id as EntityId,
        name: row.name,
        ...(row.aliases === undefined ? {} : { aliases: row.aliases }),
      }),
    ),
  );
}
