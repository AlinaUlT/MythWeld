import { describe, expect, it } from 'vitest';
import type { AppEntity } from '../src/content/packs';
import i18n from '../src/i18n';
import { type Choices, type Listed, SORT_NAME, sectionsOf } from '../src/library/list';
import { type TopicText, topicDef } from '../src/library/topic';

// CONT-47: the Backgrounds topic. The entries are made up here, one for each case the topic tells
// apart: a 2014 shape (two fixed skills, two languages to pick, a feature) and a 2024 shape (three
// abilities to spread, a feat, two fixed skills, one tool to pick). Every expected value is written
// by hand from those entries, not from the page.

const e = (value: unknown) => value as unknown as AppEntity;

const pack: AppEntity[] = [
  e({ id: 'p:skill/insight', type: 'skill', key: 'insight', name: { en: 'Insight' } }),
  e({ id: 'p:skill/religion', type: 'skill', key: 'religion', name: { en: 'Religion' } }),
  e({ id: 'p:skill/athletics', type: 'skill', key: 'athletics', name: { en: 'Athletics' } }),
  e({ id: 'p:ability/str', type: 'ability', key: 'str', name: { en: 'Strength' } }),
  e({ id: 'p:ability/dex', type: 'ability', key: 'dex', name: { en: 'Dexterity' } }),
  e({ id: 'p:feat/alert', type: 'feat', name: { en: 'Alert' } }),
  e({ id: 'p:feature/shelter', type: 'feature', name: { en: 'Shelter of the Faithful' } }),
];

const acolyte = e({
  id: 'p:background/acolyte',
  type: 'background',
  ruleset: '2014',
  name: { en: 'Acolyte' },
  grants: [
    { id: 'skills', kind: 'proficiency', category: 'skill', fixed: ['insight', 'religion'] },
    {
      id: 'languages',
      kind: 'proficiency',
      category: 'language',
      choose: { count: 2, from: { type: 'language' } },
    },
    { id: 'feature', kind: 'entity', fixed: ['p:feature/shelter'] },
  ],
});
const soldier = e({
  id: 'p:background/soldier',
  type: 'background',
  ruleset: '2024',
  name: { en: 'Soldier' },
  grants: [
    { id: 'a', kind: 'abilityScore', mode: 'distribute', from: ['str', 'dex'], patterns: [[2, 1]] },
    { id: 'feat', kind: 'entity', fixed: ['p:feat/alert'] },
    { id: 'skills', kind: 'proficiency', category: 'skill', fixed: ['athletics', 'zzz'] },
    { id: 'tools', kind: 'proficiency', category: 'tool', choose: { count: 1, from: ['dice'] } },
  ],
});
const bare = e({
  id: 'p:background/bare',
  type: 'background',
  ruleset: '2014',
  name: { en: 'Bare' },
});

const listed = (entity: AppEntity): Listed => ({
  entity,
  pack: { pack: { id: 'p', title: { en: 'P' }, entities: pack } } as unknown as Listed['pack'],
});

const def = topicDef('backgrounds');
const base: Choices = {
  query: '',
  edition: '',
  group: 'none',
  sort: SORT_NAME,
  filters: {},
};
const say = ({ key, values }: TopicText) =>
  i18n.t(key as never, { ns: def.ns, ...values } as never) as unknown as string;
const rows = (entity: AppEntity) =>
  (def.properties?.(entity, pack) ?? []).map((r) => [say(r.label), say(r.value)]);

describe('CONT-47 the Backgrounds topic', () => {
  it('lists backgrounds only, A to Z, in one section', () => {
    expect([soldier, acolyte, pack[0] as AppEntity].filter(def.includes)).toEqual([
      soldier,
      acolyte,
    ]);
    const { sections, count } = sectionsOf(def, [soldier, acolyte].map(listed), base);
    expect(count).toBe(2);
    expect(sections[0]?.items.map((each) => each.entity.name.en)).toEqual(['Acolyte', 'Soldier']);
  });

  it('names the fixed skills on the card from the entry pack, and nothing when it has none', () => {
    // CONT-113: a key the pack has no skill for ('zzz') shows as it is.
    expect(say(def.secondLine?.(acolyte, pack) as TopicText)).toBe('Insight, Religion');
    expect(say(def.secondLine?.(soldier, pack) as TopicText)).toBe('Athletics, zzz');
    expect(def.secondLine?.(bare, pack)).toBeUndefined();
    expect(def.secondLine?.(pack[0] as AppEntity, pack)).toBeUndefined();
  });

  it('gives a type line only to a background', () => {
    expect(say(def.typeLine?.(acolyte) as TopicText)).toBe('Background');
    expect(def.typeLine?.(pack[0] as AppEntity)).toBeUndefined();
  });

  it('boxes a 2014 background: skills, languages to pick, feature', () => {
    expect(rows(acolyte)).toEqual([
      ['Feature', 'Shelter of the Faithful'],
      ['Skills', 'Insight, Religion'],
      ['Languages', 'Choose 2'],
    ]);
  });

  it('boxes a 2024 background: abilities, feat, skills with an unknown key, a tool to pick', () => {
    expect(rows(soldier)).toEqual([
      ['Ability scores', 'Strength, Dexterity'],
      ['Feat', 'Alert'],
      ['Skills', 'Athletics, zzz'],
      ['Tools', 'Choose 1'],
    ]);
  });

  it('boxes nothing for a background with no grants, and for an entry that is not one', () => {
    expect(rows(bare)).toEqual([]);
    expect(rows(pack[0] as AppEntity)).toEqual([]);
  });

  it('says fixed names and a pick together', () => {
    const mixed = e({
      id: 'p:background/mixed',
      type: 'background',
      ruleset: '2014',
      name: { en: 'Mixed' },
      grants: [
        {
          id: 's',
          kind: 'proficiency',
          category: 'skill',
          fixed: ['insight'],
          choose: { count: 1, from: ['religion'] },
        },
      ],
    });
    expect(rows(mixed)).toEqual([['Skills', 'Insight, and choose 1']]);
  });

  it('ignores an entity grant that names a missing entry, and a fixed ability grant names its stats', () => {
    const odd = e({
      id: 'p:background/odd',
      type: 'background',
      ruleset: '2014',
      name: { en: 'Odd' },
      grants: [
        { id: 'g', kind: 'entity', fixed: ['p:feat/missing'] },
        { id: 'a', kind: 'abilityScore', mode: 'fixed', values: { str: 1 } },
      ],
    });
    expect(rows(odd)).toEqual([['Ability scores', 'Strength']]);
  });
});
