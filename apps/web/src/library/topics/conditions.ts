// CONT-51: the Conditions topic (ADR 010 item 3). A condition's text is the window's own; this file
// adds what is the condition's: the card and the type line say how many levels it has where it has
// them (Exhaustion's `maxLevel`), and the window's box has one "Levels" row. A condition with no
// levels has none of the three. Each ruleset has its own entries (ADR 013 item 5), so nothing here
// reads the edition. Its text: the `libConditions` namespace.
import type { AppEntity } from '../../content/packs';
import type { TopicDef, TopicProperty, TopicText } from '../topic';

type Condition = Extract<AppEntity, { type: 'condition' }>;
const conditionOf = (entity: AppEntity): Condition | undefined =>
  entity.type === 'condition' ? entity : undefined;

const levelsOf = (entity: AppEntity): number | undefined => conditionOf(entity)?.maxLevel;

export const topic: Partial<TopicDef> = {
  secondLine: (entity): TopicText | undefined => {
    const levels = levelsOf(entity);
    return levels === undefined ? undefined : { key: 'levels.count', values: { count: levels } };
  },
  typeLine: (entity): TopicText | undefined => {
    if (conditionOf(entity) === undefined) return undefined;
    const levels = levelsOf(entity);
    return levels === undefined
      ? { key: 'typeLine.plain' }
      : { key: 'typeLine.levels', values: { count: levels } };
  },
  properties: (entity): readonly TopicProperty[] => {
    const levels = levelsOf(entity);
    return levels === undefined
      ? []
      : [
          {
            label: { key: 'levels.label' },
            value: { key: 'levels.count', values: { count: levels } },
          },
        ];
  },
};
