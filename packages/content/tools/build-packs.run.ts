import { test } from 'vitest';
import { buildPack, builtFileName, packFileText, writeBuiltFile } from '../src/build/packs.ts';
import { RULESETS } from '../src/import/frame.ts';
import { SOURCE_DIR } from '../src/import/source.ts';
import { fetchSource } from '../src/source/fetch-source.ts';

// CONT-233: the body of `pnpm build-packs`. It puts the pinned source in place (it fetches nothing
// when the files are there), writes both built pack files, and prints each file's entity count by
// type. `test/built-packs.test.ts` stays the check that the committed files are fresh.
test('build-packs: write both built pack files', () => {
  fetchSource({ dir: SOURCE_DIR });
  const lines: string[] = [];
  for (const ruleset of RULESETS) {
    const pack = buildPack(ruleset);
    writeBuiltFile(ruleset, packFileText(pack));
    const entities = pack.entities as { type: string }[];
    const byType = new Map<string, number>();
    for (const { type } of entities) byType.set(type, (byType.get(type) ?? 0) + 1);
    const parts = [...byType].map(([type, n]) => `${n} ${type}`).join(', ');
    lines.push(`${builtFileName(ruleset)}: ${entities.length} entities (${parts})`);
  }
  process.stdout.write(`\n${lines.join('\n')}\n`);
});
