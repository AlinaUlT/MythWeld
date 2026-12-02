import { type Computed, compute, loadContentIndex } from '@grimoire/engine';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionEntity,
  type fifthEditionCharacterSchema,
  fifthEditionModule,
  grantCastingStat,
  openFifthEditionCharacter,
  openFifthEditionPack,
} from '../src/index.ts';
import { opened } from './golden/checks.ts';
import { goldenA, srd2014 } from './golden/index.ts';

// CONT-63: a `spell` grant with `abilityFrom` casts with the stat the person picks. The pick is one
// choice of the entity, stored under `<entityId>#<firstGrantId>-ability`. The feat is made up; the
// numbers are worked out by hand from golden A (SPEC §6.7): CHA 12 → +1, INT 8 → −1, level 1 → +2.
// DC = 8 + modifier + 2, attack = modifier + 2.

type CharacterInput = z.input<typeof fifthEditionCharacterSchema>;
type EntityInput = CharacterInput['localEntities'][number];
type Grants = NonNullable<Extract<EntityInput, { type: 'feat' }>['grants']>;

const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened(openFifthEditionPack(srd2014))]);
const bless = 'srd-2014:spell/bless';
const cureWounds = 'srd-2014:spell/cure-wounds';
const ASKS = 'character:feat/gifted#charm-ability';

function computed(character: CharacterInput): Computed<FifthEditionEntity> {
  const result = compute(
    opened(openFifthEditionCharacter(character)),
    index.index,
    fifthEditionModule,
  );
  for (const [path, steps] of Object.entries(result.breakdown)) {
    expect(
      steps.reduce((total, step) => total + step.change, 0),
      path,
    ).toBe(result.values[path]);
  }
  return result;
}

const statCasting = (result: Computed<FifthEditionEntity>) =>
  Object.fromEntries(
    Object.entries(result.values).filter(([path]) => /^abilities\.[^.]+\.spell\./.test(path)),
  );

const rules = (result: Computed<FifthEditionEntity>) =>
  result.warnings.flatMap((warning) =>
    warning.code === 'characterRule' ? [{ rule: warning.rule, data: warning.data }] : [],
  );

/** A made-up feat with these grants, which the golden has by hand, and these picks. */
function having(grants: Grants, choices: Record<string, string[]> = {}): CharacterInput {
  const feat: EntityInput = {
    id: 'character:feat/gifted',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Gifted' },
    source: { pack: 'character' },
    grants,
  };
  return {
    ...goldenA,
    choices: { ...goldenA.choices, ...choices },
    localEntities: [feat],
    systemData: {
      ...goldenA.systemData,
      feats: [...goldenA.systemData.feats, { id: feat.id }],
    },
  };
}

const charm: Grants[number] = {
  id: 'charm',
  kind: 'spell',
  fixed: [bless],
  abilityFrom: ['int', 'cha'],
};
const lore: Grants[number] = {
  id: 'lore',
  kind: 'spell',
  fixed: [cureWounds],
  abilityFrom: ['int', 'cha'],
};

describe('CONT-63 a spell grant takes its casting stat from the pick', () => {
  it('names the stat a grant has, else the pick, else none', () => {
    type Grant = Parameters<typeof grantCastingStat>[0];
    const own: Grant = { id: 'own', kind: 'spell', fixed: [bless], ability: 'wis' };
    const open: Grant = { id: 'open', kind: 'spell', fixed: [bless], abilityFrom: ['int', 'cha'] };
    const plain: Grant = { id: 'plain', kind: 'spell', fixed: [bless] };
    expect(grantCastingStat(own, 'cha')).toBe('wis');
    expect(grantCastingStat(open, 'cha')).toBe('cha');
    expect(grantCastingStat(open)).toBeUndefined();
    // A pick given to a grant that offers none is not read.
    expect(grantCastingStat(plain, 'cha')).toBeUndefined();
    expect(
      grantCastingStat({ id: 'skills', kind: 'proficiency', category: 'skill', fixed: ['arcana'] }),
    ).toBeUndefined();
  });

  it('names no stat before the pick, and asks for it as one pending choice', () => {
    const result = computed(having([charm, lore]));
    expect(statCasting(result)).toEqual({});
    const asked = result.pendingChoices.filter((choice) => choice.part === ASKS);
    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatchObject({ chosen: [], options: ['int', 'cha'] });
    // Two grants of the feat share the one pick; the golden asks for nothing else.
    expect(result.pendingChoices.map((choice) => choice.part)).toEqual([ASKS]);
    expect(rules(result)).toEqual([]);
  });

  it('casts with CHA when it is picked: DC 8 + 1 + 2 = 11, attack 1 + 2 = 3', () => {
    const result = computed(having([charm, lore], { [ASKS]: ['cha'] }));
    expect(statCasting(result)).toEqual({
      'abilities.cha.spell.dc': 11,
      'abilities.cha.spell.attack': 3,
    });
    expect(result.pendingChoices).toEqual([]);
    expect(result.breakdown['abilities.cha.spell.dc']).toEqual([
      { kind: 'rule', rule: 'spellDcBase', value: 8, change: 8 },
      { kind: 'path', path: 'abilities.cha.mod', value: 1, change: 1 },
      { kind: 'path', path: 'prof', value: 2, change: 2 },
      { kind: 'path', path: 'spell.dc.bonus', value: 0, change: 0 },
    ]);
    expect(rules(result)).toEqual([]);
  });

  it('casts with INT when that is picked instead: DC 8 − 1 + 2 = 9, attack −1 + 2 = 1', () => {
    const result = computed(having([charm, lore], { [ASKS]: ['int'] }));
    expect(statCasting(result)).toEqual({
      'abilities.int.spell.dc': 9,
      'abilities.int.spell.attack': 1,
    });
  });

  it('keeps a grant that names its own stat out of the pick', () => {
    // CHA by the first grant's name; the second grant leaves INT or CHA to the pick.
    const own: Grants[number] = { id: 'own', kind: 'spell', fixed: [bless], ability: 'cha' };
    const open = computed(having([own, lore]));
    expect(statCasting(open)).toEqual({
      'abilities.cha.spell.dc': 11,
      'abilities.cha.spell.attack': 3,
    });
    expect(open.pendingChoices.map((choice) => choice.part)).toEqual([
      'character:feat/gifted#lore-ability',
    ]);
    const picked = computed(having([own, lore], { 'character:feat/gifted#lore-ability': ['int'] }));
    expect(Object.keys(statCasting(picked)).sort()).toEqual([
      'abilities.cha.spell.attack',
      'abilities.cha.spell.dc',
      'abilities.int.spell.attack',
      'abilities.int.spell.dc',
    ]);
  });

  it('asks for nothing from a grant the character has not reached', () => {
    const later: Grants[number] = { ...charm, atLevel: 3 };
    const result = computed(having([later]));
    expect(result.pendingChoices).toEqual([]);
    expect(statCasting(result)).toEqual({});
  });

  it('uses a stat the grant does not offer, and warns; STR 13 → +1 gives DC 11', () => {
    const result = computed(having([charm], { [ASKS]: ['str'] }));
    expect(statCasting(result)).toMatchObject({ 'abilities.str.spell.dc': 11 });
    expect(rules(result)).toEqual([
      { rule: 'castingStatNotOffered', data: { part: ASKS, item: 'str' } },
    ]);
  });

  it('uses the first of two picks, and warns', () => {
    const result = computed(having([charm], { [ASKS]: ['cha', 'int'] }));
    expect(statCasting(result)).toEqual({
      'abilities.cha.spell.dc': 11,
      'abilities.cha.spell.attack': 3,
    });
    expect(rules(result)).toEqual([
      { rule: 'castingStatTooMany', data: { part: ASKS, chosen: 2 } },
    ]);
  });
});
