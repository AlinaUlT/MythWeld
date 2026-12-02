import { compute } from '@grimoire/engine';
import {
  fifthEditionEntitySchema,
  fifthEditionModule,
  openFifthEditionCharacter,
  spellCastingStat,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { importedEntity, importedIndex } from './real.ts';

// CONT-74: the cast panel's stat for a spell the real imported SRD 5.2.1 Magic Initiate gives, with
// the spell grant a mechanics row will merge into it written by hand here (as CONT-63). Golden B
// is a fighter, who casts nothing, so before this row the panel named no stat for either spell.

const ID = 'srd-2024:feat/magic-initiate';
const PICK = `${ID}#cantrips-ability`;
const GUIDANCE = 'srd-2024:spell/guidance';
const BLESS = 'srd-2024:spell/bless';

const initiate = fifthEditionEntitySchema.parse({
  ...importedEntity('2024', ID),
  grants: [
    { id: 'cantrips', kind: 'spell', fixed: [GUIDANCE], abilityFrom: ['int', 'wis', 'cha'] },
    { id: 'spell', kind: 'spell', fixed: [BLESS], abilityFrom: ['int', 'wis', 'cha'] },
  ],
});
const { index } = importedIndex('2024', { [ID]: initiate });

function statOf(spell: string, picks: string[] = []) {
  const opened = openFifthEditionCharacter({
    ...goldenB,
    choices: { ...goldenB.choices, ...(picks.length > 0 && { [PICK]: picks }) },
    systemData: { ...goldenB.systemData, feats: [{ id: ID }] },
  });
  if (!opened.ok) throw new Error(opened.message);
  return spellCastingStat(opened.value, compute(opened.value, index, fifthEditionModule), spell);
}

describe('CONT-74 Magic Initiate, imported from SRD 5.2.1, casts with the stat picked', () => {
  it('names the picked stat for both of its spells, whichever stat is picked', () => {
    expect(statOf(GUIDANCE, ['wis'])).toBe('wis');
    expect(statOf(BLESS, ['wis'])).toBe('wis');
    expect(statOf(GUIDANCE, ['int'])).toBe('int');
    expect(statOf(BLESS, ['cha'])).toBe('cha');
  });

  it('names none while nothing is picked, and none for a spell the feat does not give', () => {
    expect(statOf(GUIDANCE)).toBeUndefined();
    expect(statOf('srd-2024:spell/fireball', ['wis'])).toBeUndefined();
  });
});
