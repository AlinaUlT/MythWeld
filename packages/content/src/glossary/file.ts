import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkTerms, rulesetOfPack } from './check.ts';
import { type Glossary, readGlossary } from './index.ts';

// RU-02: reads `glossary.ru.json` from disk (Node only) and makes the overlay build's text check.

export const GLOSSARY_FILE = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'glossary.ru.json',
);

/** The glossary of the file. Throws on a file that does not read: RU-01's test owns that report. */
export function loadGlossaryFile(path = GLOSSARY_FILE): Glossary {
  const { glossary, problems } = readGlossary(JSON.parse(readFileSync(path, 'utf8')));
  if (glossary === undefined) {
    throw new Error(`The glossary does not read: ${problems.map((p) => p.message).join('; ')}`);
  }
  return glossary;
}

/** The text check of one pack's overlays: the messages of `checkTerms` for the pack's ruleset. */
export function glossaryTextCheck(
  pack: string,
  glossary: Glossary = loadGlossaryFile(),
): (id: string, field: string, text: string, english: string) => string[] {
  const ruleset = rulesetOfPack(pack);
  return (_id, _field, text, english) =>
    checkTerms(english, text, glossary, ruleset).map((p) => p.message);
}
