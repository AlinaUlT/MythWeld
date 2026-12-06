import { FIXTURE_PACKS } from '@grimoire/content';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { installBuiltInPacks } from '../src/content/packs';
import '../src/i18n';
import { type ClassEntity, classTableOf, headerOf, subclassesOf } from '../src/library/class-table';
import { type Listed, listedFor } from '../src/library/list';
import { topicDef } from '../src/library/topic';
import { ClassWindow } from '../src/library/windows/ClassWindow';

// CONT-45: the Classes topic and a class's level table. The control numbers are the mini-pack
// files' own values (SHEET-08), read by hand: the Cleric's and Wizard's slots and cantrips, the
// Paladin's slots, the Fighter's two columns, the proficiency bonus of SRD 5.1 and 5.2.1 (+2 at
// level 1, one more at levels 5, 9, 13 and 17).

const { packs } = installBuiltInPacks(FIXTURE_PACKS);
const def = topicDef('classes');
const listed = listedFor(def, packs);
const find = (id: string): Listed => {
  const found = listed.find((each) => each.entity.id === id);
  if (found === undefined) throw new Error(`The mini-packs have no ${id}.`);
  return found;
};
const tableOf = (id: string) => {
  const { entity, pack } = find(id);
  if (entity.type !== 'class') throw new Error(`${id} is no class.`);
  return classTableOf(entity, pack.pack.entities);
};
const column = (id: string, columnId: string) => tableOf(id).rows.map((row) => row.cells[columnId]);

describe('CONT-45 the topic lists a class once per ruleset', () => {
  it('lists the five classes of the mini-packs, two rulesets of the Wizard and the Paladin', () => {
    expect(listed.map(({ entity }) => entity.id).sort()).toEqual([
      'srd-2014:class/cleric',
      'srd-2014:class/paladin',
      'srd-2014:class/wizard',
      'srd-2024:class/fighter',
      'srd-2024:class/paladin',
      'srd-2024:class/wizard',
    ]);
  });

  it('gives a card the hit die and the window a type line', () => {
    const { entity } = find('srd-2014:class/cleric');
    expect(def.secondLine?.(entity)).toEqual({ key: 'secondLine', values: { die: 'd8' } });
    expect(def.typeLine?.(entity)).toEqual({ key: 'typeLine', values: { die: 'd8' } });
  });

  it('boxes the hit die, the saves by name, the subclass level and the casting ability', () => {
    const { entity, pack } = find('srd-2014:class/cleric');
    const rows = def.properties?.(entity, pack.pack.entities) ?? [];
    expect(rows.map((row) => [row.label.key, row.value.values])).toEqual([
      ['hitDieLabel', { die: 'd8' }],
      ['saves', { names: 'Wisdom, Charisma' }],
      ['subclassLevel', { level: 1 }],
      ['casting', { names: 'Wisdom' }],
    ]);
  });

  it('adds the primary abilities when the class has them, and no casting row when it casts none', () => {
    const { entity, pack } = find('srd-2024:class/fighter');
    const rows = def.properties?.(entity, pack.pack.entities) ?? [];
    expect(rows.map((row) => row.label.key)).toEqual([
      'hitDieLabel',
      'primary',
      'saves',
      'subclassLevel',
    ]);
    expect(rows[1]?.value.values).toEqual({ names: 'Strength, Dexterity' });
  });
});

describe('CONT-45 the level table', () => {
  it('has 20 rows with the proficiency bonus of the level', () => {
    const table = tableOf('srd-2024:class/fighter');
    expect(table.rows.map((row) => row.level)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    const bonus = column('srd-2024:class/fighter', 'proficiencyBonus');
    expect([bonus[0], bonus[3], bonus[4], bonus[8], bonus[12], bonus[16], bonus[19]]).toEqual([
      '+2',
      '+2',
      '+3',
      '+4',
      '+5',
      '+6',
      '+6',
    ]);
  });

  it('shows a class’s own columns, named from their keys, and what they hold', () => {
    const table = tableOf('srd-2024:class/fighter');
    expect(table.columns.map((each) => each.id)).toEqual([
      'proficiencyBonus',
      'own.secondWindUses',
      'own.weaponMastery',
    ]);
    expect(table.columns[1]?.label).toEqual({
      key: 'column',
      values: { name: 'Second Wind Uses' },
    });
    expect(column('srd-2024:class/fighter', 'own.secondWindUses')[3]).toBe('3');
    expect(column('srd-2024:class/fighter', 'own.weaponMastery')[15]).toBe('6');
  });

  it('names the features of a level from the pack, and none where a level gives none', () => {
    const fighter = tableOf('srd-2024:class/fighter');
    expect(fighter.rows[0]?.features.map((each) => each.name)).toEqual([
      'Fighting Style',
      'Second Wind',
      'Weapon Mastery',
    ]);
    expect(fighter.rows[2]?.features.map((each) => each.name)).toEqual(['Fighter Subclass']);
    expect(fighter.rows[4]?.features).toEqual([]);
    expect(tableOf('srd-2014:class/cleric').rows[0]?.features.map((each) => each.name)).toEqual([
      'Spellcasting: Cleric',
      'Divine Domain',
      'Domain Spells',
    ]);
  });

  it('puts the slots in one column for each spell level the class reaches, 0 as a dash', () => {
    const cleric = tableOf('srd-2014:class/cleric');
    expect(cleric.columns.map((each) => each.id)).toEqual([
      'proficiencyBonus',
      'cantripsKnown',
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `slots.${n}`),
    ]);
    expect(column('srd-2014:class/cleric', 'cantripsKnown')[0]).toBe('3');
    expect(column('srd-2014:class/cleric', 'cantripsKnown')[3]).toBe('4');
    expect(column('srd-2014:class/cleric', 'cantripsKnown')[9]).toBe('5');
    const rowOf = (at: number) => cleric.rows[at]?.cells;
    expect([1, 2, 3, 4].map((n) => rowOf(2)?.[`slots.${n}`])).toEqual(['4', '2', '–', '–']);
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => rowOf(19)?.[`slots.${n}`])).toEqual([
      '4',
      '3',
      '3',
      '3',
      '3',
      '2',
      '2',
      '1',
      '1',
    ]);
  });

  it('stops a half-caster’s slot columns at its highest spell level, and starts with a dash', () => {
    const paladin = tableOf('srd-2014:class/paladin');
    expect(paladin.columns.map((each) => each.id)).toEqual([
      'proficiencyBonus',
      ...[1, 2, 3, 4, 5].map((n) => `slots.${n}`),
    ]);
    expect(paladin.rows[0]?.cells['slots.1']).toBe('–');
    expect([1, 2, 3].map((n) => paladin.rows[4]?.cells[`slots.${n}`])).toEqual(['4', '2', '–']);
    expect([1, 2, 3, 4, 5].map((n) => paladin.rows[19]?.cells[`slots.${n}`])).toEqual([
      '4',
      '3',
      '3',
      '3',
      '2',
    ]);
  });

  it('shows a prepared-spells column when the class gives it as a list, not as a formula', () => {
    expect(tableOf('srd-2024:class/wizard').columns.map((each) => each.id)).toContain('prepared');
    const prepared = column('srd-2024:class/wizard', 'prepared');
    expect([prepared[0], prepared[4], prepared[19]]).toEqual(['4', '9', '22']);
    expect(tableOf('srd-2014:class/wizard').columns.map((each) => each.id)).not.toContain(
      'prepared',
    );
  });

  it('shows pact magic as a count of slots and the level they are, not nine columns', () => {
    const { entity, pack } = find('srd-2014:class/cleric');
    if (entity.type !== 'class') throw new Error('Not a class.');
    // An invented class: pact rows have slots of one spell level only.
    const pact: ClassEntity = {
      ...entity,
      spellcasting: {
        ...(entity.spellcasting as NonNullable<ClassEntity['spellcasting']>),
        progression: 'pact',
        cantripsKnown: undefined,
        slotsTable: [[1], [2], [0, 2], ...Array.from({ length: 17 }, () => [0, 0, 0, 0, 3])],
      },
    };
    const table = classTableOf(pact, pack.pack.entities);
    expect(table.columns.map((each) => each.id)).toEqual([
      'proficiencyBonus',
      'pactSlots',
      'pactLevel',
    ]);
    expect(table.rows.slice(0, 4).map((row) => [row.cells.pactSlots, row.cells.pactLevel])).toEqual(
      [
        ['1', '1'],
        ['2', '1'],
        ['2', '2'],
        ['3', '5'],
      ],
    );
  });

  it('says a feature the pack does not hold by its id, and shows nothing for a class without a table', () => {
    const { entity, pack } = find('srd-2014:class/cleric');
    if (entity.type !== 'class') throw new Error('Not a class.');
    const lost = classTableOf(entity, []);
    expect(lost.rows[0]?.features).toEqual([
      { id: 'srd-2014:feature/spellcasting-cleric', name: undefined },
      { id: 'srd-2014:feature/divine-domain', name: undefined },
      { id: 'srd-2014:feature/domain-spells-1', name: undefined },
    ]);
    const markup = renderToStaticMarkup(
      <ClassWindow
        entry={{
          entity,
          pack: {
            ...find('srd-2014:class/cleric').pack,
            pack: { ...pack.pack, entities: [entity] },
          },
        }}
      />,
    );
    expect(markup).toContain('Missing: srd-2014:feature/divine-domain');
  });

  it('writes a column’s header from its key', () => {
    expect(headerOf('secondWindUses')).toBe('Second Wind Uses');
    expect(headerOf('rage')).toBe('Rage');
    expect(headerOf('sneakAttack2')).toBe('Sneak Attack2');
  });
});

describe('CONT-45 the subclasses', () => {
  it('lists the subclasses of the class in its own pack and ruleset', () => {
    const subclasses = (id: string) => {
      const { entity, pack } = find(id);
      if (entity.type !== 'class') throw new Error('Not a class.');
      return subclassesOf(entity, pack.pack.entities).map((each) => each.name.en);
    };
    expect(subclasses('srd-2014:class/cleric')).toEqual(['Life']);
    expect(subclasses('srd-2024:class/fighter')).toEqual(['Champion']);
    expect(subclasses('srd-2024:class/wizard')).toEqual([]);
  });
});

describe('CONT-45 the window’s class part', () => {
  it('draws the subclasses and the table with its headers and 20 rows', () => {
    const markup = renderToStaticMarkup(<ClassWindow entry={find('srd-2014:class/cleric')} />);
    expect(markup).toContain('>Subclasses</h3>');
    expect(markup).toContain('>Life</li>');
    expect(markup).toContain('>Level table</h3>');
    for (const header of [
      'Level',
      'Proficiency bonus',
      'Features',
      'Cantrips known',
      'Slots, level 9',
    ]) {
      expect(markup).toContain(`>${header}</th>`);
    }
    expect(markup.match(/<tr/g)?.length).toBe(21);
    expect(markup).toContain('Spellcasting: Cleric, Divine Domain, Domain Spells');
  });

  it('says so when the class has no subclass in its source', () => {
    const markup = renderToStaticMarkup(<ClassWindow entry={find('srd-2024:class/wizard')} />);
    expect(markup).toContain('This class has no subclass in its source.');
  });
});
