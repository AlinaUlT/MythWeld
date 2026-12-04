import 'fake-indexeddb/auto';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { type InstalledPack, installBuiltInPacks } from '../src/content/packs';
import { readPacksInUse, savePackInUse, sourceRows } from '../src/content/sources';
import { GrimoireDb } from '../src/db/db';
import '../src/i18n';
import { SourcesPage } from '../src/pages/SourcesPage';

// CONT-57: the Sources page. The licenses are the ones the two SRD packs carry (SRD 5.1 and
// SRD 5.2.1, CC-BY-4.0); the in-use choices are the ones the test stores.

const packs = installBuiltInPacks().packs;
const fresh = () => new GrimoireDb(`sources-${Math.random()}`);

describe('CONT-57 the rows of the Sources page', () => {
  it('are the two built-in SRDs, both in use on a fresh device', () => {
    const rows = sourceRows(packs, {});
    expect(rows.map((row) => [row.id, row.ruleset, row.origin, row.inUse])).toEqual([
      ['srd-2014', '2014', 'builtIn', true],
      ['srd-2024', '2024', 'builtIn', true],
    ]);
    for (const row of rows) {
      expect(row.spdx).toBe('CC-BY-4.0');
      expect(row.licenseUrl).toBe('https://creativecommons.org/licenses/by/4.0/legalcode');
    }
  });

  it('follow the stored choice, and leave a pack with none in use', () => {
    const rows = sourceRows(packs, { 'srd-2014': false });
    expect(rows.map((row) => row.inUse)).toEqual([false, true]);
  });

  it('name a pack by its id when it has no title, and leave out a license with no link', () => {
    const bare = {
      origin: 'builtIn',
      pack: {
        id: 'bare',
        ruleset: '2024',
        version: '1.0.0',
        title: {},
        license: { name: 'Own work', redistributable: false },
      },
    } as unknown as InstalledPack;
    const [row] = sourceRows([bare], {});
    expect(row).toMatchObject({ title: 'bare', licenseName: 'Own work', inUse: true });
    expect(row).not.toHaveProperty('spdx');
    expect(row).not.toHaveProperty('licenseUrl');
  });
});

describe('CONT-57 the in-use choice is stored in the pack row', () => {
  it('reads nothing from an empty table', async () => {
    const db = fresh();
    expect(await readPacksInUse(db.packs)).toEqual({});
    db.close();
  });

  it('stores a switch, changes it, and keeps the other fields of the row', async () => {
    const db = fresh();
    await db.packs.put({ id: 'srd-2014', extra: 'kept' } as never);
    await savePackInUse('srd-2014', false, db.packs);
    await savePackInUse('srd-2024', false, db.packs);
    expect(await readPacksInUse(db.packs)).toEqual({ 'srd-2014': false, 'srd-2024': false });
    await savePackInUse('srd-2024', true, db.packs);
    expect(await readPacksInUse(db.packs)).toEqual({ 'srd-2014': false, 'srd-2024': true });
    expect(await db.packs.get('srd-2014')).toEqual({
      id: 'srd-2014',
      extra: 'kept',
      inUse: false,
    });
    db.close();
  });

  it('ignores a row whose inUse is not a boolean', async () => {
    const db = fresh();
    await db.packs.put({ id: 'a', inUse: 'yes' } as never);
    expect(await readPacksInUse(db.packs)).toEqual({});
    db.close();
  });
});

describe('CONT-57 the page', () => {
  it('shows each book with its edition, license, link and a switch that is on', () => {
    // The built-in packs are opened at start; do the same here.
    return import('../src/content/packs').then(({ startPacks }) => {
      startPacks();
      const markup = renderToStaticMarkup(
        <MemoryRouter>
          <SourcesPage />
        </MemoryRouter>,
      );
      expect(markup).toContain('data-pack="srd-2014"');
      expect(markup).toContain('data-pack="srd-2024"');
      expect(markup.match(/role="switch"/g)).toHaveLength(2);
      expect(markup.match(/aria-checked="true"/g)).toHaveLength(2);
      expect(markup.match(/License: CC-BY-4\.0/g)).toHaveLength(2);
      expect(markup.match(/>built-in</g)).toHaveLength(2);
      expect(markup).toContain('href="https://creativecommons.org/licenses/by/4.0/legalcode"');
    });
  });
});
