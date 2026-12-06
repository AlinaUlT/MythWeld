// CONT-192: the two built packs as separate files that load on request. The app's first screen
// does not wait for 4 MB of JSON: `index.ts` (the tests) holds them as static imports, this file
// holds them as dynamic ones, so a bundler writes each pack into its own file and fetches both in
// parallel with the rest of the start. The app imports this file only, never `index.ts`.

/** The built pack files, in the order the app lists them. A file that did not load is left out. */
export async function loadBuiltInPacks(
  onError: (error: unknown) => void = () => {},
): Promise<readonly unknown[]> {
  const settled = await Promise.allSettled([
    import('../built/srd-2014.json'),
    import('../built/srd-2024.json'),
  ]);
  const files: unknown[] = [];
  for (const each of settled) {
    if (each.status === 'fulfilled') files.push(each.value.default);
    else onError(each.reason);
  }
  return files;
}
