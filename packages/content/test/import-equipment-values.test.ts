import { describe, expect, it } from 'vitest';
import { equipment } from '../src/import/equipment.ts';
import { PACK_OF, RULESETS, type Ruleset, runImport } from '../src/import/frame.ts';
import { smallTypes } from '../src/import/smallTypes.ts';
import { readSourceFile } from '../src/import/source.ts';

// CONT-70: the equipment values CONT-12 left out. Control values were measured from the fetched
// source at `e6edf9a` by a script outside the repository (CONT-70 §8), not read from the importer.

interface Item {
  id: string;
  category: string;
  quantity?: number;
  weapon?: {
    range?: { normal: number; long?: number };
    throwRange?: { normal: number; long?: number };
    ammunition?: string;
  };
  storage?: string;
  armor?: { donMinutes?: number; doffMinutes?: number };
  transport?: { speed: { amount: number; per: string }; capacity?: number };
  tool?: {
    ability: string;
    craft?: string[];
    utilize?: { name: { en: string }; dc: number }[];
  };
}

const run = Object.fromEntries(
  RULESETS.map((ruleset) => [
    ruleset,
    runImport({
      ruleset,
      importers: { smallTypes, equipment },
      read: (rs, file) => readSourceFile(rs, file),
    }),
  ]),
) as Record<Ruleset, ReturnType<typeof runImport>>;

const made = (ruleset: Ruleset) =>
  run[ruleset].entities.filter((e) => e.type === 'item') as unknown as Item[];
const item = (ruleset: Ruleset, slug: string): Item => {
  const found = made(ruleset).find((e) => e.id === `${PACK_OF[ruleset]}:item/${slug}`);
  if (found === undefined) throw new Error(`${slug} is not imported`);
  return found;
};
const slugsOf = (ruleset: Ruleset, has: (i: Item) => boolean) =>
  made(ruleset)
    .filter(has)
    .map((i) => i.id.split('/')[1]);

describe.each(RULESETS)('CONT-70 the equipment values of %s', (ruleset) => {
  it('passes the frame with no problem', () => {
    expect(run[ruleset].problems).toEqual([]);
  });

  it('gives a dagger its throwing range beside its reach, and a bow none', () => {
    expect(item(ruleset, 'dagger').weapon?.throwRange).toEqual({
      normal: 20,
      long: 60,
    });
    expect(item(ruleset, 'javelin').weapon?.throwRange).toEqual({
      normal: 30,
      long: 120,
    });
    // The melee reach stays in `range`, as CONT-12 reads it.
    expect(item(ruleset, 'dagger').weapon?.range).toEqual({ normal: 5 });
    expect(item(ruleset, 'longbow').weapon?.throwRange).toBeUndefined();
  });
});

describe('CONT-70 SRD 5.1', () => {
  it('has 8 weapons with a throwing range: the net is 5/15', () => {
    expect(slugsOf('2014', (i) => i.weapon?.throwRange !== undefined)).toHaveLength(8);
    expect(item('2014', 'net').weapon?.throwRange).toEqual({
      normal: 5,
      long: 15,
    });
  });

  it('has the four bundles: arrows 20, needles 50, bolts 20, bullets 20', () => {
    const bundles = slugsOf('2014', (i) => i.quantity !== undefined);
    expect(bundles).toEqual(['arrow', 'blowgun-needle', 'crossbow-bolt', 'sling-bullet']);
    expect(item('2014', 'arrow').quantity).toBe(20);
    expect(item('2014', 'blowgun-needle').quantity).toBe(50);
    expect(item('2014', 'crossbow-bolt').quantity).toBe(20);
    expect(item('2014', 'sling-bullet').quantity).toBe(20);
  });

  it('has the pace of 15 mounts and vehicles in feet, and the load of 9 mounts in pounds', () => {
    expect(slugsOf('2014', (i) => i.transport !== undefined)).toHaveLength(15);
    expect(slugsOf('2014', (i) => i.transport?.capacity !== undefined)).toHaveLength(9);
    expect(item('2014', 'camel').transport).toEqual({
      speed: { amount: 50, per: 'round' },
      capacity: 480,
    });
    expect(item('2014', 'elephant').transport?.capacity).toBe(1320);
    expect(item('2014', 'warhorse').transport).toEqual({
      speed: { amount: 60, per: 'round' },
      capacity: 540,
    });
    // 4 mph and 1.5 mph, at 5,280 feet to the mile.
    expect(item('2014', 'galley').transport).toEqual({
      speed: { amount: 21120, per: 'hour' },
    });
    expect(item('2014', 'rowboat').transport?.speed).toEqual({
      amount: 7920,
      per: 'hour',
    });
  });

  it('has no tool block and no donning time: the source has none', () => {
    expect(slugsOf('2014', (i) => i.tool !== undefined)).toEqual([]);
    expect(slugsOf('2014', (i) => i.armor?.donMinutes !== undefined)).toEqual([]);
  });
});

describe('CONT-70 SRD 5.2.1', () => {
  it('has 7 weapons with a throwing range', () => {
    expect(slugsOf('2024', (i) => i.weapon?.throwRange !== undefined)).toEqual([
      'dagger',
      'dart',
      'handaxe',
      'javelin',
      'light-hammer',
      'spear',
      'trident',
    ]);
  });

  it('has the five bundles, the firearm bullets 10 among them', () => {
    expect(slugsOf('2024', (i) => i.quantity !== undefined)).toEqual([
      'arrows',
      'bolts',
      'bullets-firearm',
      'bullets-sling',
      'needles',
    ]);
    expect(item('2024', 'bullets-firearm').quantity).toBe(10);
    expect(item('2024', 'needles').quantity).toBe(50);
  });

  it('has no mount and no vehicle', () => {
    expect(slugsOf('2024', (i) => i.transport !== undefined)).toEqual([]);
  });

  it('gives each of the 12 armors its donning and doffing minutes', () => {
    expect(slugsOf('2024', (i) => i.armor?.donMinutes !== undefined)).toHaveLength(12);
    expect(slugsOf('2024', (i) => i.armor?.doffMinutes !== undefined)).toHaveLength(12);
    expect(item('2024', 'plate-armor').armor).toMatchObject({
      donMinutes: 10,
      doffMinutes: 5,
    });
    expect(item('2024', 'chain-shirt').armor).toMatchObject({
      donMinutes: 5,
      doffMinutes: 1,
    });
    expect(item('2024', 'padded-armor').armor).toMatchObject({
      donMinutes: 1,
      doffMinutes: 1,
    });
  });

  it('gives 37 tools their ability, 20 their crafted items and 36 their checks (57 in all)', () => {
    const tools = made('2024').filter((i) => i.tool !== undefined);
    expect(tools).toHaveLength(37);
    expect(tools.filter((i) => i.tool?.craft !== undefined)).toHaveLength(20);
    const checked = tools.filter((i) => i.tool?.utilize !== undefined);
    expect(checked).toHaveLength(36);
    expect(checked.reduce((sum, i) => sum + (i.tool?.utilize?.length ?? 0), 0)).toBe(57);
  });

  it("reads Alchemist's Supplies: Intelligence, six items, two checks of DC 15", () => {
    const tool = item('2024', 'alchemists-supplies').tool;
    expect(tool?.ability).toBe('int');
    expect(tool?.craft).toEqual(
      ['acid', 'alchemists-fire', 'component-pouch', 'oil', 'paper', 'perfume'].map(
        (slug) => `${PACK_OF['2024']}:item/${slug}`,
      ),
    );
    expect(tool?.utilize?.map((u) => u.dc)).toEqual([15, 15]);
  });

  it('keeps a tool with an ability and no check: the glassblower’s tools', () => {
    expect(item('2024', 'glassblowers-tools').tool).toMatchObject({
      ability: 'int',
    });
    expect(item('2024', 'glassblowers-tools').tool?.utilize).toBeUndefined();
    expect(item('2024', 'bagpipes').tool?.ability).toBe('cha');
    expect(item('2024', 'bagpipes').tool?.craft).toBeUndefined();
  });
});

// CONT-82: the counts and pairs below were measured from the source at `e6edf9a` by a script outside
// the repository (9 weapons with `ammunition`, 5 items with `storage`, all in SRD 5.2.1).
describe('CONT-82 ammunition and storage', () => {
  it('gives the 9 weapons of SRD 5.2.1 the item they shoot', () => {
    const shooting = made('2024')
      .filter((i) => i.weapon?.ammunition !== undefined)
      .map((i) => [i.id.split('/')[1], i.weapon?.ammunition]);
    expect(shooting).toEqual([
      ['blowgun', 'srd-2024:item/needles'],
      ['hand-crossbow', 'srd-2024:item/bolts'],
      ['heavy-crossbow', 'srd-2024:item/bolts'],
      ['light-crossbow', 'srd-2024:item/bolts'],
      ['longbow', 'srd-2024:item/arrows'],
      ['musket', 'srd-2024:item/bullets-firearm'],
      ['pistol', 'srd-2024:item/bullets-firearm'],
      ['shortbow', 'srd-2024:item/arrows'],
      ['sling', 'srd-2024:item/bullets-sling'],
    ]);
  });

  it('gives the 5 bundles of SRD 5.2.1 their container', () => {
    const kept = made('2024')
      .filter((i) => i.storage !== undefined)
      .map((i) => [i.id.split('/')[1], i.storage]);
    expect(kept).toEqual([
      ['arrows', 'srd-2024:item/quiver'],
      ['bolts', 'srd-2024:item/case-crossbow-bolt'],
      ['bullets-firearm', 'srd-2024:item/pouch'],
      ['bullets-sling', 'srd-2024:item/pouch'],
      ['needles', 'srd-2024:item/pouch'],
    ]);
  });

  it('names an item the same pack has, and gives SRD 5.1 none', () => {
    const ids = new Set(made('2024').map((i) => i.id));
    for (const i of made('2024')) {
      if (i.storage !== undefined) expect(ids.has(i.storage)).toBe(true);
      if (i.weapon?.ammunition !== undefined) expect(ids.has(i.weapon.ammunition)).toBe(true);
    }
    expect(
      slugsOf('2014', (i) => i.storage !== undefined || i.weapon?.ammunition !== undefined),
    ).toEqual([]);
  });
});
