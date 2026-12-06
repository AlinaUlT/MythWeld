import { FIXTURE_PACKS } from '@grimoire/content';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { installBuiltInPacks } from '../src/content/packs';
import '../src/i18n';
import { type Listed, listedFor } from '../src/library/list';
import { type TopicDef, topicDef } from '../src/library/topic';
import { EntryWindow } from '../src/library/windows/EntryWindow';

// CONT-19: the entry's window. The built-in packs carry no text yet (CONT-61), so the text here is
// invented, never rules text; the type line and the properties are a topic's, given by hand.

const { packs } = installBuiltInPacks(FIXTURE_PACKS);
const listed = listedFor(topicDef('spells'), packs);
const bless = listed.find((each) => each.entity.id === 'srd-2014:spell/bless');
if (bless === undefined) throw new Error('The SRD 5.1 mini-pack has no Bless.');
const withText: Listed = {
  ...bless,
  entity: {
    ...bless.entity,
    name: { en: 'Bless', ru: 'Благословение' },
    summary: { en: 'An invented summary.' },
    text: { en: 'An invented first line. Deal 1d10 damage.\nSecond line: 2d6 + 3 or d20.' },
  },
};
const say = ({ key }: { key: string }) => `[${key}]`;
const def: TopicDef = {
  ...topicDef('spells'),
  typeLine: () => ({ key: 'type' }),
  properties: () => [
    { label: { key: 'range' }, value: { key: 'thirty' } },
    { label: { key: 'time' }, value: { key: 'action' } },
  ],
};
const draw = (entry: Listed | undefined, topic: TopicDef = def) =>
  renderToStaticMarkup(
    <EntryWindow entry={entry} def={topic} say={say} onClose={() => undefined} />,
  );

describe('CONT-19 the entry window', () => {
  it('is a dialog: the name, the other language under it, the badge, Share and Close', () => {
    const markup = draw(withText);
    expect(markup).toMatch(/role="dialog" aria-modal="true"/);
    expect(markup).toContain('>Bless</h2>');
    expect(markup).toContain('>Благословение</span>');
    expect(markup).toContain('>2014</span>');
    expect(markup).toContain('aria-label="Share"');
    expect(markup).toContain('aria-label="Close"');
    expect(markup).not.toContain('Damage dice');
  });

  it('shows the small top part: the type line, then the properties as label and value', () => {
    const markup = draw(withText);
    expect(markup).toContain('[type]');
    expect(
      [...markup.matchAll(/<dt[^>]*>([^<]*)<\/dt><dd[^>]*>([^<]*)<\/dd>/g)].map(([, a, b]) => [
        a,
        b,
      ]),
    ).toEqual([
      ['[range]', '[thirty]'],
      ['[time]', '[action]'],
    ]);
  });

  it('draws no box when the topic gives no type line and no properties', () => {
    // CONT-100: the spells topic has both now, so the topic here is one with neither.
    const { typeLine: _line, properties: _rows, ...bare } = topicDef('spells');
    const markup = draw(withText, bare);
    expect(markup).not.toContain('<dl');
    expect(markup).toContain('>Bless</h2>');
  });

  it('shows the summary, the full text with every die a button, and the source named', () => {
    const markup = draw(withText);
    expect(markup).toContain('An invented summary.');
    expect(markup).toContain('An invented first line.');
    expect([...markup.matchAll(/data-dice="([^"]*)"/g)].map(([, formula]) => formula)).toEqual([
      '1d10',
      '2d6+3',
      'd20',
    ]);
    expect(markup).toContain('aria-label="Roll 2d6+3"');
    expect(markup).toContain('See full description');
    expect(markup).toMatch(/aria-expanded="true"/);
    expect(markup).toContain('Source: SRD 5.1');
    expect(markup).toContain('CC-BY-4.0');
  });

  it('says so when the entry has no text, and names an entry it does not hold', () => {
    expect(draw(bless)).toContain('Its source has no full text for this entry.');
    expect(draw(bless)).not.toContain('data-dice');
    const missing = draw(undefined);
    expect(missing).toContain('>Not found</h2>');
    expect(missing).toContain('This entry is not in the library.');
    expect(missing).not.toContain('aria-label="Share"');
  });
});
