import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import type { InstalledPack } from '../src/content/packs';
import '../src/i18n';

// CONT-127: the Quick rules page draws the topic window and the rule window its cards open. The
// packs are small invented ones (names made up, never rules text), put in place of the built-in ones.

const fake: InstalledPack = {
  origin: 'builtIn',
  pack: {
    id: 'p-one',
    ruleset: '2014',
    title: { en: 'Book One' },
    version: '1.0.0',
    license: { name: 'Test' },
    entities: [
      {
        id: 'p-one:ruleTopic/alpha',
        type: 'ruleTopic',
        key: 'alpha',
        name: { en: 'Alpha' },
        text: { en: 'About alpha.' },
        source: { pack: 'p-one', book: 'Book One' },
      },
      {
        id: 'p-one:rule/sneaking',
        type: 'rule',
        topic: 'alpha',
        name: { en: 'Sneaking' },
        summary: { en: 'Quiet steps.' },
        text: { en: 'Move with care.' },
        source: { pack: 'p-one', book: 'Book One' },
      },
    ],
  },
} as unknown as InstalledPack;

vi.mock('../src/content/packs', async (original) => ({
  ...(await original<typeof import('../src/content/packs')>()),
  installedPacks: () => ({ packs: [fake], unopened: [] }),
}));

const { QuickRulesPage } = await import('../src/pages/QuickRulesPage');
const { ruleEntry, topicEntry, topicRules } = await import('../src/quickRules/topics');

const draw = (at: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[at]}>
      <QuickRulesPage />
    </MemoryRouter>,
  );

describe('CONT-127 the windows on the page', () => {
  it('draws no window with no topic or rule in the address', () => {
    expect(draw('/quick-rules')).not.toContain('role="dialog"');
  });

  it('draws the topic window, with its rule as a card, for ?topic=', () => {
    const markup = draw('/quick-rules?topic=alpha');
    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('About alpha.');
    expect(markup).toContain('Sneaking');
    expect(markup.match(/role="dialog"/g)).toHaveLength(1);
  });

  it('draws the rule window over the topic window for ?topic=&rule=', () => {
    const markup = draw('/quick-rules?topic=alpha&rule=p-one%3Arule%2Fsneaking');
    expect(markup.match(/role="dialog"/g)).toHaveLength(2);
    expect(markup).toContain('Quiet steps.');
    expect(markup).toContain('Move with care.');
  });

  it('draws the rule window alone for ?rule= with no topic', () => {
    const markup = draw('/quick-rules?rule=p-one%3Arule%2Fsneaking');
    expect(markup.match(/role="dialog"/g)).toHaveLength(1);
    expect(markup).toContain('Move with care.');
  });

  it('draws nothing for a topic or rule that is not installed', () => {
    expect(draw('/quick-rules?topic=nope&rule=p-one%3Arule%2Fnope')).not.toContain('role="dialog"');
  });
});

describe('CONT-127 the lookups', () => {
  it('find a topic, its rules and a rule by id', () => {
    expect(topicEntry([fake], 'alpha')?.id).toBe('p-one:ruleTopic/alpha');
    expect(topicRules([fake], 'alpha').map((rule) => rule.id)).toEqual(['p-one:rule/sneaking']);
    expect(topicRules([fake], 'beta')).toEqual([]);
    expect(ruleEntry([fake], 'p-one:rule/sneaking')?.id).toBe('p-one:rule/sneaking');
    expect(ruleEntry([fake], 'p-one:rule/none')).toBeUndefined();
  });
});
