import { describe, expect, it } from 'vitest';
import { type AppEntity, installBuiltInPacks } from '../src/content/packs';
import '../src/i18n';
import { type Choices, type Listed, sectionsOf } from '../src/library/list';
import { topicDef } from '../src/library/topic';

// CONT-50: the Magic items topic. The built-in packs hold no magic items until CONT-61, so the
// entries are written here, in the shape the import gives them (CONT-13): an `item` with `magic`.

const { packs } = installBuiltInPacks();
const def = topicDef('magic-items');
const none: Choices = {
  query: '',
  edition: '',
  off: [],
  group: 'rarity',
  sort: 'name',
  filters: {},
};
const item = (name: string, extra: Record<string, unknown>): AppEntity =>
  ({
    id: `hb:item/${name.toLowerCase()}`,
    type: 'item',
    ruleset: '2024',
    name: { en: name },
    source: { kind: 'custom' },
    category: 'gear',
    ...extra,
  }) as unknown as AppEntity;
const plain = item('Rope', {});
const ring = item('Ring', { magic: { rarity: 'rare', attunement: true } });
const wand = item('Wand', { magic: { rarity: 'uncommon', attunement: { en: 'a wizard' } } });
const blade = item('Blade', { magic: { rarity: 'very-rare', bonus: 3 } });
const odd = item('Odd', { magic: { rarity: 'mine' } });
const listed = (entities: AppEntity[]): Listed[] =>
  entities.filter(def.includes).map((entity) => ({ entity, pack: packs[0] as Listed['pack'] }));

describe('CONT-50 the Magic items topic', () => {
  it('lists the items with a magic block and none other', () => {
    expect([plain, ring, wand].filter(def.includes)).toEqual([ring, wand]);
  });

  it('groups by rarity, the table order first and a pack rarity after', () => {
    const order = [wand, ring, blade, odd].map((entity) => def.groupings?.[0]?.of(entity).order);
    expect(order).toEqual([1, 2, 3, 7]);
    const { sections } = sectionsOf(def, listed([odd, ring, blade, wand]), none);
    expect(sections.map((s) => s.key)).toEqual(['uncommon', 'rare', 'very-rare', 'mine']);
  });

  it('marks the rarity, and the attunement when the item needs it', () => {
    expect(def.markersOf?.(ring)).toEqual(['rare', 'attune']);
    expect(def.markersOf?.(wand)).toEqual(['uncommon', 'attune']);
    expect(def.markersOf?.(blade)).toEqual(['very-rare']);
    expect(def.markersOf?.(odd)).toEqual([]);
    expect(def.markersOf?.(plain)).toEqual([]);
    expect(def.markers?.map((m) => m.id)).toEqual([
      'common',
      'uncommon',
      'rare',
      'very-rare',
      'legendary',
      'artifact',
      'varies',
      'attune',
    ]);
  });

  it('says the rarity on the card and the type line, with who may attune', () => {
    expect(def.secondLine?.(odd)).toEqual({ key: 'rarity.mine', values: { defaultValue: 'mine' } });
    expect(def.typeLine?.(blade)?.key).toBe('typeLine.plain');
    expect(def.typeLine?.(ring)?.key).toBe('typeLine.attune');
    expect(def.typeLine?.(wand)).toEqual({
      key: 'typeLine.attuneBy',
      values: { rarity: 'uncommon', defaultValue: 'uncommon', who: 'a wizard' },
    });
  });

  it('boxes rarity, attunement and bonus rows', () => {
    const rows = (entity: AppEntity) =>
      def.properties?.(entity, [])?.map((row) => [row.label.key, row.value.key, row.value.values]);
    expect(rows(blade)).toEqual([
      ['property.rarity', 'rarity.very-rare', { defaultValue: 'very-rare' }],
      ['property.bonus', 'property.bonusValue', { bonus: 3 }],
    ]);
    expect(rows(wand)?.[1]).toEqual(['property.attunement', 'attunement.by', { who: 'a wizard' }]);
    expect(rows(ring)?.[1]).toEqual(['property.attunement', 'attunement.yes', undefined]);
    expect(def.properties?.(plain, [])).toEqual([]);
  });

  it('narrows by rarity and by attunement', () => {
    const all = listed([ring, wand, blade]);
    expect(sectionsOf(def, all, { ...none, filters: { rarity: 'rare' } }).count).toBe(1);
    expect(sectionsOf(def, all, { ...none, filters: { attunement: 'yes' } }).count).toBe(2);
    expect(sectionsOf(def, all, { ...none, filters: { attunement: 'no' } }).count).toBe(1);
  });
});
