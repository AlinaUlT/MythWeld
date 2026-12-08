// CONT-45: the Classes topic (ADR 013): a class is one entry per ruleset. A card says its hit die;
// its window has the type line, a box with the hit die, primary abilities, saving throws, the
// level the subclass comes at and the spellcasting ability, and under the text its subclasses and
// its level table (`ClassWindow`). Its text: the `libClasses` namespace.
import type { AppEntity } from '../../content/packs';
import { nameIn } from '../../sheet/names';
import type { TopicDef, TopicProperty, TopicText } from '../topic';
import { ClassWindow } from '../windows/ClassWindow';

const classOf = (entity: AppEntity) => (entity.type === 'class' ? entity : undefined);

/** The names of the abilities with these keys, as the entry's own pack names them. */
const namesOf = (keys: readonly string[], pack: readonly AppEntity[]): string =>
  keys
    .map((key) => {
      const found = pack.find((entity) => entity.type === 'ability' && entity.key === key);
      return found === undefined ? key : nameIn(found.name);
    })
    .join(', ');

const list = (keys: readonly string[], pack: readonly AppEntity[]): TopicText => ({
  key: 'list',
  values: { names: namesOf(keys, pack) },
});

const dieOf = (hitDie: number): TopicText => ({ key: 'hitDie', values: { die: `d${hitDie}` } });

export const topic: Partial<TopicDef> = {
  secondLine: (entity) => {
    const cls = classOf(entity);
    return cls === undefined ? undefined : { key: 'secondLine', values: { die: `d${cls.hitDie}` } };
  },
  typeLine: (entity) => {
    const cls = classOf(entity);
    return cls === undefined ? undefined : { key: 'typeLine', values: { die: `d${cls.hitDie}` } };
  },
  properties: (entity, pack): readonly TopicProperty[] => {
    const cls = classOf(entity);
    if (cls === undefined) return [];
    const rows: TopicProperty[] = [{ label: { key: 'hitDieLabel' }, value: dieOf(cls.hitDie) }];
    if (cls.primaryAbilities !== undefined) {
      rows.push({ label: { key: 'primary' }, value: list(cls.primaryAbilities, pack) });
    }
    rows.push({ label: { key: 'saves' }, value: list(cls.saves, pack) });
    rows.push({
      label: { key: 'subclassLevel' },
      value: { key: 'level', values: { level: cls.subclassLevel } },
    });
    if (cls.spellcasting !== undefined) {
      rows.push({ label: { key: 'casting' }, value: list([cls.spellcasting.ability], pack) });
    }
    return rows;
  },
  extra: ClassWindow,
};
