// CONT-115: the lists read the Sources switches. The switches are watched, so a book switched off
// on the Sources page, or on the library's own sheet, leaves the lists at once. Until the first
// read lands every pack is in use, which is what a fresh device holds. A pack a link names still
// opens in its window: only the lists, the search and Quick rules leave a switched-off book out.
import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { type InstalledPack, installedPacks } from './packs';
import { packsInUse, readPacksInUse } from './sources';

/** The installed packs that are in use, and follows the switches. */
export function usePacksInUse(): InstalledPack[] {
  const [inUse, setInUse] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const watched = liveQuery(() => readPacksInUse()).subscribe({
      next: setInUse,
      error: (error: unknown) => console.error(error),
    });
    return () => watched.unsubscribe();
  }, []);
  return packsInUse(installedPacks().packs, inUse);
}
