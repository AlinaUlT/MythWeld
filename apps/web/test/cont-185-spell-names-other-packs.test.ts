import { describe, expect, it, vi } from 'vitest';
import type { AppEntity, InstalledPack } from '../src/content/packs';
import i18n from '../src/i18n';
import { type Listed, lookupFor } from '../src/library/list';
import { filterValues, type TopicText, topicDef } from '../src/library/topic';

// CONT-185 (the owner's yes to CONT-101 section 9): a spell's school or class is named by its own
// pack first, and when that pack lacks the key, by another installed pack. A key found nowhere is
// still `Missing: <key>` (SPEC section 8.2). The packs here are made up.

const named = (type: string, key: string, name: string) =>
  ({
    id: `x:${type}/${key}`,
    type,
    key,
    ruleset: '2014',
    name: { en: name },
  }) as unknown as AppEntity;
const packOf = (id: string, entities: AppEntity[]): InstalledPack =>
  ({ origin: 'builtIn', pack: { id, title: { en: id }, entities } }) as unknown as InstalledPack;

const homebrew = packOf('home', [named('spellSchool', 'evocation', 'Own Evocation')]);
const base = packOf('base', [
  named('spellSchool', 'evocation', 'Base Evocation'),
  named('spellSchool', 'chronomancy', 'Chronomancy'),
  named('class', 'time-warden', 'Time Warden'),
]);
vi.mock('../src/content/packs', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/content/packs')>()),
  installedPacks: () => ({ packs: [homebrew, base], unopened: [] }),
}));

const spell = (school: string, classes: string[]): Listed => ({
  entity: {
    id: `home:spell/s-${school}`,
    type: 'spell',
    ruleset: '2014',
    name: { en: school },
    level: 1,
    school,
    castingTime: { value: 1, unit: 'action' },
    components: { v: true, s: true },
    concentration: false,
    ritual: false,
    classes,
  } as unknown as AppEntity,
  pack: homebrew,
});
const def = topicDef('spells');
const say = ({ key, values }: TopicText) =>
  i18n.t(key as never, { ns: def.ns, ...values } as never) as unknown as string;

describe('CONT-185 a key the own pack lacks is looked up in the other installed packs', () => {
  it('puts the own pack first and the others after it', () => {
    const ids = lookupFor(homebrew).map((entity) => entity.id);
    expect(ids[0]).toBe('x:spellSchool/evocation');
    expect(ids).toHaveLength(4);
  });

  it('names a school by the own pack when it has the key, else by another pack', () => {
    const own = spell('evocation', []);
    const other = spell('chronomancy', []);
    expect(say(def.secondLine?.(own.entity, lookupFor(homebrew)) as TopicText)).toBe(
      'Own Evocation',
    );
    expect(say(def.secondLine?.(other.entity, lookupFor(homebrew)) as TopicText)).toBe(
      'Chronomancy',
    );
    expect(say(def.typeLine?.(other.entity, lookupFor(homebrew)) as TopicText)).toBe(
      'Level 1, Chronomancy',
    );
  });

  it('names a class by another pack, and a key found nowhere stays Missing', () => {
    const each = spell('gone', ['time-warden', 'nobody']);
    const labels = filterValues(
      def.filters?.find((filter) => filter.id === 'class') as NonNullable<typeof def.filters>[0],
      each.entity,
      lookupFor(homebrew),
    ).map((value) => say(value.label));
    expect(labels).toEqual(['Time Warden', 'Missing: nobody']);
    expect(say(def.typeLine?.(each.entity, lookupFor(homebrew)) as TopicText)).toBe(
      'Level 1, Missing: gone',
    );
  });
});
