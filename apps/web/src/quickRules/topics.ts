// CONT-53: what Quick rules lists (ADR 013 item 18). Pure: the packs go in, the topic cards and the
// search's rule cards come out; the page only draws them. Decisions (ADR 002): both editions have the
// same topics, so a card is one topic key, whichever packs carry it, in the order they first list it
// (the importer's order, ADR 013's); a search lists rules, best match first, never topics.
import { buildSearchIndex, search } from '@grimoire/engine';
import type { AppEntity, InstalledPack } from '../content/packs';
import { preferred } from '../library/list';
import { nameIn } from '../sheet/names';

/** One topic card: the topic's key and its name. */
export interface TopicCard {
  readonly key: string;
  readonly name: string;
}

/** One search result: a rule, the topic it sits under, and the pack it comes from. */
export interface RuleHit {
  readonly entity: AppEntity;
  readonly pack: InstalledPack;
  readonly topic: TopicCard;
}

const nameOf = (entity: AppEntity): string => nameIn(entity.name);

/** The topics of every pack, one card for each key, in the order first seen. */
export function topicCards(packs: readonly InstalledPack[]): TopicCard[] {
  const cards = new Map<string, TopicCard>();
  for (const { pack } of packs) {
    for (const entity of pack.entities) {
      if (entity.type === 'ruleTopic' && !cards.has(entity.key)) {
        cards.set(entity.key, { key: entity.key, name: nameOf(entity) });
      }
    }
  }
  return [...cards.values()];
}

/**
 * The rules whose name matches `query`, best match first; none for an empty query. CONT-126: with an
 * edition preferred (`settings.preferEdition`, `none` by default), the other edition's copy of a rule
 * both editions have is left out, by the same `preferred()` the library's lists use (CONT-58).
 */
export function ruleHits(
  packs: readonly InstalledPack[],
  query: string,
  edition = 'none',
): RuleHit[] {
  if (query.trim() === '') return [];
  const topics = new Map(topicCards(packs).map((card) => [card.key, card]));
  const rules = preferred(
    packs.flatMap((pack) =>
      pack.pack.entities
        .filter((entity) => entity.type === 'rule')
        .map((entity) => ({ entity, pack })),
    ),
    edition,
  );
  const byId = new Map(rules.map((each) => [each.entity.id, each]));
  const hits: RuleHit[] = [];
  for (const hit of search(buildSearchIndex(rules.map(({ entity }) => entity)), query)) {
    const found = byId.get(hit.id);
    if (found === undefined || found.entity.type !== 'rule') continue;
    const key = found.entity.topic;
    hits.push({ ...found, topic: topics.get(key) ?? { key, name: key } });
  }
  return hits;
}

/** The address a card opens (CONT-54 reads `topic` and `rule`, and draws the window). */
export function topicHref(key: string): string {
  return `?${new URLSearchParams({ topic: key }).toString()}`;
}

export function ruleHref(topic: string, id: string): string {
  return `?${new URLSearchParams({ topic, rule: id }).toString()}`;
}

/** What the windows need of a topic: its entry, from the first pack that lists the key. */
export function topicEntry(packs: readonly InstalledPack[], key: string): AppEntity | undefined {
  for (const { pack } of packs) {
    const found = pack.entities.find((entity) => entity.type === 'ruleTopic' && entity.key === key);
    if (found !== undefined) return found;
  }
  return undefined;
}

/**
 * CONT-127: the rules under a topic, in the order the packs list them. With an edition preferred,
 * the other edition's copy of a rule both have is left out, as in the search (CONT-126).
 */
export function topicRules(
  packs: readonly InstalledPack[],
  key: string,
  edition = 'none',
): AppEntity[] {
  const listed = packs.flatMap((pack) =>
    pack.pack.entities
      .filter((entity) => entity.type === 'rule' && entity.topic === key)
      .map((entity) => ({ entity, pack })),
  );
  return preferred(listed, edition).map(({ entity }) => entity);
}

/** A rule by id, from any installed pack: a link opens it even when its book is switched off. */
export function ruleEntry(packs: readonly InstalledPack[], id: string): AppEntity | undefined {
  for (const { pack } of packs) {
    const found = pack.entities.find((entity) => entity.type === 'rule' && entity.id === id);
    if (found !== undefined) return found;
  }
  return undefined;
}
