// CONT-49: the Items topic (ADR 010 item 3, ADR 012): the items that are neither magic, nor weapons,
// nor armor, nor shields. The list is grouped by category, gear, tools, consumables, ammunition,
// foci, packs, treasure, then transport, and can be narrowed by category. The card's second line is
// the cost. The window's box has the cost, the weight, the pieces in one item, a tool's ability and
// a mount's or vehicle's speed and load, each only when the item has it. A category a pack adds comes
// after the table's and shows its own key. Nothing reads the edition. Its text: the `libItems`
// namespace.
import type { TopicDef, TopicProperty, TopicText } from '../topic';
import { costAndWeight, costText, itemOf, keyName } from './equipment';

const CATEGORIES = [
  'gear',
  'tool',
  'consumable',
  'ammunition',
  'focus',
  'pack',
  'treasure',
  'transport',
];
const OTHER = CATEGORIES.length;

const orderOf = (category: string): number => {
  const at = CATEGORIES.indexOf(category);
  return at === -1 ? OTHER : at;
};

const categoryText = (category: string): TopicText => ({
  key: `category.${category}`,
  values: { defaultValue: category },
});

export const topic: Partial<TopicDef> = {
  secondLine: (entity) => {
    const item = itemOf(entity);
    return item === undefined ? undefined : costText(item);
  },
  typeLine: (entity) => {
    const item = itemOf(entity);
    return item === undefined
      ? undefined
      : {
          key: 'typeLine.item',
          values: { category: item.category, defaultValue: item.category },
        };
  },
  properties: (entity, pack): readonly TopicProperty[] => {
    const item = itemOf(entity);
    if (item === undefined) return [];
    const rows: TopicProperty[] = costAndWeight(item);
    if (item.quantity !== undefined) {
      rows.push({
        label: { key: 'property.quantity' },
        value: { key: 'quantity.value', values: { quantity: item.quantity } },
      });
    }
    if (item.tool !== undefined) {
      rows.push({
        label: { key: 'property.ability' },
        value: { key: 'list.value', values: { list: keyName(item.tool.ability, pack) } },
      });
    }
    if (item.transport !== undefined) {
      const { speed, capacity } = item.transport;
      rows.push({
        label: { key: 'property.speed' },
        value: { key: `speed.${speed.per}`, values: { feet: speed.amount } },
      });
      if (capacity !== undefined) {
        rows.push({
          label: { key: 'property.capacity' },
          value: { key: 'weight.value', values: { weight: capacity } },
        });
      }
    }
    return rows;
  },
  groupings: [
    {
      id: 'category',
      label: { key: 'group.category' },
      of: (entity) => {
        const category = itemOf(entity)?.category ?? '';
        return { key: category, heading: categoryText(category), order: orderOf(category) };
      },
    },
  ],
  filters: [
    {
      id: 'category',
      label: { key: 'filter.category' },
      of: (entity) => {
        const category = itemOf(entity)?.category;
        return category === undefined
          ? undefined
          : { value: category, label: categoryText(category) };
      },
    },
  ],
};
