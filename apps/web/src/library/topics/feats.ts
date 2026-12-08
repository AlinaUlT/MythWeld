// CONT-48: the Feats topic (ADR 010 item 3, SPEC §3.1). Feats are grouped as SPEC §3.1 groups the
// 2024 feats: origin, general, fighting style, epic boon; a feat of another category (a pack's
// own) comes after them, a feat with none (SRD 5.1's Grappler) last. A card says its category;
// the window's box lists each prerequisite on a row, and says when the feat can be taken again. The list can be narrowed by category. Each
// ruleset has its own entries (ADR 013 item 5), so nothing here reads the edition. Its text: the
// `libFeats` namespace; a category the file does not name shows its own key.
import type { AppEntity } from '../../content/packs';
import { nameIn } from '../../sheet/names';
import type { TopicDef, TopicFilterValue, TopicProperty, TopicText } from '../topic';

type Feat = Extract<AppEntity, { type: 'feat' }>;
const featOf = (entity: AppEntity): Feat | undefined =>
  entity.type === 'feat' ? entity : undefined;

/** SPEC §3.1's order of the categories; the others and "none" follow. */
const ORDER = ['origin', 'general', 'fightingStyle', 'epicBoon'] as const;
const OTHER = ORDER.length;
const NONE = ORDER.length + 1;

const categoryText = (key: string): TopicText => ({
  key: `category.${key}`,
  values: { defaultValue: key },
});
const NO_CATEGORY: TopicText = { key: 'category.none' };

const orderOf = (category: string | undefined): number => {
  if (category === undefined) return NONE;
  const at = ORDER.indexOf(category as (typeof ORDER)[number]);
  return at === -1 ? OTHER : at;
};

const textOf = (name: { en?: string; ru?: string }, fallback: string): string =>
  nameIn(name) || fallback;

/** The name of the entity with this key in the feat's own pack, else the key. */
const keyName = (key: string, pack: readonly AppEntity[]): string => {
  const found = pack.find((entity) => 'key' in entity && entity.key === key);
  return found === undefined ? key : textOf(found.name, key);
};

const hasKey = (key: string, pack: readonly AppEntity[]): boolean =>
  pack.some((entity) => 'key' in entity && entity.key === key);

const prerequisiteText = (
  need: NonNullable<Feat['prerequisites']>[number],
  pack: readonly AppEntity[],
): TopicText => {
  switch (need.kind) {
    case 'ability':
      return {
        key: 'prerequisite.ability',
        values: { name: keyName(need.key, pack), min: need.min },
      };
    case 'level':
      // CONT-130: a level of a class names the class, from the feat's own pack by its key.
      return need.class === undefined
        ? { key: 'prerequisite.level', values: { min: need.min } }
        : hasKey(need.class, pack)
          ? {
              key: 'prerequisite.classLevel',
              values: { name: keyName(need.class, pack), min: need.min },
            }
          : { key: 'prerequisite.missing', values: { id: need.class } };
    case 'entity': {
      const found = pack.find((entity) => entity.id === need.id);
      return found === undefined
        ? { key: 'prerequisite.missing', values: { id: need.id } }
        : { key: 'prerequisite.entity', values: { name: textOf(found.name, need.id) } };
    }
    case 'proficiency':
      return { key: 'prerequisite.proficiency', values: { name: keyName(need.key, pack) } };
    case 'formula':
      return { key: 'prerequisite.text', values: { text: textOf(need.label, '') } };
    case 'featureNamed':
      return { key: 'prerequisite.feature', values: { name: String(need.name) } };
  }
};

const one = (value: string, label: TopicText): TopicFilterValue => ({ value, label });

export const topic: Partial<TopicDef> = {
  secondLine: (entity) => {
    const feat = featOf(entity);
    return feat === undefined
      ? undefined
      : feat.category === undefined
        ? NO_CATEGORY
        : categoryText(feat.category);
  },
  typeLine: (entity) => {
    const feat = featOf(entity);
    if (feat === undefined) return undefined;
    if (feat.category === undefined) return { key: 'typeLine.plain' };
    return orderOf(feat.category) === OTHER
      ? { key: 'typeLine.other', values: { category: feat.category } }
      : { key: `typeLine.category.${feat.category}` };
  },
  properties: (entity, pack): readonly TopicProperty[] => {
    const feat = featOf(entity);
    if (feat === undefined) return [];
    const rows: TopicProperty[] = (feat.prerequisites ?? []).map((need) => ({
      label: { key: 'prerequisite.label' },
      value: prerequisiteText(need, pack),
    }));
    if (feat.repeatable === true) {
      rows.push({ label: { key: 'repeatable.label' }, value: { key: 'repeatable.yes' } });
    }
    return rows;
  },
  groupings: [
    {
      id: 'category',
      label: { key: 'group.category' },
      of: (entity) => {
        const category = featOf(entity)?.category;
        return {
          key: category ?? '',
          heading: category === undefined ? NO_CATEGORY : categoryText(category),
          order: orderOf(category),
        };
      },
    },
  ],
  filters: [
    {
      id: 'category',
      label: { key: 'filter.category' },
      of: (entity) => {
        const category = featOf(entity)?.category;
        return category === undefined ? undefined : one(category, categoryText(category));
      },
    },
  ],
};
