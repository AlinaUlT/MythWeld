import { test } from 'vitest';
import { runOverlays, writeOverlays } from '../src/overlay/files.ts';
import { coverageLine } from '../src/overlay/overlay.ts';

// RU-24: the body of `pnpm build-overlays`. It checks every overlay source file, writes the built
// files, and prints the coverage per pack. A problem stops it before anything is written.
test('build-overlays: write the built Russian overlay files', () => {
  const run = runOverlays();
  const problems = [
    ...run.problems,
    ...run.files.flatMap((f) =>
      f.problems.map((p) => `${f.pack}/${f.group}: ${p.id ?? ''} ${p.field ?? ''} ${p.message}`),
    ),
  ];
  if (problems.length > 0) throw new Error(`The overlays have problems:\n${problems.join('\n')}`);
  writeOverlays(run);
  const lines = Object.entries(run.coverage).map(([pack, rows]) => coverageLine(pack, rows));
  process.stdout.write(`\n${run.files.length} overlay files built\n${lines.join('\n')}\n`);
});
