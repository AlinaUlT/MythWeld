import { FIXTURE_PACKS } from '@grimoire/content';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { type AppEntity, installBuiltInPacks } from '../src/content/packs';
import '../src/i18n';
import { type Listed, listedFor } from '../src/library/list';
import { topicDef } from '../src/library/topic';
import { castersOf, SpellCasters } from '../src/library/windows/SpellCasters';

// CONT-44: who can cast a spell, in each ruleset (ADR 013 item 4). The control values are the
// mini-pack files' own: SRD 5.1's Bless is a Cleric and Paladin spell, Cure Wounds a Bard, Cleric,
// Druid, Paladin and Ranger spell (read from `srd-2014.ts`, which copies the SRD's lines). The
// 2024 mini-pack holds no spells, so a 2024 Bless is made up here with the classes SRD 5.2.1's
// Bless line names (Cleric, Paladin); its pack holds a Paladin and no Cleric.

const { packs } = installBuiltInPacks(FIXTURE_PACKS);
const listed = listedFor(topicDef('spells'), packs);
const find = (id: string): Listed => {
  const found = listed.find((each) => each.entity.id === id);
  if (found === undefined) throw new Error(`The mini-packs have no ${id}.`);
  return found;
};
const bless = find('srd-2014:spell/bless');
const cure = find('srd-2014:spell/cure-wounds');

const pack2024 = packs.find((each) => each.pack.ruleset === '2024');
if (pack2024 === undefined) throw new Error('The mini-packs have no 2024 pack.');
const bless2024 = {
  ...bless.entity,
  id: 'srd-2024:spell/bless',
  ruleset: '2024',
  classes: ['cleric', 'paladin'],
  subclasses: undefined, // CONT-125: SRD 5.2.1's entries list none
} as unknown as AppEntity;
const withBless2024 = packs.map((each) =>
  each === pack2024
    ? { ...each, pack: { ...each.pack, entities: [...each.pack.entities, bless2024] } }
    : each,
);
const lines = (entry: Listed, over: typeof packs) =>
  [
    ...renderToStaticMarkup(<SpellCasters entry={entry} packs={over} />).matchAll(
      /<li[^>]*>(.*?)<\/li>/g,
    ),
  ].map((match) => match[1]);

describe('CONT-44 a spell lists who can cast it', () => {
  it('names each class with its ruleset, in the pack order of the source', () => {
    expect(lines(bless, packs).slice(0, 2)).toEqual(['Cleric (2014)', 'Paladin (2014)']);
    const classes = castersOf(cure.entity as never, packs).filter((c) => c.kind === 'class');
    expect(classes.map((c) => c.key)).toEqual(['bard', 'cleric', 'druid', 'paladin', 'ranger']);
  });

  it('shows a class the pack does not hold as Missing, never as an error', () => {
    expect(lines(cure, packs)).toEqual([
      'Missing: bard (2014)',
      'Cleric (2014)',
      'Missing: druid (2014)',
      'Paladin (2014)',
      'Missing: ranger (2014)',
      'Missing: lore subclass (2014)',
      'Life subclass (2014)',
    ]);
  });

  it('adds the other ruleset, with its own classes, after the spell’s own', () => {
    expect(lines(bless, withBless2024)).toEqual([
      'Cleric (2014)',
      'Paladin (2014)',
      'Missing: lore subclass (2014)',
      'Life subclass (2014)',
      'Missing: cleric (2024)',
      'Paladin (2024)',
    ]);
  });

  it('puts the window’s own ruleset first', () => {
    const own = { entity: bless2024, pack: withBless2024[withBless2024.length - 1] } as Listed;
    expect(lines(own, withBless2024).slice(0, 2)).toEqual([
      'Missing: cleric (2024)',
      'Paladin (2024)',
    ]);
  });

  it('says so when no class has the spell, and draws nothing for another entry', () => {
    const none = { ...bless, entity: { ...bless.entity, classes: [] } } as unknown as Listed;
    const markup = renderToStaticMarkup(<SpellCasters entry={none} packs={[]} />);
    expect(markup).toContain('No class has this spell in its source.');
    const other = listedFor(topicDef('classes'), packs)[0] as Listed;
    expect(renderToStaticMarkup(<SpellCasters entry={other} packs={packs} />)).toBe('');
  });

  it('is the Spells topic’s own part of the window', () => {
    expect(topicDef('spells').extra).toBe(SpellCasters);
  });

  // CONT-125: SRD 5.1's file lists Lore and Life for Bless; the 2014 mini-pack holds Life and no Lore.
  it('lists the subclasses the spell names after the classes of its ruleset, Missing if absent', () => {
    expect(lines(bless, packs)).toEqual([
      'Cleric (2014)',
      'Paladin (2014)',
      'Missing: lore subclass (2014)',
      'Life subclass (2014)',
    ]);
    expect(castersOf(bless.entity as never, packs).map((c) => [c.kind, c.key])).toEqual([
      ['class', 'cleric'],
      ['class', 'paladin'],
      ['subclass', 'lore'],
      ['subclass', 'life'],
    ]);
  });

  it('draws no subclass line for a spell that lists none', () => {
    const bare = { ...bless.entity, subclasses: undefined } as unknown as AppEntity;
    const without = packs.map((each) => ({
      ...each,
      pack: {
        ...each.pack,
        entities: each.pack.entities.map((entity) => (entity.id === bare.id ? bare : entity)),
      },
    }));
    const none = { ...bless, entity: bare } as Listed;
    expect(lines(none, without)).toEqual(['Cleric (2014)', 'Paladin (2014)']);
  });
});
