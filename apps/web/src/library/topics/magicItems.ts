// CONT-50: the Magic items topic (ADR 010 item 3, ADR 012). An item is magic when it has a `magic`
// block. Its rarity and its need of attunement are marks on the card, with a legend; the list is
// grouped by rarity and can be narrowed by rarity and by attunement. The window's type line says
// the rarity and the attunement, and its box has a row for each, and one for a bonus. Each ruleset
// has its own entries (ADR 013 item 5), so nothing here reads the edition. The rarities are the
// seven keys of the import's `itemRarity` table (CONT-14), in their order; a rarity a pack adds
// comes after them and shows its own key. Its text: the `libMagicItems` namespace.
import type { AppEntity } from '../../content/packs';
import type { TopicDef, TopicFilterValue, TopicProperty, TopicText } from '../topic';

type Item = Extract<AppEntity, { type: 'item' }>;
type Magic = NonNullable<Item['magic']>;

const magicOf = (entity: AppEntity): Magic | undefined =>
  entity.type === 'item' ? entity.magic : undefined;

/** The rarities of the import's table, from the most common up; `varies` is last of them. */
const RARITIES = ['common', 'uncommon', 'rare', 'very-rare', 'legendary', 'artifact', 'varies'];
const OTHER = RARITIES.length;

const orderOf = (rarity: string): number => {
  const at = RARITIES.indexOf(rarity);
  return at === -1 ? OTHER : at;
};

const rarityText = (rarity: string): TopicText => ({
  key: `rarity.${rarity}`,
  values: { defaultValue: rarity },
});

/** Whether the item needs attunement, and the words of who may attune, when it says. */
const attunementOf = (magic: Magic): { who?: string } | undefined => {
  const need = magic.attunement;
  if (need === undefined || need === false) return undefined;
  if (need === true) return {};
  const who = need.en ?? need.ru;
  return who === undefined ? {} : { who };
};

const attunementText = (magic: Magic): TopicText | undefined => {
  const need = attunementOf(magic);
  if (need === undefined) return undefined;
  return need.who === undefined
    ? { key: 'attunement.yes' }
    : { key: 'attunement.by', values: { who: need.who } };
};

const one = (value: string, label: TopicText): TopicFilterValue => ({ value, label });

const RARITY_MARKERS = RARITIES.map((id) => ({
  id,
  symbol: { key: `marker.${id}.symbol` },
  label: { key: `marker.${id}.label` },
}));

export const topic: Partial<TopicDef> = {
  secondLine: (entity) => {
    const magic = magicOf(entity);
    return magic === undefined ? undefined : rarityText(magic.rarity);
  },
  typeLine: (entity) => {
    const magic = magicOf(entity);
    if (magic === undefined) return undefined;
    const need = attunementOf(magic);
    const values = { rarity: magic.rarity, defaultValue: magic.rarity };
    if (need === undefined) return { key: 'typeLine.plain', values };
    return need.who === undefined
      ? { key: 'typeLine.attune', values }
      : { key: 'typeLine.attuneBy', values: { ...values, who: need.who } };
  },
  properties: (entity): readonly TopicProperty[] => {
    const magic = magicOf(entity);
    if (magic === undefined) return [];
    const rows: TopicProperty[] = [
      { label: { key: 'property.rarity' }, value: rarityText(magic.rarity) },
    ];
    const attune = attunementText(magic);
    if (attune !== undefined) rows.push({ label: { key: 'property.attunement' }, value: attune });
    if (magic.bonus !== undefined) {
      rows.push({
        label: { key: 'property.bonus' },
        value: { key: 'property.bonusValue', values: { bonus: magic.bonus } },
      });
    }
    return rows;
  },
  markers: [
    ...RARITY_MARKERS,
    {
      id: 'attune',
      symbol: { key: 'marker.attune.symbol' },
      label: { key: 'marker.attune.label' },
    },
  ],
  markersOf: (entity) => {
    const magic = magicOf(entity);
    if (magic === undefined) return [];
    return [
      ...(RARITIES.includes(magic.rarity) ? [magic.rarity] : []),
      ...(attunementOf(magic) === undefined ? [] : ['attune']),
    ];
  },
  groupings: [
    {
      id: 'rarity',
      label: { key: 'group.rarity' },
      of: (entity) => {
        const rarity = magicOf(entity)?.rarity ?? '';
        return { key: rarity, heading: rarityText(rarity), order: orderOf(rarity) };
      },
    },
  ],
  filters: [
    {
      id: 'rarity',
      label: { key: 'filter.rarity' },
      of: (entity) => {
        const rarity = magicOf(entity)?.rarity;
        return rarity === undefined ? undefined : one(rarity, rarityText(rarity));
      },
    },
    {
      id: 'attunement',
      label: { key: 'filter.attunement' },
      of: (entity) => {
        const magic = magicOf(entity);
        if (magic === undefined) return undefined;
        return attunementOf(magic) === undefined
          ? one('no', { key: 'filter.attunementNo' })
          : one('yes', { key: 'filter.attunementYes' });
      },
    },
  ],
};
