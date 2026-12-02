import {
  compute,
  type GatherableEntity,
  loadContentIndex,
  type ProficiencyGiven,
  type SystemModule,
} from '@grimoire/engine';
import { describe, expect, it } from 'vitest';

// CONT-64: a choice filter's `proficient` keeps the entries the character is proficient with. What
// that means is the module's (`proficientWith`); the core gathers every proficiency first, so a
// grant that comes later in the walk still counts. Made-up cards; each expected list is read by
// hand from `cards` below.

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
    // These come before the grant that makes the character proficient with the ace.
    { id: 'known', kind: 'entity', choose: { count: 1, from: { type: 'card', proficient: true } } },
    { id: 'wrong', kind: 'entity', choose: { count: 1, from: { type: 'card', proficient: true } } },
    { id: 'rest', kind: 'entity', choose: { count: 1, from: { type: 'card', proficient: false } } },
    { id: 'know', kind: 'proficiency', category: 'known', fixed: ['ace'] },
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
const dealer = (
  proficientWith?: (entity: Card, given: readonly ProficiencyGiven[]) => boolean,
): SystemModule<ReturnType<typeof player>> => ({
  level: () => 1,
  entities: () => [{ id: 'cards:hand/start' }],
  statDefaults: () => ({ defaultMax: 1, modFormula: '@score', hasSave: false }),
  derive: () => ({}),
  ...(proficientWith && { proficientWith }),
});
const known = (card: Card, given: readonly ProficiencyGiven[]) =>
  given.some(({ category, key }) => category === 'known' && key === card.key);

const optionsOf = (result: ReturnType<typeof compute>) =>
  result.pendingChoices.map(({ part, options }) => [part, options]);

describe('CONT-64 a choice filter keeps what the character is proficient with', () => {
  it('leaves the flag out when the module gives no rule for it', () => {
    const result = compute(player({}), cards, dealer());
    const all = ['cards:card/ace', 'cards:card/two', 'cards:card/three'];
    expect(optionsOf(result)).toEqual([
      ['cards:hand/start#known', all],
      ['cards:hand/start#wrong', all],
      ['cards:hand/start#rest', all],
    ]);
  });

  it('offers the proficient entries for `true` and the others for `false`', () => {
    const result = compute(player({}), cards, dealer(known));
    expect(optionsOf(result)).toEqual([
      ['cards:hand/start#known', ['cards:card/ace']],
      ['cards:hand/start#wrong', ['cards:card/ace']],
      ['cards:hand/start#rest', ['cards:card/two', 'cards:card/three']],
    ]);
    expect(result.warnings).toEqual([]);
  });

  it('warns of a pick that is not an option once every proficiency is gathered, and uses it', () => {
    const result = compute(
      player({
        // The ace is proficient by a grant that comes after these: no warning for it.
        'cards:hand/start#known': ['cards:card/ace'],
        'cards:hand/start#wrong': ['cards:card/two'],
        'cards:hand/start#rest': ['cards:card/two'],
      }),
      cards,
      dealer(known),
    );
    expect(result.warnings.map(({ message: _, ...warning }) => warning)).toEqual([
      { code: 'notAnOption', part: 'cards:hand/start#wrong', item: 'cards:card/two' },
    ]);
    expect(result.pendingChoices).toEqual([]);
    expect(result.entities.map(({ entity }) => entity.id)).toEqual([
      'cards:hand/start',
      'cards:card/ace',
      'cards:card/two',
    ]);
  });
});
