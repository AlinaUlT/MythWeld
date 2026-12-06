// CONT-43: the Spells topic (ADR 012 item 3, SPEC §7.3). Spells are grouped by level, each card
// carries its school's icon and the marks V S M, concentration and ritual, and the list can be
// narrowed by level, school, class, casting time, concentration, ritual and components. Each
// ruleset has its own entries (ADR 013 item 5), so nothing here reads the edition. Its text: the
// `libSpells` namespace; a school or class is read by its key, so a pack's own key shows as is.
// CONT-101: a school or a class is named by the `spellSchool` or `class` entity its own pack holds
// for the key (SPEC §8.2: one the pack lacks shows `Missing: <key>`), so a homebrew school reads well.
// CONT-100: the window's properties box: casting time, range with its area, components with the
// material's words, a material's cost, and the duration in words.
import { CANTRIP_LEVELS } from '@grimoire/system-5e';
import {
  Eye,
  Flame,
  FlaskConical,
  Heart,
  type LucideIcon,
  Shield,
  Skull,
  Sparkles,
  VenetianMask,
  Wand,
} from 'lucide-react';
import type { AppEntity } from '../../content/packs';
import { optionName } from '../../shared/optionName';
import { nameOf } from '../list';
import type { TopicDef, TopicFilterValue, TopicProperty, TopicText } from '../topic';
import { keyOf, SpellCasters } from '../windows/SpellCasters';

type Spell = Extract<AppEntity, { type: 'spell' }>;
const spellOf = (entity: AppEntity): Spell | undefined =>
  entity.type === 'spell' ? entity : undefined;

const SCHOOL_ICONS: Readonly<Record<string, LucideIcon>> = {
  abjuration: Shield,
  conjuration: Wand,
  divination: Eye,
  enchantment: Heart,
  evocation: Flame,
  illusion: VenetianMask,
  necromancy: Skull,
  transmutation: FlaskConical,
};

const levelText = (level: number): TopicText =>
  level === 0 ? { key: 'level.cantrip' } : { key: 'level.n', values: { level } };
type Pack = readonly AppEntity[];

/** The name of the entity of `type` that has `key` in the pack, or `undefined` when it has none. */
const nameIn = (
  pack: Pack,
  type: 'spellSchool' | 'class' | 'damageType',
  key: string,
): string | undefined => {
  const found = pack.find((entity) => entity.type === type && keyOf(entity) === key);
  return found === undefined ? undefined : nameOf(found);
};
const named = (pack: Pack, type: 'spellSchool' | 'class', key: string): TopicText => {
  const name = nameIn(pack, type, key);
  return name === undefined
    ? { key: 'missing', values: { id: key } }
    : { key: 'name', values: { name } };
};
const schoolText = (pack: Pack, key: string) => named(pack, 'spellSchool', key);
const classText = (pack: Pack, key: string) => named(pack, 'class', key);
/** CONT-158: a damage type's name in the pack, or its key as it is where the pack lacks it. */
const typeName = (pack: Pack, key: string): string => nameIn(pack, 'damageType', key) ?? key;

const damageText = (
  pack: Pack,
  { formula, type }: { formula: string; type: string },
): TopicText => ({
  key: 'damageLine',
  values: { formula, type: typeName(pack, type) },
});

type Later = NonNullable<Spell['laterDamage']>[number];

/** CONT-158: a later damage, with its growth and its drop from round to round where it has them. */
const laterText = (pack: Pack, later: Later): TopicText => {
  const { when, rounds, growth, reducedBy } = later;
  const variant =
    when !== 'round'
      ? when
      : rounds?.to === undefined
        ? 'roundFrom'
        : rounds.to === rounds.from
          ? 'round'
          : 'roundSpan';
  const context = growth !== undefined ? 'growth' : reducedBy !== undefined ? 'reduced' : undefined;
  return {
    key: `later.${variant}`,
    values: {
      formula: later.formula,
      type: typeName(pack, later.type),
      from: rounds?.from ?? 0,
      to: rounds?.to ?? 0,
      growth: growth ?? '',
      reduced: reducedBy ?? '',
      ...(context !== undefined && { context }),
    },
  };
};

/**
 * CONT-203: the growth of a spell's damage by character level (a cantrip) or by slot level (any
 * other), with the types the caster picks among where the spell names them.
 */
const scalingRow = (pack: Pack, scaling: NonNullable<Spell['scaling']>): TopicProperty => {
  const types = scaling.damageTypes?.map((type) => typeName(pack, type)).join(', ') ?? '';
  const variant =
    scaling.kind === 'cantrip' ? 'cantrip' : scaling.every !== undefined ? 'every' : 'slot';
  const suffix = scaling.pickOne === true ? '_pick' : types !== '' ? '_types' : '';
  return {
    label: { key: 'property.growth' },
    value: {
      key: `growth.${variant}${suffix}`,
      values: {
        formula: scaling.formula,
        every: scaling.every ?? 0,
        levels: CANTRIP_LEVELS.slice(0, -1).join(', '),
        last: CANTRIP_LEVELS.at(-1) ?? 0,
        types,
      },
    },
  };
};

/** CONT-158: the damage a spell lists: its own, each option's, and what comes later. */
const damageRows = (spell: Spell, pack: Pack): TopicProperty[] => {
  const rows: TopicProperty[] = (spell.damage ?? []).map((damage) => ({
    label: { key: 'property.damage' },
    value: damageText(pack, damage),
  }));
  const scaling = spell.scaling;
  if (scaling !== undefined) rows.push(scalingRow(pack, scaling));
  const set = spell.damageOptions;
  for (const option of set?.options ?? []) {
    const name = optionName(option.key);
    const grows = option.growth !== undefined;
    for (const damage of option.damage ?? []) {
      rows.push({
        label: { key: `property.option.${set?.pick ?? 'caster'}`, values: { option: name } },
        value: {
          key: grows ? 'optionLine.growth' : 'damageLine',
          values: {
            formula: damage.formula,
            type: typeName(pack, damage.type),
            growth: option.growth ?? '',
          },
        },
      });
    }
    for (const later of option.laterDamage ?? []) {
      rows.push({
        label: { key: 'property.laterOption', values: { option: name } },
        value: laterText(pack, later),
      });
    }
  }
  for (const later of spell.laterDamage ?? []) {
    rows.push({ label: { key: 'property.later' }, value: laterText(pack, later) });
  }
  return rows;
};

const timeText = (unit: string, count: number): TopicText => ({
  key: `time.${unit}`,
  values: { count },
});

const AREA_SHAPES = ['sphere', 'cube', 'cone', 'cylinder', 'line', 'emanation'];

const rangeText = (range: Spell['range']): TopicText => {
  const { kind, distance, area } = range;
  const base = kind === 'distance' ? 'distance' : kind;
  if (area === undefined) {
    return { key: `range.${base}`, values: { distance: distance ?? 0 } };
  }
  const known = AREA_SHAPES.includes(area.shape);
  return {
    key: `range.${base}Area`,
    values: {
      distance: distance ?? 0,
      size: area.size,
      shape: area.shape,
      shapeKey: known ? area.shape : 'other',
    },
  };
};

const componentsText = (components: Spell['components']): TopicText => {
  const flags = `${components.v ? 'v' : ''}${components.s ? 's' : ''}${
    components.m === undefined ? '' : 'm'
  }`;
  return {
    key: `components.${flags === '' ? 'none' : flags}`,
    values: { material: components.m?.en ?? components.m?.ru ?? '' },
  };
};

const durationText = (spell: Spell): TopicText => {
  const { kind, value, unit } = spell.duration;
  if (kind === 'timed') {
    return {
      key: spell.concentration ? `duration.concentration.${unit}` : `duration.timed.${unit}`,
      values: { count: value ?? 0 },
    };
  }
  return { key: `duration.${kind}` };
};

const one = (value: string, label: TopicText): TopicFilterValue => ({ value, label });

export const topic: Partial<TopicDef> = {
  extra: SpellCasters,
  icon: (entity) => SCHOOL_ICONS[spellOf(entity)?.school ?? ''] ?? Sparkles,
  secondLine: (entity, pack = []) => {
    const spell = spellOf(entity);
    return spell === undefined ? undefined : schoolText(pack, spell.school);
  },
  typeLine: (entity, pack = []) => {
    const spell = spellOf(entity);
    if (spell === undefined) return undefined;
    const school = nameIn(pack, 'spellSchool', spell.school);
    return {
      key:
        spell.level === 0
          ? 'typeLine.cantrip'
          : spell.ritual
            ? 'typeLine.ritual'
            : 'typeLine.plain',
      values: {
        level: spell.level,
        school: school ?? spell.school,
        ...(school === undefined && { context: 'missing' }),
      },
    };
  },
  properties: (entity, pack = []): readonly TopicProperty[] => {
    const spell = spellOf(entity);
    if (spell === undefined) return [];
    const { castingTime, components } = spell;
    const rows: TopicProperty[] = [
      {
        label: { key: 'property.castingTime' },
        value: timeText(castingTime.unit, castingTime.value),
      },
      { label: { key: 'property.range' }, value: rangeText(spell.range) },
      { label: { key: 'property.components' }, value: componentsText(components) },
    ];
    if (components.mCost !== undefined) {
      rows.push({
        label: { key: 'property.materialCost' },
        value: {
          key: components.mConsumed === true ? 'materialCost.consumed' : 'materialCost.value',
          values: { amount: components.mCost.amount, unit: components.mCost.unit },
        },
      });
    }
    rows.push(...damageRows(spell, pack));
    rows.push({ label: { key: 'property.duration' }, value: durationText(spell) });
    return rows;
  },
  markers: [
    { id: 'v', symbol: { key: 'marker.v.symbol' }, label: { key: 'marker.v.label' } },
    { id: 's', symbol: { key: 'marker.s.symbol' }, label: { key: 'marker.s.label' } },
    { id: 'm', symbol: { key: 'marker.m.symbol' }, label: { key: 'marker.m.label' } },
    { id: 'c', symbol: { key: 'marker.c.symbol' }, label: { key: 'marker.c.label' } },
    { id: 'r', symbol: { key: 'marker.r.symbol' }, label: { key: 'marker.r.label' } },
  ],
  markersOf: (entity) => {
    const spell = spellOf(entity);
    if (spell === undefined) return [];
    return [
      spell.components.v ? 'v' : '',
      spell.components.s ? 's' : '',
      spell.components.m !== undefined ? 'm' : '',
      spell.concentration ? 'c' : '',
      spell.ritual ? 'r' : '',
    ].filter((id) => id !== '');
  },
  groupings: [
    {
      id: 'level',
      label: { key: 'group.level' },
      of: (entity) => {
        const level = spellOf(entity)?.level ?? 0;
        return { key: `level-${level}`, heading: levelText(level), order: level };
      },
    },
    {
      id: 'school',
      label: { key: 'group.school' },
      of: (entity, pack = []) => {
        const school = spellOf(entity)?.school ?? '';
        return { key: school, heading: schoolText(pack, school), order: 0 };
      },
    },
  ],
  sorts: [
    {
      id: 'level',
      label: { key: 'sort.level' },
      compare: (a, b) => (spellOf(a)?.level ?? 0) - (spellOf(b)?.level ?? 0),
    },
  ],
  filters: [
    {
      id: 'level',
      label: { key: 'filter.level' },
      of: (entity) => {
        const spell = spellOf(entity);
        return spell === undefined ? undefined : one(String(spell.level), levelText(spell.level));
      },
    },
    {
      id: 'school',
      label: { key: 'filter.school' },
      of: (entity, pack = []) => {
        const spell = spellOf(entity);
        return spell === undefined ? undefined : one(spell.school, schoolText(pack, spell.school));
      },
    },
    {
      id: 'class',
      label: { key: 'filter.class' },
      of: (entity, pack = []) =>
        spellOf(entity)?.classes.map((key) => one(key, classText(pack, key))),
    },
    {
      id: 'castingTime',
      label: { key: 'filter.castingTime' },
      of: (entity) => {
        const { castingTime } = spellOf(entity) ?? {};
        return castingTime === undefined
          ? undefined
          : one(
              `${castingTime.value}-${castingTime.unit}`,
              timeText(castingTime.unit, castingTime.value),
            );
      },
    },
    {
      id: 'concentration',
      label: { key: 'filter.concentration' },
      of: (entity) => {
        const spell = spellOf(entity);
        if (spell === undefined) return undefined;
        return spell.concentration
          ? one('yes', { key: 'answer.yes' })
          : one('no', { key: 'answer.no' });
      },
    },
    {
      id: 'ritual',
      label: { key: 'filter.ritual' },
      of: (entity) => {
        const spell = spellOf(entity);
        if (spell === undefined) return undefined;
        return spell.ritual ? one('yes', { key: 'answer.yes' }) : one('no', { key: 'answer.no' });
      },
    },
    {
      id: 'components',
      label: { key: 'filter.components' },
      of: (entity) => {
        const spell = spellOf(entity);
        if (spell === undefined) return undefined;
        return [
          ...(spell.components.v ? [one('v', { key: 'marker.v.label' })] : []),
          ...(spell.components.s ? [one('s', { key: 'marker.s.label' })] : []),
          ...(spell.components.m !== undefined ? [one('m', { key: 'marker.m.label' })] : []),
        ];
      },
    },
  ],
};
