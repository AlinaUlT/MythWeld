// CONT-43: the Spells topic (ADR 012 item 3, SPEC §7.3). Spells are grouped by level, each card
// carries its school's icon and the marks V S M, concentration and ritual, and the list can be
// narrowed by level, school, class, casting time, concentration, ritual and components. Each
// ruleset has its own entries (ADR 013 item 5), so nothing here reads the edition. Its text: the
// `libSpells` namespace; a school or class is read by its key, so a pack's own key shows as is.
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
import type { TopicDef, TopicFilterValue, TopicText } from '../topic';
import { SpellCasters } from '../windows/SpellCasters';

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
const schoolText = (key: string): TopicText => ({ key: `school.${key}`, values: {} });
const classText = (key: string): TopicText => ({ key: `class.${key}` });
const timeText = (unit: string, count: number): TopicText => ({
  key: `time.${unit}`,
  values: { count },
});

const one = (value: string, label: TopicText): TopicFilterValue => ({ value, label });

export const topic: Partial<TopicDef> = {
  extra: SpellCasters,
  icon: (entity) => SCHOOL_ICONS[spellOf(entity)?.school ?? ''] ?? Sparkles,
  secondLine: (entity) => {
    const spell = spellOf(entity);
    return spell === undefined ? undefined : schoolText(spell.school);
  },
  typeLine: (entity) => {
    const spell = spellOf(entity);
    if (spell === undefined) return undefined;
    return {
      key:
        spell.level === 0
          ? 'typeLine.cantrip'
          : spell.ritual
            ? 'typeLine.ritual'
            : 'typeLine.plain',
      values: { level: spell.level, school: spell.school },
    };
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
      of: (entity) => {
        const school = spellOf(entity)?.school ?? '';
        return { key: school, heading: schoolText(school), order: 0 };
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
      of: (entity) => {
        const spell = spellOf(entity);
        return spell === undefined ? undefined : one(spell.school, schoolText(spell.school));
      },
    },
    {
      id: 'class',
      label: { key: 'filter.class' },
      of: (entity) => spellOf(entity)?.classes.map((key) => one(key, classText(key))),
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
