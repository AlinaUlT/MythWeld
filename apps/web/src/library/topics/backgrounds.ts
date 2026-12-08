// CONT-47: the Backgrounds topic (ADR 012 item 3). A background is one entry per ruleset (ADR 013
// item 5), so nothing here reads the edition. Its card names the skills it gives; its window has the
// type line and a box with what its grants give: ability scores, feat, skills, tools, languages and
// feature. Everything is read from the entry's `grants`, and a name from the entry's own pack (a
// key the pack does not name shows as it is). Its text: the `libBackgrounds` namespace.
import { countOf } from '@grimoire/engine';
import type { AppEntity } from '../../content/packs';
import { nameIn } from '../../sheet/names';
import type { TopicDef, TopicProperty, TopicText } from '../topic';

type Background = Extract<AppEntity, { type: 'background' }>;
type Grant = NonNullable<Background['grants']>[number];

const backgroundOf = (entity: AppEntity): Background | undefined =>
  entity.type === 'background' ? entity : undefined;

const grantsOf = (background: Background, kind: Grant['kind']): Grant[] =>
  (background.grants ?? []).filter((grant) => grant.kind === kind);

/** The name the pack gives the entity of this type and key, or the key. */
const keyName = (type: 'skill' | 'ability', key: string, pack: readonly AppEntity[]): string => {
  const found = pack.find((entity) => entity.type === type && entity.key === key);
  return found === undefined ? key : nameIn(found.name);
};

type ProficiencyGrant = Extract<Grant, { kind: 'proficiency' }>;

const proficiencies = (background: Background, category: string): ProficiencyGrant[] =>
  (background.grants ?? []).filter(
    (grant): grant is ProficiencyGrant =>
      grant.kind === 'proficiency' && grant.category === category,
  );

/** The keys a list of proficiency grants names outright. */
const fixedKeys = (grants: readonly ProficiencyGrant[]): string[] =>
  grants.flatMap((grant) => [...(grant.fixed ?? [])]);

/** How many a list of proficiency grants lets the person pick. */
const pickCount = (grants: readonly ProficiencyGrant[]): number =>
  grants.reduce((sum, grant) => sum + (grant.choose === undefined ? 0 : countOf(grant.choose)), 0);

const names = (list: readonly string[]): TopicText => ({
  key: 'list',
  values: { names: list.join(', ') },
});

/** A proficiency row: the fixed names, then "Choose N" when the person picks some. */
function proficiencyRow(
  label: string,
  grants: readonly ProficiencyGrant[],
  name: (key: string) => string,
): TopicProperty | undefined {
  const fixed = fixedKeys(grants).map(name);
  const picks = pickCount(grants);
  if (fixed.length === 0 && picks === 0) return undefined;
  const value: TopicText =
    picks === 0
      ? names(fixed)
      : fixed.length === 0
        ? { key: 'choose', values: { count: picks } }
        : { key: 'listAndChoose', values: { names: fixed.join(', '), count: picks } };
  return { label: { key: label }, value };
}

export const topic: Partial<TopicDef> = {
  // CONT-113: the card names the fixed skills, from the entry's own pack (a key the pack lacks shows as it is).
  secondLine: (entity, pack = []) => {
    const background = backgroundOf(entity);
    if (background === undefined) return undefined;
    const skills = fixedKeys(proficiencies(background, 'skill'));
    return skills.length === 0
      ? undefined
      : {
          key: 'secondLine',
          values: { names: skills.map((key) => keyName('skill', key, pack)).join(', ') },
        };
  },
  typeLine: (entity) => (backgroundOf(entity) === undefined ? undefined : { key: 'typeLine' }),
  properties: (entity, pack): readonly TopicProperty[] => {
    const background = backgroundOf(entity);
    if (background === undefined) return [];
    const rows: (TopicProperty | undefined)[] = [];

    for (const grant of grantsOf(background, 'abilityScore')) {
      if (grant.kind !== 'abilityScore') continue;
      const keys = grant.mode === 'distribute' ? grant.from : Object.keys(grant.values);
      rows.push({
        label: { key: 'abilities' },
        value: names(keys.map((key) => keyName('ability', key, pack))),
      });
    }
    for (const grant of grantsOf(background, 'entity')) {
      if (grant.kind !== 'entity') continue;
      for (const id of grant.fixed ?? []) {
        const found = pack.find((each) => each.id === id);
        if (found?.type !== 'feat' && found?.type !== 'feature') continue;
        rows.push({
          label: { key: found.type },
          value: { key: 'list', values: { names: nameIn(found.name) } },
        });
      }
    }
    rows.push(
      proficiencyRow('skills', proficiencies(background, 'skill'), (key) =>
        keyName('skill', key, pack),
      ),
      proficiencyRow('tools', proficiencies(background, 'tool'), (key) => key),
      proficiencyRow('languages', proficiencies(background, 'language'), (key) => key),
    );
    return rows.filter((row): row is TopicProperty => row !== undefined);
  },
};
