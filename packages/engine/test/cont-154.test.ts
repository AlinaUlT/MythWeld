import {
  compute,
  type GatherableEntity,
  loadContentIndex,
  type SystemModule,
} from '@grimoire/engine';
import { describe, expect, it } from 'vitest';

// CONT-154: a grant that says `insteadOf` another grant of its entity. Made-up cards: the control
// values are read off these lines.

type Card = GatherableEntity;
const charm = (slug: string) =>
  ({
    id: `cards:charm/${slug}`,
    key: slug,
    type: 'charm',
    ruleset: 'any',
    name: { en: slug },
  }) as Card;
const hand = {
  id: 'cards:hand/start',
  type: 'hand',
  ruleset: 'any',
  name: { en: 'Start' },
  grants: [
    {
      id: 'plain',
      kind: 'entity',
      choose: { count: 1, from: { type: 'charm' } },
    },
    {
      id: 'other',
      insteadOf: 'plain',
      kind: 'entity',
      choose: { count: 2, from: { type: 'charm' } },
    },
  ],
} as Card;
const cards = loadContentIndex('cards', [
  {
    id: 'cards',
    version: '1.0.0',
    system: 'cards',
    entities: [charm('a'), charm('b'), charm('c'), hand],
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
const run = (choices: Record<string, string[]>) => compute(player(choices), cards, dealer);
const plain = 'cards:hand/start#plain';
const other = 'cards:hand/start#other';

describe('CONT-154 a grant taken instead of another', () => {
  it('offers both while neither has a pick, the alternative marked', () => {
    expect(run({}).pendingChoices.map((each) => [each.part, each.insteadOf])).toEqual([
      [plain, undefined],
      [other, plain],
    ]);
  });

  it('sets the alternative aside when the grant it replaces has a pick', () => {
    const result = run({ [plain]: ['cards:charm/a'] });
    expect(result.pendingChoices).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('sets the grant aside when the alternative has a pick, even a part one', () => {
    const result = run({ [other]: ['cards:charm/b'] });
    expect(result.pendingChoices.map((each) => each.part)).toEqual([other]);
    expect(result.pendingChoices[0]?.chosen).toEqual(['cards:charm/b']);
  });

  it('gives nothing from the grant set aside', () => {
    const result = run({
      [plain]: ['cards:charm/a'],
      [other]: ['cards:charm/b', 'cards:charm/c'],
    });
    expect(result.pendingChoices).toEqual([]);
    expect(result.warnings).toEqual([]);
  });
});
