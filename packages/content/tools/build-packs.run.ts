import { test } from 'vitest';
import { buildNamesOf, writeBuiltNames } from '../src/build/names.ts';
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
  // RU-14: the Russian names, written after the packs (they are checked against the built packs).
  for (const ruleset of RULESETS) {
    const names = buildNamesOf(ruleset);
    const problems = [...names.read, ...names.problems];
    if (problems.length > 0)
      throw new Error(
        `The ${ruleset} names have problems: ${JSON.stringify(problems.slice(0, 3))}`,
      );
    writeBuiltNames(names.built);
    lines.push(`${builtFileName(ruleset)}: names files ${names.built.size}`);
  }
  process.stdout.write(`\n${lines.join('\n')}\n`);
});
