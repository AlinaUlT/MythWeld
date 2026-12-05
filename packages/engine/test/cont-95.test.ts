import {
  compute,
  type GatherableEntity,
  loadContentIndex,
  type SystemModule,
} from '@grimoire/engine';
import { describe, expect, it } from 'vitest';

// CONT-95: a choice filter's `classList` keeps the entries whose `classes` name that class, and
// `level` the entries of that level. Made-up charms: the list names the classes by hand, so the
// control values are read off these lines.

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
      id: 'list',
      kind: 'entity',
      choose: { count: 1, from: { type: 'charm', classList: 'red' } },
    },
    {
      id: 'level',
      kind: 'entity',
      choose: { count: 1, from: { type: 'charm', level: 0 } },
    },
    {
      id: 'both',
      kind: 'entity',
      choose: { count: 1, from: { type: 'charm', classList: 'red', level: 0 } },
    },
  ],
} as Card;
const cards = loadContentIndex('cards', [
  {
    id: 'cards',
    version: '1.0.0',
    system: 'cards',
    entities: [
      charm('a', ['red'], 0),
      charm('b', ['red', 'blue'], 1),
      charm('c', ['blue'], 0),
      { ...charm('d', [], 0), classes: undefined, level: undefined } as Card,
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

describe('CONT-95 a choice filter with `classList` and `level`', () => {
  it('offers the entries of the list, of the level, and of both', () => {
    const result = compute(player({}), cards, dealer);
    expect(result.pendingChoices.map(({ part, options }) => [part, [...options].sort()])).toEqual([
      ['cards:hand/start#list', ['cards:charm/a', 'cards:charm/b']],
      ['cards:hand/start#level', ['cards:charm/a', 'cards:charm/c']],
      ['cards:hand/start#both', ['cards:charm/a']],
    ]);
  });

  it('warns of a pick off the list, and not of one on it', () => {
    const result = compute(
      player({
        'cards:hand/start#both': ['cards:charm/c'],
        'cards:hand/start#list': ['cards:charm/b'],
      }),
      cards,
      dealer,
    );
    expect(result.warnings.map(({ message: _, ...warning }) => warning)).toEqual([
      {
        code: 'notAnOption',
        part: 'cards:hand/start#both',
        item: 'cards:charm/c',
      },
    ]);
  });
});
