import { describe, expect, it } from 'vitest';
import { readSourceFile } from '../src/import/source.ts';
import { importedEntities } from './real.ts';

// CONT-72: the areas SRD 5.2.1 has no field for, and the damages no `damage` field lists. The
// expected values are the spells' own words in the fetched source at `e6edf9a` (CONT-72 §8): every
// area and damage the importer made is looked up in the words of its spell, and the few values
// named here come from the same words. No rules text is written here.

interface Made {
  id: string;
  text: { en: string };
  range: { area?: { shape: string; size: number } };
  damage?: { formula: string; type: string }[];
  scaling?: { kind: string; formula: string; damageTypes?: string[]; pickOne?: boolean };
}
type Ruleset = '2014' | '2024';

const made = (ruleset: Ruleset) =>
  importedEntities(ruleset).filter((e) => e.type === 'spell') as unknown as Made[];
const spell = (ruleset: Ruleset, index: string): Made => {
  const found = made(ruleset).find((e) => e.id === `srd-${ruleset}:spell/${index}`);
  if (found === undefined) throw new Error(`${index} is not imported`);
  return found;
};
const words = (e: Made) => e.text.en.replace(/\s+/g, ' ');

/** The size as the words write it: "20-foot", "10foot" (a typo of the PDF), "100 feet". */
const sizeIn = (text: string, size: number) =>
  new RegExp(`\\b${size}(?:-| )?(?:foot|feet)\\b`, 'i').test(text);

describe('CONT-72 areas', () => {
  const areas = made('2024').filter((e) => e.range.area !== undefined);

  it('SRD 5.2.1: 74 spells have an area, SRD 5.1 keeps its 88 and gains none', () => {
    expect(areas).toHaveLength(74);
    expect(made('2014').filter((e) => e.range.area !== undefined)).toHaveLength(88);
  });

  it('every area names a size and a shape that the spell’s own words say', () => {
    for (const e of areas) {
      const { shape, size } = e.range.area as { shape: string; size: number };
      const text = words(e);
      expect(sizeIn(text, size), `${e.id}: ${size} feet`).toBe(true);
      const shapeWords: Record<string, RegExp> = {
        sphere: /\bSphere\b|\bradius\b/i,
        cube: /\bCube\b|\bsquare\b|\bon a side\b/i,
        cone: /\bCone\b/i,
        line: /\bLine\b|\bfeet long\b/i,
        cylinder: /\bCylinder\b/i,
        emanation: /\bEmanation\b/i,
      };
      expect(shapeWords[shape]?.test(text), `${e.id}: ${shape}`).toBe(true);
    }
  });

  it('where SRD 5.1 has the spell, both editions give the same area, but for five spells', () => {
    // The words win over SRD 5.1's field: Sleep "a 5-foot-radius Sphere" (field 20), Spike Growth
    // and Sunburst "a 20-foot-radius / 60-foot-radius Sphere" (field: cylinder), Sleet Storm and
    // Flame Strike "a 20-foot-radius / 10-foot-radius Cylinder" (field: the cylinder's height).
    const differ = new Set(['sleep', 'spike-growth', 'sunburst', 'sleet-storm', 'flame-strike']);
    const old = new Map(made('2014').map((e) => [e.id.split('/')[1], e.range.area]));
    const unlike: string[] = [];
    for (const e of areas) {
      const was = old.get(e.id.split('/')[1]);
      if (was === undefined) continue;
      const now = e.range.area as { shape: string; size: number };
      const kin = (a: string, b: string) => a === b || (a === 'emanation' && b === 'sphere');
      if (!kin(now.shape, was.shape) || now.size !== was.size)
        unlike.push(e.id.split('/')[1] as string);
    }
    expect(unlike.sort()).toEqual([...differ].sort());
  });

  it('reads the examples of the words', () => {
    expect(spell('2024', 'fireball').range.area).toEqual({ shape: 'sphere', size: 20 });
    expect(spell('2024', 'burning-hands').range.area).toEqual({ shape: 'cone', size: 15 });
    expect(spell('2024', 'spirit-guardians').range.area).toEqual({ shape: 'emanation', size: 15 });
    expect(spell('2024', 'flame-strike').range.area).toEqual({ shape: 'cylinder', size: 10 });
    expect(spell('2024', 'lightning-bolt').range.area).toEqual({ shape: 'line', size: 100 });
    expect(spell('2024', 'sleep').range.area).toEqual({ shape: 'sphere', size: 5 });
  });

  it('leaves out a size that only caps an object, an image or a sense', () => {
    for (const index of [
      'druidcraft',
      'elementalism',
      'major-image',
      'minor-illusion',
      'fabricate',
    ]) {
      expect(spell('2024', index).range.area, index).toBeUndefined();
    }
    expect(spell('2024', 'detect-magic').range.area).toBeUndefined();
  });
});

describe('CONT-72 damages', () => {
  const TYPE_NAME: Record<string, string> = {
    acid: 'Acid',
    bludgeoning: 'Bludgeoning',
    cold: 'Cold',
    fire: 'Fire',
    force: 'Force',
    lightning: 'Lightning',
    necrotic: 'Necrotic',
    piercing: 'Piercing',
    poison: 'Poison',
    psychic: 'Psychic',
    radiant: 'Radiant',
    slashing: 'Slashing',
    thunder: 'Thunder',
  };

  it('every damage this row added is in the spell’s words: its roll and its type', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      const source = new Map(readSourceFile(ruleset, 'Spells').map((e) => [e.index, e]));
      let added = 0;
      for (const e of made(ruleset)) {
        const listed = JSON.stringify(source.get(e.id.split('/')[1] as string)?.damage ?? []);
        for (const damage of e.damage ?? []) {
          if (listed.includes(`"/api/${ruleset}/damage-types/${damage.type}"`)) continue;
          added += 1;
          const text = words(e);
          // Magic Missile: the words give a dart's 1d4 + 1, and its three darts are "3d4 + 3".
          const roll = e.id.endsWith('/magic-missile') ? '1d4 + 1' : damage.formula;
          expect(text.includes(roll), `${e.id}: ${damage.formula}`).toBe(true);
          expect(
            new RegExp(`\\b${TYPE_NAME[damage.type]}\\b`, 'i').test(text),
            `${e.id}: ${damage.type}`,
          ).toBe(true);
        }
      }
      // 2014: Contact Other Plane 1, Geas 1, Glyph of Warding 5, Spirit Guardians 2, Wall of
      // Thorns 1. 2024: Chromatic Orb 6, Conjure Elemental 4, Conjure Minor Elementals 4, Dragon's
      // Breath 5, Sorcerous Burst 7, Glyph of Warding 5, and one each of Disintegrate, Finger of
      // Death, Flame Strike, Ice Knife, Ice Storm, Magic Missile, Meteor Swarm, Spirit Guardians
      // and Wall of Thorns.
      expect(added, ruleset).toBe(ruleset === '2014' ? 10 : 40);
    }
  });

  it('SRD 5.1 gains four damaged spells and SRD 5.2.1 nine', () => {
    const had = (ruleset: Ruleset) =>
      new Set(
        readSourceFile(ruleset, 'Spells')
          .filter((e) => e.damage !== undefined)
          .map((e) => e.index),
      );
    const now = (ruleset: Ruleset) =>
      made(ruleset)
        .filter((e) => e.damage !== undefined)
        .map((e) => e.id.split('/')[1] as string)
        .filter((index) => !had(ruleset).has(index));
    expect(now('2014').sort()).toEqual([
      'contact-other-plane',
      'geas',
      'glyph-of-warding',
      'spirit-guardians',
    ]);
    expect(now('2024').sort()).toEqual([
      'chromatic-orb',
      'conjure-elemental',
      'conjure-minor-elementals',
      'disintegrate',
      'dragons-breath',
      'finger-of-death',
      'glyph-of-warding',
      'magic-missile',
      'sorcerous-burst',
    ]);
  });

  it('agrees with the other edition’s data where both have the spell', () => {
    // SRD 5.2.1's source lists these two; SRD 5.1's words say the same roll and type.
    const source = readSourceFile('2024', 'Spells');
    for (const [index, formula] of [
      ['contact-other-plane', '6d6'],
      ['geas', '5d10'],
    ] as const) {
      const listed = JSON.stringify(source.find((e) => e.index === index)?.damage);
      expect(listed).toContain(`"${formula}"`);
      expect(spell('2014', index).damage).toEqual([{ formula, type: 'psychic' }]);
    }
    // SRD 5.1's table of Magic Missile: three darts of 1d4 + 1 are "3d4 + 3".
    const missile = readSourceFile('2014', 'Spells').find((e) => e.index === 'magic-missile');
    expect(JSON.stringify(missile?.damage)).toContain('"3d4 + 3"');
    expect(spell('2024', 'magic-missile').damage).toEqual([{ formula: '3d4 + 3', type: 'force' }]);
  });

  it('adds the damage the source leaves out beside the one it lists', () => {
    expect(spell('2024', 'flame-strike').damage).toEqual([
      { formula: '5d6', type: 'fire' },
      { formula: '5d6', type: 'radiant' },
    ]);
    expect(spell('2024', 'flame-strike').scaling).toEqual({ kind: 'slot', formula: '1d6' });
    expect(spell('2024', 'ice-knife').damage).toEqual([
      { formula: '1d10', type: 'piercing' },
      { formula: '2d6', type: 'cold' },
    ]);
    // "The Cold damage increases by 1d6": the cold one grows.
    expect(spell('2024', 'ice-knife').scaling).toEqual({
      kind: 'slot',
      formula: '1d6',
      damageTypes: ['cold'],
    });
    expect(spell('2024', 'meteor-swarm').damage).toEqual([
      { formula: '20d6', type: 'fire' },
      { formula: '20d6', type: 'bludgeoning' },
    ]);
    expect(spell('2024', 'disintegrate').damage).toEqual([{ formula: '10d6 + 40', type: 'force' }]);
    expect(spell('2024', 'disintegrate').scaling).toEqual({ kind: 'slot', formula: '3d6' });
    expect(spell('2024', 'finger-of-death').damage).toEqual([
      { formula: '7d8 + 30', type: 'necrotic' },
    ]);
    for (const ruleset of ['2014', '2024'] as const) {
      expect(spell(ruleset, 'wall-of-thorns').damage).toEqual([
        { formula: '7d8', type: 'piercing' },
        { formula: '7d8', type: 'slashing' },
      ]);
      // "both types of damage increase by 1d8"
      expect(spell(ruleset, 'wall-of-thorns').scaling).toEqual({ kind: 'slot', formula: '1d8' });
    }
  });

  it('a damage the caster picks is every type once, and its growth is of the one picked', () => {
    expect(spell('2014', 'glyph-of-warding').damage).toEqual(
      ['acid', 'cold', 'fire', 'lightning', 'thunder'].map((type) => ({ formula: '5d8', type })),
    );
    expect(spell('2014', 'glyph-of-warding').scaling).toEqual({
      kind: 'slot',
      formula: '1d8',
      damageTypes: ['acid', 'cold', 'fire', 'lightning', 'thunder'],
      pickOne: true,
    });
    expect(spell('2014', 'spirit-guardians').damage).toEqual([
      { formula: '3d8', type: 'radiant' },
      { formula: '3d8', type: 'necrotic' },
    ]);
    expect(spell('2024', 'spirit-guardians').scaling).toEqual({
      kind: 'slot',
      formula: '1d8',
      damageTypes: ['radiant', 'necrotic'],
      pickOne: true,
    });
    expect(spell('2024', 'chromatic-orb').damage?.map((d) => d.type)).toEqual([
      'acid',
      'cold',
      'fire',
      'lightning',
      'poison',
      'thunder',
    ]);
    expect(spell('2024', 'chromatic-orb').scaling).toMatchObject({ formula: '1d8', pickOne: true });
    expect(spell('2024', 'dragons-breath').damage?.map((d) => d.type)).toEqual([
      'acid',
      'cold',
      'fire',
      'lightning',
      'poison',
    ]);
    // A cantrip: its growth by character level is of the one picked too.
    expect(spell('2024', 'sorcerous-burst').damage).toHaveLength(7);
    expect(spell('2024', 'sorcerous-burst').scaling).toMatchObject({
      kind: 'cantrip',
      formula: '1d8',
      pickOne: true,
    });
    expect(spell('2024', 'conjure-elemental').damage?.map((d) => d.type)).toEqual([
      'lightning',
      'thunder',
      'fire',
      'cold',
    ]);
  });

  it('keeps out what is no damage of the spell’s own cast, by the words', () => {
    // Sleep and Color Spray roll hit points, not damage.
    for (const index of ['sleep', 'color-spray']) {
      expect(spell('2014', index).damage, index).toBeUndefined();
    }
    // One option of a list, a random color, a second turn's repeat, a weapon hit's extra damage.
    for (const index of ['arcane-hand', 'prismatic-wall', 'hunters-mark', 'storm-of-vengeance']) {
      expect(spell('2014', index).damage?.length ?? 0, index).toBeLessThanOrEqual(1);
    }
    expect(spell('2014', 'arcane-hand').damage).toBeUndefined();
    expect(spell('2014', 'acid-arrow').damage).toEqual([{ formula: '4d4', type: 'acid' }]);
    expect(spell('2024', 'fire-shield').damage).toEqual([{ formula: '2d8', type: 'fire' }]);
    expect(spell('2024', 'enlarge-reduce').damage).toBeUndefined();
    expect(spell('2024', 'summon-dragon').damage).toBeUndefined();
  });
});
