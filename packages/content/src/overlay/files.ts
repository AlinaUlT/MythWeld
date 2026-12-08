import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { LocaleOverlay } from '@grimoire/schema';
import { glossaryTextCheck, loadGlossaryFile } from '../glossary/file.ts';
import {
  buildOverlay,
  type OverlayEntity,
  type OverlayProblem,
  overlayCoverage,
  overlayFileText,
  type TextCheck,
  type TypeCoverage,
} from './overlay.ts';

// RU-24: reads `overlays/ru/<pack>/<group>.json`, builds each into `built/ru/<pack>/<group>.json`.
// One built file per source file; no manifest (the app finds them with `import.meta.glob`).

const CONTENT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const OVERLAYS_DIR = join(CONTENT_DIR, 'overlays', 'ru');
export const BUILT_OVERLAYS_DIR = join(CONTENT_DIR, 'built', 'ru');
const BUILT_PACKS_DIR = join(CONTENT_DIR, 'built');

export interface OverlayFileResult {
  readonly pack: string;
  readonly group: string;
  readonly problems: OverlayProblem[];
  readonly overlay: LocaleOverlay | undefined;
}

export interface OverlayRun {
  readonly files: OverlayFileResult[];
  /** Problems of the folders themselves: a pack with no built file, a built file with no source. */
  readonly problems: string[];
  /** Per pack, per type. */
  readonly coverage: Record<string, TypeCoverage[]>;
}

export interface OverlayDirs {
  readonly sources?: string;
  readonly built?: string;
  readonly packs?: string;
}

const sorted = (dir: string): string[] => readdirSync(dir).sort();
const jsonGroups = (dir: string): string[] =>
  sorted(dir)
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.slice(0, -'.json'.length));

/** The pack's entities from its built file, or `undefined` when there is none. */
function entitiesOf(pack: string, packsDir: string): OverlayEntity[] | undefined {
  const file = join(packsDir, `${pack}.json`);
  if (!existsSync(file)) return undefined;
  return (JSON.parse(readFileSync(file, 'utf8')) as { entities: OverlayEntity[] }).entities;
}

/** Checks and builds every source file. Writes nothing. */
export function runOverlays(
  dirs: OverlayDirs = {},
  textCheck?: (pack: string) => TextCheck,
): OverlayRun {
  // RU-02: with no check given, every text is checked against the glossary, for its pack's ruleset.
  const glossary = textCheck === undefined ? loadGlossaryFile() : undefined;
  const checkOf = textCheck ?? ((pack: string) => glossaryTextCheck(pack, glossary));
  const sources = dirs.sources ?? OVERLAYS_DIR;
  const packsDir = dirs.packs ?? BUILT_PACKS_DIR;
  const files: OverlayFileResult[] = [];
  const problems: string[] = [];
  const built = new Map<string, LocaleOverlay[]>();
  const packs = existsSync(sources) ? sorted(sources) : [];
  for (const pack of packs) {
    const entities = entitiesOf(pack, packsDir);
    if (entities === undefined) {
      problems.push(`overlays/ru/${pack}: there is no built pack "${pack}".`);
      continue;
    }
    for (const group of jsonGroups(join(sources, pack))) {
      let source: unknown;
      try {
        source = JSON.parse(readFileSync(join(sources, pack, `${group}.json`), 'utf8'));
      } catch (error) {
        files.push({
          pack,
          group,
          overlay: undefined,
          problems: [{ message: `Not JSON: ${String(error)}` }],
        });
        continue;
      }
      const result = buildOverlay(pack, source, entities, checkOf(pack));
      files.push({ pack, group, overlay: result.overlay, problems: result.problems });
      if (result.overlay !== undefined)
        built.set(pack, [...(built.get(pack) ?? []), result.overlay]);
    }
  }
  const coverage: Record<string, TypeCoverage[]> = {};
  for (const pack of ['srd-2014', 'srd-2024', ...packs.filter((p) => !p.startsWith('srd-20'))]) {
    const entities = entitiesOf(pack, packsDir);
    if (entities !== undefined) coverage[pack] = overlayCoverage(entities, built.get(pack) ?? []);
  }
  return { files, problems, coverage };
}

/** The text a built file must hold for one source file. */
export const builtPathOf = (pack: string, group: string, dir = BUILT_OVERLAYS_DIR): string =>
  join(dir, pack, `${group}.json`);

/** Built files on disk that no source file makes: `pack/group`. */
export function strayBuiltFiles(run: OverlayRun, dirs: OverlayDirs = {}): string[] {
  const dir = dirs.built ?? BUILT_OVERLAYS_DIR;
  if (!existsSync(dir)) return [];
  const made = new Set(run.files.map((file) => `${file.pack}/${file.group}`));
  return sorted(dir).flatMap((pack) =>
    jsonGroups(join(dir, pack))
      .map((group) => `${pack}/${group}`)
      .filter((id) => !made.has(id)),
  );
}

/** Writes the built files, and removes the ones no source makes. Only for a run with no problems. */
export function writeOverlays(run: OverlayRun, dirs: OverlayDirs = {}): void {
  const dir = dirs.built ?? BUILT_OVERLAYS_DIR;
  for (const stray of strayBuiltFiles(run, dirs)) rmSync(join(dir, `${stray}.json`));
  for (const { pack, group, overlay } of run.files) {
    if (overlay === undefined) continue;
    const path = builtPathOf(pack, group, dir);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, overlayFileText(overlay));
  }
}

/** The text of a built file on disk, or `undefined`. */
export function readBuiltOverlay(
  pack: string,
  group: string,
  dir = BUILT_OVERLAYS_DIR,
): string | undefined {
  const path = builtPathOf(pack, group, dir);
  return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
}
