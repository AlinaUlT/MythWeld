import {
  compute,
  type GatherableEntity,
  keyOfTake,
  loadContentIndex,
  type SystemModule,
} from '@grimoire/engine';
import { describe, expect, it } from 'vitest';

// CONT-107: a choice filter's `classListFrom` keeps the entries on a class every item picked in
// another grant names, and `classListAmong` bounds the classes it reads. Made-up charms: their
// classes are written by hand, so the control values are read off these lines.

type Card = GatherableEntity;
const charm = (slug: string, classes: string[], level: number) =>
  ({
    id: `cards:charm/${slug}`,
    key: slug,
    type: 'charm',
    ruleset: 'any',
    name: { en: slug },
    classes,
    level,
  }) as Card;
const hand = {
  id: 'cards:hand/start',
  type: 'hand',
  ruleset: 'any',
  name: { en: 'Start' },
  grants: [
    {
      id: 'first',
      kind: 'entity',
      choose: { count: 2, from: { type: 'charm', level: 0 } },
    },
    {
      id: 'second',
      kind: 'entity',
      choose: {
        count: 1,
        from: { type: 'charm', level: 1, classListFrom: 'first', classListAmong: ['red', 'blue'] },
      },
    },
  ],
} as Card;
const cards = loadContentIndex('cards', [
  {
    id: 'cards',
    version: '1.0.0',
    system: 'cards',
    entities: [
      charm('a', ['red', 'green'], 0),
      charm('b', ['red', 'blue'], 0),
      charm('c', ['blue'], 0),
      charm('x', ['red'], 1),
      charm('y', ['blue'], 1),
      charm('z', ['green'], 1),
      charm('w', ['red', 'blue'], 1),
      hand,
    ],
  },
]).index;

const player = (choices: Record<string, string[]>) => ({
  ruleset: 'one',
  allowMixedRulesets: false,
  abilities: { base: {} },
  choices,
  state: { conditions: [], toggles: {} },
  overrides: [],
  localEntities: [] as Card[],
});
const dealer: SystemModule<ReturnType<typeof player>> = {
  level: () => 1,
  entities: () => [{ id: 'cards:hand/start' }],
  statDefaults: () => ({ defaultMax: 1, modFormula: '@score', hasSave: false }),
  derive: () => ({}),
};

const second = (choices: Record<string, string[]>) =>
  compute(player(choices), cards, dealer).pendingChoices.find(
    ({ part }) => part === 'cards:hand/start#second',
  );
const sorted = (options: readonly string[] | undefined) => [...(options ?? [])].sort();
const all = ['x', 'y', 'w'].map((slug) => `cards:charm/${slug}`).sort();

describe('CONT-107 a choice filter with `classListFrom` and `classListAmong`', () => {
  it('offers every entry of the bounded classes while the first grant has no pick', () => {
    expect(sorted(second({})?.options)).toEqual(all);
  });

  it('offers the entries on a class every pick names, within the bounded classes', () => {
    const at = (picks: string[]) =>
      sorted(second({ 'cards:hand/start#first': picks.map((s) => `cards:charm/${s}`) })?.options);
    // a is red and green; green is outside the bound.
    expect(at(['a'])).toEqual(['cards:charm/w', 'cards:charm/x']);
    // a and b are both red.
    expect(at(['a', 'b'])).toEqual(['cards:charm/w', 'cards:charm/x']);
    // b and c are both blue.
    expect(at(['b', 'c'])).toEqual(['cards:charm/w', 'cards:charm/y']);
    // a and c share no class: nothing is offered.
    expect(at(['a', 'c'])).toEqual([]);
  });

  it('warns of a pick off the picked list, and not of one on it', () => {
    const picks = ['cards:charm/b', 'cards:charm/c'];
    const warned = (item: string) =>
      compute(
        player({ 'cards:hand/start#first': picks, 'cards:hand/start#second': [item] }),
        cards,
        dealer,
      )
        .warnings.filter(({ code }) => code === 'notAnOption')
        .map((warning) => ('item' in warning ? warning.item : undefined));
    expect(warned('cards:charm/y')).toEqual([]);
    expect(warned('cards:charm/x')).toEqual(['cards:charm/x']);
  });
});

describe('CONT-107 the key of a resource for a take', () => {
  it('is the key for the first take, and has the take after it for a later one', () => {
    expect(keyOfTake('magicInitiate')).toBe('magicInitiate');
    expect(keyOfTake('magicInitiate', 1)).toBe('magicInitiate');
    expect(keyOfTake('magicInitiate', 2)).toBe('magicInitiateTake2');
    expect(keyOfTake('magicInitiate', 3)).toBe('magicInitiateTake3');
  });
});
