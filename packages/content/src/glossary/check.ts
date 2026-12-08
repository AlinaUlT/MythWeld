import type { Glossary, GlossaryEntry, GlossaryRuleset } from './schema.ts';

// RU-02: the glossary check. Pure: no Node, no DOM. It takes an English text, its Russian text and
// the glossary, and reports each English term that is in the English text but whose Russian term or
// form is not in the Russian one. `glossaryConflicts` reports a Russian spelling used for two English
// terms. It never rewrites a text.
//
// What counts as a term in the English text:
// - a term of several words matches with any letter case ("hit points" finds "Hit Points");
// - a term of one word matches as the glossary writes it ("Nature" is the skill, "nature" is a
//   plain word), so a lower-case use of a one-word term is not looked for;
// - an English plural (-s, -es) matches; a longer term hides a shorter one inside it
//   ("Passive Perception" is not also "Perception").
// What counts as the Russian term: the base form or any listed form, in any letter case, as a whole
// word (a Cyrillic letter on either side of it means it is part of another word).

export interface TermProblem {
  /** The id of the glossary entry. */
  readonly entryId: string;
  readonly en: string;
  readonly ru: string;
  readonly message: string;
}

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The entries that apply to a text of this ruleset. `both` (unknown) takes the entries for both only. */
export function entriesForRuleset(
  glossary: Glossary,
  ruleset: GlossaryRuleset,
): readonly GlossaryEntry[] {
  return glossary.entries.filter((e) => e.ruleset === 'both' || e.ruleset === ruleset);
}

const englishPattern = (en: string): RegExp => {
  const multiWord = /\s/.test(en);
  return new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeRegExp(en)}(?:s|es)?(?![\\p{L}\\p{N}])`,
    multiWord ? 'giu' : 'gu',
  );
};

/** The entries whose English term is in the text, longest term first; a term inside a longer one is skipped. */
export function termsInEnglish(
  english: string,
  entries: readonly GlossaryEntry[],
): GlossaryEntry[] {
  const found: GlossaryEntry[] = [];
  let rest = english;
  for (const entry of [...entries].sort((a, b) => b.en.length - a.en.length)) {
    const pattern = englishPattern(entry.en);
    if (!pattern.test(rest)) continue;
    found.push(entry);
    pattern.lastIndex = 0;
    rest = rest.replace(pattern, (match) => ' '.repeat(match.length));
  }
  return found;
}

/** True when the Russian text holds one of the spellings as a whole word. */
export function hasRussianSpelling(russian: string, spellings: readonly string[]): boolean {
  return spellings.some((spelling) =>
    new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(spelling)}(?![\\p{L}\\p{N}])`, 'iu').test(
      russian,
    ),
  );
}

/**
 * Each English term of the glossary that is in `english` and whose Russian term or form is not in
 * `russian`. `ruleset` is the ruleset of the text: an entry for the other ruleset is not looked for.
 */
export function checkTerms(
  english: string,
  russian: string,
  glossary: Glossary,
  ruleset: GlossaryRuleset = 'both',
): TermProblem[] {
  return termsInEnglish(english, entriesForRuleset(glossary, ruleset))
    .filter((entry) => !hasRussianSpelling(russian, [entry.ru, ...entry.forms]))
    .map((entry) => ({
      entryId: entry.id,
      en: entry.en,
      ru: entry.ru,
      message: `The English text has "${entry.en}" but the Russian text has no "${entry.ru}" (nor a listed form).`,
    }));
}

export interface TermConflict {
  readonly spelling: string;
  /** The two entries (ids) that both write this Russian spelling. */
  readonly entryIds: readonly [string, string];
  readonly message: string;
}

const overlaps = (a: GlossaryEntry, b: GlossaryEntry): boolean =>
  a.ruleset === 'both' || b.ruleset === 'both' || a.ruleset === b.ruleset;

/**
 * Each Russian spelling (base form or form, any letter case) that two English terms of the same
 * ruleset both use. Two entries of one English term are RU-01's check, so they are not reported.
 */
export function glossaryConflicts(glossary: Glossary): TermConflict[] {
  const bySpelling = new Map<string, GlossaryEntry[]>();
  for (const entry of glossary.entries) {
    for (const spelling of new Set([entry.ru, ...entry.forms].map((s) => s.toLowerCase()))) {
      bySpelling.set(spelling, [...(bySpelling.get(spelling) ?? []), entry]);
    }
  }
  const conflicts: TermConflict[] = [];
  for (const [spelling, entries] of bySpelling) {
    for (const [i, a] of entries.entries()) {
      for (const b of entries.slice(i + 1)) {
        if (a.en.toLowerCase() === b.en.toLowerCase() || !overlaps(a, b)) continue;
        conflicts.push({
          spelling,
          entryIds: [a.id, b.id],
          message: `"${spelling}" is the Russian for both "${a.en}" and "${b.en}".`,
        });
      }
    }
  }
  return conflicts;
}

/** The ruleset a pack's texts follow: from the built SRD packs' ids, `both` for any other pack. */
export function rulesetOfPack(packId: string): GlossaryRuleset {
  if (packId === 'srd-2014') return '2014';
  if (packId === 'srd-2024') return '2024';
  return 'both';
}
