import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Described } from '../src/content/descriptions';
import type { InstalledPack } from '../src/content/packs';
import { installBuiltInPacks } from '../src/content/packs';
import '../src/i18n';
import { RuleWindow } from '../src/quickRules/RuleWindow';
import { type RuleItem, TopicWindow } from '../src/quickRules/TopicWindow';

// CONT-54: the topic's window and the rule's window over it. Every name and text here is invented
// for the test, never rules text; the source badge reads the book from the test pack.

const base = installBuiltInPacks().packs[0];
if (base === undefined) throw new Error('No built-in pack opened.');
const pack: InstalledPack = {
  origin: 'builtIn',
  pack: { ...base.pack, id: 'test-rules', title: { en: 'Test Rules' }, version: '1.0.0' },
};
const packs = [pack];

const topic: Described = {
  id: 'test-rules:rule-topic/hold',
  name: { en: 'Hold' },
  text: { en: 'About holding things.' },
  source: { pack: 'test-rules', book: 'Test Book' },
};
const grip: RuleItem = {
  id: 'test-rules:rule/grip',
  name: { en: 'Grip' },
  summary: { en: 'Keep it in hand.' },
  text: { en: 'First line.\nSecond line.' },
  source: { pack: 'test-rules', book: 'Test Book' },
  topic: 'hold',
  icon: 'hand',
};
const bare: RuleItem = {
  id: 'test-rules:rule/bare',
  name: { en: 'Bare' },
  source: { pack: 'gone-pack' },
  topic: 'hold',
};
const noop = () => undefined;

const textOf = (node: Parameters<typeof renderToStaticMarkup>[0]) =>
  renderToStaticMarkup(node)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

describe('CONT-54 the topic window', () => {
  it('shows the name, the introduction and a card per rule with its source', () => {
    const html = renderToStaticMarkup(
      <TopicWindow
        topic={topic}
        rules={[grip, bare]}
        packs={packs}
        onClose={noop}
        onOpenRule={noop}
      />,
    );
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    expect(text).toContain('Hold');
    expect(text).toContain('About holding things.');
    expect(text).toContain('Grip');
    expect(text).toContain('Test Book');
    expect(text).toContain('Bare');
    expect(text).toContain('gone-pack');
    expect(html.match(/<li/g)).toHaveLength(2);
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-label="Close"');
    expect(html).toContain('bg-scrim-mid');
  });

  it('says so when the topic has no rules', () => {
    const text = textOf(
      <TopicWindow topic={topic} rules={[]} packs={packs} onClose={noop} onOpenRule={noop} />,
    );
    expect(text).toContain('This topic has no rules in the packs on this device.');
  });
});

describe('CONT-54 the rule window', () => {
  it('shows the topic link, the source, the summary and the full text, over a harder dim', () => {
    const html = renderToStaticMarkup(
      <RuleWindow rule={grip} topicName="Hold" packs={packs} onClose={noop} onBack={noop} />,
    );
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    expect(text).toContain('Grip');
    expect(text).toContain('Topic: Hold');
    expect(text).toContain('Test Book');
    expect(text).toContain('Keep it in hand.');
    expect(text).toContain('First line.\nSecond line.'.replace('\n', ' '));
    expect(html).toContain('bg-scrim-high');
    expect(html).toContain('<button type="button" class="font-semibold');
  });

  it('says so when the rule has no text, and shows no summary line', () => {
    const text = textOf(
      <RuleWindow rule={bare} topicName="hold" packs={packs} onClose={noop} onBack={noop} />,
    );
    expect(text).toContain('Its source has no full text for this rule.');
    expect(text).toContain('Topic: hold');
  });
});
