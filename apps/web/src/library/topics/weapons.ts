// CONT-49: the Weapons topic (ADR 010 item 3, ADR 012): the weapons that are not magic. The list is
// grouped by group and kind, simple melee, simple ranged, martial melee, martial ranged, and can be
// narrowed by group, by kind, by damage type and by property. The card's second line is the damage;
// its marks are versatile and thrown. The window's box has the damage, the two-handed damage, the
// range, the thrown range, the properties, the mastery, the cost and the weight, each only when the
// weapon has it. A property, a damage type or a mastery is an entity key; it shows the name of the
// entity with that key in the weapon's own pack, else the key. Nothing reads the edition. Its text:
// the `libWeapons` namespace.
import type { AppEntity } from '../../content/packs';
import type { TopicDef, TopicFilterValue, TopicProperty, TopicText } from '../topic';
import { costAndWeight, feet, type Item, itemOf, keyName } from './equipment';

type Weapon = NonNullable<Item['weapon']>;

const weaponOf = (entity: AppEntity): Weapon | undefined => itemOf(entity)?.weapon;

const GROUPS = ['simple', 'martial'];
const KINDS = ['melee', 'ranged'];
const OTHER = GROUPS.length * KINDS.length;

const placeOf = (weapon: Weapon): number => {
  const group = GROUPS.indexOf(weapon.group);
  const kind = KINDS.indexOf(weapon.kind);
  return group === -1 || kind === -1 ? OTHER : group * KINDS.length + kind;
};

const damageText = (weapon: Weapon, pack: readonly AppEntity[]): TopicText | undefined =>
  weapon.damage === undefined
    ? undefined
    : {
        key: 'damage.value',
        values: { formula: weapon.damage.formula, type: keyName(weapon.damage.type, pack) },
      };

const rangeText = (range: { normal: number; long?: number }): TopicText =>
  range.long === undefined
    ? feet(range.normal)
    : { key: 'distance.range', values: { normal: range.normal, long: range.long } };

const MARKERS = ['versatile', 'thrown'] as const;

const filterOf = (value: string, label: TopicText): TopicFilterValue => ({ value, label });

export const topic: Partial<TopicDef> = {
  secondLine: (entity) => {
    const weapon = weaponOf(entity);
    return weapon === undefined ? undefined : damageText(weapon, []);
  },
  typeLine: (entity) => {
    const weapon = weaponOf(entity);
    return weapon === undefined
      ? undefined
      : {
          key: `typeLine.${weapon.group}-${weapon.kind}`,
          values: { defaultValue: `${weapon.group} ${weapon.kind} weapon` },
        };
  },
  properties: (entity, pack): readonly TopicProperty[] => {
    const item = itemOf(entity);
    const weapon = item?.weapon;
    if (item === undefined || weapon === undefined) return [];
    const rows: TopicProperty[] = [];
    const damage = damageText(weapon, pack);
    if (damage !== undefined) rows.push({ label: { key: 'property.damage' }, value: damage });
    if (weapon.versatile !== undefined) {
      rows.push({
        label: { key: 'property.versatile' },
        value: { key: 'versatile.value', values: { formula: weapon.versatile } },
      });
    }
    if (weapon.range !== undefined) {
      rows.push({ label: { key: 'property.range' }, value: rangeText(weapon.range) });
    }
    if (weapon.throwRange !== undefined) {
      rows.push({ label: { key: 'property.throwRange' }, value: rangeText(weapon.throwRange) });
    }
    if (weapon.properties !== undefined && weapon.properties.length > 0) {
      rows.push({
        label: { key: 'property.properties' },
        value: {
          key: 'list.value',
          values: { list: weapon.properties.map((key) => keyName(key, pack)).join(', ') },
        },
      });
    }
    if (weapon.mastery !== undefined) {
      rows.push({
        label: { key: 'property.mastery' },
        value: { key: 'list.value', values: { list: keyName(weapon.mastery, pack) } },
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
    const weapon = weaponOf(entity);
    return [
      ...(weapon?.versatile === undefined ? [] : ['versatile']),
      ...(weapon?.throwRange === undefined ? [] : ['thrown']),
    ];
  },
  groupings: [
    {
      id: 'group',
      label: { key: 'group.label' },
      of: (entity) => {
        const weapon = weaponOf(entity);
        if (weapon === undefined) return { key: '', heading: { key: 'group.other' }, order: OTHER };
        return {
          key: `${weapon.group}-${weapon.kind}`,
          heading: {
            key: `group.heading.${weapon.group}-${weapon.kind}`,
            values: { defaultValue: `${weapon.group} ${weapon.kind}` },
          },
          order: placeOf(weapon),
        };
      },
    },
  ],
  filters: [
    {
      id: 'group',
      label: { key: 'filter.group' },
      of: (entity) => {
        const weapon = weaponOf(entity);
        return weapon === undefined
          ? undefined
          : filterOf(weapon.group, {
              key: `group.${weapon.group}`,
              values: { defaultValue: weapon.group },
            });
      },
    },
    {
      id: 'kind',
      label: { key: 'filter.kind' },
      of: (entity) => {
        const weapon = weaponOf(entity);
        return weapon === undefined
          ? undefined
          : filterOf(weapon.kind, {
              key: `kind.${weapon.kind}`,
              values: { defaultValue: weapon.kind },
            });
      },
    },
    {
      id: 'damage',
      label: { key: 'filter.damage' },
      of: (entity) => {
        const type = weaponOf(entity)?.damage?.type;
        return type === undefined
          ? undefined
          : { value: type, label: { key: 'list.value', values: { list: type } } };
      },
    },
    {
      id: 'property',
      label: { key: 'filter.property' },
      // An entry with no value is shown under every choice, so a weapon with no property says so.
      of: (entity) => {
        const weapon = weaponOf(entity);
        if (weapon === undefined) return undefined;
        const keys = weapon.properties ?? [];
        return keys.length === 0
          ? { value: 'none', label: { key: 'filter.propertyNone' } }
          : keys.map((key) => ({
              value: key,
              label: { key: 'list.value', values: { list: key } },
            }));
      },
    },
  ],
};
