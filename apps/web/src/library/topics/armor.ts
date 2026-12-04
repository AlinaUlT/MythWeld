// CONT-49: the Armor topic (ADR 010 item 3, ADR 012): the armor and the shields that are not magic
// (magic ones are in Magic items). The list is grouped by armor group, light, medium, heavy, then
// shields, and can be narrowed by group. The card's second line is the armor class it gives, and its
// marks are the Strength requirement and the stealth disadvantage. The window's box has the armor
// class, the Dexterity cap, the Strength requirement, stealth, the minutes to don and to doff, the
// cost and the weight, each only when the item has it. Nothing reads the edition. A group a pack adds
// comes after the three and shows its own key. Its text: the `libArmor` namespace.
import type { TopicDef, TopicFilterValue, TopicProperty, TopicText } from '../topic';
import { costAndWeight, type Item, itemOf } from './equipment';

const GROUPS = ['light', 'medium', 'heavy'];
const SHIELD = 'shield';
const ORDER = [...GROUPS, SHIELD];
const OTHER = ORDER.length;

/** The key the armor sits under: its group, `shield` for a shield, `''` for an armor with no block. */
const groupOf = (item: Item): string =>
  item.category === 'shield' ? SHIELD : (item.armor?.group ?? '');

const orderOf = (group: string): number => {
  const at = ORDER.indexOf(group);
  return at === -1 ? OTHER : at;
};

const groupText = (group: string): TopicText => ({
  key: `group.${group}`,
  values: { defaultValue: group },
});

/** The armor class: `14 + Dex` or `14 + Dex (max 2)` or `18`; a shield has none of its own here. */
const acText = (item: Item): TopicText | undefined => {
  const armor = item.armor;
  if (armor === undefined) return undefined;
  if (armor.dexCap === null) return { key: 'ac.dex', values: { base: armor.baseAC } };
  if (armor.dexCap === 0) return { key: 'ac.flat', values: { base: armor.baseAC } };
  return { key: 'ac.dexMax', values: { base: armor.baseAC, max: armor.dexCap } };
};

const MARKERS = ['strength', 'stealth'] as const;

export const topic: Partial<TopicDef> = {
  secondLine: (entity) => {
    const item = itemOf(entity);
    return item === undefined ? undefined : (acText(item) ?? groupText(groupOf(item)));
  },
  typeLine: (entity) => {
    const item = itemOf(entity);
    if (item === undefined) return undefined;
    const group = groupOf(item);
    return item.category === 'shield'
      ? { key: 'typeLine.shield' }
      : { key: 'typeLine.armor', values: { group, defaultValue: group } };
  },
  properties: (entity): readonly TopicProperty[] => {
    const item = itemOf(entity);
    if (item === undefined) return [];
    const rows: TopicProperty[] = [];
    const ac = acText(item);
    if (ac !== undefined) rows.push({ label: { key: 'property.ac' }, value: ac });
    const armor = item.armor;
    if (armor?.strRequirement !== undefined) {
      rows.push({
        label: { key: 'property.strength' },
        value: { key: 'strength.value', values: { min: armor.strRequirement } },
      });
    }
    if (armor?.stealthDisadvantage === true) {
      rows.push({ label: { key: 'property.stealth' }, value: { key: 'stealth.disadvantage' } });
    }
    if (armor?.donMinutes !== undefined) {
      rows.push({
        label: { key: 'property.don' },
        value: { key: 'minutes.value', values: { minutes: armor.donMinutes } },
      });
    }
    if (armor?.doffMinutes !== undefined) {
      rows.push({
        label: { key: 'property.doff' },
        value: { key: 'minutes.value', values: { minutes: armor.doffMinutes } },
      });
    }
    return [...rows, ...costAndWeight(item)];
  },
  markers: MARKERS.map((id) => ({
    id,
    symbol: { key: `marker.${id}.symbol` },
    label: { key: `marker.${id}.label` },
  })),
  markersOf: (entity) => {
    const armor = itemOf(entity)?.armor;
    return [
      ...(armor?.strRequirement === undefined ? [] : ['strength']),
      ...(armor?.stealthDisadvantage === true ? ['stealth'] : []),
    ];
  },
  groupings: [
    {
      id: 'group',
      label: { key: 'group.label' },
      of: (entity) => {
        const group = groupOf(itemOf(entity) ?? ({ category: 'armor' } as Item));
        return { key: group, heading: groupText(group), order: orderOf(group) };
      },
    },
  ],
  filters: [
    {
      id: 'group',
      label: { key: 'filter.group' },
      of: (entity): TopicFilterValue | undefined => {
        const item = itemOf(entity);
        if (item === undefined) return undefined;
        const group = groupOf(item);
        return { value: group, label: groupText(group) };
      },
    },
  ],
};
