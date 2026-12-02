import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionEntitySchema,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { importedEntity, importedIndex } from './real.ts';

// CONT-63: the engine reads a spell grant's `abilityFrom`. The feat is the real imported SRD 5.2.1
// Magic Initiate, with the spell grant a mechanics row will merge into it written by hand here.
// The numbers are worked out by hand from golden B (SPEC §6.7): INT 8 → −1, WIS 12 → +1,
// CHA 10 → +0, level 1 → +2. DC = 8 + modifier + 2, attack = modifier + 2.

const ID = 'srd-2024:feat/magic-initiate';
const PICK = `${ID}#cantrips-ability`;
const real = importedEntity('2024', ID);

const initiate = fifthEditionEntitySchema.parse({
  ...real,
  grants: [
    {
      id: 'cantrips',
      kind: 'spell',
      fixed: ['srd-2024:spell/guidance'],
      abilityFrom: ['int', 'wis', 'cha'],
    },
    {
      id: 'spell',
      kind: 'spell',
      fixed: ['srd-2024:spell/bless'],
      abilityFrom: ['int', 'wis', 'cha'],
    },
  ],
});
const { index } = importedIndex('2024', { [ID]: initiate });

/** Golden B with the feat given by hand, and these picks. */
function computed(picks: string[] = []): Computed<FifthEditionEntity> {
  const opened = openFifthEditionCharacter({
    ...goldenB,
    choices: { ...goldenB.choices, ...(picks.length > 0 && { [PICK]: picks }) },
    systemData: { ...goldenB.systemData, feats: [{ id: ID }] },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index, fifthEditionModule);
}

const statCasting = (result: Computed<FifthEditionEntity>) =>
  Object.fromEntries(
    Object.entries(result.values).filter(([path]) => /^abilities\.[^.]+\.spell\./.test(path)),
  );

describe('CONT-63 Magic Initiate, imported from SRD 5.2.1, casts with the stat picked', () => {
  it('is the imported feat, repeatable, and the spells it grants are imported too', () => {
    expect(real.type).toBe('feat');
    expect(real.type === 'feat' && real.repeatable).toBe(true);
    for (const spell of ['guidance', 'bless']) importedEntity('2024', `srd-2024:spell/${spell}`);
  });

  it('names no stat and asks for the pick while nothing is picked', () => {
    const result = computed();
    expect(statCasting(result)).toEqual({});
    const asked = result.pendingChoices.find((choice) => choice.part === PICK);
    expect(asked?.options).toEqual(['int', 'wis', 'cha']);
    expect(result.pendingChoices.filter((choice) => choice.part.startsWith(ID))).toHaveLength(1);
  });

  it.each([
    ['int', 9, 1],
    ['wis', 11, 3],
    ['cha', 10, 2],
  ])('casts with %s: DC %i, attack %i', (stat, dc, attack) => {
    const result = computed([stat]);
    expect(statCasting(result)).toEqual({
      [`abilities.${stat}.spell.dc`]: dc,
      [`abilities.${stat}.spell.attack`]: attack,
    });
    expect(result.pendingChoices.some((choice) => choice.part === PICK)).toBe(false);
  });
});
