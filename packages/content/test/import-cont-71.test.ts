import { describe, expect, it } from 'vitest';
import { RULESETS, type Ruleset, runImport } from '../src/import/frame.ts';
import { importers } from '../src/import/registry.ts';
import { readSourceFile } from '../src/import/source.ts';

// CONT-71: the class and background values the schemas now hold. Control values are measured from
// the fetched source at `e6edf9a` by a script outside the repository (CONT-71 §8), not from this
// importer's output. No rules text is written here: ids, keys, counts and shapes.

interface Made {
  id: string;
  type: string;
  key?: string;
  levels?: { level: number; table?: Record<string, number> }[];
  prerequisites?: Record<string, unknown>[];
  grants?: Record<string, unknown>[];
}
interface Option {
  id: string;
  items?: { id: string; qty: number; note?: string }[];
  any?: { from: string[]; qty: number }[];
  gold?: { amount: number; unit: string };
}
interface Slot {
  id: string;
  options: Option[];
}

const run = Object.fromEntries(
  RULESETS.map((ruleset) => [
    ruleset,
    runImport({ ruleset, importers, read: (rs, file) => readSourceFile(rs, file) }),
  ]),
) as Record<Ruleset, ReturnType<typeof runImport>>;

const all = (ruleset: Ruleset, type: string) =>
  run[ruleset].entities.filter((e) => e.type === type) as unknown as Made[];
const find = (ruleset: Ruleset, type: string, slug: string): Made => {
  const found = all(ruleset, type).find((e) => e.id.endsWith(`/${slug}`));
  if (found === undefined) throw new Error(`${type} ${slug} is not imported`);
  return found;
};
const slotsOf = (made: Made): Slot[] =>
  ((made.grants ?? []).find((g) => g.kind === 'startingEquipment')?.slots ?? []) as Slot[];

describe('CONT-71 the starting equipment is slots of options', () => {
  it('makes no problem in either ruleset', () => {
    for (const ruleset of RULESETS) expect(run[ruleset].problems, ruleset).toEqual([]);
  });

  it('SRD 5.1: 39 slots over the 12 classes, one grant each, ids `choice-<n>`', () => {
    const classes = all('2014', 'class');
    expect(classes).toHaveLength(12);
    const slots = classes.flatMap(slotsOf);
    expect(slots).toHaveLength(39);
    const barbarian = slotsOf(find('2014', 'class', 'barbarian'));
    expect(barbarian.map((slot) => slot.id)).toEqual(['choice-1', 'choice-2']);
  });

  it('SRD 5.1: "(a) two handaxes or (b) any simple weapon" is an item and a pick', () => {
    const second = slotsOf(find('2014', 'class', 'barbarian'))[1] as Slot;
    expect(second.options.map((option) => option.id)).toEqual(['a', 'b']);
    expect(second.options[0]).toEqual({
      id: 'a',
      items: [{ id: 'srd-2014:item/handaxe', qty: 2 }],
    });
    const pick = second.options[1]?.any;
    expect(pick).toHaveLength(1);
    expect(pick?.[0]?.qty).toBe(1);
    expect(pick?.[0]?.from).toContain('srd-2014:item/dagger');
    expect(pick?.[0]?.from).not.toContain('srd-2014:item/longsword');
  });

  it('SRD 5.1: the fixed items stay an item grant, so the class gives both', () => {
    const grants = find('2014', 'class', 'barbarian').grants ?? [];
    expect(grants.some((g) => g.id === 'equipment' && g.kind === 'item')).toBe(true);
    expect(grants.some((g) => g.id === 'starting-equipment')).toBe(true);
  });

  it('SRD 5.1: the Acolyte has 15 gp as a slot of one option', () => {
    const slots = slotsOf(find('2014', 'background', 'acolyte'));
    expect(slots).toEqual([
      { id: 'gold', options: [{ id: 'a', gold: { amount: 15, unit: 'gp' } }] },
    ]);
  });

  it('SRD 5.2.1: each of the 12 classes has one slot, packages with gold and a last option of only gold', () => {
    const classes = all('2024', 'class');
    expect(classes).toHaveLength(12);
    for (const made of classes) {
      const slots = slotsOf(made);
      expect(slots, made.id).toHaveLength(1);
      const options = slots[0]?.options ?? [];
      // The Fighter has three options (A, B, C); the others two.
      expect(
        options.map((option) => option.id),
        made.id,
      ).toEqual(made.id.endsWith('/fighter') ? ['a', 'b', 'c'] : ['a', 'b']);
      const last = options.at(-1) as Option;
      expect(last.items, made.id).toBeUndefined();
      expect(last.gold?.unit, made.id).toBe('gp');
      expect(options[0]?.gold?.unit, made.id).toBe('gp');
    }
    const barbarian = slotsOf(find('2024', 'class', 'barbarian'))[0] as Slot;
    expect(barbarian.options[0]).toEqual({
      id: 'a',
      items: [
        { id: 'srd-2024:item/greataxe', qty: 1 },
        { id: 'srd-2024:item/handaxe', qty: 4 },
        { id: 'srd-2024:item/explorers-pack', qty: 1 },
      ],
      gold: { amount: 15, unit: 'gp' },
    });
    expect(barbarian.options[1]).toEqual({ id: 'b', gold: { amount: 75, unit: 'gp' } });
  });

  it('SRD 5.2.1: the 4 backgrounds hold "(A) items; or (B) 50 GP" and give no fixed item grant', () => {
    const backgrounds = all('2024', 'background');
    expect(backgrounds).toHaveLength(4);
    for (const made of backgrounds) {
      const slots = slotsOf(made);
      expect(slots, made.id).toHaveLength(1);
      expect(slots[0]?.options[1], made.id).toEqual({ id: 'b', gold: { amount: 50, unit: 'gp' } });
      expect(
        (made.grants ?? []).some((g) => g.kind === 'item'),
        made.id,
      ).toBe(false);
    }
    const acolyte = slotsOf(find('2024', 'background', 'acolyte'))[0]?.options[0] as Option;
    expect(acolyte.gold).toEqual({ amount: 8, unit: 'gp' });
    // The holy symbol is one pick from its category.
    expect(acolyte.any).toHaveLength(1);
    expect(acolyte.any?.[0]?.from).toEqual([
      'srd-2024:item/amulet',
      'srd-2024:item/emblem',
      'srd-2024:item/reliquary',
    ]);
  });

  it('names only items the pack has, in every slot of both rulesets', () => {
    for (const ruleset of RULESETS) {
      const items = new Set(all(ruleset, 'item').map((e) => e.id));
      for (const made of [...all(ruleset, 'class'), ...all(ruleset, 'background')]) {
        for (const option of slotsOf(made).flatMap((slot) => slot.options)) {
          const named = [
            ...(option.items ?? []).map((item) => item.id),
            ...(option.any ?? []).flatMap((entry) => entry.from),
          ];
          for (const id of named) expect(items.has(id), `${made.id} names ${id}`).toBe(true);
        }
      }
    }
  });
});

describe('CONT-71 the class table holds the lists and the subclass has a table', () => {
  it('SRD 5.1: the Sorcerer has the cost of a slot of each level from level 2', () => {
    const rows = find('2014', 'class', 'sorcerer').levels ?? [];
    expect(rows.find((row) => row.level === 2)?.table).toMatchObject({
      sorceryPoints: 2,
      creatingSpellSlots1: 2,
      creatingSpellSlots2: 3,
      creatingSpellSlots3: 5,
      creatingSpellSlots4: 6,
      creatingSpellSlots5: 7,
    });
    expect(rows.find((row) => row.level === 1)?.table).not.toHaveProperty('creatingSpellSlots1');
  });

  it("SRD 5.1: Lore's secrets and Devotion's aura are the subclass's table, held from the level named", () => {
    const lore = find('2014', 'subclass', 'lore').levels ?? [];
    const at = (rows: Made['levels'], level: number) => rows?.find((r) => r.level === level)?.table;
    expect(lore.map((row) => row.level)).toEqual(Array.from({ length: 18 }, (_, i) => i + 3));
    expect(at(lore, 3)).toEqual({ additionalMagicalSecretsMaxLvl: 0 });
    expect(at(lore, 5)).toEqual({ additionalMagicalSecretsMaxLvl: 0 });
    expect(at(lore, 6)).toEqual({ additionalMagicalSecretsMaxLvl: 3 });
    expect(at(lore, 13)).toEqual({ additionalMagicalSecretsMaxLvl: 3 });
    expect(at(lore, 20)).toEqual({ additionalMagicalSecretsMaxLvl: 3 });
    const devotion = find('2014', 'subclass', 'devotion').levels;
    expect(at(devotion, 6)).toBeUndefined();
    expect(at(devotion, 7)).toEqual({ auraRange: 10 });
    expect(at(devotion, 17)).toEqual({ auraRange: 10 });
    expect(at(devotion, 18)).toEqual({ auraRange: 30 });
    expect(at(devotion, 20)).toEqual({ auraRange: 30 });
  });

  it('every subclass with a `subclass_specific` entry has a table, and no other does', () => {
    const withTable = readSourceFile('2014', 'Levels')
      .filter((entry) => entry.subclass_specific !== undefined)
      .map((entry) => (entry.subclass as { index: string }).index);
    const have = all('2014', 'subclass')
      .filter((made) => made.levels !== undefined)
      .map((made) => made.id.split('/')[1])
      .sort();
    expect(have).toEqual([...new Set(withTable)].sort());
    expect(have).toEqual(['devotion', 'lore']);
    for (const made of all('2024', 'subclass')) expect(made.levels, made.id).toBeUndefined();
  });
});

describe('CONT-71 the expanded spell list gives no spell', () => {
  it("SRD 5.1: the Fiend's 10 spells are `expandedSpells` grants by class level, 2 each", () => {
    const grants = (find('2014', 'subclass', 'fiend').grants ?? []).filter(
      (g) => g.kind === 'expandedSpells',
    );
    expect(grants.map((g) => [g.id, g.atLevel])).toEqual([
      ['expanded-spells-1', 1],
      ['expanded-spells-3', 3],
      ['expanded-spells-5', 5],
      ['expanded-spells-7', 7],
      ['expanded-spells-9', 9],
    ]);
    const spells = grants.flatMap((g) => g.fixed as string[]);
    expect(spells).toHaveLength(10);
    expect(spells[0]).toBe('srd-2014:spell/burning-hands');
    expect(spells.at(-1)).toBe('srd-2014:spell/hallow');
    expect((find('2014', 'subclass', 'fiend').grants ?? []).some((g) => g.kind === 'spell')).toBe(
      false,
    );
  });
});

describe('CONT-71 an invocation has its prerequisites', () => {
  it('SRD 5.1: 21 features have them, the level being a level of the warlock', () => {
    const asking = all('2014', 'feature').filter((made) => made.prerequisites !== undefined);
    expect(asking).toHaveLength(21);
    expect(asking.every((made) => made.id.includes('eldritch-invocation-'))).toBe(true);
    const levels = asking.flatMap((made) =>
      (made.prerequisites ?? []).filter((need) => need.kind === 'level'),
    );
    expect(levels).toHaveLength(16);
    expect(levels.every((need) => need.class === 'warlock')).toBe(true);
    expect(
      asking.flatMap((made) => made.prerequisites ?? []).filter((n) => n.kind === 'entity'),
    ).toHaveLength(8);
  });

  it('SRD 5.1: Thirsting Blade asks level 5 and the Pact of the Blade; Agonizing Blast a spell', () => {
    expect(find('2014', 'feature', 'eldritch-invocation-thirsting-blade').prerequisites).toEqual([
      { kind: 'level', min: 5, class: 'warlock' },
      { kind: 'entity', id: 'srd-2014:feature/pact-of-the-blade' },
    ]);
    expect(find('2014', 'feature', 'eldritch-invocation-agonizing-blast').prerequisites).toEqual([
      { kind: 'entity', id: 'srd-2014:spell/eldritch-blast' },
    ]);
  });

  it('SRD 5.2.1: only the invocation options have a prerequisite (CONT-183)', () => {
    const asked = all('2024', 'feature').filter((made) => made.prerequisites !== undefined);
    expect(asked.length).toBeGreaterThan(0);
    for (const made of asked) expect(made.id).toMatch(/^srd-2024:feature\/eldritch-invocation-/);
  });
});

describe('CONT-129 an item keeps the note the source gives it', () => {
  // Measured from 2024 `Backgrounds` at `e6edf9a`: `of.note` is on two items only, the Acolyte's
  // Book ("Prayers") and the Sage's Book ("History"). No other item of either ruleset has one.
  const noted = (ruleset: Ruleset) =>
    all(ruleset, 'background')
      .concat(all(ruleset, 'class'))
      .flatMap((made) =>
        slotsOf(made).flatMap((slot) =>
          slot.options.flatMap((option) =>
            (option.items ?? [])
              .filter((item) => item.note !== undefined)
              .map((item) => [made.id, item.id, item.note]),
          ),
        ),
      );

  it('SRD 5.2.1: the Acolyte and the Sage have a noted Book, and only those', () => {
    expect(noted('2024')).toEqual([
      ['srd-2024:background/acolyte', 'srd-2024:item/book', 'Prayers'],
      ['srd-2024:background/sage', 'srd-2024:item/book', 'History'],
    ]);
  });

  it('SRD 5.1: no item has a note', () => {
    expect(noted('2014')).toEqual([]);
  });
});
