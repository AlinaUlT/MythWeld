// CONT-52: the Monsters topic (ADR 010 item 3, ADR 012). The list is grouped by challenge rating
// (the way a bestiary is read), by creature type or by size, sorted by hit points or armor class,
// and narrowed by creature type and size. A card says the rating, the sizes and the creature type;
// two marks say a monster has legendary actions and a lair. The window's type line says the sizes
// and the creature type, and its box has the challenge rating with its experience, the armor class,
// the hit points and each speed the monster has. Speeds are stored in feet and shown in feet (SPEC
// §7.5). The full stat block (abilities, traits, actions) is not this row's. Each ruleset has its
// own entries (ADR 013 item 5), so nothing here reads the edition. A size or a creature type is read
// by its key, so a pack's own key shows as is. Its text: the `libMonsters` namespace.
import type { AppEntity } from '../../content/packs';
import i18n from '../../i18n';
import type { TopicDef, TopicFilterValue, TopicProperty, TopicText } from '../topic';

type Monster = Extract<AppEntity, { type: 'monster' }>;
const monsterOf = (entity: AppEntity): Monster | undefined =>
  entity.type === 'monster' ? entity : undefined;

/** The sizes from smallest to largest; a size a pack adds comes after them. */
const SIZES = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];
/** The creature types of both SRDs, in the alphabet; a type a pack adds comes after them. */
const TYPES = [
  'aberration',
  'beast',
  'celestial',
  'construct',
  'dragon',
  'elemental',
  'fey',
  'fiend',
  'giant',
  'humanoid',
  'monstrosity',
  'ooze',
  'plant',
  'undead',
];
const SPEEDS = ['walk', 'fly', 'swim', 'climb', 'burrow'] as const;

/** The fractions the SRDs give a rating below 1. Any other rating shows as its number. */
const FRACTIONS: Readonly<Record<number, string>> = { 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' };
const ratingOf = (monster: Monster): string =>
  FRACTIONS[monster.challengeRating] ?? String(monster.challengeRating);

const sizeText = (key: string): TopicText => ({
  key: `size.${key}`,
  values: { defaultValue: key },
});
const typeText = (key: string): TopicText => ({
  key: `creatureType.${key}`,
  values: { defaultValue: key },
});
const one = (value: string, label: TopicText): TopicFilterValue => ({ value, label });

const nameOf = (text: TopicText): string =>
  i18n.t(text.key as never, { ns: 'libMonsters', ...text.values } as never) as unknown as string;

/** The sizes in the person's language, joined: "Medium, Small". */
const sizeNames = (monster: Monster): string =>
  monster.size.map((k) => nameOf(sizeText(k))).join(', ');

const sizeOrder = (key: string): number => {
  const at = SIZES.indexOf(key);
  return at === -1 ? SIZES.length : at;
};

export const topic: Partial<TopicDef> = {
  secondLine: (entity): TopicText | undefined => {
    const monster = monsterOf(entity);
    if (monster === undefined) return undefined;
    return {
      key: 'secondLine',
      values: {
        rating: ratingOf(monster),
        sizes: sizeNames(monster),
        type: nameOf(typeText(monster.creatureType)),
      },
    };
  },
  typeLine: (entity): TopicText | undefined => {
    const monster = monsterOf(entity);
    if (monster === undefined) return undefined;
    return {
      key: 'typeLine',
      values: { sizes: sizeNames(monster), type: nameOf(typeText(monster.creatureType)) },
    };
  },
  properties: (entity): readonly TopicProperty[] => {
    const monster = monsterOf(entity);
    if (monster === undefined) return [];
    const rating = ratingOf(monster);
    const rows: TopicProperty[] = [
      {
        label: { key: 'property.rating' },
        value:
          monster.xp === undefined
            ? { key: 'property.ratingOnly', values: { rating } }
            : { key: 'property.ratingXp', values: { rating, xp: monster.xp } },
      },
      {
        label: { key: 'property.armorClass' },
        value: {
          key: 'plain',
          values: { text: monster.armorClass.map((a) => a.value).join(', ') },
        },
      },
      {
        label: { key: 'property.hitPoints' },
        value: {
          key: 'property.hitPointsValue',
          values: { average: monster.hitPoints.average, formula: monster.hitPoints.formula },
        },
      },
    ];
    for (const kind of SPEEDS) {
      const value = monster.speed[kind];
      if (value !== undefined) {
        rows.push({
          label: { key: `speed.${kind}` },
          value: { key: 'feet', values: { feet: value } },
        });
      }
    }
    return rows;
  },
  markers: [
    {
      id: 'legendary',
      symbol: { key: 'marker.legendary.symbol' },
      label: { key: 'marker.legendary.label' },
    },
    { id: 'lair', symbol: { key: 'marker.lair.symbol' }, label: { key: 'marker.lair.label' } },
  ],
  markersOf: (entity) => {
    const monster = monsterOf(entity);
    if (monster === undefined) return [];
    return [
      ...(monster.legendaryActions === undefined ? [] : ['legendary']),
      ...(monster.xpInLair === undefined ? [] : ['lair']),
    ];
  },
  groupings: [
    {
      id: 'rating',
      label: { key: 'group.rating' },
      of: (entity) => {
        const monster = monsterOf(entity);
        const rating = monster === undefined ? '' : ratingOf(monster);
        return {
          key: rating,
          heading: { key: 'heading.rating', values: { rating } },
          order: monster?.challengeRating ?? 0,
        };
      },
    },
    {
      id: 'creatureType',
      label: { key: 'group.creatureType' },
      of: (entity) => {
        const type = monsterOf(entity)?.creatureType ?? '';
        const at = TYPES.indexOf(type);
        return { key: type, heading: typeText(type), order: at === -1 ? TYPES.length : at };
      },
    },
    {
      id: 'size',
      label: { key: 'group.size' },
      of: (entity) => {
        const first = monsterOf(entity)?.size[0] ?? '';
        return { key: first, heading: sizeText(first), order: sizeOrder(first) };
      },
    },
  ],
  sorts: [
    {
      id: 'rating',
      label: { key: 'sort.rating' },
      compare: (a, b) =>
        (monsterOf(a)?.challengeRating ?? 0) - (monsterOf(b)?.challengeRating ?? 0),
    },
    {
      id: 'hitPoints',
      label: { key: 'sort.hitPoints' },
      compare: (a, b) =>
        (monsterOf(b)?.hitPoints.average ?? 0) - (monsterOf(a)?.hitPoints.average ?? 0),
    },
    {
      id: 'armorClass',
      label: { key: 'sort.armorClass' },
      compare: (a, b) =>
        (monsterOf(b)?.armorClass[0]?.value ?? 0) - (monsterOf(a)?.armorClass[0]?.value ?? 0),
    },
  ],
  filters: [
    {
      id: 'creatureType',
      label: { key: 'filter.creatureType' },
      of: (entity) => {
        const type = monsterOf(entity)?.creatureType;
        return type === undefined ? undefined : one(type, typeText(type));
      },
    },
    {
      id: 'size',
      label: { key: 'filter.size' },
      of: (entity) => monsterOf(entity)?.size.map((key) => one(key, sizeText(key))),
    },
  ],
};
