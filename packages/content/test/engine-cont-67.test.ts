import { compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionEntitySchema,
  fifthEditionModule,
  isProficientWith,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { importedEntity, importedIndex } from './real.ts';

// CONT-67: a weapon's `baseKey` is the kind of weapon it is, so a proficiency or a mastery by that
// key finds it. The item is the real imported SRD 5.2.1 Weapon +1, given the block of the real
// longsword and `baseKey: 'longsword'` by hand, as a mechanics row will write it (CONT-39 gives a
// magic weapon its block). The wizard is proficient with simple weapons only, so a longsword (a
// martial weapon) is reached only by its own key.

const SWORD = 'srd-2024:item/weapon-1';
const longsword = importedEntity('2024', 'srd-2024:item/longsword');
const real = importedEntity('2024', SWORD);

/** "Longsword, +1": the real Weapon +1 with the longsword's block, and `baseKey` when given. */
function plusOne(baseKey: boolean): FifthEditionEntity {
  if (longsword.type !== 'item' || longsword.weapon === undefined) throw new Error('no longsword');
  return fifthEditionEntitySchema.parse({
    ...real,
    key: 'longswordPlusOne',
    category: 'weapon',
    weapon: { ...longsword.weapon, ...(baseKey && { baseKey: 'longsword' }) },
  });
}

const trained = fifthEditionEntitySchema.parse({
  id: 'character:feat/trained',
  type: 'feat',
  ruleset: 'any',
  name: { en: 'Trained' },
  source: { pack: 'character' },
  grants: [
    { id: 'blade', kind: 'proficiency', category: 'weapon', fixed: ['longsword'] },
    { id: 'kind', kind: 'proficiency', category: 'mastery', fixed: ['longsword'] },
  ],
});

/** A level 1 wizard, trained in the longsword or not, holding the sword with or without `baseKey`. */
function numbers(baseKey: boolean, isTrained: boolean) {
  const { index } = importedIndex('2024', { [SWORD]: plusOne(baseKey) });
  const opened = openFifthEditionCharacter({
    ...goldenB,
    localEntities: isTrained ? [trained] : [],
    systemData: {
      ...goldenB.systemData,
      classes: [{ id: 'srd-2024:class/wizard', level: 1, hp: ['max'] }],
      feats: isTrained ? [{ id: trained.id }] : [],
      inventory: [
        {
          uid: '5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b8c',
          itemId: SWORD,
          qty: 1,
          equipped: true,
          attuned: false,
        },
      ],
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  const { values } = compute(opened.value, index, fifthEditionModule);
  return {
    prof: values['attacks.longswordPlusOne.prof'],
    mastery: values['attacks.longswordPlusOne.mastery'],
  };
}

describe('CONT-67 a magic weapon counts as the weapon it is a kind of', () => {
  it('is the real Weapon +1, with the longsword as its base', () => {
    expect(real.type === 'item' && real.magic?.bonus).toBe(1);
    const sword = plusOne(true);
    expect(sword.type === 'item' && sword.weapon?.baseKey).toBe('longsword');
  });

  it('is proficient and uses the mastery by the longsword when it has the base: 1 and 1', () => {
    expect(numbers(true, true)).toEqual({ prof: 1, mastery: 1 });
  });

  it('is neither without the base, or without the training: 0 and 0', () => {
    expect(numbers(false, true)).toEqual({ prof: 0, mastery: 0 });
    expect(numbers(true, false)).toEqual({ prof: 0, mastery: 0 });
  });

  it('is proficient to a filter by its base, and not without one', () => {
    const given = [{ category: 'weapon', key: 'longsword', from: 'character:feat/trained#blade' }];
    // CONT-39: a magic weapon is never offered by a filter (it is not a kind of weapon), so the
    // base is read for a weapon with no magic block: a homebrew variant of the longsword.
    const plain = (baseKey: boolean) =>
      fifthEditionEntitySchema.parse({ ...plusOne(baseKey), magic: undefined });
    expect(isProficientWith(plain(true), given as never)).toBe(true);
    expect(isProficientWith(plain(false), given as never)).toBe(false);
    expect(isProficientWith(plusOne(true), given as never)).toBe(false);
  });
});
