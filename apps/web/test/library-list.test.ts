import { describe, expect, it } from 'vitest';
import { installBuiltInPacks } from '../src/content/packs';
import {
  type Choices,
  defaultGroup,
  editionsOf,
  GROUP_SOURCE,
  listedFor,
  nameOf,
  narrowedBy,
  SORT_NAME,
  SORT_SOURCE,
  sectionsOf,
} from '../src/library/list';
import { type TopicDef, topicDef } from '../src/library/topic';
import { libraryTopics } from '../src/shell/routes';

// CONT-18: what the library lists and in what order. The packs are the built-in mini-packs (SHEET-08);
// the expected lists are read from the pack files' entities (names, ids, categories) and put in
// order by hand, never by the code under test.

const { packs } = installBuiltInPacks();
const base: Choices = {
  query: '',
  edition: '',
  off: [],
  group: 'none',
  sort: SORT_NAME,
  filters: {},
};
const ids = (listed: readonly { entity: { id: string } }[]) =>
  listed.map(({ entity }) => entity.id);
const ofTopic = (topic: (typeof libraryTopics)[number]) => listedFor(topicDef(topic), packs);

describe('CONT-18 what each topic lists', () => {
  it('lists the entries of every pack that a topic holds, by its own rule', () => {
    expect(ids(ofTopic('spells'))).toEqual(['srd-2014:spell/bless', 'srd-2014:spell/cure-wounds']);
    expect(ids(ofTopic('classes'))).toEqual([
      'srd-2014:class/cleric',
      'srd-2014:class/wizard',
      'srd-2014:class/paladin',
      'srd-2024:class/fighter',
      'srd-2024:class/wizard',
      'srd-2024:class/paladin',
    ]);
    expect(ids(ofTopic('species'))).toEqual(['srd-2014:species/dwarf', 'srd-2024:species/human']);
    expect(ids(ofTopic('backgrounds'))).toEqual([
      'srd-2014:background/acolyte',
      'srd-2024:background/soldier',
    ]);
    expect(ids(ofTopic('feats'))).toEqual([
      'srd-2024:feat/alert',
      'srd-2024:feat/savage-attacker',
      'srd-2024:feat/defense',
    ]);
    expect(ids(ofTopic('conditions'))).toEqual(['srd-2024:condition/exhaustion']);
  });

  it('splits the items into armor (with shields), weapons, other items and magic items', () => {
    expect(ids(ofTopic('armor'))).toEqual([
      'srd-2014:item/chain-mail',
      'srd-2014:item/shield',
      'srd-2024:item/chain-mail',
    ]);
    expect(ids(ofTopic('weapons'))).toEqual([
      'srd-2014:item/warhammer',
      'srd-2024:item/greatsword',
      'srd-2024:item/greataxe',
      'srd-2024:item/glaive',
      'srd-2024:item/halberd',
    ]);
    // The mini-packs hold no other gear, no magic item and no monster: an empty list, not an error.
    expect(ofTopic('items')).toEqual([]);
    expect(ofTopic('magic-items')).toEqual([]);
    expect(ofTopic('monsters')).toEqual([]);
    // Every item is in exactly one of the four item topics.
    const all = packs.flatMap(({ pack }) => pack.entities).filter((e) => e.type === 'item');
    const listed = (['armor', 'weapons', 'items', 'magic-items'] as const).flatMap((t) =>
      ids(ofTopic(t)),
    );
    expect(listed.sort()).toEqual(all.map((e) => e.id as string).sort());
  });

  it('names a namespace of its own for each topic, and the topic file leaves the rest to the default', () => {
    const namespaces = libraryTopics.map((topic) => topicDef(topic).ns);
    expect(new Set(namespaces).size).toBe(libraryTopics.length);
    expect(topicDef('spells').ns).toBe('libSpells');
    expect(topicDef('magic-items').ns).toBe('libMagicItems');
    expect(defaultGroup(topicDef('spells'))).toBe('level');
    expect(defaultGroup(topicDef('conditions'))).toBe('none');
    expect(defaultGroup(topicDef('monsters'))).toBe('rating');
  });
});

describe('CONT-18 narrowing, order and groups', () => {
  const classes = ofTopic('classes');
  const classDef = topicDef('classes');
  const names = (choices: Partial<Choices>) =>
    sectionsOf(classDef, classes, { ...base, ...choices }).sections.flatMap((s) =>
      s.items.map(({ entity }) => entity.id),
    );

  it('puts the entries in A–Z order, the pack id breaking a tie, with no heading', () => {
    const { sections, count } = sectionsOf(classDef, classes, base);
    expect(count).toBe(6);
    expect(sections).toHaveLength(1);
    expect(sections[0]?.heading).toBeUndefined();
    expect(names({})).toEqual([
      'srd-2014:class/cleric',
      'srd-2024:class/fighter',
      'srd-2014:class/paladin',
      'srd-2024:class/paladin',
      'srd-2014:class/wizard',
      'srd-2024:class/wizard',
    ]);
  });

  it('orders by source: the pack id, then the name', () => {
    expect(names({ sort: SORT_SOURCE })).toEqual([
      'srd-2014:class/cleric',
      'srd-2014:class/paladin',
      'srd-2014:class/wizard',
      'srd-2024:class/fighter',
      'srd-2024:class/paladin',
      'srd-2024:class/wizard',
    ]);
  });

  it('groups by source under the pack’s own title', () => {
    const { sections } = sectionsOf(classDef, classes, { ...base, group: GROUP_SOURCE });
    expect(sections.map((s) => [s.key, s.heading, s.items.length])).toEqual([
      ['srd-2014', { title: 'SRD 5.1' }, 3],
      ['srd-2024', { title: 'SRD 5.2.1' }, 3],
    ]);
  });

  it('keeps one edition, or leaves out a pack that is turned off', () => {
    expect(editionsOf(classes)).toEqual(['2014', '2024']);
    expect(names({ edition: '2024' })).toEqual([
      'srd-2024:class/fighter',
      'srd-2024:class/paladin',
      'srd-2024:class/wizard',
    ]);
    expect(names({ off: ['srd-2024'] })).toEqual([
      'srd-2014:class/cleric',
      'srd-2014:class/paladin',
      'srd-2014:class/wizard',
    ]);
    expect(names({ off: ['srd-2014', 'srd-2024'] })).toEqual([]);
    expect(sectionsOf(classDef, classes, { ...base, off: ['srd-2014', 'srd-2024'] })).toEqual({
      sections: [],
      count: 0,
    });
  });

  it('counts the narrowing choices in force', () => {
    expect(narrowedBy(base)).toBe(0);
    expect(
      narrowedBy({ ...base, edition: '2014', off: ['srd-2024'], filters: { school: 'x', y: '' } }),
    ).toBe(3);
  });
});

describe('CONT-18 a topic’s own groups, sorts and filters', () => {
  // A topic as the Spells row will make one: made up here, from the real spells' level and school.
  type Spell = Extract<(typeof packs)[number]['pack']['entities'][number], { type: 'spell' }>;
  const spellOf = (entity: unknown) => entity as Spell;
  const def: TopicDef = {
    ...topicDef('spells'),
    groupings: [
      {
        id: 'level',
        label: { key: 'level' },
        of: (entity) => ({
          key: `level-${spellOf(entity).level}`,
          heading: { key: 'level', values: { level: spellOf(entity).level } },
          order: spellOf(entity).level,
        }),
      },
    ],
    sorts: [
      {
        id: 'school',
        label: { key: 'school' },
        compare: (a, b) => spellOf(a).school.localeCompare(spellOf(b).school),
      },
    ],
    filters: [
      {
        id: 'school',
        label: { key: 'school' },
        of: (entity) => {
          const { school } = spellOf(entity);
          return school === 'enchantment' ? undefined : { value: school, label: { key: school } };
        },
      },
    ],
  };
  const spells = listedFor(def, packs);

  it('opens with the topic’s first grouping, under its headings', () => {
    expect(defaultGroup(def)).toBe('level');
    const { sections } = sectionsOf(def, spells, { ...base, group: 'level' });
    expect(sections.map((s) => [s.key, s.heading, ids(s.items)])).toEqual([
      [
        'level-1',
        { key: 'level', values: { level: 1 } },
        ['srd-2014:spell/bless', 'srd-2014:spell/cure-wounds'],
      ],
    ]);
  });

  it('orders by the topic’s own sort, the name breaking a tie', () => {
    // Bless is an enchantment, Cure Wounds an evocation: "enchantment" comes first.
    const { sections } = sectionsOf(def, spells, { ...base, sort: 'school' });
    expect(ids(sections[0]?.items ?? [])).toEqual([
      'srd-2014:spell/bless',
      'srd-2014:spell/cure-wounds',
    ]);
  });

  it('narrows by the topic’s filter, and shows an entry the filter has no value for', () => {
    const only = (school: string) =>
      sectionsOf(def, spells, { ...base, filters: { school } }).sections.flatMap((s) =>
        ids(s.items),
      );
    // Cure Wounds is the evocation; Bless has no value and stays.
    expect(only('evocation')).toEqual(['srd-2014:spell/bless', 'srd-2014:spell/cure-wounds']);
    expect(only('abjuration')).toEqual(['srd-2014:spell/bless']);
    expect(only('')).toEqual(['srd-2014:spell/bless', 'srd-2014:spell/cure-wounds']);
  });
});

describe('CONT-18 a search', () => {
  const classes = ofTopic('classes');
  const classDef = topicDef('classes');
  const found = (choices: Partial<Choices>) =>
    sectionsOf(classDef, classes, { ...base, ...choices });

  it('lists the best match first as one list with no heading, whatever the grouping', () => {
    const { sections, count } = found({ query: 'wizard', group: GROUP_SOURCE });
    expect(count).toBe(2);
    expect(sections).toHaveLength(1);
    expect(sections[0]?.heading).toBeUndefined();
    expect(ids(sections[0]?.items ?? [])).toEqual([
      'srd-2014:class/wizard',
      'srd-2024:class/wizard',
    ]);
  });

  it('finds a name by its start, case and a slip, in the narrowed list only', () => {
    expect(found({ query: 'PALA' }).count).toBe(2);
    expect(ids(found({ query: 'palidin' }).sections[0]?.items ?? [])).toEqual([
      'srd-2014:class/paladin',
      'srd-2024:class/paladin',
    ]);
    expect(ids(found({ query: 'wiz', edition: '2024' }).sections[0]?.items ?? [])).toEqual([
      'srd-2024:class/wizard',
    ]);
  });

  it('gives nothing for a name no entry has, and ignores a query of blanks', () => {
    expect(found({ query: 'zzzz' })).toEqual({ sections: [], count: 0 });
    expect(found({ query: '   ' }).count).toBe(6);
  });

  it('reads names from the first filled language', () => {
    expect(nameOf({ name: { ru: 'Маг' } } as never)).toBe('Маг');
    expect(nameOf({ name: { en: 'Mage', ru: 'Маг' } } as never)).toBe('Mage');
  });
});
