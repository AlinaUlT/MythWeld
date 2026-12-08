// CONT-57: what the Sources page lists. One row for each pack on the device, with its license and
// whether the person has it in use. "In use" is a field of the pack's row in `packs` (CONT-02): a
// pack with no row, or a row with no `inUse`, is in use, so a fresh device has both SRDs on. The
// switch is stored here; the lists that read it come with CONT-58 and the rows after it.
import { db, type PackRow } from '../db/db';
import { nameIn } from '../sheet/names';
import type { InstalledPack, PackOrigin } from './packs';

/** One line of the Sources page. */
export interface SourceRow {
  id: string;
  title: string;
  ruleset: string;
  version: string;
  origin: PackOrigin;
  licenseName: string;
  /** The license's short id (`CC-BY-4.0`), when the pack gives one. */
  spdx?: string;
  licenseUrl?: string;
  inUse: boolean;
}

/** The packs' lines, in the order the packs are installed. Pure. */
export function sourceRows(
  packs: readonly InstalledPack[],
  inUse: Readonly<Record<string, boolean>>,
): SourceRow[] {
  return packs.map(({ origin, pack }) => {
    const row: SourceRow = {
      id: pack.id,
      title: nameIn(pack.title) || pack.id,
      ruleset: pack.ruleset,
      version: pack.version,
      origin,
      licenseName: pack.license.name,
      inUse: inUse[pack.id] ?? true,
    };
    if (pack.license.spdx !== undefined) row.spdx = pack.license.spdx;
    if (pack.license.url !== undefined) row.licenseUrl = pack.license.url;
    return row;
  });
}

/** The switches the person has set, by pack id; a pack never switched is not in the answer. */
export async function readPacksInUse(table = db.packs): Promise<Record<string, boolean>> {
  const read: Record<string, boolean> = {};
  for (const { id, inUse } of await table.toArray()) {
    if (typeof inUse === 'boolean') read[id] = inUse;
  }
  return read;
}

/** Stores one pack's switch, keeping whatever else its row holds. */
export async function savePackInUse(id: string, inUse: boolean, table = db.packs): Promise<void> {
  const row: PackRow = { ...(await table.get(id)), id, inUse };
  await table.put(row);
}

/** The packs the person has in use, in their order. Pure: a pack never switched is in use. */
export function packsInUse(
  packs: readonly InstalledPack[],
  inUse: Readonly<Record<string, boolean>>,
): InstalledPack[] {
  return packs.filter(({ pack }) => inUse[pack.id] ?? true);
}
