import {
  compute,
  type GatherableEntity,
  loadContentIndex,
  MAX_TAKES,
  type SystemModule,
} from '@grimoire/engine';
import { describe, expect, it } from 'vitest';

// CONT-66: an entity marked `repeatable` and given again from another place is taken again: its
// grants are reached once more, each with a part of its own (`-take-<n>`), so each take has choices
// of its own; its entry and its effects stay single. One that is not repeatable is gathered once,
// as before (ENG-11). Made-up cards; each expected list is read by hand from `entities` below.

type Card = GatherableEntity & { repeatable?: boolean };
const entry = (slug: string, more: Record<string, unknown> = {}, type = 'card'): Card =>
  ({
    id: `cards:${type}/${slug}`,
    key: slug,
    type,
    ruleset: 'any',
    name: { en: slug },
    ...more,
  }) as Card;

const entities: Card[] = [
  entry('ace'),
  entry('two'),
  entry('three'),
  // Takes one of the cards each time it is given.
  entry('dealt', {
    repeatable: true,
    grants: [{ id: 'pick', kind: 'entity', choose: { count: 1, from: { type: 'card' } } }],
  }),
  // The same, not repeatable.
  entry('once', {
    grants: [{ id: 'pick', kind: 'entity', choose: { count: 1, from: { type: 'card' } } }],
  }),
  // Gives `dealt` twice, from two grants, and `once` twice.
  entry(
    'start',
    {
      grants: [
        { id: 'first', kind: 'entity', fixed: ['cards:card/dealt', 'cards:card/once'] },
        { id: 'second', kind: 'entity', fixed: ['cards:card/dealt', 'cards:card/once'] },
      ],
    },
    'hand',
  ),
  // Repeatable, and gives itself.
  entry('loop', {
    repeatable: true,
    grants: [{ id: 'again', kind: 'entity', fixed: ['cards:card/loop'] }],
  }),
  // Two repeatable cards that give each other.
  entry('ping', {
    repeatable: true,
    grants: [{ id: 'to-pong', kind: 'entity', fixed: ['cards:card/pong'] }],
  }),
  entry('pong', {
    repeatable: true,
    grants: [{ id: 'to-ping', kind: 'entity', fixed: ['cards:card/ping'] }],
  }),
];
const index = loadContentIndex('cards', [
  { id: 'cards', version: '1.0.0', system: 'cards', entities },
]).index;

const player = (choices: Record<string, string[]>, hand = 'cards:hand/start') => ({
  ruleset: 'one',
  allowMixedRulesets: false,
  abilities: { base: {} },
  choices,
  state: { conditions: [], toggles: {} },
  overrides: [],
  localEntities: [] as Card[],
  hand,
});
type Player = ReturnType<typeof player>;
const dealer: SystemModule<Player> = {
  level: () => 1,
  entities: (character) => [{ id: character.hand }],
  statDefaults: () => ({ defaultMax: 1, modFormula: '@score', hasSave: false }),
  derive: () => ({}),
};

describe('CONT-66 a repeatable entity taken again has choices of its own', () => {
  it('reaches its grants once for each place that gives it, with parts of their own', () => {
    const result = compute(player({}), index, dealer);
    expect(result.grants.filter(({ source }) => source === 'cards:card/dealt')).toMatchObject([
      { part: 'cards:card/dealt#pick' },
      { part: 'cards:card/dealt#pick-take-2', take: 2 },
    ]);
    expect(result.pendingChoices.map(({ part }) => part)).toEqual([
      'cards:card/dealt#pick',
      'cards:card/once#pick',
      'cards:card/dealt#pick-take-2',
    ]);
  });

  it('keeps one entry, whose `from` names both places', () => {
    const result = compute(player({}), index, dealer);
    const dealt = result.entities.filter(({ entity }) => entity.id === 'cards:card/dealt');
    expect(dealt.map(({ from }) => from)).toEqual([
      ['cards:hand/start#first', 'cards:hand/start#second'],
    ]);
  });

  it('takes each take its own picks, and the first take keeps its picks when the second changes', () => {
    const picks = (second: string) =>
      compute(
        player({
          'cards:card/dealt#pick': ['cards:card/ace'],
          'cards:card/dealt#pick-take-2': [second],
        }),
        index,
        dealer,
      );
    const chosen = (second: string) =>
      Object.fromEntries(picks(second).grants.map(({ part, chosen }) => [part, chosen]));
    expect(chosen('cards:card/two')).toMatchObject({
      'cards:card/dealt#pick': ['cards:card/ace'],
      'cards:card/dealt#pick-take-2': ['cards:card/two'],
    });
    expect(chosen('cards:card/three')).toMatchObject({
      'cards:card/dealt#pick': ['cards:card/ace'],
      'cards:card/dealt#pick-take-2': ['cards:card/three'],
    });
    // Each pick is gathered.
    expect(picks('cards:card/two').entities.map(({ entity }) => entity.id)).toContain(
      'cards:card/two',
    );
  });

  it('gathers one that is not repeatable once, as before', () => {
    const result = compute(player({}), index, dealer);
    expect(result.grants.filter(({ source }) => source === 'cards:card/once')).toHaveLength(1);
    expect(result.grants.filter(({ take }) => take !== undefined).map(({ part }) => part)).toEqual([
      'cards:card/dealt#pick-take-2',
    ]);
  });

  it('does not take an entity again from its own grant', () => {
    const result = compute(player({}, 'cards:card/loop'), index, dealer);
    expect(result.grants.map(({ part }) => part)).toEqual(['cards:card/loop#again']);
  });

  it(`stops entities that give each other at ${MAX_TAKES} takes`, () => {
    const result = compute(player({}, 'cards:card/ping'), index, dealer);
    const takes = (source: string) => result.grants.filter((reached) => reached.source === source);
    expect(takes('cards:card/ping').length).toBeLessThanOrEqual(MAX_TAKES);
    expect(takes('cards:card/pong').length).toBeLessThanOrEqual(MAX_TAKES);
    expect(takes('cards:card/ping').length).toBeGreaterThan(1);
  });
});
