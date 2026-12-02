import { compute, loadContentIndex } from '@grimoire/engine';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import {
  FIFTH_EDITION_SYSTEM,
  type fifthEditionCharacterSchema,
  fifthEditionModule,
  openFifthEditionCharacter,
  openFifthEditionPack,
  spellCastingStat,
} from '../src/index.ts';
import { opened } from './golden/checks.ts';
import { goldenA, srd2014 } from './golden/index.ts';

// CONT-74: the cast panel's stat for a spell a `spell` grant names is the grant's own: its
// `ability`, or the stat the person picked (CONT-63). Golden A (SPEC §6.7) is a cleric 1, so a spell
// in no list has Wisdom (SHEET-47's one-caster rule) unless a grant says otherwise.

type CharacterInput = z.input<typeof fifthEditionCharacterSchema>;
type EntityInput = CharacterInput['localEntities'][number];
type Grants = NonNullable<Extract<EntityInput, { type: 'feat' }>['grants']>;

const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened(openFifthEditionPack(srd2014))]);
const BLESS = 'srd-2014:spell/bless';
const CURE_WOUNDS = 'srd-2014:spell/cure-wounds';
const MAGIC_MISSILE = 'srd-2014:spell/magic-missile';
const PICK = 'character:feat/gifted#charm-ability';

/** Golden A with a made-up feat of these grants, and these stored picks and spell lists. */
function having(
  grants: Grants,
  choices: Record<string, string[]> = {},
  spells: CharacterInput['systemData']['spells'] = goldenA.systemData.spells,
) {
  const feat: EntityInput = {
    id: 'character:feat/gifted',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Gifted' },
    source: { pack: 'character' },
    grants,
  };
  const result = openFifthEditionCharacter({
    ...goldenA,
    choices: { ...goldenA.choices, ...choices },
    localEntities: [feat],
    systemData: {
      ...goldenA.systemData,
      spells,
      feats: [...goldenA.systemData.feats, { id: feat.id }],
    },
  });
  return opened(result);
}

const statOf = (character: ReturnType<typeof having>, spell: string) =>
  spellCastingStat(character, compute(character, index.index, fifthEditionModule), spell);

const charm: Grants[number] = {
  id: 'charm',
  kind: 'spell',
  fixed: [BLESS],
  abilityFrom: ['int', 'cha'],
};

describe('CONT-74 the cast panel casts a granted spell with its grant’s stat', () => {
  it('is the picked stat: CHA for a spell the feat gives, not the cleric’s WIS', () => {
    const character = having([charm], { [PICK]: ['cha'] });
    expect(statOf(character, BLESS)).toBe('cha');
    // A spell the grant does not name keeps the one caster's stat.
    expect(statOf(character, MAGIC_MISSILE)).toBe('wis');
  });

  it('is none while the pick is not made, not the class’s stat', () => {
    expect(statOf(having([charm]), BLESS)).toBeUndefined();
    expect(statOf(having([charm]), MAGIC_MISSILE)).toBe('wis');
  });

  it('is the stat the grant names, with no pick', () => {
    const own: Grants[number] = { id: 'own', kind: 'spell', fixed: [BLESS], ability: 'int' };
    expect(statOf(having([own]), BLESS)).toBe('int');
  });

  it('is the class’s stat for a spell a grant gives with no stat of its own', () => {
    const plain: Grants[number] = { id: 'plain', kind: 'spell', fixed: [MAGIC_MISSILE] };
    expect(statOf(having([plain]), MAGIC_MISSILE)).toBe('wis');
  });

  it('is the stat of the class whose list holds the spell, before a grant', () => {
    const listed = having(
      [charm],
      { [PICK]: ['cha'] },
      {
        'srd-2014:class/cleric': { known: [BLESS] },
      },
    );
    expect(statOf(listed, BLESS)).toBe('wis');
  });

  it('reads the spell a person chose from a grant’s list', () => {
    const pick: Grants[number] = {
      id: 'learn',
      kind: 'spell',
      choose: { count: 1, from: [BLESS, CURE_WOUNDS] },
      ability: 'cha',
    };
    const character = having([pick], { 'character:feat/gifted#learn': [CURE_WOUNDS] });
    expect(statOf(character, CURE_WOUNDS)).toBe('cha');
    expect(statOf(character, BLESS)).toBe('wis');
  });

  it('ignores a grant the character has not reached', () => {
    const later: Grants[number] = { ...charm, atLevel: 3 };
    expect(statOf(having([later], { [PICK]: ['cha'] }), BLESS)).toBe('wis');
  });
});
