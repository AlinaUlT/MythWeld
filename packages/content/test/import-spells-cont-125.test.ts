import { describe, expect, it } from 'vitest';
import { readSourceFile } from '../src/import/source.ts';
import { importedEntities } from './real.ts';

// CONT-125: the subclasses a spell lists. The control numbers were read from the fetched source at
// `e6edf9a` (`2014/5e-SRD-Spells.json`): 185 of 319 spells list a subclass, 232 pairs in all, by
// subclass lore 157, land 47, life 9, devotion 9, fiend 10. SRD 5.2.1's file has no such field.

interface Made {
  id: string;
  key: string;
  classes: string[];
  subclasses?: string[];
}
interface Sub {
  id: string;
  key: string;
  classKey: string;
}
const spells = (ruleset: '2014' | '2024') =>
  importedEntities(ruleset).filter((e) => e.type === 'spell') as unknown as Made[];
const spell = (index: string): Made => {
  const found = spells('2014').find((e) => e.id === `srd-2014:spell/${index}`);
  if (found === undefined) throw new Error(`${index} is not imported`);
  return found;
};

describe('CONT-125 a spell keeps its subclasses', () => {
  it('SRD 5.1: 185 of 319 spells, 232 pairs, by subclass as the source counts them', () => {
    const made = spells('2014');
    expect(made).toHaveLength(319);
    expect(made.filter((e) => e.subclasses !== undefined)).toHaveLength(185);
    const by: Record<string, number> = {};
    for (const e of made) for (const key of e.subclasses ?? []) by[key] = (by[key] ?? 0) + 1;
    expect(by).toEqual({ lore: 157, land: 47, life: 9, devotion: 9, fiend: 10 });
  });

  it('SRD 5.1: each list is the source’s own, in the source’s order', () => {
    const source = readSourceFile('2014', 'Spells');
    for (const entry of source) {
      const listed = ((entry.subclasses as { index: string }[]) ?? []).map((ref) => ref.index);
      expect(spell(entry.index as string).subclasses).toEqual(
        listed.length === 0 ? undefined : listed,
      );
    }
    expect(spell('acid-arrow').subclasses).toEqual(['lore', 'land']);
    expect(spell('bless').subclasses).toEqual(['lore', 'life']);
    expect(spell('blight').subclasses).toEqual(['land']);
    expect(spell('fireball').subclasses).toEqual(['lore', 'fiend']);
    expect(spell('animal-friendship').subclasses).toBeUndefined();
  });

  it('SRD 5.1: every listed subclass is a subclass of the same pack', () => {
    const subs = importedEntities('2014').filter((e) => e.type === 'subclass') as unknown as Sub[];
    const keys = new Set(subs.map((s) => s.key));
    for (const e of spells('2014'))
      for (const key of e.subclasses ?? []) expect(keys.has(key), `${e.id} ${key}`).toBe(true);
  });

  it('SRD 5.2.1: no spell lists a subclass', () => {
    const made = spells('2024');
    expect(made).toHaveLength(339);
    expect(made.filter((e) => e.subclasses !== undefined)).toHaveLength(0);
  });
});
