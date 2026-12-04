import { describe, expect, it } from 'vitest';
import { alignmentsPoisons } from '../src/import/alignmentsPoisons.ts';
import { RULESETS, type Ruleset, runImport } from '../src/import/frame.ts';
import { importers } from '../src/import/registry.ts';
import { readSourceFile } from '../src/import/source.ts';

// CONT-69: alignments are rules of the topic `origins`, poisons are consumable items. Control
// values come from the SRD 5.2.1 PDF (pages 197 and 198, "Sample Poisons") and from the fetched
// source's own files, never from a run. No rules text is written here.

const read = (rs: Ruleset, file: string) => readSourceFile(rs, file);
const imported = (ruleset: Ruleset) =>
  runImport({ ruleset, importers: { alignmentsPoisons }, read });
const whole = (ruleset: Ruleset) => runImport({ ruleset, importers, read });

/** The SRD's nine alignments, in its order, and the tenth of SRD 5.2.1. */
const NINE = [
  ['lawful-good', 'LG'],
  ['neutral-good', 'NG'],
  ['chaotic-good', 'CG'],
  ['lawful-neutral', 'LN'],
  ['neutral', 'N'],
  ['chaotic-neutral', 'CN'],
  ['lawful-evil', 'LE'],
  ['neutral-evil', 'NE'],
  ['chaotic-evil', 'CE'],
] as const;

/** SRD 5.2.1's 14 sample poisons: slug, price in gold pieces, kind. */
const POISONS = [
  ['assassins-blood', 150, 'ingested'],
  ['burnt-othur-fumes', 500, 'inhaled'],
  ['crawler-mucus', 200, 'contact'],
  ['essence-of-ether', 300, 'inhaled'],
  ['malice', 250, 'inhaled'],
  ['midnight-tears', 1500, 'ingested'],
  ['oil-of-taggit', 400, 'contact'],
  ['pale-tincture', 250, 'ingested'],
  ['purple-worm-poison', 2000, 'injury'],
  ['serpent-venom', 200, 'injury'],
  ['spiders-sting', 200, 'injury'],
  ['torpor', 600, 'ingested'],
  ['truth-serum', 150, 'ingested'],
  ['wyvern-poison', 1200, 'injury'],
] as const;

describe('CONT-69 alignments', () => {
  it.each(RULESETS)('makes no problem in %s, and the whole registry still runs clean', (rs) => {
    expect(imported(rs).problems).toEqual([]);
    expect(whole(rs).problems).toEqual([]);
  });

  it('makes 9 rules in SRD 5.1, in the order of the source, each under the topic origins', () => {
    const rules = imported('2014').entities.filter((e) => e.type === 'rule');
    expect(rules.map((r) => r.id)).toEqual(NINE.map(([slug]) => `srd-2014:rule/${slug}`));
    for (const rule of rules) expect(rule).toMatchObject({ topic: 'origins', ruleset: '2014' });
  });

  it('makes 10 rules in SRD 5.2.1: the nine and unaligned', () => {
    const rules = imported('2024').entities.filter((e) => e.type === 'rule');
    expect(rules.map((r) => r.id)).toEqual([
      ...NINE.map(([slug]) => `srd-2024:rule/${slug}`),
      'srd-2024:rule/unaligned',
    ]);
  });

  it('puts the abbreviation first in the words, then the source words', () => {
    for (const rs of RULESETS) {
      const rules = imported(rs).entities.filter((e) => e.type === 'rule');
      const source = read(rs, 'Alignments');
      for (const [index, rule] of rules.entries()) {
        const entry = source[index];
        const words = String(entry?.description ?? entry?.desc);
        expect(rule.name?.en).toBe(entry?.name);
        expect(rule.text?.en).toBe(`**Abbreviation.** ${entry?.abbreviation}\n\n${words}`);
      }
    }
    const lg = imported('2014').entities.find((e) => e.id === 'srd-2014:rule/lawful-good');
    expect(lg?.text?.en?.startsWith('**Abbreviation.** LG\n\n')).toBe(true);
  });

  it('names every topic it uses: origins exists in each ruleset', () => {
    for (const rs of RULESETS) {
      const topics = whole(rs).entities.filter((e) => e.type === 'ruleTopic');
      expect(topics.map((t) => ('key' in t ? t.key : ''))).toContain('origins');
    }
  });
});

describe('CONT-69 poisons', () => {
  const items = imported('2024').entities.filter((e) => e.type === 'item');

  it('makes 14 items in SRD 5.2.1, alphabetically, and none in SRD 5.1', () => {
    expect(items.map((i) => i.id)).toEqual(POISONS.map(([slug]) => `srd-2024:item/${slug}`));
    expect(imported('2014').entities.filter((e) => e.type === 'item')).toEqual([]);
  });

  it('gives each its price in gold pieces, its kind as a tag and a consumable category', () => {
    for (const [slug, price, kind] of POISONS) {
      const item = items.find((i) => i.id === `srd-2024:item/${slug}`);
      expect(item).toMatchObject({
        category: 'consumable',
        cost: { amount: price, unit: 'gp' },
        tags: ['poison', kind],
      });
    }
  });

  it('counts the kinds as the PDF lists them: 2 contact, 5 ingested, 3 inhaled, 4 injury', () => {
    const count = (kind: string) =>
      items.filter((i) => 'tags' in i && i.tags?.includes(kind)).length;
    expect([count('contact'), count('ingested'), count('inhaled'), count('injury')]).toEqual([
      2, 5, 3, 4,
    ]);
  });

  it('writes the kind first in the words, then the source words, and keys each by camelCase', () => {
    const source = read('2024', 'Poisons');
    for (const [index, item] of items.entries()) {
      const entry = source[index];
      expect(item.name?.en).toBe(entry?.name);
      expect(item.text?.en).toMatch(/^\*\*Type\.\*\* (Contact|Ingested|Inhaled|Injury) poison\n\n/);
      expect(item.text?.en?.endsWith(String(entry?.description))).toBe(true);
    }
    expect(items.find((i) => i.id.endsWith('/midnight-tears'))).toMatchObject({
      key: 'midnightTears',
    });
  });

  it('does not repeat an item the equipment importer makes', () => {
    const ids = whole('2024').entities.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('CONT-69 what the importer refuses', () => {
  it('fails on a poison of a kind the SRD does not name', () => {
    expect(() =>
      alignmentsPoisons.run({
        ruleset: '2024',
        packId: 'srd-2024',
        files: { Poisons: [{ index: 'x', name: 'X', type: 'smoked', cost: 1 }] },
      }),
    ).toThrow(/smoked/);
  });
});
