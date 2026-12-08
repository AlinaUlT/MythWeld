// CONT-49: what the Armor, Weapons and Items topics share: reading a plain (non-magic) item, and the
// rows every item has in its window's box, its cost and its weight. Stored units are shown as they
// are (SPEC §7.5): coins as their own letters, weight in pounds, distance in feet. The keys are in
// each topic's own namespace, so each topic's text file holds `property.cost` and `property.weight`.
import type { AppEntity } from '../../content/packs';
import { nameIn } from '../../sheet/names';
import type { TopicProperty, TopicText } from '../topic';

export type Item = Extract<AppEntity, { type: 'item' }>;

export const itemOf = (entity: AppEntity): Item | undefined =>
  entity.type === 'item' ? entity : undefined;

const textOf = (name: { en?: string; ru?: string }, fallback: string): string =>
  nameIn(name) || fallback;

/** The name of the entity with this key in the entry's own pack, else the key itself. */
export const keyName = (key: string, pack: readonly AppEntity[]): string => {
  const found = pack.find((entity) => 'key' in entity && entity.key === key);
  return found === undefined ? key : textOf(found.name, key);
};

export const costText = (item: Item): TopicText | undefined =>
  item.cost === undefined
    ? undefined
    : { key: 'cost.value', values: { amount: item.cost.amount, unit: item.cost.unit } };

export const weightText = (item: Item): TopicText | undefined =>
  item.weight === undefined ? undefined : { key: 'weight.value', values: { weight: item.weight } };

/** The cost and weight rows, each only when the item has the value. */
export const costAndWeight = (item: Item): TopicProperty[] => {
  const cost = costText(item);
  const weight = weightText(item);
  return [
    ...(cost === undefined ? [] : [{ label: { key: 'property.cost' }, value: cost }]),
    ...(weight === undefined ? [] : [{ label: { key: 'property.weight' }, value: weight }]),
  ];
};

export const feet = (value: number): TopicText => ({
  key: 'distance.feet',
  values: { feet: value },
});
