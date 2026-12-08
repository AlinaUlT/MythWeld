import { z } from 'zod';

// RU-01: the Russian glossary. One file, `packages/content/glossary.ru.json`: the Russian spelling of
// each term the SRD texts use, so every Russian text names a term the same way (RU-02 checks it).
// Pure: no Node, no DOM. The reader of the file is `index.ts`.

export const GLOSSARY_SCHEMA_VERSION = 1;

/** The rulesets a term is for: one of the two, or both. */
export const GLOSSARY_RULESETS = ['2014', '2024', 'both'] as const;
export type GlossaryRuleset = (typeof GLOSSARY_RULESETS)[number];

/** `confirmed`: the spelling is settled. `open`: SPEC Appendix B asked to check it, and the note says what was found. */
export const GLOSSARY_CHECKS = ['confirmed', 'open'] as const;
export type GlossaryCheck = (typeof GLOSSARY_CHECKS)[number];

const text = z.string().min(1);

export const glossaryEntrySchema = z.strictObject({
  /** A stable slug. Never changes when a spelling does. */
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  /** The English term, as the SRD writes it. */
  en: text,
  /** The Russian term, in its base form. */
  ru: text,
  /** The other forms a Russian text may use for it (cases, plural). The base form is not repeated. */
  forms: z.array(text),
  ruleset: z.enum(GLOSSARY_RULESETS),
  note: z.string(),
  check: z.enum(GLOSSARY_CHECKS),
});
export type GlossaryEntry = z.infer<typeof glossaryEntrySchema>;

export const glossarySchema = z.strictObject({
  schemaVersion: z.literal(GLOSSARY_SCHEMA_VERSION),
  language: z.literal('ru'),
  entries: z.array(glossaryEntrySchema),
});
export type Glossary = z.infer<typeof glossarySchema>;
