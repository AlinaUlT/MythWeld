import { describe, expect, it } from 'vitest';
import { importedEntities } from './real.ts';

// CONT-78: the damage of a spell that is one of several options or comes on a later turn or round.
// The expected values are the spells' own words in the fetched source at `e6edf9a` (CONT-78 §8),
// and, for SRD 5.2.1's Prismatic Spray and Prismatic Wall, the SRD 5.2.1 PDF's tables (the fetched
// file lost the rows of the other colors). No rules text is written here.

type Dmg = { formula: string; type: string };
type Later = Dmg & {
  when: string;
  rounds?: { from: number; to?: number };
  growth?: string;
  reducedBy?: string;
};
type Option = {
  key: string;
  damage?: Dmg[];
  growth?: string;
  laterDamage?: Later[];
};
interface Made {
  id: string;
  text: { en: string };
  damage?: Dmg[];
  laterDamage?: Later[];
  damageOptions?: { pick: string; options: Option[] };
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
/** A roll without the casting stat's modifier: "@mod + 2d6" is "2d6". */
const dice = (formula: string) => formula.replace('@mod + ', '');
/** "10d6 fire", "5d6 Cold": a roll and its damage type's name, in the words. */
const rolled = (text: string, d: Dmg) =>
  new RegExp(`\\b${dice(d.formula)} ${d.type}\\b`, 'i').test(text);

const OPTIONED = {
  '2014': ['arcane-hand', 'bestow-curse', 'fire-shield', 'prismatic-spray', 'prismatic-wall'],
  '2024': [
    'arcane-hand',
    'bestow-curse',
    'conjure-elemental',
    'fire-shield',
    'prismatic-spray',
    'prismatic-wall',
  ],
} as const;
const LATER = {
  '2014': ['acid-arrow', 'storm-of-vengeance', 'wall-of-ice', 'weird'],
  '2024': [
    'acid-arrow',
    'storm-of-vengeance',
    'tsunami',
    'vitriolic-sphere',
    'wall-of-ice',
    'weird',
  ],
} as const;

describe('CONT-78 which spells have the new shapes', () => {
  it.each(['2014', '2024'] as const)(
    'SRD %s: the spells with options and with later damage',
    (r) => {
      const list = made(r);
      expect(
        list
          .filter((e) => e.damageOptions)
          .map((e) => e.id.split('/')[1])
          .sort(),
      ).toEqual([...OPTIONED[r]]);
      expect(
        list
          .filter((e) => e.laterDamage)
          .map((e) => e.id.split('/')[1])
          .sort(),
      ).toEqual([...LATER[r]]);
    },
  );

  it('every roll and type of a table entry is in the spell’s words', () => {
    // SRD 5.2.1's fetched Prismatic Spray and Wall hold the orange and green rows only.
    const partial = new Set(['prismatic-spray', 'prismatic-wall']);
    for (const r of ['2014', '2024'] as const) {
      for (const e of made(r)) {
        const text = words(e);
        const index = e.id.split('/')[1] ?? '';
        const options = e.damageOptions?.options ?? [];
        const all: Dmg[] = [
          ...options.flatMap((o) => [...(o.damage ?? []), ...(o.laterDamage ?? [])]),
          ...(e.laterDamage ?? []),
        ];
        for (const d of all) {
          if (r === '2024' && partial.has(index) && !['acid', 'poison'].includes(d.type)) continue;
          if (r === '2024' && index === 'conjure-elemental') {
            // "8d8 damage of the spirit's type", the type by element: air, earth, fire, water.
            expect(text, `${e.id}`).toContain(dice(d.formula));
            continue;
          }
          if (['arcane-hand', 'fire-shield', 'bestow-curse'].includes(index)) {
            // "Bludgeoning damage equal to 4d6 plus your modifier", "2d8 Fire damage or 2d8 Cold".
            expect(text.toLowerCase(), `${e.id}: ${d.type}`).toContain(d.type);
            expect(text, `${e.id}: ${d.formula}`).toContain(dice(d.formula));
            continue;
          }
          expect(rolled(text, d), `${e.id}: ${d.formula} ${d.type}`).toBe(true);
        }
      }
    }
  });
});

describe('CONT-78 damage that is one of several', () => {
  it('Prismatic Spray rolls one of five colors at random and lists no single damage', () => {
    for (const [r, roll] of [
      ['2014', '10d6'],
      ['2024', '12d6'],
    ] as const) {
      const e = spell(r, 'prismatic-spray');
      expect(e.damage).toBeUndefined();
      expect(e.damageOptions?.pick).toBe('random');
      expect(e.damageOptions?.options.map((o) => [o.key, o.damage])).toEqual([
        ['red', [{ formula: roll, type: 'fire' }]],
        ['orange', [{ formula: roll, type: 'acid' }]],
        ['yellow', [{ formula: roll, type: 'lightning' }]],
        ['green', [{ formula: roll, type: 'poison' }]],
        ['blue', [{ formula: roll, type: 'cold' }]],
      ]);
    }
  });

  it('Prismatic Wall passes each layer in turn, with the same five damages', () => {
    for (const r of ['2014', '2024'] as const) {
      const e = spell(r, 'prismatic-wall');
      expect(e.damage).toBeUndefined();
      expect(e.damageOptions?.pick).toBe('each');
      expect(e.damageOptions?.options.map((o) => o.damage?.[0]?.type)).toEqual([
        'fire',
        'acid',
        'lightning',
        'poison',
        'cold',
      ]);
    }
  });

  it('Fire Shield: the caster picks a warm shield (fire) or a chill one (cold), 2d8 both', () => {
    for (const r of ['2014', '2024'] as const) {
      const e = spell(r, 'fire-shield');
      expect(e.damageOptions).toEqual({
        pick: 'caster',
        options: [
          { key: 'warmShield', damage: [{ formula: '2d8', type: 'fire' }] },
          { key: 'chillShield', damage: [{ formula: '2d8', type: 'cold' }] },
        ],
      });
      // The source's own listing, fire alone, stays for a reader that does not know the field.
      expect(e.damage).toEqual([{ formula: '2d8', type: 'fire' }]);
    }
  });

  it('Arcane Hand grows its two effects by two different dice', () => {
    expect(spell('2014', 'arcane-hand').damageOptions?.options).toEqual([
      {
        key: 'clenchedFist',
        damage: [{ formula: '4d8', type: 'force' }],
        growth: '2d8',
      },
      {
        key: 'graspingHand',
        damage: [{ formula: '@mod + 2d6', type: 'bludgeoning' }],
        growth: '2d6',
      },
    ]);
    expect(spell('2024', 'arcane-hand').damageOptions?.options).toEqual([
      {
        key: 'clenchedFist',
        damage: [{ formula: '5d8', type: 'force' }],
        growth: '2d8',
      },
      {
        key: 'graspingHand',
        damage: [{ formula: '@mod + 4d6', type: 'bludgeoning' }],
        growth: '2d6',
      },
    ]);
  });

  it('Bestow Curse: the necrotic curse is one option of the caster’s choice', () => {
    for (const r of ['2014', '2024'] as const) {
      expect(spell(r, 'bestow-curse').damageOptions).toEqual({
        pick: 'caster',
        options: [
          {
            key: 'necroticCurse',
            damage: [{ formula: '1d8', type: 'necrotic' }],
          },
        ],
      });
    }
  });

  it('Conjure Elemental (SRD 5.2.1): four elements, each 8d8 then 4d8 of its own type', () => {
    const e = spell('2024', 'conjure-elemental');
    expect(e.damageOptions?.pick).toBe('caster');
    expect(
      e.damageOptions?.options.map((o) => [o.key, o.damage?.[0], o.laterDamage?.[0]?.type]),
    ).toEqual([
      ['air', { formula: '8d8', type: 'lightning' }, 'lightning'],
      ['earth', { formula: '8d8', type: 'thunder' }, 'thunder'],
      ['fire', { formula: '8d8', type: 'fire' }, 'fire'],
      ['water', { formula: '8d8', type: 'cold' }, 'cold'],
    ]);
    expect(e.damageOptions?.options[0]?.laterDamage).toEqual([
      { formula: '4d8', type: 'lightning', when: 'eachTurn', growth: '1d8' },
    ]);
    expect(spell('2014', 'conjure-elemental').damageOptions).toBeUndefined();
  });
});

describe('CONT-78 damage on a later turn or round', () => {
  it('Acid Arrow: 2d4 at the end of the target’s next turn, growing by 1d4 like the first', () => {
    for (const r of ['2014', '2024'] as const) {
      expect(spell(r, 'acid-arrow').laterDamage).toEqual([
        { formula: '2d4', type: 'acid', when: 'nextTurn', growth: '1d4' },
      ]);
    }
  });

  it('Vitriolic Sphere (SRD 5.2.1) 5d4 acid; Weird 4d10 (SRD 5.1) and 5d10 (SRD 5.2.1) psychic', () => {
    expect(spell('2024', 'vitriolic-sphere').laterDamage).toEqual([
      { formula: '5d4', type: 'acid', when: 'nextTurn' },
    ]);
    expect(spell('2014', 'weird').laterDamage).toEqual([
      { formula: '4d10', type: 'psychic', when: 'eachTurn' },
    ]);
    expect(spell('2024', 'weird').laterDamage).toEqual([
      { formula: '5d10', type: 'psychic', when: 'eachTurn' },
    ]);
  });

  it('Tsunami (SRD 5.2.1): 5d10 on later rounds, 1d10 less each round', () => {
    expect(spell('2024', 'tsunami').laterDamage).toEqual([
      {
        formula: '5d10',
        type: 'bludgeoning',
        when: 'round',
        rounds: { from: 2 },
        reducedBy: '1d10',
      },
    ]);
  });

  it('Wall of Ice: 5d6 cold in the frigid air, +1d6 a slot level, beside the wall’s 2d6', () => {
    for (const r of ['2014', '2024'] as const) {
      const e = spell(r, 'wall-of-ice');
      expect(e.laterDamage).toEqual([
        { formula: '5d6', type: 'cold', when: 'event', growth: '1d6' },
      ]);
    }
  });

  it('Storm of Vengeance: acid on round 2, lightning 3, bludgeoning 4, cold on rounds 5 to 10', () => {
    for (const [r, acid] of [
      ['2014', '1d6'],
      ['2024', '4d6'],
    ] as const) {
      expect(spell(r, 'storm-of-vengeance').laterDamage).toEqual([
        {
          formula: acid,
          type: 'acid',
          when: 'round',
          rounds: { from: 2, to: 2 },
        },
        {
          formula: '10d6',
          type: 'lightning',
          when: 'round',
          rounds: { from: 3, to: 3 },
        },
        {
          formula: '2d6',
          type: 'bludgeoning',
          when: 'round',
          rounds: { from: 4, to: 4 },
        },
        {
          formula: '1d6',
          type: 'cold',
          when: 'round',
          rounds: { from: 5, to: 10 },
        },
      ]);
    }
  });
});
