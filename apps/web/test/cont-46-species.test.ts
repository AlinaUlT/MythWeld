import { describe, expect, it } from 'vitest';
import type { AppEntity } from '../src/content/packs';
import i18n from '../src/i18n';
import { type Choices, type Listed, narrowed, SORT_NAME, sectionsOf } from '../src/library/list';
import { filterValues, type TopicFilter, type TopicText, topicDef } from '../src/library/topic';

// CONT-46: the Species topic. The entries are made up here from the two SRDs' own lines: the 2014
// dwarf is medium with a walking speed of 25 and no creature type in the pack; the 2024 human is
// medium or small, walks 30 and is a humanoid. A third, invented species flies and burrows.

const species = (
  id: string,
  ruleset: '2014' | '2024',
  name: string,
  over: { size: string[]; speed: Record<string, number>; creatureType?: string },
): Listed => ({
  entity: { id, type: 'species', ruleset, name: { en: name }, ...over } as unknown as AppEntity,
  pack: { pack: { id: 'p', title: { en: 'P' }, entities: [] } } as unknown as Listed['pack'],
});

const dwarf = species('p:species/dwarf', '2014', 'Dwarf', {
  size: ['medium'],
  speed: { walk: 25 },
});
const human = species('p:species/human', '2024', 'Human', {
  size: ['medium', 'small'],
  speed: { walk: 30 },
  creatureType: 'humanoid',
});
const bird = species('p:species/bird', '2024', 'Bird', {
  size: ['small'],
  speed: { walk: 20, fly: 40, burrow: 10 },
});
const all = [human, bird, dwarf];

const def = topicDef('species');
const base: Choices = {
  query: '',
  edition: '',
  off: [],
  group: 'edition',
  sort: SORT_NAME,
  filters: {},
};
const say = ({ key, values }: TopicText) =>
  i18n.t(key as never, { ns: def.ns, ...values } as never) as unknown as string;
const names = (listed: readonly Listed[]) => listed.map(({ entity }) => entity.name.en);

describe("CONT-46 the Species topic groups by edition, in that edition's word", () => {
  it('opens with Races (2014) first, then Species (2024)', () => {
    expect(def.groupings?.[0]?.id).toBe('edition');
    const { sections, count } = sectionsOf(def, all, base);
    expect(count).toBe(3);
    expect(sections.map((s) => (s.heading && 'key' in s.heading ? say(s.heading) : ''))).toEqual([
      'Races (2014)',
      'Species (2024)',
    ]);
    expect(sections.map((s) => names(s.items))).toEqual([['Dwarf'], ['Bird', 'Human']]);
  });

  it('can group by size, smallest first, and sort by walking speed, fastest first', () => {
    const { sections } = sectionsOf(def, all, { ...base, group: 'size' });
    expect(sections.map((s) => names(s.items))).toEqual([['Bird'], ['Dwarf', 'Human']]);
    const sorted = sectionsOf(def, all, { ...base, group: 'none', sort: 'speed' });
    expect(names(sorted.sections[0]?.items ?? [])).toEqual(['Human', 'Dwarf', 'Bird']);
  });

  it('shows one edition when the person picks it', () => {
    expect(names(narrowed(def, all, { ...base, edition: '2014' }))).toEqual(['Dwarf']);
  });
});

describe('CONT-46 the card and the window', () => {
  it('says size and walking speed on the card', () => {
    expect(say(def.secondLine?.(dwarf.entity) as TopicText)).toBe('Medium · 25 ft.');
    expect(say(def.secondLine?.(human.entity) as TopicText)).toBe('Medium, Small · 30 ft.');
  });

  it("says the edition's word in the type line", () => {
    expect(say(def.typeLine?.(dwarf.entity) as TopicText)).toBe('Race, 2014 rules');
    expect(say(def.typeLine?.(human.entity) as TopicText)).toBe('Species, 2024 rules');
  });

  it('lists size, every speed the species has, and its creature type when it has one', () => {
    const rows = (each: Listed) =>
      (def.properties?.(each.entity, []) ?? []).map((p) => [say(p.label), say(p.value)]);
    expect(rows(dwarf)).toEqual([
      ['Size', 'Medium'],
      ['Walking speed', '25 ft.'],
    ]);
    expect(rows(human)).toEqual([
      ['Size', 'Medium, Small'],
      ['Walking speed', '30 ft.'],
      ['Creature type', 'Humanoid'],
    ]);
    expect(rows(bird).map(([label]) => label)).toEqual([
      'Size',
      'Walking speed',
      'Flying speed',
      'Burrowing speed',
    ]);
  });

  it('says nothing for an entry that is not a species', () => {
    const other = {
      id: 'p:spell/x',
      type: 'spell',
      ruleset: '2014',
      name: { en: 'X' },
    } as unknown as AppEntity;
    expect(def.secondLine?.(other)).toBeUndefined();
    expect(def.properties?.(other, [])).toEqual([]);
  });
});

describe('CONT-46 the filters', () => {
  const filter = (id: string): TopicFilter => {
    const found = (def.filters ?? []).find((f) => f.id === id);
    if (found === undefined) throw new Error(`no filter ${id}`);
    return found;
  };
  it('narrows by size; a species of two sizes matches either', () => {
    expect(filterValues(filter('size'), human.entity).map((v) => v.value)).toEqual([
      'medium',
      'small',
    ]);
    expect(names(narrowed(def, all, { ...base, filters: { size: 'small' } }))).toEqual([
      'Human',
      'Bird',
    ]);
  });

  it('narrows by creature type; a species with none is shown', () => {
    expect(filterValues(filter('creatureType'), dwarf.entity)).toEqual([]);
    expect(names(narrowed(def, all, { ...base, filters: { creatureType: 'humanoid' } }))).toEqual([
      'Human',
      'Bird',
      'Dwarf',
    ]);
  });
});
