import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { type InstalledPack, installBuiltInPacks } from '../src/content/packs';
import '../src/i18n';
import { QuickRulesPage } from '../src/pages/QuickRulesPage';
import { ruleHits, ruleHref, topicCards, topicHref } from '../src/quickRules/topics';

// CONT-53: what Quick rules lists. The built-in packs carry no rules yet (CONT-61), so the packs here
// are small invented ones: the topic and rule names are made up, never rules text.

const make = (id: string, ruleset: string, entities: object[]): InstalledPack =>
  ({
    origin: 'builtIn',
    pack: { id, ruleset, title: { en: id }, entities },
  }) as unknown as InstalledPack;
const topic = (pack: string, key: string, name: string) => ({
  id: `${pack}:ruleTopic/${key}`,
  type: 'ruleTopic',
  key,
  name: { en: name },
});
const rule = (pack: string, slug: string, name: string, key: string) => ({
  id: `${pack}:rule/${slug}`,
  type: 'rule',
  topic: key,
  name: { en: name },
});

const old = make('p-old', '2014', [
  topic('p-old', 'alpha', 'Alpha'),
  topic('p-old', 'beta', 'Beta'),
  rule('p-old', 'sneaking', 'Sneaking', 'alpha'),
  rule('p-old', 'swimming', 'Swimming', 'beta'),
]);
const recent = make('p-new', '2024', [
  topic('p-new', 'beta', 'Beta'),
  topic('p-new', 'gamma', 'Gamma'),
  rule('p-new', 'sneaking', 'Sneaking', 'gamma'),
]);

describe('CONT-53 the topic cards', () => {
  it('are one card for each key, in the order first seen', () => {
    expect(topicCards([old, recent]).map((card) => card.key)).toEqual(['alpha', 'beta', 'gamma']);
    expect(topicCards([recent, old]).map((card) => card.key)).toEqual(['beta', 'gamma', 'alpha']);
    expect(topicCards([old])[1]).toEqual({ key: 'beta', name: 'Beta' });
  });

  it('are none for packs with no topic', () => {
    expect(topicCards([])).toEqual([]);
    expect(topicCards(installBuiltInPacks().packs)).toEqual([]);
  });
});

describe('CONT-53 the search', () => {
  it('lists rules by name, each with its topic and pack, and nothing for an empty query', () => {
    expect(ruleHits([old, recent], '')).toEqual([]);
    expect(ruleHits([old, recent], '   ')).toEqual([]);
    const hits = ruleHits([old, recent], 'sneak');
    // Equal names tie; the engine orders ties, so the two are compared in a fixed order.
    const sorted = [...hits].sort((a, b) => a.entity.id.localeCompare(b.entity.id));
    expect(sorted.map((hit) => [hit.entity.id, hit.topic.key, hit.topic.name])).toEqual([
      ['p-new:rule/sneaking', 'gamma', 'Gamma'],
      ['p-old:rule/sneaking', 'alpha', 'Alpha'],
    ]);
    expect(sorted[0]?.pack).toBe(recent);
  });

  it('finds a name by its start, with another case, and says nothing of a topic', () => {
    expect(ruleHits([old], 'SWIM').map((hit) => hit.entity.id)).toEqual(['p-old:rule/swimming']);
    expect(ruleHits([old], 'Alpha')).toEqual([]);
  });

  it('opens its card at the address CONT-54 reads', () => {
    expect(topicHref('hit-points')).toBe('?topic=hit-points');
    expect(ruleHref('alpha', 'p-old:rule/sneaking')).toBe(
      '?topic=alpha&rule=p-old%3Arule%2Fsneaking',
    );
  });
});

describe('CONT-53 the page', () => {
  const draw = (at: string) =>
    renderToStaticMarkup(
      <MemoryRouter initialEntries={[at]}>
        <QuickRulesPage />
      </MemoryRouter>,
    );

  it('shows the title, the search field and, with no rules installed, its empty line', () => {
    const markup = draw('/quick-rules');
    expect(markup).toContain('>Quick rules</h1>');
    expect(markup).toContain('aria-label="Search every rule"');
    expect(markup).toContain('No rules are installed yet.');
  });

  it('shows nothing of the topics while searching', () => {
    const markup = draw('/quick-rules?q=zzzz');
    expect(markup).toContain('No rule is named &quot;zzzz&quot;.');
    expect(markup).toContain('value="zzzz"');
  });
});
