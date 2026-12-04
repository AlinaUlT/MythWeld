import {
  compute,
  type GatherableEntity,
  loadContentIndex,
  type ProficiencyGiven,
  type SystemModule,
} from '@grimoire/engine';
import { describe, expect, it } from 'vitest';

// CONT-85: a choice filter's `keys` names the entries it may find, so a named list can be narrowed
// by `proficient`. Made-up cards: the character is proficient with the ace and the three, the
// choice names the ace and the two, so the ace is the only card both lists keep (read by hand).

type Card = GatherableEntity;
const card = (slug: string): Card => ({
  id: `cards:card/${slug}`,
  key: slug,
  type: 'card',
  ruleset: 'any',
  name: { en: slug },
});
const hand = {
  id: 'cards:hand/start',
  type: 'hand',
  ruleset: 'any',
  name: { en: 'Start' },
  grants: [
    {
      id: 'named',
      kind: 'entity',
      choose: { count: 1, from: { type: 'card', keys: ['ace', 'two'], proficient: true } },
    },
    {
      id: 'namedOnly',
      kind: 'entity',
      choose: { count: 1, from: { type: 'card', keys: ['ace', 'two'] } },
    },
    { id: 'know', kind: 'proficiency', category: 'known', fixed: ['ace', 'three'] },
  ],
} as Card;
const cards = loadContentIndex('cards', [
  {
    id: 'cards',
    version: '1.0.0',
    system: 'cards',
    entities: [card('ace'), card('two'), card('three'), hand],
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
  proficientWith: (entity: Card, given: readonly ProficiencyGiven[]) =>
    given.some(({ category, key }) => category === 'known' && key === entity.key),
};
const optionsOf = (result: ReturnType<typeof compute>) =>
  result.pendingChoices.map(({ part, options }) => [part, options]);

describe('CONT-85 a choice filter with `keys`', () => {
  it('offers only the named entries the character is proficient with', () => {
    const result = compute(player({}), cards, dealer);
    expect(optionsOf(result)).toEqual([
      ['cards:hand/start#named', ['cards:card/ace']],
      ['cards:hand/start#namedOnly', ['cards:card/ace', 'cards:card/two']],
    ]);
  });

  it('warns of a pick outside the names, and of a named one it is not proficient with', () => {
    const result = compute(
      player({
        'cards:hand/start#named': ['cards:card/three'],
        'cards:hand/start#namedOnly': ['cards:card/two'],
      }),
      cards,
      dealer,
    );
    expect(result.warnings.map(({ message: _, ...warning }) => warning)).toEqual([
      { code: 'notAnOption', part: 'cards:hand/start#named', item: 'cards:card/three' },
    ]);
  });
});
