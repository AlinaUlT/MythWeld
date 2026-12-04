import { describe, expect, it } from 'vitest';
import type { AppEntity } from '../src/content/packs';
import i18n from '../src/i18n';
import { type Choices, type Listed, sectionsOf } from '../src/library/list';
import { filterValues, type TopicText, topicDef } from '../src/library/topic';

// CONT-101: a spell's school and class are named by the `spellSchool` and `class` entity of the
// spell's own pack, not by a key in the topic's text. The pack here is made up: a homebrew school
// "Chronomancy" and a class "Time Warden", beside an SRD-style school with its own name, and a
// spell whose school the pack does not hold (SPEC §8.2: it shows `Missing: <key>`).

const named = (type: string, key: string, name: string) =>
  ({
    id: `p:${type}/${key}`,
    type,
    key,
    ruleset: '2014',
    name: { en: name },
  }) as unknown as AppEntity;
const entities: AppEntity[] = [
  named('spellSchool', 'chronomancy', 'Chronomancy'),
  named('spellSchool', 'evocation', 'Evocation'),
  named('class', 'time-warden', 'Time Warden'),
];
const listed = (id: string, school: string, level: number, classes: string[]): Listed => ({
  entity: {
    id: `p:spell/${id}`,
    type: 'spell',
    ruleset: '2014',
    name: { en: id },
    level,
    school,
    castingTime: { value: 1, unit: 'action' },
    components: { v: true, s: true },
    concentration: false,
    ritual: id === 'rewind',
    classes,
  } as unknown as AppEntity,
  pack: { pack: { id: 'p', title: { en: 'P' }, entities } } as unknown as Listed['pack'],
});
const rewind = listed('rewind', 'chronomancy', 1, ['time-warden']);
const spark = listed('spark', 'evocation', 0, ['time-warden', 'bard']);
const lost = listed('lost', 'gone', 2, []);

const def = topicDef('spells');
const say = ({ key, values }: TopicText) =>
  i18n.t(key as never, { ns: def.ns, ...values } as never) as unknown as string;
const pack = (each: Listed) => each.pack.pack.entities;
const choices: Choices = { query: '', edition: '', group: 'school', sort: 'name', filters: {} };

describe('CONT-101 a spell names its school and class by its pack', () => {
  it('says a homebrew school on the card and in the window', () => {
    expect(say(def.secondLine?.(rewind.entity, pack(rewind)) as TopicText)).toBe('Chronomancy');
    expect(say(def.typeLine?.(rewind.entity, pack(rewind)) as TopicText)).toBe(
      'Level 1, Chronomancy (ritual)',
    );
    expect(say(def.typeLine?.(spark.entity, pack(spark)) as TopicText)).toBe('Cantrip, Evocation');
  });

  it('says Missing: <key> for a school the pack does not hold', () => {
    expect(say(def.secondLine?.(lost.entity, pack(lost)) as TopicText)).toBe('Missing: gone');
    expect(say(def.typeLine?.(lost.entity, pack(lost)) as TopicText)).toBe(
      'Level 2, Missing: gone',
    );
  });

  it('heads the school groups (in the order of their first spell by name) and the school and class filters with the pack names', () => {
    const { sections } = sectionsOf(def, [rewind, spark, lost], choices);
    expect(sections.map((s) => (s.heading && 'key' in s.heading ? say(s.heading) : ''))).toEqual([
      'Missing: gone',
      'Chronomancy',
      'Evocation',
    ]);
    const label = (id: string, each: Listed) =>
      filterValues(def.filters?.find((f) => f.id === id) as never, each.entity, pack(each)).map(
        (v) => say(v.label),
      );
    expect(label('school', rewind)).toEqual(['Chronomancy']);
    expect(label('class', spark)).toEqual(['Time Warden', 'Missing: bard']);
  });
});
