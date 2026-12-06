// CONT-192: the loader hands back the same two files the static import holds, in the same order,
// and leaves out one that fails to load.
import { describe, expect, it } from 'vitest';
import { BUILT_IN_PACKS } from '../src/index.ts';
import { loadBuiltInPacks } from '../src/load.ts';

describe('CONT-192 loadBuiltInPacks', () => {
  it('returns the two built pack files in the order of BUILT_IN_PACKS, with no error', async () => {
    const errors: unknown[] = [];
    const files = await loadBuiltInPacks((error) => errors.push(error));
    expect(errors).toEqual([]);
    expect(files).toHaveLength(2);
    expect(files.map((file) => (file as { id: string }).id)).toEqual(['srd-2014', 'srd-2024']);
    expect(files).toEqual(BUILT_IN_PACKS);
  });
});
