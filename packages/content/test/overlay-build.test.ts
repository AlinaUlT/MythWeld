import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { localeOverlaySchema } from '@grimoire/schema';
import { describe, expect, it } from 'vitest';
import {
  builtPathOf,
  readBuiltOverlay,
  runOverlays,
  strayBuiltFiles,
  writeOverlays,
} from '../src/overlay/files.ts';
import {
  buildOverlay,
  coverageLine,
  type OverlayEntity,
  overlayCoverage,
} from '../src/overlay/overlay.ts';

// RU-24: an overlay source file is checked and built into a Russian overlay. The fixtures are made
// up; the real files under `overlays/ru` are walked by the last block.
const entities: OverlayEntity[] = [
  { id: 'srd-2014:spell/one', type: 'spell', name: { en: 'One' }, text: { en: 'A made-up text.' } },
  { id: 'srd-2014:spell/two', type: 'spell', name: { en: 'Two' }, text: { en: 'Another one.' } },
  { id: 'srd-2014:skill/plain', type: 'skill', name: { en: 'Plain' } },
];
const one = 'srd-2014:spell/one';

describe('RU-24 buildOverlay', () => {
  it('builds a valid LocaleOverlay (locale ru) from the source', () => {
    const { overlay, problems } = buildOverlay('srd-2014', { [one]: { text: 'Текст.' } }, entities);
    expect(problems).toEqual([]);
    expect(overlay).toEqual({
      schemaVersion: 1,
      packId: 'srd-2014',
      locale: 'ru',
      texts: { [one]: { text: 'Текст.' } },
    });
    expect(localeOverlaySchema.safeParse(overlay).success).toBe(true);
  });

  it('refuses an id that is not an entity of the pack', () => {
    const wrongPack = buildOverlay('srd-2014', { 'srd-2024:spell/one': { text: 'Т.' } }, entities);
    const missing = buildOverlay('srd-2014', { 'srd-2014:spell/none': { text: 'Т.' } }, entities);
    expect(wrongPack.problems.map((p) => p.id)).toEqual(['srd-2024:spell/one']);
    expect(missing.problems.map((p) => p.id)).toEqual(['srd-2014:spell/none']);
    expect(missing.overlay).toBeUndefined();
  });

  it('refuses a field the entity does not have, or one an overlay may not text', () => {
    const noText = buildOverlay('srd-2014', { 'srd-2014:skill/plain': { text: 'Т.' } }, entities);
    const summary = buildOverlay('srd-2014', { [one]: { summary: 'С.' } }, entities);
    const name = buildOverlay('srd-2014', { [one]: { name: 'Имя' } }, entities);
    expect(noText.problems[0]?.field).toBe('text');
    expect(summary.problems[0]?.field).toBe('summary');
    expect(name.problems[0]?.message).toMatch(/overlay may text/);
  });

  it('refuses an empty text, a text that is not a string, and an entity with no field', () => {
    for (const text of ['', '   ', 5]) {
      expect(buildOverlay('srd-2014', { [one]: { text } }, entities).problems).toHaveLength(1);
    }
    expect(buildOverlay('srd-2014', { [one]: {} }, entities).problems).toHaveLength(1);
    expect(buildOverlay('srd-2014', [], entities).problems).toHaveLength(1);
  });

  it('adds the problems of a text check, with the id and the field', () => {
    const check = (_id: string, _field: string, text: string) =>
      text.includes('плохо') ? ['bad term'] : [];
    const { problems } = buildOverlay('srd-2014', { [one]: { text: 'плохо' } }, entities, check);
    expect(problems).toEqual([{ id: one, field: 'text', message: 'bad term' }]);
  });
});

describe('RU-24 coverage', () => {
  it('counts entities with an English text, per type, with and without a Russian one', () => {
    const { overlay } = buildOverlay('srd-2014', { [one]: { text: 'Т.' } }, entities);
    const rows = overlayCoverage(entities, overlay ? [overlay] : []);
    expect(rows).toEqual([{ type: 'spell', withText: 1, without: 1 }]);
    expect(coverageLine('srd-2014', rows)).toBe(
      'srd-2014: 1 / 2 entities with a Russian text (spell 1 / 2)',
    );
  });
});

describe('RU-24 the folders', () => {
  const root = mkdtempSync(join(tmpdir(), 'ru24-'));
  const dirs = {
    sources: join(root, 'src'),
    built: join(root, 'built'),
    packs: join(root, 'packs'),
  };
  mkdirSync(join(dirs.sources, 'fake-pack'), { recursive: true });
  mkdirSync(dirs.packs, { recursive: true });
  const fakeOne = 'fake-pack:spell/one';
  writeFileSync(
    join(dirs.packs, 'fake-pack.json'),
    JSON.stringify({ entities: [{ id: fakeOne, type: 'spell', text: { en: 'Made up.' } }] }),
  );
  writeFileSync(
    join(dirs.sources, 'fake-pack', 'level-1.json'),
    JSON.stringify({ [fakeOne]: { text: 'Т.' } }),
  );

  it('writes one built file per source file, and a second run finds them fresh', () => {
    const run = runOverlays(dirs);
    expect(run.files.flatMap((f) => f.problems)).toEqual([]);
    writeOverlays(run, dirs);
    const text = readBuiltOverlay('fake-pack', 'level-1', dirs.built) ?? '';
    expect(JSON.parse(text)).toEqual({
      schemaVersion: 1,
      packId: 'fake-pack',
      locale: 'ru',
      texts: { [fakeOne]: { text: 'Т.' } },
    });
    expect(readFileSync(builtPathOf('fake-pack', 'level-1', dirs.built), 'utf8')).toBe(text);
    expect(strayBuiltFiles(run, dirs)).toEqual([]);
  });

  it('finds a built file that no source makes', () => {
    mkdirSync(join(dirs.built, 'fake-pack'), { recursive: true });
    writeFileSync(join(dirs.built, 'fake-pack', 'old.json'), '{}');
    expect(strayBuiltFiles(runOverlays(dirs), dirs)).toEqual(['fake-pack/old']);
  });

  it('reports a folder of a pack that is not built, and a file that is not JSON', () => {
    mkdirSync(join(dirs.sources, 'no-pack'), { recursive: true });
    writeFileSync(join(dirs.sources, 'fake-pack', 'broken.json'), '{');
    const run = runOverlays(dirs);
    expect(run.problems).toEqual(['overlays/ru/no-pack: there is no built pack "no-pack".']);
    expect(run.files.find((f) => f.group === 'broken')?.problems[0]?.message).toMatch(/^Not JSON/);
  });
});

describe('RU-24 the committed overlay files', () => {
  const run = runOverlays();

  it('every source file passes its check', () => {
    const problems = [
      ...run.problems,
      ...run.files.flatMap((f) =>
        f.problems.map((p) => `${f.pack}/${f.group} ${p.id ?? ''}: ${p.message}`),
      ),
    ];
    expect(problems).toEqual([]);
  });

  it('every built file is what its source builds now, and none is left over', () => {
    for (const { pack, group, overlay } of run.files) {
      expect(overlay).toBeDefined();
      const text = readBuiltOverlay(pack, group);
      expect(
        text !== undefined,
        `built/ru/${pack}/${group}.json is missing: run pnpm build-overlays`,
      ).toBe(true);
      // The same text writeOverlays writes.
      expect(JSON.parse(text ?? 'null')).toEqual(overlay);
    }
    expect(strayBuiltFiles(run)).toEqual([]);
  });

  it('reports the coverage per pack and type', () => {
    const lines = Object.entries(run.coverage).map(([pack, rows]) => coverageLine(pack, rows));
    process.stdout.write(`${lines.join('\n')}\n`);
    expect(Object.keys(run.coverage)).toEqual(['srd-2014', 'srd-2024']);
  });
});
