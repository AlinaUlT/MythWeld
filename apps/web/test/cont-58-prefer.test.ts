import { FIXTURE_PACKS } from '@grimoire/content';
import { describe, expect, it } from 'vitest';
import { installBuiltInPacks } from '../src/content/packs';
import { listedFor, preferred } from '../src/library/list';
import { topicDef } from '../src/library/topic';
import { settingValues } from '../src/settings/settings';

// CONT-58 (ADR 005 item 3.5): "prefer 2014" or "prefer 2024" leaves out the other edition's copy
// of an entry both editions have. The packs are the built-in mini-packs (SHEET-08): the classes
// 2014 has are Cleric, Wizard, Paladin; 2024 has Fighter, Wizard, Paladin. The expected lists are
// put in order by hand from those pack files.

const { packs } = installBuiltInPacks(FIXTURE_PACKS);
const classes = listedFor(topicDef('classes'), packs);
const ids = (listed: readonly { entity: { id: string } }[]) =>
  listed.map(({ entity }) => entity.id);

describe('CONT-58 preferring one edition', () => {
  it('lists three choices, the default showing both copies', () => {
    expect(settingValues.preferEdition).toEqual(['none', '2014', '2024']);
  });

  it('shows both copies when no edition is preferred', () => {
    expect(ids(preferred(classes, 'none'))).toEqual([
      'srd-2014:class/cleric',
      'srd-2014:class/wizard',
      'srd-2014:class/paladin',
      'srd-2024:class/fighter',
      'srd-2024:class/wizard',
      'srd-2024:class/paladin',
    ]);
  });

  it('leaves out the 2024 copy of Wizard and Paladin when 2014 is preferred', () => {
    expect(ids(preferred(classes, '2014'))).toEqual([
      'srd-2014:class/cleric',
      'srd-2014:class/wizard',
      'srd-2014:class/paladin',
      'srd-2024:class/fighter',
    ]);
  });

  it('leaves out the 2014 copy of Wizard and Paladin when 2024 is preferred', () => {
    expect(ids(preferred(classes, '2024'))).toEqual([
      'srd-2014:class/cleric',
      'srd-2024:class/fighter',
      'srd-2024:class/wizard',
      'srd-2024:class/paladin',
    ]);
  });

  it('keeps an entry only one edition has, whichever edition is preferred', () => {
    // Species: 2014 has Dwarf, 2024 has Human; they are not the same entry.
    const species = listedFor(topicDef('species'), packs);
    expect(ids(preferred(species, '2014'))).toEqual(ids(species));
    expect(ids(preferred(species, '2024'))).toEqual(ids(species));
  });

  it('does not change what it is given', () => {
    const before = ids(classes);
    preferred(classes, '2014');
    expect(ids(classes)).toEqual(before);
  });
});
