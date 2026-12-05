import {
  compute,
  type GatherableEntity,
  loadContentIndex,
  type ProficiencyGiven,
  type SystemModule,
} from '@grimoire/engine';
import { describe, expect, it } from 'vitest';

// CONT-90: a choice filter's `expertise` keeps the entries the character has (`true`) or lacks
// (`false`) Expertise in. The module says what Expertise is (`proficientWith` with `expert`); here
// a made-up one reads level 2 of a `known` proficiency. Each expected list is read by hand from
// `hand` below: the ace is known at level 2, the two at level 1, the three not at all.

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
    { id: 'know', kind: 'proficiency', category: 'known', fixed: ['ace'], level: 2 },
    { id: 'half', kind: 'proficiency', category: 'known', fixed: ['two'] },
    {
      id: 'lacking',
      kind: 'entity',
      choose: { count: 1, from: { type: 'card', proficient: true, expertise: false } },
    },
    { id: 'having', kind: 'entity', choose: { count: 1, from: { type: 'card', expertise: true } } },
    { id: 'any', kind: 'entity', choose: { count: 1, from: { type: 'card', expertise: false } } },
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
  proficientWith?: (entity: Card, given: readonly ProficiencyGiven[], expert?: boolean) => boolean,
): SystemModule<ReturnType<typeof player>> => ({
  level: () => 1,
  entities: () => [{ id: 'cards:hand/start' }],
  statDefaults: () => ({ defaultMax: 1, modFormula: '@score', hasSave: false }),
  derive: () => ({}),
  ...(proficientWith && { proficientWith }),
});
const known = (card: Card, given: readonly ProficiencyGiven[], expert = false) =>
  given.some(
    ({ category, key, level }) =>
      category === 'known' && key === card.key && (level ?? 1) >= (expert ? 2 : 1),
  );

const optionsOf = (result: ReturnType<typeof compute>) =>
  result.pendingChoices.map(({ part, options }) => [part, options]);

describe('CONT-90 a choice filter keeps what the character has or lacks Expertise in', () => {
  it('leaves the flag out when the module gives no rule for it', () => {
    const all = ['cards:card/ace', 'cards:card/two', 'cards:card/three'];
    expect(optionsOf(compute(player({}), cards, dealer()))).toEqual([
      ['cards:hand/start#lacking', all],
      ['cards:hand/start#having', all],
      ['cards:hand/start#any', all],
    ]);
  });

  it('offers the proficient entries without Expertise, the ones with it, and the rest', () => {
    const result = compute(player({}), cards, dealer(known));
    expect(optionsOf(result)).toEqual([
      ['cards:hand/start#lacking', ['cards:card/two']],
      ['cards:hand/start#having', ['cards:card/ace']],
      ['cards:hand/start#any', ['cards:card/two', 'cards:card/three']],
    ]);
    expect(result.warnings).toEqual([]);
  });

  it('warns of a pick that has Expertise where the filter lacks it, and uses it', () => {
    const result = compute(
      player({ 'cards:hand/start#lacking': ['cards:card/ace'] }),
      cards,
      dealer(known),
    );
    expect(result.warnings.filter(({ code }) => code === 'notAnOption')).toMatchObject([
      { part: 'cards:hand/start#lacking', item: 'cards:card/ace' },
    ]);
  });
});
