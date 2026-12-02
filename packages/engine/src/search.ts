import type { EntityId, L10n, Locale } from '@grimoire/schema';

// CONT-17: the library's search (SPEC §9, ADR 014 item 4). It finds an entry by any of its names
// and aliases, in either language, as a person types: any case, any accent (`é` is `e`), `ё` is
// `е`, the start of a word, the words in any order, and a slip of a letter. Pure: no DOM, no
// network, nothing kept between calls but the index, which is data.
//
// Rules (a technical choice of CONT-17, ADR 002):
//  - A text is normalized, then compared: lower case; Latin accents dropped; `ё` as `е`; `й` is
//    kept (it is a letter of its own); an apostrophe is dropped and any other mark is a space.
//  - A text matches a query by the first of these that holds, and ranks in this order:
//    `exact` (the same text), `prefix` (it starts with the query, or does so with its spaces
//    left out: "firebolt" finds "Fire Bolt"), `words` (each word of the query starts a word of the
//    text, in any order), `typo` (the same, with a slip allowed in each word of the query: one
//    for a word of 4 to 8 letters, two for 9 or more, none for shorter words).
//  - A slip is an inserted, left out or changed letter, or two letters swapped. It is measured on
//    the typed word against the same number of letters, one fewer or one more, from the start of
//    the word of the text, so a prefix with a slip still finds it ("fierb" finds "Fireball").
//  - An entry's best text decides its rank; ties go to the fewer slips, the shorter text, then the
//    text and the id, so the order never changes between runs.

/** What the search reads of an entity: the fields every entity has. */
export interface SearchableEntity {
  readonly id: EntityId;
  readonly name: L10n;
  readonly aliases?: readonly L10n[];
}

/** How a text matched, best first. */
export type MatchKind = 'exact' | 'prefix' | 'words' | 'typo';

const KIND_ORDER: Readonly<Record<MatchKind, number>> = { exact: 0, prefix: 1, words: 2, typo: 3 };

/** One name or alias an entity can be found by. */
interface Form {
  readonly id: EntityId;
  /** The text as it is written, to show. */
  readonly shown: string;
  readonly locale: Locale;
  readonly alias: boolean;
  /** The normalized text, its words, and the words joined with nothing between. */
  readonly text: string;
  readonly words: readonly string[];
  readonly squashed: string;
}

/** The names and aliases of the entities searched, normalized once. */
export interface SearchIndex {
  readonly forms: readonly Form[];
}

/** The text an entry was found by. */
export interface SearchHit {
  readonly id: EntityId;
  readonly kind: MatchKind;
  /** Slips allowed to match; 0 unless `kind` is `typo`. */
  readonly distance: number;
  readonly matched: { readonly text: string; readonly locale: Locale; readonly alias: boolean };
}

export interface SearchOptions {
  /** At most this many hits; all by default. */
  readonly limit?: number;
}

/**
 * The text as a search compares it: lower case, Latin accents dropped, `ё` as `е`, an apostrophe
 * dropped, every other mark and run of spaces one space, no space at either end.
 */
export function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .replace(/ё/g, 'е')
    .normalize('NFC')
    .replace(/['’‘`ʼ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** How many slips a typed word of `length` letters is given. */
function slipsAllowed(length: number): number {
  if (length >= 9) return 2;
  return length >= 4 ? 1 : 0;
}

/**
 * The fewest slips (an insert, a deletion, a change, two letters swapped) that make `a` into `b`,
 * or `limit + 1` when it is more than `limit`: the rows are given up as soon as every cell is over.
 */
function slips(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let before = new Array<number>(b.length + 1).fill(0);
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = new Array<number>(b.length + 1).fill(0);
    row[0] = i;
    let least = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      let best = Math.min(
        (last[j] as number) + 1,
        (row[j - 1] as number) + 1,
        (last[j - 1] as number) + cost,
      );
      if (
        i > 1 &&
        j > 1 &&
        a.charCodeAt(i - 1) === b.charCodeAt(j - 2) &&
        a.charCodeAt(i - 2) === b.charCodeAt(j - 1)
      ) {
        best = Math.min(best, (before[j - 2] as number) + 1);
      }
      row[j] = best;
      if (best < least) least = best;
    }
    if (least > limit) return limit + 1;
    before = last;
    last = row;
  }
  return Math.min(last[b.length] as number, limit + 1);
}

/**
 * The fewest slips between a typed word and the start of a word of the text: its first letters,
 * as many as typed, one fewer or one more; `limit + 1` when more than `limit`.
 */
function slipsToStart(typed: string, word: string, limit: number): number {
  let best = limit + 1;
  for (const length of [typed.length, typed.length - 1, typed.length + 1]) {
    if (length < 1) continue;
    best = Math.min(best, slips(typed, word.slice(0, length), Math.min(limit, best - 1)));
    if (best === 0) break;
  }
  return best;
}

/** How a form matches a query's words, or `undefined`. */
function matchOf(
  form: Form,
  query: { text: string; words: readonly string[]; squashed: string },
): { kind: MatchKind; distance: number } | undefined {
  if (form.text === query.text) return { kind: 'exact', distance: 0 };
  if (form.text.startsWith(query.text) || form.squashed.startsWith(query.squashed)) {
    return { kind: 'prefix', distance: 0 };
  }
  if (query.words.every((word) => form.words.some((each) => each.startsWith(word)))) {
    return { kind: 'words', distance: 0 };
  }
  // A slip in each typed word, the least for each word; or in the whole, spaces left out.
  let total = 0;
  const each = query.words.every((word) => {
    const allowed = slipsAllowed(word.length);
    let least = allowed + 1;
    for (const text of form.words) {
      least = Math.min(least, slipsToStart(word, text, Math.min(allowed, least - 1)));
      if (least === 0) break;
    }
    total += least;
    return least <= allowed;
  });
  const wholeAllowed = slipsAllowed(query.squashed.length);
  const whole = slipsToStart(query.squashed, form.squashed, wholeAllowed);
  const distances = [...(each ? [total] : []), ...(whole <= wholeAllowed ? [whole] : [])];
  if (distances.length === 0) return undefined;
  return { kind: 'typo', distance: Math.min(...distances) };
}

/** The index of these entities' names and aliases, in both languages. */
export function buildSearchIndex(entities: Iterable<SearchableEntity>): SearchIndex {
  const forms: Form[] = [];
  for (const entity of entities) {
    const texts: [L10n, boolean][] = [
      [entity.name, false],
      ...(entity.aliases ?? []).map((alias): [L10n, boolean] => [alias, true]),
    ];
    for (const [text, alias] of texts) {
      for (const [locale, shown] of Object.entries(text) as [Locale, string | undefined][]) {
        if (shown === undefined) continue;
        const normal = normalizeForSearch(shown);
        if (normal === '') continue;
        const words = normal.split(' ');
        forms.push({
          id: entity.id,
          shown,
          locale,
          alias,
          text: normal,
          words,
          squashed: words.join(''),
        });
      }
    }
  }
  return { forms };
}

/** The entities whose name or alias matches the query, best first. Nothing for an empty query. */
export function search(
  index: SearchIndex,
  query: string,
  options: SearchOptions = {},
): SearchHit[] {
  const text = normalizeForSearch(query);
  if (text === '') return [];
  const words = text.split(' ');
  const typed = { text, words, squashed: words.join('') };

  const best = new Map<EntityId, { hit: SearchHit; form: Form }>();
  for (const form of index.forms) {
    const found = matchOf(form, typed);
    if (found === undefined) continue;
    const hit: SearchHit = {
      id: form.id,
      ...found,
      matched: { text: form.shown, locale: form.locale, alias: form.alias },
    };
    const kept = best.get(form.id);
    if (kept === undefined || compare({ hit, form }, kept) < 0) best.set(form.id, { hit, form });
  }
  const hits = [...best.values()].sort(compare).map(({ hit }) => hit);
  return options.limit === undefined ? hits : hits.slice(0, Math.max(0, options.limit));
}

type Ranked = { hit: SearchHit; form: Form };

/** Best kind, fewest slips, shorter text, then the text and the id. */
function compare(a: Ranked, b: Ranked): number {
  return (
    KIND_ORDER[a.hit.kind] - KIND_ORDER[b.hit.kind] ||
    a.hit.distance - b.hit.distance ||
    a.form.text.length - b.form.text.length ||
    (a.form.text < b.form.text ? -1 : a.form.text > b.form.text ? 1 : 0) ||
    (a.hit.id < b.hit.id ? -1 : a.hit.id > b.hit.id ? 1 : 0)
  );
}
