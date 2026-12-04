import { describe, expect, it } from 'vitest';
import { type AppEntity, installBuiltInPacks } from '../src/content/packs';
import '../src/i18n';
import { type Choices, type Listed, sectionsOf } from '../src/library/list';
import { topicDef } from '../src/library/topic';

// CONT-49: the Armor, Weapons and Items topics. The entries are written here, in the shape the
// import gives them (CONT-13, CONT-70); control values are the ones written in each entry.

const { packs } = installBuiltInPacks();
const armorDef = topicDef('armor');
const weaponDef = topicDef('weapons');
const itemDef = topicDef('items');
const none = (group: string): Choices => ({
  query: '',
  edition: '',
  off: [],
  group,
  sort: 'name',
  filters: {},
});
const make = (name: string, extra: Record<string, unknown>): AppEntity =>
  ({
    id: `hb:item/${name.toLowerCase()}`,
    type: 'item',
    ruleset: '2024',
    name: { en: name },
    source: { kind: 'custom' },
    category: 'gear',
    ...extra,
  }) as unknown as AppEntity;
const listed = (def: { includes: (e: AppEntity) => boolean }, entities: AppEntity[]): Listed[] =>
  entities.filter(def.includes).map((entity) => ({ entity, pack: packs[0] as Listed['pack'] }));

const plate = make('Plate', {
  category: 'armor',
  cost: { amount: 1500, unit: 'gp' },
  weight: 65,
  armor: {
    group: 'heavy',
    baseAC: 18,
    dexCap: 0,
    strRequirement: 15,
    stealthDisadvantage: true,
    donMinutes: 10,
    doffMinutes: 5,
  },
});
const leather = make('Leather', {
  category: 'armor',
  armor: { group: 'light', baseAC: 11, dexCap: null },
});
const breastplate = make('Breastplate', {
  category: 'armor',
  armor: { group: 'medium', baseAC: 14, dexCap: 2 },
});
const buckler = make('Buckler', { category: 'shield' });
const sword = make('Longsword', {
  category: 'weapon',
  cost: { amount: 15, unit: 'gp' },
  weight: 3,
  weapon: {
    group: 'martial',
    kind: 'melee',
    damage: { formula: '1d8', type: 'slashing' },
    versatile: '1d10',
    properties: ['versatile'],
  },
});
const dagger = make('Dagger', {
  category: 'weapon',
  weapon: {
    group: 'simple',
    kind: 'melee',
    damage: { formula: '1d4', type: 'piercing' },
    range: { normal: 5 },
    throwRange: { normal: 20, long: 60 },
  },
});
const bow = make('Shortbow', {
  category: 'weapon',
  weapon: {
    group: 'simple',
    kind: 'ranged',
    damage: { formula: '1d6', type: 'piercing' },
    range: { normal: 80, long: 320 },
  },
});
const magicSword = make('Sword+1', {
  category: 'weapon',
  weapon: { group: 'martial', kind: 'melee' },
  magic: { rarity: 'uncommon', bonus: 1 },
});
const rope = make('Rope', { category: 'gear', cost: { amount: 1, unit: 'gp' }, weight: 5 });
const horse = make('Horse', {
  category: 'transport',
  quantity: 1,
  transport: { speed: { amount: 60, per: 'round' }, capacity: 480 },
});
const thieves = make('Thieves', { category: 'tool', tool: { ability: 'dex' } });
const odd = make('Odd', { category: 'mine' });
const rows = (def: typeof armorDef, entity: AppEntity) =>
  def.properties?.(entity, [])?.map((row) => [row.label.key, row.value.key, row.value.values]);

describe('CONT-49 what each topic lists', () => {
  it('splits plain items between the three topics, and leaves magic ones out', () => {
    const all = [plate, buckler, sword, magicSword, rope, horse];
    expect(all.filter(armorDef.includes)).toEqual([plate, buckler]);
    expect(all.filter(weaponDef.includes)).toEqual([sword]);
    expect(all.filter(itemDef.includes)).toEqual([rope, horse]);
  });
});

describe('CONT-49 the Armor topic', () => {
  it('groups light, medium, heavy, shield, and a pack group after', () => {
    const order = [leather, breastplate, plate, buckler].map(
      (e) => armorDef.groupings?.[0]?.of(e).order,
    );
    expect(order).toEqual([0, 1, 2, 3]);
    const { sections } = sectionsOf(
      armorDef,
      listed(armorDef, [buckler, plate, leather, breastplate]),
      none('group'),
    );
    expect(sections.map((s) => s.key)).toEqual(['light', 'medium', 'heavy', 'shield']);
  });

  it('says the armor class on the card by how Dexterity counts', () => {
    expect(armorDef.secondLine?.(leather)).toEqual({ key: 'ac.dex', values: { base: 11 } });
    expect(armorDef.secondLine?.(breastplate)).toEqual({
      key: 'ac.dexMax',
      values: { base: 14, max: 2 },
    });
    expect(armorDef.secondLine?.(plate)).toEqual({ key: 'ac.flat', values: { base: 18 } });
    expect(armorDef.secondLine?.(buckler)?.key).toBe('group.shield');
  });

  it('marks the Strength requirement and the stealth disadvantage', () => {
    expect(armorDef.markersOf?.(plate)).toEqual(['strength', 'stealth']);
    expect(armorDef.markersOf?.(leather)).toEqual([]);
    expect(armorDef.markers?.map((m) => m.id)).toEqual(['strength', 'stealth']);
  });

  it('boxes the rows the armor has', () => {
    expect(rows(armorDef, plate)?.map((r) => r[0])).toEqual([
      'property.ac',
      'property.strength',
      'property.stealth',
      'property.don',
      'property.doff',
      'property.cost',
      'property.weight',
    ]);
    expect(rows(armorDef, plate)?.[5]).toEqual([
      'property.cost',
      'cost.value',
      { amount: 1500, unit: 'gp' },
    ]);
    expect(rows(armorDef, buckler)).toEqual([]);
  });

  it('narrows by group', () => {
    const all = listed(armorDef, [leather, plate, buckler]);
    const choices = { ...none('group'), filters: { group: 'heavy' } };
    expect(sectionsOf(armorDef, all, choices).count).toBe(1);
  });
});

describe('CONT-49 the Weapons topic', () => {
  it('groups by group and kind in order', () => {
    const { sections } = sectionsOf(
      weaponDef,
      listed(weaponDef, [sword, bow, dagger]),
      none('group'),
    );
    expect(sections.map((s) => s.key)).toEqual(['simple-melee', 'simple-ranged', 'martial-melee']);
  });

  it('says the damage on the card and the kind on the type line', () => {
    expect(weaponDef.secondLine?.(sword)).toEqual({
      key: 'damage.value',
      values: { formula: '1d8', type: 'slashing' },
    });
    expect(weaponDef.typeLine?.(bow)?.key).toBe('typeLine.simple-ranged');
  });

  it('marks versatile and thrown weapons', () => {
    expect(weaponDef.markersOf?.(sword)).toEqual(['versatile']);
    expect(weaponDef.markersOf?.(dagger)).toEqual(['thrown']);
    expect(weaponDef.markersOf?.(bow)).toEqual([]);
  });

  it('boxes damage, ranges, properties, cost and weight', () => {
    expect(rows(weaponDef, sword)?.map((r) => r[0])).toEqual([
      'property.damage',
      'property.versatile',
      'property.properties',
      'property.cost',
      'property.weight',
    ]);
    expect(rows(weaponDef, dagger)?.slice(1)).toEqual([
      ['property.range', 'distance.feet', { feet: 5 }],
      ['property.throwRange', 'distance.range', { normal: 20, long: 60 }],
    ]);
    expect(rows(weaponDef, sword)?.[2]?.[2]).toEqual({ list: 'versatile' });
  });

  it('narrows by group, kind, damage type and property', () => {
    const all = listed(weaponDef, [sword, dagger, bow]);
    const count = (filters: Record<string, string>) =>
      sectionsOf(weaponDef, all, { ...none('group'), filters }).count;
    expect(count({ group: 'simple' })).toBe(2);
    expect(count({ kind: 'ranged' })).toBe(1);
    expect(count({ damage: 'piercing' })).toBe(2);
    expect(count({ property: 'versatile' })).toBe(1);
    expect(count({ property: 'none' })).toBe(2);
  });
});

describe('CONT-49 the Items topic', () => {
  it('groups by category in order, a pack category after', () => {
    const { sections } = sectionsOf(
      itemDef,
      listed(itemDef, [horse, odd, thieves, rope]),
      none('category'),
    );
    expect(sections.map((s) => s.key)).toEqual(['gear', 'tool', 'transport', 'mine']);
  });

  it('says the cost on the card', () => {
    expect(itemDef.secondLine?.(rope)).toEqual({
      key: 'cost.value',
      values: { amount: 1, unit: 'gp' },
    });
    expect(itemDef.secondLine?.(thieves)).toBeUndefined();
  });

  it('boxes cost, weight, pieces, tool ability and transport', () => {
    expect(rows(itemDef, rope)?.map((r) => r[0])).toEqual(['property.cost', 'property.weight']);
    expect(rows(itemDef, thieves)).toEqual([['property.ability', 'list.value', { list: 'dex' }]]);
    expect(rows(itemDef, horse)).toEqual([
      ['property.quantity', 'quantity.value', { quantity: 1 }],
      ['property.speed', 'speed.round', { feet: 60 }],
      ['property.capacity', 'weight.value', { weight: 480 }],
    ]);
  });

  it('narrows by category', () => {
    const all = listed(itemDef, [rope, horse]);
    const choices = { ...none('category'), filters: { category: 'transport' } };
    expect(sectionsOf(itemDef, all, choices).count).toBe(1);
  });
});
