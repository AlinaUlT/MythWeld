import { describe, expect, it } from 'vitest';
import type { AppEntity } from '../src/content/packs';
import i18n from '../src/i18n';
import { type Choices, type Listed, narrowed, SORT_NAME, sectionsOf } from '../src/library/list';
import { filterValues, type TopicText, topicDef } from '../src/library/topic';

// CONT-43: the Spells topic. The spells are made up here, one for each case the topic tells apart;
// every expected value is written by hand from the SRD's own spell lines (Fire Bolt is a cantrip
// of evocation; Detect Magic is a divination, concentration and ritual, V S; Shield is an
// abjuration, one reaction, V S; Fireball is a level 3 evocation, V S M, one action).

// CONT-101: a school or a class is named by the entity its own pack holds for the key.
const named = (type: string, key: string, name: string) =>
  ({
    id: `p:${type}/${key}`,
    type,
    key,
    ruleset: '2014',
    name: { en: name },
  }) as unknown as AppEntity;
const cap = (key: string) => `${key.charAt(0).toUpperCase()}${key.slice(1)}`;
const packEntities: AppEntity[] = [
  ...['abjuration', 'divination', 'evocation', 'nothing'].map((k) =>
    named('spellSchool', k, cap(k)),
  ),
  ...['bard', 'cleric', 'sorcerer', 'wizard'].map((k) => named('class', k, cap(k))),
];

const spell = (
  id: string,
  name: string,
  over: {
    level: number;
    school: string;
    unit?: string;
    value?: number;
    v?: boolean;
    s?: boolean;
    m?: boolean;
    concentration?: boolean;
    ritual?: boolean;
    classes: string[];
  },
): Listed => ({
  entity: {
    id,
    type: 'spell',
    ruleset: '2014',
    name: { en: name },
    level: over.level,
    school: over.school,
    castingTime: { value: over.value ?? 1, unit: over.unit ?? 'action' },
    components: { v: over.v ?? true, s: over.s ?? true, ...(over.m ? { m: { en: 'x' } } : {}) },
    concentration: over.concentration ?? false,
    ritual: over.ritual ?? false,
    classes: over.classes,
  } as unknown as AppEntity,
  pack: {
    pack: { id: 'p', title: { en: 'P' }, entities: packEntities },
  } as unknown as Listed['pack'],
});

const fireBolt = spell('p:spell/fire-bolt', 'Fire Bolt', {
  level: 0,
  school: 'evocation',
  classes: ['sorcerer', 'wizard'],
});
const detectMagic = spell('p:spell/detect-magic', 'Detect Magic', {
  level: 1,
  school: 'divination',
  concentration: true,
  ritual: true,
  classes: ['bard', 'cleric', 'wizard'],
});
const shield = spell('p:spell/shield', 'Shield', {
  level: 1,
  school: 'abjuration',
  unit: 'reaction',
  classes: ['sorcerer', 'wizard'],
});
const fireball = spell('p:spell/fireball', 'Fireball', {
  level: 3,
  school: 'evocation',
  m: true,
  classes: ['sorcerer', 'wizard'],
});
const spells = [fireball, shield, detectMagic, fireBolt];

const def = topicDef('spells');
const base: Choices = {
  query: '',
  edition: '',
  group: 'level',
  sort: SORT_NAME,
  filters: {},
};
const say = ({ key, values }: TopicText) =>
  i18n.t(key as never, { ns: def.ns, ...values } as never) as unknown as string;
const names = (listed: readonly Listed[]) => listed.map(({ entity }) => entity.name.en);

describe('CONT-43 the Spells topic groups by level', () => {
  it('opens grouped by level, with Cantrips first, then Level 1 and Level 3', () => {
    expect(def.groupings?.[0]?.id).toBe('level');
    const { sections, count } = sectionsOf(def, spells, base);
    expect(count).toBe(4);
    expect(sections.map((s) => (s.heading && 'key' in s.heading ? say(s.heading) : ''))).toEqual([
      'Cantrips',
      'Level 1',
      'Level 3',
    ]);
    expect(sections.map((s) => names(s.items))).toEqual([
      ['Fire Bolt'],
      ['Detect Magic', 'Shield'],
      ['Fireball'],
    ]);
  });

  it('can group by school instead, and sort by level', () => {
    const { sections } = sectionsOf(def, spells, { ...base, group: 'school' });
    expect(
      sections.flatMap((s) => (s.heading && 'key' in s.heading ? [say(s.heading)] : [])),
    ).toHaveLength(3);
    const sorted = sectionsOf(def, spells, { ...base, group: 'none', sort: 'level' });
    expect(names(sorted.sections[0]?.items ?? [])).toEqual([
      'Fire Bolt',
      'Detect Magic',
      'Shield',
      'Fireball',
    ]);
  });
});

describe('CONT-43 the marks, the icon and the second line', () => {
  const marks = (each: Listed) => def.markersOf?.(each.entity);
  it('marks components, concentration and ritual', () => {
    expect(marks(fireBolt)).toEqual(['v', 's']);
    expect(marks(detectMagic)).toEqual(['v', 's', 'c', 'r']);
    expect(marks(fireball)).toEqual(['v', 's', 'm']);
    expect((def.markers ?? []).map((m) => say(m.symbol))).toEqual(['V', 'S', 'M', 'C', 'R']);
  });

  it('draws a different icon for a school, and a default for one it does not know', () => {
    expect(def.icon(fireBolt.entity)).toBe(def.icon(fireball.entity));
    expect(def.icon(fireBolt.entity)).not.toBe(def.icon(shield.entity));
    const odd = spell('p:spell/odd', 'Odd', { level: 1, school: 'nothing', classes: [] });
    expect(def.icon(odd.entity)).not.toBe(def.icon(shield.entity));
  });

  it('says the school on the card and the level and school in the window', () => {
    expect(say(def.secondLine?.(fireBolt.entity, packEntities) as TopicText)).toBe('Evocation');
    expect(say(def.typeLine?.(fireBolt.entity, packEntities) as TopicText)).toBe(
      'Cantrip, Evocation',
    );
    expect(say(def.typeLine?.(fireball.entity, packEntities) as TopicText)).toBe(
      'Level 3, Evocation',
    );
    expect(say(def.typeLine?.(detectMagic.entity, packEntities) as TopicText)).toBe(
      'Level 1, Divination (ritual)',
    );
  });

  it('says nothing for an entry that is not a spell', () => {
    const other = { id: 'p:x', type: 'feat', name: { en: 'X' } } as unknown as AppEntity;
    expect(def.secondLine?.(other)).toBeUndefined();
    expect(def.typeLine?.(other)).toBeUndefined();
    expect(def.markersOf?.(other)).toEqual([]);
    expect(def.groupings?.[0]?.of(other).order).toBe(0);
    expect(def.groupings?.[1]?.of(other).key).toBe('');
    for (const filter of def.filters ?? []) expect(filterValues(filter, other)).toEqual([]);
  });
});

describe('CONT-43 the filters', () => {
  const only = (id: string, value: string) =>
    names(narrowed(def, spells, { ...base, filters: { [id]: value } }));

  it('has the seven filters of SPEC §7.3', () => {
    expect((def.filters ?? []).map((f) => f.id)).toEqual([
      'level',
      'school',
      'class',
      'castingTime',
      'concentration',
      'ritual',
      'components',
    ]);
  });

  it('narrows by level and by school', () => {
    expect(only('level', '1')).toEqual(['Shield', 'Detect Magic']);
    expect(only('school', 'evocation')).toEqual(['Fireball', 'Fire Bolt']);
  });

  it('narrows by class, a spell matching any of its classes', () => {
    expect(only('class', 'bard')).toEqual(['Detect Magic']);
    expect(only('class', 'sorcerer')).toEqual(['Fireball', 'Shield', 'Fire Bolt']);
  });

  it('narrows by casting time, concentration, ritual and component', () => {
    expect(only('castingTime', '1-reaction')).toEqual(['Shield']);
    expect(only('concentration', 'yes')).toEqual(['Detect Magic']);
    expect(only('concentration', 'no')).toEqual(['Fireball', 'Shield', 'Fire Bolt']);
    expect(only('ritual', 'yes')).toEqual(['Detect Magic']);
    expect(only('components', 'm')).toEqual(['Fireball']);
    expect(only('components', 'v')).toHaveLength(4);
  });

  it('names each value in English', () => {
    const label = (id: string, each: Listed) =>
      filterValues(def.filters?.find((f) => f.id === id) as never, each.entity, packEntities).map(
        (v) => say(v.label),
      );
    expect(label('level', fireBolt)).toEqual(['Cantrips']);
    expect(label('castingTime', shield)).toEqual(['1 reaction']);
    expect(label('castingTime', fireball)).toEqual(['1 action']);
    expect(label('class', detectMagic)).toEqual(['Bard', 'Cleric', 'Wizard']);
    expect(label('components', fireball)).toEqual([
      'Verbal component',
      'Somatic component',
      'Material component',
    ]);
    expect(label('ritual', fireBolt)).toEqual(['No']);
  });
});
