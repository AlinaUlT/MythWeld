// CONT-46: the Species (2024) and Races (2014) topic (SPEC §9, BRIEF P7). Each ruleset has its own
// entries (ADR 013 item 5), grouped by edition under the word that edition uses: "Races" for the
// 2014 rules, "Species" for the 2024 rules. The word is read from the edition's own terms
// (`EDITION_RULES`, ENG-19), never by testing the edition here. A card says its sizes and walking
// speed; the window has the type line and a box with sizes, speeds and creature type. Speeds are
// stored in feet and shown in feet (SPEC §7.5). Its text: the `libSpecies` namespace; a size or a
// creature type is read by its key, so a pack's own key shows as is.
import { EDITION_RULES } from '@grimoire/system-5e';
import type { AppEntity } from '../../content/packs';
import i18n from '../../i18n';
import type { TopicDef, TopicFilterValue, TopicProperty, TopicText } from '../topic';

type Species = Extract<AppEntity, { type: 'species' }>;
const speciesOf = (entity: AppEntity): Species | undefined =>
  entity.type === 'species' ? entity : undefined;

type Rules = (typeof EDITION_RULES)[keyof typeof EDITION_RULES];

/** The edition's word for a species: `race` or `species`. */
const termOf = (entity: AppEntity): string =>
  (EDITION_RULES as Readonly<Record<string, Rules | undefined>>)[entity.ruleset]?.terms.species ??
  'species';

/** The sizes from smallest to largest; a size a pack adds comes after them. */
const SIZES = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'] as const;

const SPEEDS = ['walk', 'fly', 'swim', 'climb', 'burrow'] as const;

const sizeText = (key: string): TopicText => ({ key: `size.${key}` });
const typeText = (key: string): TopicText => ({ key: `creatureType.${key}` });
const feet = (value: number): TopicText => ({ key: 'feet', values: { feet: value } });
const one = (value: string, label: TopicText): TopicFilterValue => ({ value, label });

/** The sizes in the person's language, joined: "Medium, Small". */
const sizeNames = (species: Species): string =>
  species.size
    .map(
      (key) => i18n.t(`size.${key}` as never, { ns: 'libSpecies' } as never) as unknown as string,
    )
    .join(', ');

export const topic: Partial<TopicDef> = {
  secondLine: (entity): TopicText | undefined => {
    const species = speciesOf(entity);
    if (species === undefined) return undefined;
    const { walk } = species.speed;
    const sizes = sizeNames(species);
    return walk === undefined
      ? { key: 'secondLine.sizeOnly', values: { sizes } }
      : { key: 'secondLine.sizeSpeed', values: { sizes, feet: walk } };
  },
  typeLine: (entity) => ({
    key: `typeLine.${termOf(entity)}`,
    values: { edition: entity.ruleset },
  }),
  properties: (entity): readonly TopicProperty[] => {
    const species = speciesOf(entity);
    if (species === undefined) return [];
    const rows: TopicProperty[] = [
      {
        label: { key: 'sizeLabel' },
        value: { key: 'plain', values: { text: sizeNames(species) } },
      },
    ];
    for (const kind of SPEEDS) {
      const value = species.speed[kind];
      if (value !== undefined) rows.push({ label: { key: `speed.${kind}` }, value: feet(value) });
    }
    if (species.creatureType !== undefined) {
      rows.push({ label: { key: 'creatureTypeLabel' }, value: typeText(species.creatureType) });
    }
    return rows;
  },
  groupings: [
    {
      id: 'edition',
      label: { key: 'group.edition' },
      of: (entity) => ({
        key: entity.ruleset,
        heading: { key: `heading.${termOf(entity)}`, values: { edition: entity.ruleset } },
        order: Number(entity.ruleset),
      }),
    },
    {
      id: 'size',
      label: { key: 'group.size' },
      of: (entity) => {
        const first = speciesOf(entity)?.size[0] ?? '';
        const at = (SIZES as readonly string[]).indexOf(first);
        return { key: first, heading: sizeText(first), order: at === -1 ? SIZES.length : at };
      },
    },
  ],
  sorts: [
    {
      id: 'speed',
      label: { key: 'sort.speed' },
      compare: (a, b) => (speciesOf(b)?.speed.walk ?? 0) - (speciesOf(a)?.speed.walk ?? 0),
    },
  ],
  filters: [
    {
      id: 'size',
      label: { key: 'filter.size' },
      of: (entity) => speciesOf(entity)?.size.map((key) => one(key, sizeText(key))),
    },
    {
      id: 'creatureType',
      label: { key: 'filter.creatureType' },
      of: (entity) => {
        const type = speciesOf(entity)?.creatureType;
        return type === undefined ? undefined : one(type, typeText(type));
      },
    },
  ],
};
