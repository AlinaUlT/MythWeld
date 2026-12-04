// CONT-42: the words of an entry's text that are links (ADR 013 item 18). Pure: the packs go in, an
// index of terms comes out; a text goes in, plain pieces and links come out. The text is never
// changed: the pieces joined give the same text back, except that a `{@kind id|label}` mark (SPEC
// §4.2) is replaced by its label. Decisions (ADR 002):
// - a term is a name, in either language, or an alias, of an entity the library lists or of a rule;
// - a rule or a condition matches in any case ("concentration"); every other entity matches only
//   as it is written ("Fireball"), because a lower-case "light" is the word, not the cantrip;
// - a word is a whole word: "prone" does not match inside "pronerry";
// - only the first match of a target in one text is a link, so a paragraph is not a field of links;
// - an entry never links to itself, nor to its copy in the other edition;
// - where a term names the same entry in both editions, the copy of the text's own ruleset wins.
import type { AppEntity, InstalledPack } from '../content/packs';
import { libraryTopics } from '../shell/routes';
import { topicDef } from './topic';

/** What a link opens. */
export interface LinkTarget {
  readonly id: string;
  readonly kind: 'entry' | 'rule';
  readonly ruleset: string;
}

/** A piece of text: plain, or a link to its target. */
export type LinkPiece =
  | { kind: 'text'; text: string }
  | { kind: 'link'; text: string; target: LinkTarget };

interface Term {
  readonly target: LinkTarget;
  /** The term as written. */
  readonly written: string;
  /** Matches in any case. */
  readonly loose: boolean;
}

/** The terms of a set of packs. */
export interface TermIndex {
  /** Lower-cased term → its targets, the first listed first. */
  readonly byTerm: ReadonlyMap<string, readonly Term[]>;
  /** A pattern of every term, the longest first; `undefined` when there is none. */
  readonly pattern: RegExp | undefined;
  readonly byId: ReadonlyMap<string, LinkTarget>;
}

const escapeRe = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isWordChar = /[\p{L}\p{N}]/u;

const topics = libraryTopics.map((topic) => topicDef(topic));
const isListed = (entity: AppEntity) => topics.some((def) => def.includes(entity));

/** The words an entity answers to: its names and its aliases. */
function wordsOf(entity: AppEntity): string[] {
  const named = [entity.name, ...(entity.aliases ?? [])].flatMap((names) =>
    Object.values(names).filter((name): name is string => name !== undefined),
  );
  return [...new Set(named.map((word) => word.trim()).filter((word) => word !== ''))];
}

/** The terms of `packs`: entries first, then rules, so an entry wins over a rule of its name. */
export function buildTermIndex(packs: readonly InstalledPack[]): TermIndex {
  const entities = packs.flatMap(({ pack }) => pack.entities);
  const byTerm = new Map<string, Term[]>();
  const byId = new Map<string, LinkTarget>();
  const add = (entity: AppEntity, kind: LinkTarget['kind']) => {
    const target: LinkTarget = { id: entity.id, kind, ruleset: entity.ruleset };
    byId.set(entity.id, target);
    const loose = kind === 'rule' || entity.type === 'condition';
    for (const written of wordsOf(entity)) {
      const key = written.toLowerCase();
      const list = byTerm.get(key);
      const term = { target, written, loose };
      if (list === undefined) byTerm.set(key, [term]);
      else list.push(term);
    }
  };
  for (const entity of entities) if (isListed(entity)) add(entity, 'entry');
  for (const entity of entities) if (entity.type === 'rule') add(entity, 'rule');
  const keys = [...byTerm.keys()].sort((a, b) => b.length - a.length || a.localeCompare(b));
  const pattern = keys.length === 0 ? undefined : new RegExp(keys.map(escapeRe).join('|'), 'giu');
  return { byTerm, pattern, byId };
}

const MARK = /\{@([a-z]+)\s+([^|}]*?)(?:\|([^}]*))?\}/g;

/** Replaces `{@kind id|label}` marks: a known id becomes a link, anything else plain text. */
function markPieces(text: string, index: TermIndex): LinkPiece[] {
  const pieces: LinkPiece[] = [];
  let from = 0;
  for (const found of text.matchAll(MARK)) {
    const [whole, kind = '', body = '', label] = found;
    const at = found.index;
    if (at > from) pieces.push({ kind: 'text', text: text.slice(from, at) });
    const target = index.byId.get(body.trim());
    const shown = label ?? (kind === 'dc' ? `DC ${body.trim()}` : body.trim());
    pieces.push(
      target === undefined
        ? { kind: 'text', text: shown }
        : { kind: 'link', text: label ?? body.trim(), target },
    );
    from = at + whole.length;
  }
  if (from < text.length) pieces.push({ kind: 'text', text: text.slice(from) });
  return pieces;
}

export interface LinkOptions {
  /** The entry the text belongs to: it never links to itself. */
  readonly ownId?: string;
  /** Its ruleset: a term both editions have opens the copy of this one. */
  readonly ruleset?: string;
}

function chooseTerm(terms: readonly Term[], options: LinkOptions): Term | undefined {
  // The same entry in the other edition has the same id after the pack's name (CONT-58).
  const entryOf = (id: string) => id.slice(id.indexOf(':'));
  const usable = terms.filter(
    ({ target }) => options.ownId === undefined || entryOf(target.id) !== entryOf(options.ownId),
  );
  return usable.find(({ target }) => target.ruleset === options.ruleset) ?? usable[0];
}

/** `text` cut into plain pieces and links. */
export function splitLinks(text: string, index: TermIndex, options: LinkOptions = {}): LinkPiece[] {
  const pieces: LinkPiece[] = [];
  const linked = new Set<string>();
  const plain = (chunk: string) => {
    if (chunk === '') return;
    const last = pieces.at(-1);
    if (last?.kind === 'text') last.text += chunk;
    else pieces.push({ kind: 'text', text: chunk });
  };
  for (const part of markPieces(text, index)) {
    if (part.kind === 'link') {
      pieces.push(part);
      linked.add(part.target.id);
      continue;
    }
    const { pattern } = index;
    if (pattern === undefined) {
      plain(part.text);
      continue;
    }
    let from = 0;
    for (const found of part.text.matchAll(pattern)) {
      const at = found.index;
      const end = at + found[0].length;
      if (at < from) continue;
      const before = part.text.slice(at - 1, at);
      const after = part.text.slice(end, end + 1);
      if ((before !== '' && isWordChar.test(before)) || (after !== '' && isWordChar.test(after))) {
        continue;
      }
      const terms = (index.byTerm.get(found[0].toLowerCase()) ?? []).filter(
        (term) => term.loose || term.written === found[0],
      );
      const term = chooseTerm(terms, options);
      if (term === undefined || linked.has(term.target.id)) continue;
      linked.add(term.target.id);
      plain(part.text.slice(from, at));
      pieces.push({ kind: 'link', text: found[0], target: term.target });
      from = end;
    }
    plain(part.text.slice(from));
  }
  return pieces;
}

const cache = new WeakMap<readonly InstalledPack[], TermIndex>();

/** The index of `packs`, built once for each set of packs. */
export function termIndexOf(packs: readonly InstalledPack[]): TermIndex {
  let index = cache.get(packs);
  if (index === undefined) {
    index = buildTermIndex(packs);
    cache.set(packs, index);
  }
  return index;
}
