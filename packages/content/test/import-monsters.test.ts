import { describe, expect, it } from 'vitest';
import { PACK_OF, RULESETS, type Ruleset, runImport } from '../src/import/frame.ts';
import { monsters } from '../src/import/monsters.ts';
import { readSourceFile } from '../src/import/source.ts';

// CONT-20: the monsters of both SRDs. Control values were measured from the fetched source at
// `e6edf9a` by a script outside the repository (CONT-20 §8), not read from the importer. No rules
// text is written here: the test asserts ids, keys, counts and numbers.

interface Ability {
  name: { en: string };
  text: { en: string };
  attackBonus?: number;
  damage?: { formula: string; type: string }[];
  save?: { ability: string; dc?: number };
  usage?: { kind: string; times?: number; inLair?: number; dice?: string; min?: number };
}

interface Monster {
  id: string;
  type: string;
  text?: { en: string };
  tags?: string[];
  size: string[];
  creatureType: string;
  subtype?: { en: string };
  armorClass: { value: number; kind?: string; note?: { en: string } }[];
  hitPoints: { average: number; formula: string };
  speed: Record<string, number>;
  hover?: boolean;
  scores: Record<string, number>;
  saves?: Record<string, number>;
  skills?: Record<string, number>;
  conditionImmunities?: string[];
  senses?: Record<string, number>;
  passivePerception?: number;
  languages?: { en: string };
  challengeRating: number;
  proficiencyBonus?: number;
  xp?: number;
  xpInLair?: number;
  traits?: Ability[];
  actions?: Ability[];
  bonusActions?: Ability[];
  reactions?: Ability[];
  legendaryActions?: Ability[];
  forms?: string[];
}

const run = Object.fromEntries(
  RULESETS.map((ruleset) => [
    ruleset,
    runImport({
      ruleset,
      importers: { monsters },
      read: (rs, file) => readSourceFile(rs, file),
    }),
  ]),
) as Record<Ruleset, ReturnType<typeof runImport>>;

const made = (ruleset: Ruleset) =>
  run[ruleset].entities.filter((e) => e.type === 'monster') as unknown as Monster[];
const monster = (ruleset: Ruleset, slug: string): Monster => {
  const found = made(ruleset).find((e) => e.id === `${PACK_OF[ruleset]}:monster/${slug}`);
  if (found === undefined) throw new Error(`${slug} is not imported`);
  return found;
};
const count = (ruleset: Ruleset, test: (m: Monster) => boolean) =>
  made(ruleset).filter(test).length;
const abilities = (m: Monster): Ability[] => [
  ...(m.traits ?? []),
  ...(m.actions ?? []),
  ...(m.bonusActions ?? []),
  ...(m.reactions ?? []),
  ...(m.legendaryActions ?? []),
];
const total = (ruleset: Ruleset, f: (m: Monster) => number) =>
  made(ruleset).reduce((sum, m) => sum + f(m), 0);

/** Per ruleset, measured from the source. */
const MEASURED = {
  '2014': {
    monsters: 334,
    swarms: 10,
    hover: 7,
    mediumOrSmall: 0,
    subtype: 76,
    text: 45,
    xpInLair: 0,
    saves: 321,
    skills: 393,
    forms: 18,
    languages: 200,
    conditions: 92,
    armorClasses: 341,
    armorNotes: 37,
    traits: 551,
    actions: 841,
    bonusActions: 0,
    reactions: 12,
    legendaryActions: 99,
    attacks: 545,
    saveDcs: 129,
    damageParts: 655,
    perDay: 40,
    recharge: 65,
    rest: 12,
  },
  '2024': {
    monsters: 341,
    swarms: 7,
    hover: 17,
    mediumOrSmall: 30,
    subtype: 0,
    text: 0,
    xpInLair: 29,
    saves: 279,
    skills: 447,
    forms: 18,
    languages: 341,
    conditions: 98,
    armorClasses: 341,
    armorNotes: 28,
    traits: 354,
    actions: 838,
    bonusActions: 89,
    reactions: 24,
    legendaryActions: 87,
    attacks: 440,
    saveDcs: 243,
    damageParts: 733,
    perDay: 61,
    recharge: 88,
    rest: 1,
  },
} as const;

describe.each(RULESETS)('CONT-20 monsters, ruleset %s', (ruleset) => {
  const expected = MEASURED[ruleset];

  it('makes one monster for each stat block, with no problem', () => {
    expect(run[ruleset].problems).toEqual([]);
    expect(made(ruleset)).toHaveLength(expected.monsters);
    expect(readSourceFile(ruleset, 'Monsters')).toHaveLength(expected.monsters);
    expect(run[ruleset].entities).toHaveLength(expected.monsters);
  });

  it('names each one by its source slug in its own pack', () => {
    const slugs = readSourceFile(ruleset, 'Monsters').map((e) => e.index);
    expect(made(ruleset).map((m) => m.id)).toEqual(
      slugs.map((slug) => `${PACK_OF[ruleset]}:monster/${slug}`),
    );
  });

  it('counts the sizes, swarms, hover, subtypes, words and lair experience', () => {
    expect(count(ruleset, (m) => m.tags?.includes('swarm') === true)).toBe(expected.swarms);
    expect(count(ruleset, (m) => m.hover === true)).toBe(expected.hover);
    expect(count(ruleset, (m) => m.size.length === 2)).toBe(expected.mediumOrSmall);
    expect(count(ruleset, (m) => m.subtype !== undefined)).toBe(expected.subtype);
    expect(count(ruleset, (m) => m.text !== undefined)).toBe(expected.text);
    expect(count(ruleset, (m) => m.xpInLair !== undefined)).toBe(expected.xpInLair);
    expect(count(ruleset, (m) => m.languages !== undefined)).toBe(expected.languages);
    expect(count(ruleset, (m) => (m.conditionImmunities ?? []).length > 0)).toBe(
      expected.conditions,
    );
  });

  it('keeps every save, skill and armor class the source lists', () => {
    expect(total(ruleset, (m) => Object.keys(m.saves ?? {}).length)).toBe(expected.saves);
    expect(total(ruleset, (m) => Object.keys(m.skills ?? {}).length)).toBe(expected.skills);
    expect(total(ruleset, (m) => m.armorClass.length)).toBe(expected.armorClasses);
    expect(total(ruleset, (m) => m.armorClass.filter((ac) => ac.note !== undefined).length)).toBe(
      expected.armorNotes,
    );
  });

  it('keeps every ability in its list', () => {
    expect(total(ruleset, (m) => m.traits?.length ?? 0)).toBe(expected.traits);
    expect(total(ruleset, (m) => m.actions?.length ?? 0)).toBe(expected.actions);
    expect(total(ruleset, (m) => m.bonusActions?.length ?? 0)).toBe(expected.bonusActions);
    expect(total(ruleset, (m) => m.reactions?.length ?? 0)).toBe(expected.reactions);
    expect(total(ruleset, (m) => m.legendaryActions?.length ?? 0)).toBe(expected.legendaryActions);
  });

  it('keeps the attack bonuses, save DCs, damage parts and usages', () => {
    const all = (f: (a: Ability) => number) =>
      total(ruleset, (m) => abilities(m).reduce((s, a) => s + f(a), 0));
    expect(all((a) => (a.attackBonus === undefined ? 0 : 1))).toBe(expected.attacks);
    expect(all((a) => (a.save === undefined ? 0 : 1))).toBe(expected.saveDcs);
    expect(all((a) => a.damage?.length ?? 0)).toBe(expected.damageParts);
    expect(all((a) => (a.usage?.kind === 'perDay' ? 1 : 0))).toBe(expected.perDay);
    expect(all((a) => (a.usage?.kind === 'recharge' ? 1 : 0))).toBe(expected.recharge);
    expect(all((a) => (a.usage?.kind === 'rest' ? 1 : 0))).toBe(expected.rest);
  });

  it('gives the forms of the monsters that have them, each an imported monster', () => {
    const ids = new Set(made(ruleset).map((m) => m.id));
    const withForms = made(ruleset).filter((m) => m.forms !== undefined);
    expect(withForms).toHaveLength(expected.forms);
    expect(withForms.flatMap((m) => m.forms ?? []).every((id) => ids.has(id))).toBe(true);
    expect(monster(ruleset, 'vampire-vampire').forms).toEqual([
      `${PACK_OF[ruleset]}:monster/vampire-bat`,
      `${PACK_OF[ruleset]}:monster/vampire-mist`,
    ]);
  });

  it('gives a creature type that is one of the 14 and never a swarm phrase', () => {
    const types = new Set(made(ruleset).map((m) => m.creatureType));
    expect([...types].sort()).toEqual([
      'aberration',
      'beast',
      'celestial',
      'construct',
      'dragon',
      'elemental',
      'fey',
      'fiend',
      'giant',
      'humanoid',
      'monstrosity',
      'ooze',
      'plant',
      'undead',
    ]);
  });

  it('keeps each condition immunity once', () => {
    for (const m of made(ruleset)) {
      expect(new Set(m.conditionImmunities).size).toBe(m.conditionImmunities?.length ?? 0);
    }
  });

  it('stores distances in feet', () => {
    const everyDistance = made(ruleset).flatMap((m) => [
      ...Object.values(m.speed),
      ...Object.values(m.senses ?? {}),
    ]);
    expect(everyDistance.every((feet) => Number.isInteger(feet) && feet >= 0)).toBe(true);
  });
});

describe('CONT-20 monsters, the stat blocks as the source gives them', () => {
  it('SRD 5.1 Aboleth', () => {
    const m = monster('2014', 'aboleth');
    expect(m.size).toEqual(['large']);
    expect(m.creatureType).toBe('aberration');
    expect(m.armorClass).toEqual([{ value: 17, kind: 'natural' }]);
    expect(m.hitPoints).toEqual({ average: 135, formula: '18d10+36' });
    expect(m.speed).toEqual({ walk: 10, swim: 40 });
    expect(m.scores).toEqual({ str: 21, dex: 9, con: 15, int: 18, wis: 15, cha: 18 });
    expect(m.saves).toEqual({ con: 6, int: 8, wis: 6 });
    expect(m.skills).toEqual({ history: 12, perception: 10 });
    expect(m.senses).toEqual({ darkvision: 120 });
    expect(m.passivePerception).toBe(20);
    expect(m.challengeRating).toBe(10);
    expect(m.proficiencyBonus).toBe(4);
    expect(m.xp).toBe(5900);
    expect(m.traits?.map((a) => a.name.en)).toEqual([
      'Amphibious',
      'Mucous Cloud',
      'Probing Telepathy',
    ]);
    expect(m.traits?.[1]?.save).toEqual({ ability: 'con', dc: 14 });
    const tentacle = m.actions?.find((a) => a.name.en === 'Tentacle');
    expect(tentacle?.attackBonus).toBe(9);
    expect(tentacle?.damage).toEqual([
      { formula: '2d6+5', type: 'bludgeoning' },
      { formula: '1d12', type: 'acid' },
    ]);
    expect(m.actions?.find((a) => a.name.en === 'Enslave')?.usage).toEqual({
      kind: 'perDay',
      times: 3,
    });
    expect(m.legendaryActions).toHaveLength(3);
    expect(m.tags).toBeUndefined();
  });

  it('SRD 5.1 swarm of bats is a Medium beast tagged swarm, with a speed of 0', () => {
    const m = monster('2014', 'swarm-of-bats');
    expect([m.size, m.creatureType, m.tags]).toEqual([['medium'], 'beast', ['swarm']]);
    expect(m.speed).toEqual({ walk: 0, fly: 30 });
    expect(m.senses).toEqual({ blindsight: 60 });
    expect(m.conditionImmunities).toHaveLength(8);
  });

  it('SRD 5.2.1 swarm of bats is a Large beast tagged swarm', () => {
    const m = monster('2024', 'swarm-of-bats');
    expect([m.size, m.creatureType, m.tags]).toEqual([['large'], 'beast', ['swarm']]);
    expect(m.hitPoints.average).toBe(11);
    expect(m.speed).toEqual({ walk: 5, fly: 30 });
  });

  it('SRD 5.2.1 Adult Red Dragon has its lair experience, recharge and daily usage', () => {
    const m = monster('2024', 'adult-red-dragon');
    expect(m.size).toEqual(['huge']);
    expect(m.xp).toBe(18000);
    expect(m.xpInLair).toBe(20000);
    expect(m.proficiencyBonus).toBe(6);
    expect(m.saves).toEqual({ dex: 6, wis: 7 });
    expect(m.skills).toEqual({ perception: 13, stealth: 6 });
    expect(m.speed).toEqual({ walk: 40, climb: 40, fly: 80 });
    expect(m.senses).toEqual({ darkvision: 120, blindsight: 60 });
    expect(m.hitPoints).toEqual({ average: 256, formula: '19d12 + 133' });
    expect(m.traits?.[0]?.usage).toEqual({ kind: 'perDay', times: 3, inLair: 4 });
    const breath = m.actions?.find((a) => a.name.en === 'Fire Breath');
    expect(breath?.usage).toEqual({ kind: 'recharge', dice: '1d6', min: 5 });
    expect(breath?.save).toEqual({ ability: 'dex', dc: 21 });
    expect(breath?.damage).toEqual([{ formula: '17d6', type: 'fire' }]);
  });

  it('SRD 5.2.1 Assassin and Bandit are of two sizes', () => {
    for (const slug of ['assassin', 'bandit']) {
      expect(monster('2024', slug).size).toEqual(['medium', 'small']);
    }
  });

  it('SRD 5.1 Acolyte has its words and a subtype; its armor class is dexterity', () => {
    const m = monster('2014', 'acolyte');
    expect(m.text?.en).toMatch(/^Acolytes are junior members/);
    expect(m.subtype).toEqual({ en: 'any race' });
    expect(m.armorClass).toEqual([{ value: 10, kind: 'dex' }]);
  });

  it('SRD 5.1 Flying Sword lists Blinded once, in the source order', () => {
    expect(monster('2014', 'flying-sword').conditionImmunities).toEqual([
      'blinded',
      'charmed',
      'frightened',
      'paralyzed',
      'petrified',
      'poisoned',
    ]);
  });

  it('keeps no picture and no gear: the schema has no field for them', () => {
    for (const ruleset of RULESETS) {
      for (const m of made(ruleset)) {
        expect(Object.keys(m)).not.toContain('image');
        expect(Object.keys(m)).not.toContain('gear');
      }
    }
  });
});
