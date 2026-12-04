import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { type AppEntity, type InstalledPack, installBuiltInPacks } from '../src/content/packs';
import '../src/i18n';
import { LinkedText, TargetWindow } from '../src/library/LinkedText';
import { buildTermIndex, type LinkPiece, splitLinks } from '../src/library/term-links';

// CONT-42: which words of a text are links, and the windows a link opens. Every name and text is
// invented here, never rules text. The built-in packs carry no rules yet (CONT-61), so the packs
// are made of invented entities in the built-in pack's frame.

const base = installBuiltInPacks().packs[0];
if (base === undefined) throw new Error('No built-in pack opened.');
const source = (pack: string) => ({ pack, book: 'Test Book' });
const entity = (fields: Record<string, unknown>) => fields as unknown as AppEntity;
const made = (id: string, entities: AppEntity[]): InstalledPack => ({
  origin: 'builtIn',
  pack: { ...base.pack, id, title: { en: id }, entities },
});

const holdTopic = entity({
  id: 'test-a:rule-topic/hold',
  type: 'ruleTopic',
  key: 'hold',
  ruleset: '2014',
  name: { en: 'Holding' },
  source: source('test-a'),
});
const grip = entity({
  id: 'test-a:rule/grip',
  type: 'rule',
  topic: 'hold',
  ruleset: '2014',
  name: { en: 'Grip Strength' },
  text: { en: 'A firm hold.' },
  source: source('test-a'),
});
const sparkA = entity({
  id: 'test-a:spell/spark',
  type: 'spell',
  ruleset: '2014',
  name: { en: 'Spark' },
  aliases: [{ en: 'Little Flame' }],
  text: { en: 'It makes a spark. Grip Strength matters.' },
  source: source('test-a'),
});
const sparkB = entity({
  ...sparkA,
  id: 'test-b:spell/spark',
  ruleset: '2024',
  source: source('test-b'),
});
const prone = entity({
  id: 'test-a:condition/prone',
  type: 'condition',
  ruleset: '2014',
  name: { en: 'Prone', ru: 'Лежащий' },
  text: { en: 'Lying down.' },
  source: source('test-a'),
});
const packs = [made('test-a', [holdTopic, grip, sparkA, prone]), made('test-b', [sparkB])];
const index = buildTermIndex(packs);

const joined = (pieces: LinkPiece[]) => pieces.map((piece) => piece.text).join('');
const links = (pieces: LinkPiece[]) =>
  pieces.flatMap((piece) => (piece.kind === 'link' ? [[piece.text, piece.target.id]] : []));

describe('CONT-42 the words that are links', () => {
  it('links a word whose rule exists, in any case, and keeps the text as it was', () => {
    const text = 'Your GRIP STRENGTH ends it; grip strength again.';
    const pieces = splitLinks(text, index);
    expect(links(pieces)).toEqual([['GRIP STRENGTH', 'test-a:rule/grip']]);
    expect(joined(pieces)).toBe(text);
  });

  it('links a condition in any case and by its name in the other language', () => {
    expect(links(splitLinks('You fall prone.', index))).toEqual([
      ['prone', 'test-a:condition/prone'],
    ]);
    expect(links(splitLinks('Он Лежащий.', index))).toEqual([
      ['Лежащий', 'test-a:condition/prone'],
    ]);
  });

  it('links an entry only as it is written, an alias too, and leaves other words plain', () => {
    expect(links(splitLinks('Cast Spark now.', index, { ruleset: '2014' }))).toEqual([
      ['Spark', 'test-a:spell/spark'],
    ]);
    expect(links(splitLinks('A spark flies.', index))).toEqual([]);
    expect(links(splitLinks('The Little Flame.', index))).toEqual([
      ['Little Flame', 'test-a:spell/spark'],
    ]);
    expect(links(splitLinks('Nothing to open here.', index))).toEqual([]);
  });

  it('matches whole words only', () => {
    expect(links(splitLinks('Pronecka and sprone.', index))).toEqual([]);
    expect(links(splitLinks('(prone), prone.', index)).length).toBe(1);
  });

  it('links the first match of a target once in a text', () => {
    const found = links(splitLinks('prone then prone then Prone', index));
    expect(found).toEqual([['prone', 'test-a:condition/prone']]);
  });

  it('never links an entry to itself', () => {
    const own = splitLinks('Spark makes Prone.', index, { ownId: 'test-a:spell/spark' });
    expect(links(own)).toEqual([['Prone', 'test-a:condition/prone']]);
  });

  it('picks the copy of the text’s own ruleset when both editions have the word', () => {
    expect(links(splitLinks('Spark', index, { ruleset: '2024' }))).toEqual([
      ['Spark', 'test-b:spell/spark'],
    ]);
    expect(links(splitLinks('Spark', index, { ruleset: '2014' }))).toEqual([
      ['Spark', 'test-a:spell/spark'],
    ]);
  });

  it('reads a {@kind id|label} mark: a known id is a link, an unknown one and a roll are plain', () => {
    const pieces = splitLinks(
      'See {@spell test-b:spell/spark|the flame}, {@spell gone:spell/x|a ghost}, {@roll 8d6}, {@dc 15}.',
      index,
    );
    expect(links(pieces)).toEqual([['the flame', 'test-b:spell/spark']]);
    expect(joined(pieces)).toBe('See the flame, a ghost, 8d6, DC 15.');
  });

  it('has no links with no packs', () => {
    expect(splitLinks('prone', buildTermIndex([]))).toEqual([{ kind: 'text', text: 'prone' }]);
  });
});

describe('CONT-42 the text and the windows a link opens', () => {
  it('draws a link as a button naming what it opens, and the rest as plain text', () => {
    const html = renderToStaticMarkup(
      <LinkedText text="Hold Grip Strength, prone." packs={packs} />,
    );
    expect(html).toContain('data-link="test-a:rule/grip"');
    expect(html).toContain('aria-label="Open the rule Grip Strength"');
    expect(html).toContain('data-link="test-a:condition/prone"');
    expect(html).toContain('aria-label="Open prone"');
    expect(html.replace(/<[^>]+>/g, '')).toBe('Hold Grip Strength, prone.');
  });

  it('makes dice tappable only when the caller gives a roll', () => {
    const plain = renderToStaticMarkup(<LinkedText text="Deal 2d6." packs={packs} />);
    expect(plain).not.toContain('data-dice');
    const rolling = renderToStaticMarkup(
      <LinkedText text="Deal 2d6." packs={packs} onRoll={() => undefined} />,
    );
    expect(rolling).toContain('data-dice="2d6"');
  });

  it('opens a rule in the rule window, with its topic', () => {
    const html = renderToStaticMarkup(
      <TargetWindow
        target={{ id: 'test-a:rule/grip', kind: 'rule', ruleset: '2014' }}
        packs={packs}
        onClose={() => undefined}
      />,
    );
    expect(html).toContain('>Grip Strength</h2>');
    expect(html).toContain('>Holding</button>');
    expect(html).toContain('A firm hold.');
  });

  it('opens an entry in the entry window, and a link in its text opens in turn', () => {
    const html = renderToStaticMarkup(
      <TargetWindow
        target={{ id: 'test-a:condition/prone', kind: 'entry', ruleset: '2014' }}
        packs={packs}
        onClose={() => undefined}
      />,
    );
    expect(html).toContain('data-testid="entry-window"');
    expect(html).toContain('>Prone</h2>');
  });
});
