import {
  baseOf,
  type Importer,
  type ImportInput,
  keyOf,
  type Ruleset,
  type SourceEntry,
  textOf,
} from './frame.ts';

// CONT-07: the spells of both SRDs (319 and 339) as `spell` entities. What the source holds in
// fields is read from them: the level, school, casting time, range, components, duration, classes,
// attack, and in SRD 5.1 the save, the area, the damage by level and the healing by slot. SRD
// 5.2.1's entries have no save, area, healing or growth fields (the row's note), so a save, healing
// and growth are read from the text of the entry (CONT-07 §8); its area, and the damages no field
// lists in either SRD, are tables of this file read from the words (CONT-72). Growth
// is read from the "higher level" text of both, the one place the two SRDs say it the same way,
// and kept only when the text names one die or number for each slot level; the other growths
// (more targets, a longer duration, a bigger area) are not dice and are not fields.

/** A link to another entry of the source. */
interface Ref {
  index: string;
  name?: string;
}

/** One damage of the source: its type and its roll by the slot level or the character level. */
interface SourceDamage {
  damage_type?: Ref;
  damage_at_slot_level?: Record<string, string>;
  damage_at_character_level?: Record<string, string>;
}

type Roll = { formula: string; kind: 'hp' | 'tempHp' | 'maxHp' };

// --- Rolls

/** A roll as the source writes it, as a formula: `MOD` is `@mod`, and "4d6 OR 5d6" is the first. */
function formulaOf(raw: string): string {
  return (raw.split(' OR ')[0] ?? raw).trim().replace(/\bMOD\b/g, '@mod');
}

/** The value of a table by level at its lowest level: what the spell does cast at its own level. */
function firstOf(table: Record<string, string>): string {
  const levels = Object.keys(table)
    .map(Number)
    .sort((a, b) => a - b);
  return formulaOf(table[String(levels[0])] ?? '');
}

/** `NdM` as its parts, or `undefined` for any other roll. */
function diceOf(roll: string): { count: number; sides: number } | undefined {
  const match = /^(\d+)d(\d+)$/.exec(roll.trim());
  return match === null ? undefined : { count: Number(match[1]), sides: Number(match[2]) };
}

// --- Casting time, range, duration

const CASTING_UNITS: Readonly<Record<string, string>> = {
  action: 'action',
  'bonus action': 'bonus',
  reaction: 'reaction',
  minute: 'minute',
  minutes: 'minute',
  hour: 'hour',
  hours: 'hour',
};

/**
 * "1 action", "10 minutes" (SRD 5.1), "Action", "Bonus Action, which you take when …" (SRD 5.2.1).
 * What follows the unit is the note, as the source says it.
 */
function castingTimeOf(entry: SourceEntry) {
  const raw = String(entry.casting_time);
  const match = /^(?:(\d+)\s+)?(bonus action|action|reaction|minutes?|hours?)\b[,\s]*(.*)$/i.exec(
    raw,
  );
  if (match === null) throw new Error(`The casting time "${raw}" of "${entry.index}" is not read.`);
  const unit = CASTING_UNITS[(match[2] ?? '').toLowerCase()];
  const note = (match[3] ?? '').trim();
  return {
    value: Number(match[1] ?? 1),
    unit,
    ...(note !== '' && { note: { en: note } }),
  };
}

// --- Areas the source lists no field for (CONT-72)

type Area = { type: string; size: number };
const area = (type: string, size: number): Area => ({ type, size });

/**
 * SRD 5.2.1's entries have no `area_of_effect` (0 of 339), so the area is read from the entry's own
 * words, by spell index: the shape and the number its text names for the area the spell works in
 * ("a 20-foot-radius Sphere", "a 15-foot Cone", "a 10-foot Emanation"). The size is what SRD 5.1's
 * field holds for the same shape: a sphere's or cylinder's radius, a cube's side, a cone's or line's
 * length. Left out: a size that only caps an object or an image ("no larger than a 5-foot Cube"),
 * the range of a sense, and a side effect of another effect. Where SRD 5.1 has the spell, a test
 * checks that both editions name the same size; where its field and the words differ (Sleep, Spike
 * Growth, Sunburst, Sleet Storm, Flame Strike), the words win. Each entry is checked against the
 * entry's words by `import-spells-cont-72.test.ts`.
 */
const AREAS_2024: Readonly<Record<string, Area>> = {
  'acid-splash': area('sphere', 5),
  alarm: area('cube', 20),
  'antilife-shell': area('emanation', 10),
  'antimagic-field': area('emanation', 10),
  'aura-of-life': area('emanation', 30),
  'black-tentacles': area('cube', 20),
  'blade-barrier': area('line', 100),
  'burning-hands': area('cone', 15),
  'calm-emotions': area('sphere', 20),
  'circle-of-death': area('sphere', 60),
  cloudkill: area('sphere', 20),
  'color-spray': area('cone', 15),
  'cone-of-cold': area('cone', 60),
  confusion: area('sphere', 10),
  'conjure-celestial': area('cylinder', 10),
  'conjure-minor-elementals': area('emanation', 15),
  'conjure-woodland-beings': area('emanation', 10),
  'create-or-destroy-water': area('cube', 30),
  creation: area('cube', 5),
  darkness: area('sphere', 15),
  daylight: area('sphere', 60),
  'delayed-blast-fireball': area('sphere', 20),
  disintegrate: area('cube', 10),
  'dragons-breath': area('cone', 15),
  entangle: area('cube', 20),
  'faerie-fire': area('cube', 20),
  fear: area('cone', 30),
  fireball: area('sphere', 20),
  'flame-strike': area('cylinder', 10),
  'fog-cloud': area('sphere', 20),
  'freezing-sphere': area('sphere', 60),
  'glyph-of-warding': area('sphere', 20),
  'globe-of-invulnerability': area('emanation', 10),
  grease: area('cube', 10),
  'gust-of-wind': area('line', 60),
  'hallucinatory-terrain': area('cube', 150),
  'holy-aura': area('emanation', 30),
  'hypnotic-pattern': area('cube', 30),
  'ice-storm': area('cylinder', 20),
  'incendiary-cloud': area('sphere', 20),
  'insect-plague': area('sphere', 20),
  'lightning-bolt': area('line', 100),
  'magic-circle': area('cylinder', 10),
  'mass-cure-wounds': area('sphere', 30),
  'meteor-swarm': area('sphere', 40),
  moonbeam: area('cylinder', 5),
  'pass-without-trace': area('emanation', 30),
  'plant-growth': area('sphere', 100),
  'prismatic-spray': area('cone', 60),
  'prismatic-wall': area('line', 90),
  'programmed-illusion': area('cube', 30),
  'purify-food-and-drink': area('sphere', 5),
  'reverse-gravity': area('cylinder', 50),
  shatter: area('sphere', 10),
  silence: area('sphere', 20),
  'silent-image': area('cube', 15),
  sleep: area('sphere', 5),
  'sleet-storm': area('cylinder', 20),
  slow: area('cube', 40),
  'speak-with-plants': area('emanation', 30),
  'spike-growth': area('sphere', 20),
  'spirit-guardians': area('emanation', 15),
  'stinking-cloud': area('sphere', 20),
  sunbeam: area('line', 60),
  sunburst: area('sphere', 60),
  thunderwave: area('cube', 15),
  'tiny-hut': area('emanation', 10),
  'vitriolic-sphere': area('sphere', 20),
  'wall-of-fire': area('line', 60),
  'wall-of-thorns': area('line', 60),
  web: area('cube', 20),
  weird: area('sphere', 30),
  'wind-wall': area('line', 50),
  'zone-of-truth': area('sphere', 15),
};

const AREAS: Readonly<Record<Ruleset, Readonly<Record<string, Area>>>> = {
  '2014': {},
  '2024': AREAS_2024,
};

const FEET_IN_A_MILE = 5280;

/** The range with its tail of SRD 5.2.1's "Touch Component: V, S" taken off. */
function rangeWords(entry: SourceEntry): string {
  return String(entry.range)
    .replace(/\s+Component:.*$/i, '')
    .trim();
}

function rangeOf(input: ImportInput, entry: SourceEntry) {
  const raw = rangeWords(entry);
  const area =
    (entry.area_of_effect as { type: string; size: number } | undefined) ??
    AREAS[input.ruleset][entry.index];
  const shape = area === undefined ? {} : { area: { shape: keyOf(area.type), size: area.size } };
  const distance = /^(\d+)\s+(feet|miles?)$/i.exec(raw);
  if (distance !== null) {
    const amount = Number(distance[1]);
    const feet = /^mile/i.test(distance[2] ?? '') ? amount * FEET_IN_A_MILE : amount;
    return { kind: 'distance', distance: feet, ...shape };
  }
  const kind = (
    {
      touch: 'touch',
      self: 'self',
      sight: 'sight',
      unlimited: 'unlimited',
      special: 'special',
    } as const
  )[raw.toLowerCase() as 'touch'];
  if (kind === undefined) throw new Error(`The range "${raw}" of "${entry.index}" is not read.`);
  return { kind, ...shape };
}

const DURATION_UNITS: Readonly<Record<string, string>> = {
  round: 'round',
  minute: 'minute',
  hour: 'hour',
  day: 'day',
};

/** "Instantaneous", "Up to 1 minute", "8 hours", "Concentration up to 10 minutes", "Until dispelled". */
function durationOf(entry: SourceEntry) {
  const raw = String(entry.duration).trim();
  const lower = raw.toLowerCase();
  if (lower === 'instantaneous') return { kind: 'instant' };
  if (lower === 'special') return { kind: 'special' };
  if (lower === 'until dispelled') return { kind: 'untilDispelled' };
  if (lower === 'until dispelled or triggered') return { kind: 'untilDispelledOrTriggered' };
  const match = /(\d+)\s+(round|minute|hour|day)s?\b/i.exec(raw);
  if (match === null) throw new Error(`The duration "${raw}" of "${entry.index}" is not read.`);
  return {
    kind: 'timed',
    value: Number(match[1]),
    unit: DURATION_UNITS[(match[2] ?? '').toLowerCase()],
  };
}

// --- Components

/** The coins of a price: "25gp", "1,000+ GP" (SRD 5.2.1's "at least"), "2 Copper Pieces". */
const COINS_OF_WORDS: Readonly<Record<string, string>> = {
  cp: 'cp',
  sp: 'sp',
  ep: 'ep',
  gp: 'gp',
  pp: 'pp',
  copper: 'cp',
  silver: 'sp',
  electrum: 'ep',
  gold: 'gp',
  platinum: 'pp',
};
const PRICE = /(\d[\d,]*)\+?,?\s*(cp|sp|ep|gp|pp|copper|silver|electrum|gold|platinum)\b/gi;

/**
 * The price of a material component: the one amount of coins its words name. Words that name two
 * different amounts (a gem and strips, "250 gp" and "50 gp each") price the spell no one way, and
 * give none.
 */
function priceOf(material: string): { amount: number; unit: string } | undefined {
  const prices = new Set(
    [...material.matchAll(PRICE)].map(
      (m) => `${(m[1] ?? '').replace(/,/g, '')} ${COINS_OF_WORDS[(m[2] ?? '').toLowerCase()]}`,
    ),
  );
  if (prices.size !== 1) return undefined;
  const [amount, unit] = [...prices][0]?.split(' ') ?? [];
  return { amount: Number(amount), unit: unit as string };
}

/**
 * V, S and M. SRD 5.2.1 puts the components of 9 spells in the range's tail ("Touch Component: V,
 * S") and leaves its own list empty (CONT-07 §8); the tail is then the list.
 */
function componentsOf(entry: SourceEntry) {
  const listed = (entry.components as string[] | undefined) ?? [];
  const tail = /Component:\s*([VSM,\s]+)$/i.exec(String(entry.range));
  const letters = listed.length > 0 ? listed : (tail?.[1] ?? '').split(/[,\s]+/).filter(Boolean);
  if (letters.length === 0) throw new Error(`"${entry.index}" has no components.`);
  const material = typeof entry.material === 'string' ? entry.material : undefined;
  if (letters.includes('M') !== (material !== undefined)) {
    throw new Error(`"${entry.index}" has a material component that does not match its list.`);
  }
  const cost = material === undefined ? undefined : priceOf(material);
  return {
    v: letters.includes('V'),
    s: letters.includes('S'),
    ...(material !== undefined && { m: { en: material } }),
    ...(cost !== undefined && { mCost: cost }),
    ...(material !== undefined && /\bconsum/i.test(material) && { mConsumed: true }),
  };
}

// --- Damage and its growth

/** The damages of a spell: each one's roll at the spell's own level and its type's key. */
function damagesOf(entry: SourceEntry) {
  const raw = entry.damage as SourceDamage | SourceDamage[] | undefined;
  const list = raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
  return list.flatMap((damage) => {
    const table = damage.damage_at_slot_level ?? damage.damage_at_character_level;
    if (damage.damage_type === undefined || table === undefined) return [];
    return [{ formula: firstOf(table), type: keyOf(damage.damage_type.index) }];
  });
}

// --- Damages the source lists no field for (CONT-72)

type Damage = { formula: string; type: string };
const hit = (formula: string, ...types: string[]): Damage[] =>
  types.map((type) => ({ formula, type }));

/**
 * Damages the spell's own words give at its own level and no `damage` field lists, by ruleset and
 * spell index (SRD 5.1's Glyph of Warding lists none; SRD 5.2.1's Flame Strike lists fire alone).
 * `add` follows the damages the source lists. `choice` says the damages are alternatives and the
 * caster picks one ("5d8 acid, cold, fire, lightning, or thunder damage (your choice)"), so the
 * growth is `pickOne` over all of them. Only the damage the spell does when it takes effect is
 * here. Left out, as the words give them: a damage of one option of a list (Arcane Hand, Fire
 * Shield, Bestow Curse), a second turn's repeat (Acid Arrow's 2d4, Conjure Elemental's 4d8), a
 * damage of a side effect (Earthquake, Meld into Stone), a random color's damage (Prismatic Spray),
 * a weapon hit's extra damage (Hunter's Mark, Enlarge/Reduce), a monster's attack (Summon Dragon),
 * and a roll of hit points that is no damage (Sleep, Color Spray). CONT-78: the first four of those
 * kinds are in `SHAPES`, below, as the spell's `damageOptions` and `laterDamage`.
 */
const DAMAGES: Readonly<
  Record<Ruleset, Readonly<Record<string, { add: Damage[]; choice?: true }>>>
> = {
  '2014': {
    'contact-other-plane': { add: hit('6d6', 'psychic') },
    geas: { add: hit('5d10', 'psychic') },
    'glyph-of-warding': {
      add: hit('5d8', 'acid', 'cold', 'fire', 'lightning', 'thunder'),
      choice: true,
    },
    'spirit-guardians': {
      add: hit('3d8', 'radiant', 'necrotic'),
      choice: true,
    },
    'wall-of-thorns': { add: hit('7d8', 'slashing') },
  },
  '2024': {
    'chromatic-orb': {
      add: hit('3d8', 'acid', 'cold', 'fire', 'lightning', 'poison', 'thunder'),
      choice: true,
    },
    'conjure-elemental': {
      add: hit('8d8', 'lightning', 'thunder', 'fire', 'cold'),
      choice: true,
    },
    'conjure-minor-elementals': {
      add: hit('2d8', 'acid', 'cold', 'fire', 'lightning'),
      choice: true,
    },
    'dragons-breath': {
      add: hit('3d6', 'acid', 'cold', 'fire', 'lightning', 'poison'),
      choice: true,
    },
    'sorcerous-burst': {
      add: hit('1d8', 'acid', 'cold', 'fire', 'lightning', 'poison', 'psychic', 'thunder'),
      choice: true,
    },
    disintegrate: { add: hit('10d6 + 40', 'force') },
    'finger-of-death': { add: hit('7d8 + 30', 'necrotic') },
    'flame-strike': { add: hit('5d6', 'radiant') },
    'glyph-of-warding': {
      add: hit('5d8', 'acid', 'cold', 'fire', 'lightning', 'thunder'),
      choice: true,
    },
    'ice-knife': { add: hit('2d6', 'cold') },
    'ice-storm': { add: hit('4d6', 'cold') },
    'magic-missile': { add: hit('3d4 + 3', 'force') },
    'meteor-swarm': { add: hit('20d6', 'bludgeoning') },
    'spirit-guardians': { add: hit('3d8', 'necrotic'), choice: true },
    'wall-of-thorns': { add: hit('7d8', 'slashing') },
  },
};

/**
 * Growths the words say in two dice, where the first is the damage the field lists: Wall of Ice
 * "increases by 2d6, and the damage from passing through the sheet of frigid air increases by
 * 1d6". One formula holds the first; the sheet's 5d6 is not a listed damage (SRD 5.1's own table
 * for the listed 10d6 steps 10, 12, 14, 16: 2d6).
 */
const GROWTHS: Readonly<Record<Ruleset, Readonly<Record<string, Growth>>>> = {
  '2014': { 'wall-of-ice': { formula: '2d6', clause: '' } },
  '2024': { 'wall-of-ice': { formula: '2d6', clause: '' } },
};

// --- Damage of several shapes (CONT-78)

type Later = {
  formula: string;
  type: string;
  when: 'nextTurn' | 'eachTurn' | 'round' | 'event';
  rounds?: { from: number; to?: number };
  growth?: string;
  reducedBy?: string;
};
type Option = {
  key: string;
  damage?: Damage[];
  growth?: string;
  laterDamage?: Later[];
};
type Shape = {
  options?: { pick: 'caster' | 'random' | 'each'; options: Option[] };
  later?: Later[];
};

/** The five colors of Prismatic Spray and Prismatic Wall that deal damage, at one roll. */
const colors = (formula: string): Option[] =>
  (
    [
      ['red', 'fire'],
      ['orange', 'acid'],
      ['yellow', 'lightning'],
      ['green', 'poison'],
      ['blue', 'cold'],
    ] as const
  ).map(([key, type]) => ({ key, damage: hit(formula, type) }));

/** Fire Shield's two shields: the attacker takes the damage of the shield the caster chose. */
const shields: Shape = {
  options: {
    pick: 'caster',
    options: [
      { key: 'warmShield', damage: hit('2d8', 'fire') },
      { key: 'chillShield', damage: hit('2d8', 'cold') },
    ],
  },
};

const acidArrow: Shape = {
  later: [{ formula: '2d4', type: 'acid', when: 'nextTurn', growth: '1d4' }],
};
const wallOfIce: Shape = {
  later: [{ formula: '5d6', type: 'cold', when: 'event', growth: '1d6' }],
};
const hand = (fist: string): Shape['options'] => ({
  pick: 'caster',
  options: [
    { key: 'clenchedFist', damage: hit(fist, 'force'), growth: '2d8' },
    {
      key: 'graspingHand',
      damage: hit('@mod + 4d6', 'bludgeoning'),
      growth: '2d6',
    },
  ],
});
const storm = (acid: string): Later[] => [
  { formula: acid, type: 'acid', when: 'round', rounds: { from: 2, to: 2 } },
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
  { formula: '1d6', type: 'cold', when: 'round', rounds: { from: 5, to: 10 } },
];
const element = (key: string, type: string): Option => ({
  key,
  damage: hit('8d8', type),
  growth: '1d8',
  laterDamage: [{ formula: '4d8', type, when: 'eachTurn', growth: '1d8' }],
});

/**
 * The damage the words give in a shape `damage` cannot hold, by ruleset and spell index: one of
 * several options, and a damage of a later turn or round. Each roll and type is in the spell's
 * words, and a test looks each one up. A spell that has `options` where the caster does not pick
 * (a random color, each layer) lists no `damage`: the source's one entry was only the first color.
 * Arcane Hand's grasping hand adds the casting stat's modifier (`@mod`).
 */
const SHAPES: Readonly<Record<Ruleset, Readonly<Record<string, Shape>>>> = {
  '2014': {
    'prismatic-spray': { options: { pick: 'random', options: colors('10d6') } },
    'prismatic-wall': { options: { pick: 'each', options: colors('10d6') } },
    'arcane-hand': {
      options: {
        pick: 'caster',
        options: [
          { key: 'clenchedFist', damage: hit('4d8', 'force'), growth: '2d8' },
          {
            key: 'graspingHand',
            damage: hit('@mod + 2d6', 'bludgeoning'),
            growth: '2d6',
          },
        ],
      },
    },
    'fire-shield': shields,
    'bestow-curse': {
      options: {
        pick: 'caster',
        options: [{ key: 'necroticCurse', damage: hit('1d8', 'necrotic') }],
      },
    },
    'acid-arrow': acidArrow,
    weird: { later: [{ formula: '4d10', type: 'psychic', when: 'eachTurn' }] },
    'wall-of-ice': wallOfIce,
    'storm-of-vengeance': { later: storm('1d6') },
  },
  '2024': {
    'prismatic-spray': { options: { pick: 'random', options: colors('12d6') } },
    'prismatic-wall': { options: { pick: 'each', options: colors('12d6') } },
    'arcane-hand': { options: hand('5d8') },
    'fire-shield': shields,
    'bestow-curse': {
      options: {
        pick: 'caster',
        options: [{ key: 'necroticCurse', damage: hit('1d8', 'necrotic') }],
      },
    },
    'acid-arrow': acidArrow,
    'conjure-elemental': {
      options: {
        pick: 'caster',
        options: [
          element('air', 'lightning'),
          element('earth', 'thunder'),
          element('fire', 'fire'),
          element('water', 'cold'),
        ],
      },
    },
    'vitriolic-sphere': {
      later: [{ formula: '5d4', type: 'acid', when: 'nextTurn' }],
    },
    weird: { later: [{ formula: '5d10', type: 'psychic', when: 'eachTurn' }] },
    tsunami: {
      later: [
        {
          formula: '5d10',
          type: 'bludgeoning',
          when: 'round',
          rounds: { from: 2 },
          reducedBy: '1d10',
        },
      ],
    },
    'wall-of-ice': wallOfIce,
    'storm-of-vengeance': { later: storm('4d6') },
  },
};

/** A typo of the source: "1dl0" for "1d10" (SRD 5.1's Moonbeam, CONT-07 §8). */
const fixDie = (token: string): string => token.replace(/d[lI](\d)/, 'd1$1');

/** The one growth by slot level a "higher level" text names: the die or number and the step. */
const GROWTH =
  /(\d+d[\dlI]+|\d+)\s+(?:additional\s+temporary\s+hit\s+points\s+)?for\s+(?:each|every)\s+(?:(two|three)\s+)?(?:spell\s+)?(?:slot\s+)?level/gi;

/** SRD 5.2.1 puts a few spells' growth in the entry's words, after this label, not in a field. */
const HIGHER_LABEL = /Using a Higher-Level Spell Slot\.\s*/;

interface Growth {
  formula: string;
  every?: number;
  /** The words of the sentence before the die, where the damage it grows is named. */
  clause: string;
}

/** The words that say how a spell grows with a higher slot: the field, else the labelled tail. */
function higherWords(entry: SourceEntry): string {
  const higher = entry.higher_level;
  if (Array.isArray(higher)) return higher.join(' ');
  if (typeof higher === 'string') return higher;
  return (textOf(entry) ?? '').split(HIGHER_LABEL)[1] ?? '';
}

/**
 * The growth the words name, when they name exactly one die or number for each slot level and no
 * other die: "Clenched Fist 2d8 and Grasping Hand 2d6" is two growths, which one formula cannot
 * hold, so it is none.
 */
function growthOf(entry: SourceEntry): Growth | undefined {
  const text = higherWords(entry);
  const found = [...text.matchAll(GROWTH)];
  if (found.length !== 1) return undefined;
  const dice = new Set((text.match(/\d+d[\dlI]+/g) ?? []).map(fixDie));
  const [match] = found;
  const formula = fixDie(match?.[1] ?? '');
  if (dice.size > 1 || (dice.size === 1 && !dice.has(formula))) return undefined;
  const before = text.slice(0, match?.index ?? 0);
  const step = { two: 2, three: 3 }[(match?.[2] ?? '').toLowerCase() as 'two'];
  return {
    formula,
    ...(step !== undefined && { every: step }),
    clause: before.slice(before.lastIndexOf('. ') + 1),
  };
}

/** What the damage type names of a text are: key by lowercase name, read from `Damage-Types`. */
function damageTypeNames(input: ImportInput): Map<string, string> {
  return new Map(
    (input.files['Damage-Types'] ?? []).map((type) => [
      String(type.name).toLowerCase(),
      keyOf(type.index),
    ]),
  );
}

/**
 * The slot scaling of a spell that has damage or healing to grow. The damage types the sentence
 * names are the ones that grow: when none of them is a damage of the spell the growth is another
 * damage's and the spell has none (SRD 5.2.1's Ice Knife grows its cold damage, which the source
 * does not list). With two or more types in the spell and some named, those are `damageTypes`,
 * and `pickOne` is on where the text says "your choice" (SRD 5.1's Flame Strike).
 */
function slotScaling(
  growth: Growth,
  damages: readonly { type: string }[],
  names: Map<string, string>,
) {
  const types = [...new Set(damages.map((damage) => damage.type))];
  const mentioned = [...names]
    .filter(([name]) => new RegExp(`\\b${name}\\b`, 'i').test(growth.clause))
    .map(([, key]) => key);
  if (types.length > 0 && mentioned.length > 0 && !mentioned.some((key) => types.includes(key))) {
    return undefined;
  }
  const named = types.filter((type) => mentioned.includes(type));
  const choice = named.length > 1 && /your choice/i.test(growth.clause);
  const some = types.length > 1 && named.length > 0 && (named.length < types.length || choice);
  return {
    kind: 'slot',
    formula: growth.formula,
    ...(growth.every !== undefined && { every: growth.every }),
    ...(some && { damageTypes: named }),
    ...(some && choice && { pickOne: true }),
  };
}

/**
 * A cantrip's growth by character level: SRD 5.1 gives the damage at levels 1, 5, 11 and 17; SRD
 * 5.2.1 says "The damage increases by 1d8 when you reach levels 5 (2d8), 11 (3d8), and 17 (4d8)".
 * Both are the die that joins the damage at each step; none when the damage does not grow so.
 */
function cantripScaling(entry: SourceEntry) {
  const raw = entry.damage as SourceDamage | SourceDamage[] | undefined;
  const first = Array.isArray(raw) ? raw[0] : raw;
  const table = first?.damage_at_character_level;
  if (table !== undefined) {
    const steps = ['1', '5', '11', '17'].map((level) => diceOf(table[level] ?? ''));
    const [base, ...rest] = steps;
    if (base === undefined || rest.some((step) => step === undefined)) return undefined;
    const each = (rest[0]?.count ?? 0) - base.count;
    const even = steps.every(
      (step, i) => step?.sides === base.sides && step.count === base.count + each * i,
    );
    return even && each > 0 ? { kind: 'cantrip', formula: `${each}d${base.sides}` } : undefined;
  }
  const match = /damage increases by (\d+d\d+) when you reach levels? 5\b/i.exec(
    textOf(entry) ?? '',
  );
  return match === null ? undefined : { kind: 'cantrip', formula: match[1] };
}

// --- Cantrip upgrades that scaling cannot hold (CONT-05 §3 item 5, §8)

interface Upgrade {
  atLevel: number;
  beams?: number;
  die?: string;
  range?: number;
  extraDamage?: { formula: string; type: string };
}

const steps = (levels: readonly number[], make: (i: number) => Omit<Upgrade, 'atLevel'>) =>
  levels.map((atLevel, i) => ({ atLevel, ...make(i) }));
const AT = [5, 11, 17] as const;
const BEAMS: Upgrade[] = steps(AT, (i) => ({ beams: i + 2 }));

/** By ruleset and the spell's index; each is checked against the spell's words by a test. */
const UPGRADES: Readonly<Record<Ruleset, Readonly<Record<string, readonly Upgrade[]>>>> = {
  '2014': { 'eldritch-blast': BEAMS },
  '2024': {
    'eldritch-blast': BEAMS,
    shillelagh: steps(AT, (i) => ({
      die: ['1d10', '1d12', '2d6'][i] as string,
    })),
    'spare-the-dying': steps(AT, (i) => ({
      range: [30, 60, 120][i] as number,
    })),
    'true-strike': steps(AT, (i) => ({
      extraDamage: { formula: `${i + 1}d6`, type: 'radiant' },
    })),
  },
};

// --- Healing

/** SRD 5.1's `heal_at_slot_level`: the healing at the spell's own level, and what it gives. */
function healingTable(entry: SourceEntry): Roll | undefined {
  const table = entry.heal_at_slot_level as Record<string, string> | undefined;
  if (table === undefined) return undefined;
  const words = textOf(entry) ?? '';
  const kind = /hit point maximum[^.]*increase/i.test(words)
    ? 'maxHp'
    : /temporary hit points/i.test(words)
      ? 'tempHp'
      : 'hp';
  return { formula: firstOf(table), kind };
}

/**
 * Healing read from a spell's words, in the shapes the SRDs use (CONT-07 §8): "regains Hit Points
 * equal to 2d8 plus your spellcasting ability modifier", "regains 4d8 + 15 Hit Points", "restoring
 * 70 Hit Points", "gain 2d4 + 4 Temporary Hit Points", "Hit Point maximum … increase by 5".
 */
const HEALING_WORDS: readonly {
  pattern: RegExp;
  read: (m: RegExpExecArray) => Roll;
}[] = [
  {
    pattern:
      /regains? (?:a number of )?Hit Points equal to (\d+d\d+) plus your spellcasting ability modifier/i,
    read: (m) => ({ formula: `${m[1]} + @mod`, kind: 'hp' }),
  },
  {
    pattern: /regains? (\d+d\d+(?: \+ \d+)?) Hit Points/i,
    read: (m) => ({ formula: m[1] as string, kind: 'hp' }),
  },
  {
    pattern: /(?:restoring|restore up to) (\d+) Hit Points/i,
    read: (m) => ({ formula: m[1] as string, kind: 'hp' }),
  },
  {
    pattern: /gains? (\d+d\d+(?: \+ \d+)?) Temporary Hit Points/i,
    read: (m) => ({ formula: m[1] as string, kind: 'tempHp' }),
  },
  {
    pattern: /Hit Point maximum and current Hit Points increase by (\d+)/i,
    read: (m) => ({ formula: m[1] as string, kind: 'maxHp' }),
  },
];

/** What heals at the start of each of the target's turns (Heroism, Regenerate; CONT-05 §3 item 6). */
const EACH_TURN: readonly {
  pattern: RegExp;
  read: (m: RegExpExecArray) => Roll;
}[] = [
  {
    pattern:
      /gains? Temporary Hit Points equal to your spellcasting ability modifier at the start of each of its turns/i,
    read: () => ({ formula: '@mod', kind: 'tempHp' }),
  },
  {
    pattern: /regains? (\d+) Hit Points? at the start of each of its turns/i,
    read: (m) => ({ formula: m[1] as string, kind: 'hp' }),
  },
];

/** A maximum raised by a roll: Heroes' Feast's "Hit Point maximum also increases by 2d10". */
const MAXIMUM_WORDS = /Hit Point maximum also increases by (\d+d\d+)/i;

/**
 * The spells whose words are read for healing: SRD 5.1's eleven with a healing roll (its
 * `heal_at_slot_level`, ten, and Heroes' Feast), by index. Another spell's healing is one option
 * of a list (Conjure Celestial's Healing Light, Enhance Ability's Bear's Endurance) or a side
 * effect, and is not the spell's healing (CONT-07 §8).
 */
const HEALING_SPELLS: ReadonlySet<string> = new Set([
  'aid',
  'cure-wounds',
  'false-life',
  'heal',
  'healing-word',
  'heroes-feast',
  'mass-cure-wounds',
  'mass-heal',
  'mass-healing-word',
  'prayer-of-healing',
  'regenerate',
]);

function healingOf(entry: SourceEntry): Roll | undefined {
  const table = healingTable(entry);
  if (table !== undefined) return table;
  if (!HEALING_SPELLS.has(entry.index)) return undefined;
  const words = textOf(entry) ?? '';
  const maximum = MAXIMUM_WORDS.exec(words);
  if (maximum !== null) return { formula: maximum[1] as string, kind: 'maxHp' };
  for (const { pattern, read } of HEALING_WORDS) {
    const match = pattern.exec(words);
    if (match !== null) return read(match);
  }
  return undefined;
}

function healingEachTurnOf(entry: SourceEntry): Roll | undefined {
  const words = textOf(entry) ?? '';
  for (const { pattern, read } of EACH_TURN) {
    const match = pattern.exec(words);
    if (match !== null) return read(match);
  }
  return undefined;
}

// --- The save

/** The stat a spell's save is of: SRD 5.1's `dc`, else the first "<Stat> saving throw" of its words. */
function saveOf(entry: SourceEntry, stats: Map<string, string>): string | undefined {
  const dc = entry.dc as { dc_type: Ref } | undefined;
  if (dc !== undefined) return keyOf(dc.dc_type.index);
  const names = [...stats.keys()].join('|');
  const match = new RegExp(`\\b(${names})\\s+saving\\s+throw`, 'i').exec(textOf(entry) ?? '');
  const stat = stats.get((match?.[1] ?? '').toLowerCase());
  return stat === undefined ? undefined : keyOf(stat);
}

// --- The spell

/** The words of a spell: its text, then the growth the source keeps in a field of its own. */
function wordsOf(entry: SourceEntry, ruleset: Ruleset) {
  const text = textOf(entry);
  const higher = entry.higher_level;
  const extra = Array.isArray(higher)
    ? higher.join('\n\n')
    : typeof higher === 'string'
      ? higher
      : '';
  if (text === undefined) throw new Error(`"${entry.index}" has no words.`);
  if (extra === '' || text.includes(extra)) return { text: { en: text } };
  const label = ruleset === '2014' ? 'At Higher Levels.' : 'Using a Higher-Level Spell Slot.';
  return { text: { en: `${text}\n\n**${label}** ${extra}` } };
}

function spellOf(
  input: ImportInput,
  entry: SourceEntry,
  names: Map<string, string>,
  stats: Map<string, string>,
) {
  const level = Number(entry.level);
  const extra = DAMAGES[input.ruleset][entry.index];
  const damages = [...damagesOf(entry), ...(extra?.add ?? [])];
  const healing = healingOf(entry);
  const eachTurn = healingEachTurnOf(entry);
  const growth = level > 0 ? (GROWTHS[input.ruleset][entry.index] ?? growthOf(entry)) : undefined;
  const grown =
    level === 0
      ? cantripScaling(entry)
      : growth !== undefined && (damages.length > 0 || healing !== undefined)
        ? slotScaling(growth, damages, names)
        : undefined;
  // CONT-72: where the caster picks the damage's type, the growth is of the one picked.
  const scaling =
    grown !== undefined && extra?.choice === true && damages.length > 1
      ? {
          ...grown,
          damageTypes: damages.map((damage) => damage.type),
          pickOne: true,
        }
      : grown;
  const save = saveOf(entry, stats);
  const attack = entry.attack_type;
  const subclasses = ((entry.subclasses as Ref[] | undefined) ?? []).map((ref) => keyOf(ref.index));
  const upgrades = UPGRADES[input.ruleset][entry.index];
  const shape = SHAPES[input.ruleset][entry.index];
  // CONT-78: the source's one damage of a spell with a random or each-in-turn pick is its first color.
  const listed =
    shape?.options?.pick === 'random' || shape?.options?.pick === 'each' ? [] : damages;
  return {
    ...baseOf(input, 'spell', entry),
    ...wordsOf(entry, input.ruleset),
    level,
    school: keyOf((entry.school as Ref).index),
    castingTime: castingTimeOf(entry),
    range: rangeOf(input, entry),
    components: componentsOf(entry),
    duration: durationOf(entry),
    concentration: entry.concentration === true,
    ritual: entry.ritual === true,
    classes: ((entry.classes as Ref[]) ?? []).map((ref) => keyOf(ref.index)),
    // CONT-125: SRD 5.1 lists the subclasses of 185 spells; SRD 5.2.1's entries have none.
    ...(subclasses.length > 0 && { subclasses }),
    ...(typeof attack === 'string' && { attack }),
    ...(save !== undefined && { save }),
    ...(listed.length > 0 && { damage: listed }),
    ...(healing !== undefined && { healing }),
    ...(eachTurn !== undefined && { healingEachTurn: eachTurn }),
    ...(shape?.later !== undefined && { laterDamage: shape.later }),
    ...(shape?.options !== undefined && { damageOptions: shape.options }),
    ...(scaling !== undefined && { scaling }),
    ...(upgrades !== undefined && { upgrades }),
  };
}

export const spells: Importer = {
  types: ['spell'],
  files: {
    '2014': ['Spells', 'Ability-Scores', 'Damage-Types'],
    '2024': ['Spells', 'Ability-Scores', 'Damage-Types'],
  },
  run: (input) => {
    const names = damageTypeNames(input);
    const stats = new Map(
      (input.files['Ability-Scores'] ?? []).map((stat) => [
        String(stat.full_name).toLowerCase(),
        stat.index,
      ]),
    );
    return (input.files.Spells ?? []).map((entry) => spellOf(input, entry, names, stats));
  },
};
