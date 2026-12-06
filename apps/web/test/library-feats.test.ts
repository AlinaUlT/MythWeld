import { FIXTURE_PACKS } from '@grimoire/content';
import { describe, expect, it } from 'vitest';
import { type AppEntity, installBuiltInPacks } from '../src/content/packs';
import '../src/i18n';
import { type Choices, listedFor, sectionsOf } from '../src/library/list';
import { topicDef } from '../src/library/topic';

// CONT-48: the Feats topic. The mini-packs (SHEET-08) hold three SRD 5.2.1 feats: Alert and Savage
// Attacker (origin) and Defense (fighting style). The categories' order is SPEC §3.1's.

const { packs } = installBuiltInPacks(FIXTURE_PACKS);
const def = topicDef('feats');
const listed = listedFor(def, packs);
const none: Choices = {
  query: '',
  edition: '',
  group: 'category',
  sort: 'name',
  filters: {},
};
const feat = (extra: Record<string, unknown>): AppEntity =>
  ({
    id: 'hb:feat/x',
    type: 'feat',
    ruleset: '2024',
    name: { en: 'X' },
    source: { kind: 'custom' },
    ...extra,
  }) as unknown as AppEntity;
const keysOf = (entity: AppEntity) =>
  Object.fromEntries((def.groupings ?? []).map((g) => [g.id, g.of(entity)])) as Record<
    string,
    { key: string; order: number }
  >;

describe('CONT-48 the Feats topic', () => {
  it('lists the three feats and groups them by category in SPEC order', () => {
    expect(listed.map(({ entity }) => entity.id).sort()).toEqual([
      'srd-2024:feat/alert',
      'srd-2024:feat/defense',
      'srd-2024:feat/savage-attacker',
    ]);
    const { sections, count } = sectionsOf(def, listed, none);
    expect(count).toBe(3);
    expect(sections.map((s) => [s.key, s.items.length])).toEqual([
      ['origin', 2],
      ['fightingStyle', 1],
    ]);
  });

  it('orders origin, general, fighting style, epic boon, another category, none', () => {
    const order = ['origin', 'general', 'fightingStyle', 'epicBoon', 'mine', undefined].map(
      (category) => keysOf(feat({ category })).category?.order,
    );
    expect(order).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('says the category on the card and in the type line', () => {
    const origin = feat({ category: 'origin' });
    expect(def.secondLine?.(origin)).toEqual({
      key: 'category.origin',
      values: { defaultValue: 'origin' },
    });
    expect(def.typeLine?.(origin)).toEqual({ key: 'typeLine.category.origin' });
    expect(def.typeLine?.(feat({ category: 'mine' }))).toEqual({
      key: 'typeLine.other',
      values: { category: 'mine' },
    });
    expect(def.typeLine?.(feat({}))).toEqual({ key: 'typeLine.plain' });
    expect(def.secondLine?.(feat({}))).toEqual({ key: 'category.none' });
  });

  it('narrows by category', () => {
    const { count } = sectionsOf(def, listed, { ...none, filters: { category: 'fightingStyle' } });
    expect(count).toBe(1);
  });

  it('boxes a prerequisite per row, naming an ability from the pack, and the repeat', () => {
    const pack = [
      { id: 'p:ability/str', type: 'ability', key: 'str', name: { en: 'Strength' } },
      { id: 'p:feature/a', type: 'feature', name: { en: 'Spellcasting' } },
    ] as unknown as AppEntity[];
    const rows = def.properties?.(
      feat({
        repeatable: true,
        prerequisites: [
          { kind: 'ability', key: 'str', min: 13 },
          { kind: 'level', min: 4 },
          { kind: 'entity', id: 'p:feature/a' },
          { kind: 'entity', id: 'p:feature/gone' },
          { kind: 'featureNamed', name: 'Fighting Style' },
        ],
      }),
      pack,
    );
    expect(rows?.map((row) => [row.label.key, row.value.key, row.value.values])).toEqual([
      ['prerequisite.label', 'prerequisite.ability', { name: 'Strength', min: 13 }],
      ['prerequisite.label', 'prerequisite.level', { min: 4 }],
      ['prerequisite.label', 'prerequisite.entity', { name: 'Spellcasting' }],
      ['prerequisite.label', 'prerequisite.missing', { id: 'p:feature/gone' }],
      ['prerequisite.label', 'prerequisite.feature', { name: 'Fighting Style' }],
      ['repeatable.label', 'repeatable.yes', undefined],
    ]);
    expect(def.properties?.(feat({}), [])).toEqual([]);
  });

  it('CONT-130 names the class of a class-level prerequisite, or says Missing for an unknown key', () => {
    const pack = [
      { id: 'p:class/warlock', type: 'class', key: 'warlock', name: { en: 'Warlock' } },
    ] as unknown as AppEntity[];
    const rows = def.properties?.(
      feat({
        prerequisites: [
          { kind: 'level', min: 5, class: 'warlock' },
          { kind: 'level', min: 7, class: 'nope' },
          { kind: 'level', min: 3 },
        ],
      }),
      pack,
    );
    expect(rows?.map((row) => [row.value.key, row.value.values])).toEqual([
      ['prerequisite.classLevel', { name: 'Warlock', min: 5 }],
      ['prerequisite.missing', { id: 'nope' }],
      ['prerequisite.level', { min: 3 }],
    ]);
  });
});
