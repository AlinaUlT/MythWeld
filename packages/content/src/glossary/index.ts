import { type Glossary, type GlossaryEntry, glossarySchema } from './schema.ts';

// RU-01: reads the Russian glossary and checks what a schema cannot: unique ids, one Russian spelling
// per English term and ruleset, no repeated form, no invisible character, Cyrillic Russian text.
// A text a term is used in is checked against it by RU-02, not here.

export * from './check.ts';
export * from './schema.ts';

export interface GlossaryProblem {
  readonly id?: string;
  readonly message: string;
}

export interface GlossaryRead {
  readonly glossary: Glossary | undefined;
  readonly problems: GlossaryProblem[];
}

/** Zero-width marks, the byte-order mark and the non-breaking spaces: never allowed in the file. */
const INVISIBLE = new RegExp(
  `[${[0xa0, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x2060, 0x202f, 0xfeff].map((code) => String.fromCodePoint(code)).join('')}]`,
  'u',
);
const CYRILLIC = /\p{Script=Cyrillic}/u;
const RULESET_OVERLAP: Record<string, readonly string[]> = {
  both: ['both', '2014', '2024'],
  '2014': ['both', '2014'],
  '2024': ['both', '2024'],
};

/** Reads the parsed JSON of the glossary file. A shape that does not fit gives problems and no glossary. */
export function readGlossary(value: unknown): GlossaryRead {
  const parsed = glossarySchema.safeParse(value);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((issue) => ({
      message: `${issue.path.join('.') || 'file'}: ${issue.message}`,
    }));
    return { glossary: undefined, problems };
  }
  const glossary = parsed.data;
  const problems: GlossaryProblem[] = [];
  const seen = new Set<string>();
  const byEn = new Map<string, GlossaryEntry[]>();
  for (const entry of glossary.entries) {
    if (seen.has(entry.id)) problems.push({ id: entry.id, message: 'the id is used twice' });
    seen.add(entry.id);
    for (const [field, spelling] of [
      ['en', entry.en],
      ['ru', entry.ru],
      ...entry.forms.map((form) => ['forms', form] as const),
    ] as const) {
      if (INVISIBLE.test(spelling)) {
        problems.push({ id: entry.id, message: `${field} holds an invisible character` });
      }
      if (spelling !== spelling.trim() || /\s{2,}/.test(spelling)) {
        problems.push({ id: entry.id, message: `${field} has extra spaces` });
      }
    }
    if (!CYRILLIC.test(entry.ru))
      problems.push({ id: entry.id, message: 'ru has no Cyrillic letter' });
    entry.forms.forEach((form, index) => {
      if (!CYRILLIC.test(form))
        problems.push({ id: entry.id, message: `form "${form}" has no Cyrillic letter` });
      if (form === entry.ru)
        problems.push({ id: entry.id, message: `form "${form}" repeats the base form` });
      if (entry.forms.indexOf(form) !== index) {
        problems.push({ id: entry.id, message: `form "${form}" is listed twice` });
      }
    });
    const key = entry.en.toLowerCase();
    byEn.set(key, [...(byEn.get(key) ?? []), entry]);
  }
  for (const entries of byEn.values()) {
    for (const [i, a] of entries.entries()) {
      for (const b of entries.slice(i + 1)) {
        if (!(RULESET_OVERLAP[a.ruleset] ?? []).includes(b.ruleset)) continue;
        problems.push({
          id: b.id,
          message: `"${b.en}" is written twice for the same ruleset (also ${a.id})`,
        });
      }
    }
  }
  return { glossary, problems };
}
