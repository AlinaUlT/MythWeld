import { describe, expect, it } from 'vitest';
import { type AppEntity, installBuiltInPacks } from '../src/content/packs';
import '../src/i18n';
import i18n from '../src/i18n';
import { type Choices, type Listed, sectionsOf } from '../src/library/list';
import { topicDef } from '../src/library/topic';

// CONT-52: the Monsters topic. The built-in packs hold no monsters until CONT-61, so the entries are
// written here, in the shape the import gives them (CONT-20): a `monster`. Control values: the
// Goblin of SRD 5.1 (CR 1/4, 50 XP, AC 15, 7 (2d6) hit points, walks 30), the Adult Red Dragon (CR 17,
// 18,000 XP, AC 19, 256 (19d12), walks 40, climbs 40, flies 80, legendary actions, lair) and the
// Giant Rat (CR 1/8, 25 XP, AC 12, 7 (2d6)); the SRD 5.2.1 Wolf is Medium, beast.

const { packs } = installBuiltInPacks();
const def = topicDef('monsters');
const none: Choices = {
  query: '',
  edition: '',
  off: [],
  group: 'rating',
  sort: 'name',
  filters: {},
};
const monster = (name: string, extra: Record<string, unknown>): AppEntity =>
  ({
    id: `hb:monster/${name.toLowerCase().replace(/ /g, '-')}`,
    type: 'monster',
    ruleset: '2014',
    name: { en: name },
    source: { kind: 'custom' },
    size: ['medium'],
    creatureType: 'humanoid',
    armorClass: [{ value: 10 }],
    hitPoints: { average: 1, formula: '1d4' },
    speed: { walk: 30 },
    scores: { str: 10 },
    challengeRating: 0,
    ...extra,
  }) as unknown as AppEntity;
const goblin = monster('Goblin', {
  armorClass: [{ value: 15 }],
  hitPoints: { average: 7, formula: '2d6' },
  challengeRating: 0.25,
  xp: 50,
});
const rat = monster('Giant Rat', {
  size: ['small'],
  creatureType: 'beast',
  armorClass: [{ value: 12 }],
  hitPoints: { average: 7, formula: '2d6' },
  challengeRating: 0.125,
  xp: 25,
});
const dragon = monster('Adult Red Dragon', {
  size: ['huge'],
  creatureType: 'dragon',
  armorClass: [{ value: 19 }],
  hitPoints: { average: 256, formula: '19d12' },
  speed: { walk: 40, climb: 40, fly: 80 },
  challengeRating: 17,
  xp: 18000,
  xpInLair: 20000,
  legendaryActions: [{ name: { en: 'Detect' }, text: { en: 'Makes a check.' } }],
});
const wolf = monster('Wolf', { ruleset: '2024', size: ['medium'], creatureType: 'beast' });
const either = monster('Bandit Captain', { size: ['medium', 'small'], challengeRating: 2 });
const rock = monster('Rock', { type: 'item' });
const listed = (entities: AppEntity[]): Listed[] =>
  entities.filter(def.includes).map((entity) => ({ entity, pack: packs[0] as Listed['pack'] }));
const t = (text: { key: string; values?: Record<string, unknown> } | undefined) =>
  text === undefined
    ? undefined
    : i18n.t(text.key as never, { ns: 'libMonsters', ...text.values } as never);

describe('CONT-52 the Monsters topic', () => {
  it('lists the monsters and nothing else', () => {
    expect([goblin, rock, dragon].filter(def.includes)).toEqual([goblin, dragon]);
  });

  it('groups by challenge rating from the lowest, the fractions in words', () => {
    const { sections } = sectionsOf(def, listed([dragon, goblin, rat, either]), none);
    expect(sections.map((s) => s.key)).toEqual(['1/8', '1/4', '2', '17']);
    expect(t(def.groupings?.[0]?.of(goblin).heading)).toBe('CR 1/4');
  });

  it('groups by creature type and by size, the smallest size first', () => {
    const byType = sectionsOf(def, listed([dragon, goblin, rat]), {
      ...none,
      group: 'creatureType',
    });
    expect(byType.sections.map((s) => s.key)).toEqual(['beast', 'dragon', 'humanoid']);
    const bySize = sectionsOf(def, listed([dragon, goblin, rat]), { ...none, group: 'size' });
    expect(bySize.sections.map((s) => s.key)).toEqual(['small', 'medium', 'huge']);
  });

  it('says the rating, sizes and type on the card and in the type line', () => {
    expect(t(def.secondLine?.(goblin))).toBe('CR 1/4 · Medium Humanoid');
    expect(t(def.secondLine?.(either))).toBe('CR 2 · Medium, Small Humanoid');
    expect(t(def.typeLine?.(dragon))).toBe('Huge Dragon');
    expect(def.secondLine?.(rock)).toBeUndefined();
  });

  it('marks legendary actions and a lair', () => {
    expect(def.markersOf?.(dragon)).toEqual(['legendary', 'lair']);
    expect(def.markersOf?.(goblin)).toEqual([]);
    expect(def.markers?.map((m) => m.id)).toEqual(['legendary', 'lair']);
  });

  it('boxes rating with XP, armor class, hit points and each speed', () => {
    const rows = (entity: AppEntity) =>
      def.properties?.(entity, [])?.map((row) => [t(row.label), t(row.value)]);
    expect(rows(dragon)).toEqual([
      ['Challenge', '17 (18000 XP)'],
      ['Armor class', '19'],
      ['Hit points', '256 (19d12)'],
      ['Walking speed', '40 ft.'],
      ['Flying speed', '80 ft.'],
      ['Climbing speed', '40 ft.'],
    ]);
    expect(rows(goblin)?.[0]).toEqual(['Challenge', '1/4 (50 XP)']);
    expect(rows(wolf)?.[0]).toEqual(['Challenge', '0']);
    expect(def.properties?.(rock, [])).toEqual([]);
  });

  it('sorts by hit points and armor class, the highest first', () => {
    const all = listed([goblin, dragon, rat]);
    const ids = (sort: string) =>
      sectionsOf(def, all, { ...none, group: 'none', sort }).sections.flatMap((s) =>
        s.items.map(({ entity }) => entity.id),
      );
    expect(ids('hitPoints')[0]).toBe('hb:monster/adult-red-dragon');
    expect(ids('armorClass')).toEqual([
      'hb:monster/adult-red-dragon',
      'hb:monster/goblin',
      'hb:monster/giant-rat',
    ]);
  });

  it('narrows by creature type and by size, a two-size monster under both', () => {
    const all = listed([goblin, rat, dragon, either]);
    expect(sectionsOf(def, all, { ...none, filters: { creatureType: 'beast' } }).count).toBe(1);
    expect(sectionsOf(def, all, { ...none, filters: { size: 'small' } }).count).toBe(2);
    expect(sectionsOf(def, all, { ...none, filters: { size: 'medium' } }).count).toBe(2);
  });
});
