import { compute } from '@grimoire/engine';
import { fifthEditionCharacterSchema } from '@grimoire/system-5e';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { goldenA, goldenC2014 } from '../../../packages/system-5e/test/golden/characters-2014.ts';
import { contentOf, installBuiltInPacks } from '../src/content/packs';
import i18n from '../src/i18n';
import { CastPanel } from '../src/sheet/panels/CastPanel';
import { SheetContext, type SheetValue } from '../src/sheet/SheetContext';
import { type AppCharacter, sheetSystemOf } from '../src/systems';

// SHEET-47: the cast panel, drawn before any tap. Golden C (2014: wizard 3 and paladin 3, caster
// level 4, slots 4 and 3, Charisma 14 and Intelligence 15, SPEC §6.7) with Cure Wounds prepared by
// its paladin: 1d8 + the Charisma modifier +2 at a level 1 slot (SRD 5.1: "1d8 + your spellcasting
// ability modifier"). Golden A (2014: cleric 1, Wisdom) has Bless always prepared. The cantrip, the
// conditions and the rule are made up. The taps and the casts are the e2e test's.

// The page's choices need a `document`, which a static render has none of: `rollMyself` is held here.
const settings = vi.hoisted(() => ({ rollMyself: false }));
vi.mock('../src/settings/useSettings', () => ({ useSettings: () => settings }));

void i18n;
const packs = installBuiltInPacks().packs;

const source = { pack: 'character' };
const flicker = {
  id: 'character:spell/flicker',
  type: 'spell',
  ruleset: 'any',
  name: { en: 'Flicker' },
  source,
  level: 0,
  school: 'evocation',
  castingTime: { value: 1, unit: 'action' },
  range: { kind: 'self' },
  components: { v: true, s: true },
  duration: { kind: 'instant' },
  concentration: false,
  ritual: false,
  classes: ['wizard'],
} as const;
const incapacitated = {
  id: 'character:condition/incapacitated',
  type: 'condition',
  key: 'incapacitated',
  ruleset: 'any',
  name: { en: 'Incapacitated' },
  source,
} as const;

function drawn(
  spell: string,
  extra: Record<string, unknown> = {},
  golden: typeof goldenC2014 | typeof goldenA = goldenC2014,
  grant?: string,
): string {
  const character: AppCharacter = fifthEditionCharacterSchema.parse({
    ...golden,
    localEntities: [flicker, incapacitated],
    systemData: {
      ...golden.systemData,
      spells: {
        'srd-2014:class/paladin': { prepared: ['srd-2014:spell/cure-wounds'] },
        'srd-2014:class/wizard': { prepared: [flicker.id] },
      },
    },
    ...extra,
  });
  const system = sheetSystemOf(character);
  if (system === undefined) throw new Error('no sheet');
  const content = contentOf(character, packs);
  const sheet: SheetValue = {
    character,
    content,
    computed: compute(character, content.index, system.module),
    system,
    editing: false,
    roll: () => {},
    breakdown: () => {},
    cast: () => {},
  };
  const part =
    grant === undefined
      ? undefined
      : sheet.computed.grants.find((each) => each.grant.id === grant)?.part;
  return renderToStaticMarkup(
    <MemoryRouter>
      <SheetContext value={sheet}>
        <CastPanel spell={spell} part={part} onClose={() => {}} />
      </SheetContext>
    </MemoryRouter>,
  );
}

const text = (html: string) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const CURE = 'srd-2014:spell/cure-wounds';

describe('SHEET-47 the cast panel', () => {
  it('names the spell, its level and school, and the slots left of the levels that can hold it', () => {
    const html = text(drawn(CURE));
    expect(html).toContain('|Cure Wounds|');
    expect(html).toContain('Level 1 · Evocation · Slots left: Level 1 4 of 4 · Level 2 3 of 3');
  });

  it('shows the dice at the lowest slot: 1d8 + 2, and the slots as chips with the first pressed', () => {
    const html = drawn(CURE);
    expect(text(html)).toContain('Healing: 1d8 + 2');
    expect(html).toMatch(/aria-pressed="true"[^>]*>Level 1</);
    expect(html).toMatch(/aria-pressed="false"[^>]*>Level 2</);
    expect(text(html)).toContain('|Slot level|');
  });

  it('has "See full description", "Don’t use a spell slot", Cast and the healing roll', () => {
    const html = text(drawn(CURE));
    expect(html).toContain('|See full description|');
    expect(html).toContain('|Don&#x27;t use a spell slot|');
    expect(html).toContain('|Cast|');
    expect(html).toContain('|Healing|');
    expect(html).not.toContain('|Damage|');
  });

  it('draws a spell with no dice with no dice section', () => {
    const html = text(drawn('srd-2014:spell/bless', {}, goldenA));
    expect(html).toContain('|Bless|');
    expect(html).not.toContain('At this level');
    expect(html).not.toContain('|Healing|');
  });

  it('draws a cantrip with no slot to pick and no switch', () => {
    const html = text(drawn(flicker.id));
    expect(html).toContain('Cantrip · Evocation');
    expect(html).not.toContain('|Slot level|');
    expect(html).not.toContain('spell slot|');
  });

  it('warns before Cast of a condition that takes the action away, and says the cast still works', () => {
    const html = text(
      drawn(CURE, {
        state: { ...goldenC2014.state, conditions: [{ id: incapacitated.id }] },
      }),
    );
    expect(html).toContain(
      'Incapacitated: the character can take no action to cast. The cast still works.',
    );
  });

  it('warns of a rule that stops casting, with the steps of its number', () => {
    const html = text(drawn(CURE, { overrides: [{ path: 'spell.cannotCast', value: 1 }] }));
    expect(html).toContain('A rule stops this character casting spells. The cast still works.');
    expect(html).toContain('Manual edit');
  });

  it('says Missing for a spell no pack holds', () => {
    expect(text(drawn('srd-2014:spell/nothing'))).toContain('Missing: srd-2014:spell/nothing');
  });
});

// CONT-65: made-up spells in the character's own entities, golden C at level 6 (upgrades at 5).
const growing = {
  ...flicker,
  id: 'character:spell/split-flame',
  level: 1,
  damage: [
    { formula: '2d6', type: 'fire' },
    { formula: '2d6', type: 'cold' },
  ],
  scaling: { kind: 'slot', formula: '1d6', damageTypes: ['fire', 'cold'], pickOne: true },
} as const;
const upgraded = {
  ...flicker,
  id: 'character:spell/split-beam',
  damage: [{ formula: '1d10', type: 'force' }],
  upgrades: [
    { atLevel: 5, beams: 2, range: 30 },
    { atLevel: 11, beams: 3 },
  ],
  healingEachTurn: { formula: '@mod', kind: 'tempHp' },
} as const;

describe('CONT-65 the cast panel reads growth and healing fields', () => {
  it('draws a chip for each damage type the caster picks from, the first pressed', () => {
    const html = drawn(growing.id, { localEntities: [growing] });
    expect(html).toContain('aria-label="Damage that grows"');
    expect(html).toMatch(/aria-pressed="true"[^>]*>Fire</);
    expect(html).toMatch(/aria-pressed="false"[^>]*>Cold</);
  });

  it("draws a cantrip's beams and range at level 6, and a healing each turn", () => {
    const html = text(drawn(upgraded.id, { localEntities: [upgraded] }));
    expect(html).toContain('|Beams: 2|');
    expect(html).toContain('|Range: 30 feet|');
    expect(html).toContain('Each turn, temporary hit points:');
  });
});

// CONT-158: made-up spells in the character's own entities, after SRD 5.1's Prismatic Spray (10d6
// for each of five colors, one at random), Arcane Hand and Acid Arrow. Golden C is level 6.
const colors = {
  ...flicker,
  id: 'character:spell/colors',
  level: 7,
  damageOptions: {
    pick: 'random',
    options: [
      { key: 'red', damage: [{ formula: '10d6', type: 'fire' }] },
      { key: 'blue', damage: [{ formula: '10d6', type: 'cold' }] },
    ],
  },
} as const;
const fist = {
  ...flicker,
  id: 'character:spell/fist',
  level: 5,
  damageOptions: {
    pick: 'caster',
    options: [{ key: 'clenchedFist', damage: [{ formula: '4d8', type: 'force' }], growth: '2d8' }],
  },
} as const;
const arrow = {
  ...flicker,
  id: 'character:spell/arrow',
  level: 2,
  damage: [{ formula: '4d4', type: 'acid' }],
  laterDamage: [{ formula: '2d4', type: 'acid', when: 'nextTurn', growth: '1d4' }],
} as const;

describe('CONT-158 the cast panel reads damage options and later damage', () => {
  it('draws a chip for each option of a random pick, the first pressed, and its damage', () => {
    const html = drawn(colors.id, { localEntities: [colors] });
    expect(html).toContain('aria-label="Which one"');
    expect(html).toMatch(/aria-pressed="true"[^>]*>Red</);
    expect(html).toMatch(/aria-pressed="false"[^>]*>Blue</);
    expect(text(html)).toContain('|Damage: 10d6 Fire|');
  });

  it("joins an option's growth for each slot level above the spell's own", () => {
    // Golden C's slot chips start at the lowest open slot: the 5th, so no growth yet.
    const html = text(drawn(fist.id, { localEntities: [fist] }));
    expect(html).toContain('|Damage: 4d8 Force|');
    expect(html).not.toContain('aria-label="Which one"');
  });

  it('lists the later damage with its roll and when, and a button to roll it', () => {
    const html = drawn(arrow.id, { localEntities: [arrow] });
    expect(text(html)).toContain('|Next turn: 2d4 Acid|');
    expect(html).toContain('data-testid="cast-roll-later"');
  });
});

// CONT-76: a made-up spell whose healing raises the maximum shows the button that stores it.
const lasting = {
  ...flicker,
  id: 'character:spell/lasting',
  level: 1,
  healing: { formula: '5', kind: 'maxHp' },
} as const;

describe('CONT-76 the cast panel raises the maximum', () => {
  it('draws "Raise maximum" for a spell whose healing is a maximum, and not for plain healing', () => {
    const html = drawn(lasting.id, { localEntities: [lasting] });
    expect(html).toContain('data-testid="cast-raise-max"');
    expect(text(html)).toContain('Raise maximum');
    expect(drawn(CURE)).not.toContain('cast-raise-max');
  });
});

describe('SHEET-74 the cast panel counts the faces a person types', () => {
  afterEach(() => {
    settings.rollMyself = false;
  });

  it('draws no field for the dice while "I roll myself" is off', () => {
    const html = drawn(CURE);
    expect(html).not.toContain('What your dice show');
    expect(html).not.toContain('type="number"');
  });

  it('draws one field for Cure Wounds’ 1d8 and keeps the healing roll off until it holds a face', () => {
    settings.rollMyself = true;
    const html = drawn(CURE);
    expect(html).toContain('What your dice show');
    expect(html.match(/aria-label="[^"]*, die \d"/g)).toEqual(['aria-label="1d8, die 1"']);
    expect(html).toMatch(/disabled=""[^>]*>Healing</);
    // Cast is not a roll: it stays on.
    expect(html).not.toMatch(/disabled=""[^>]*>Cast</);
  });

  it('draws no field and no disabled roll for a spell with no dice', () => {
    settings.rollMyself = true;
    const html = drawn('srd-2014:spell/bless', {}, goldenA);
    expect(html).not.toContain('What your dice show');
  });
});

describe('CONT-163 the hint of a spell a feature gives', () => {
  // The feat and its spells are made up; the built-in packs of the app carry no invocations yet.
  const level1 = (id: string) => ({ ...flicker, id: `character:spell/${id}`, level: 1 });
  const feat = {
    id: 'character:feat/gifted',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Gifted' },
    source,
    grants: [
      { id: 'flame', kind: 'spell', fixed: ['character:spell/flame'], cast: 'atWill' },
      {
        id: 'mote',
        kind: 'spell',
        fixed: ['character:spell/mote'],
        key: 'giftedMote',
        uses: { max: '1', recovery: [{ on: 'long', amount: 'all' }] },
        cast: 'pactSlot',
      },
      {
        id: 'spark',
        kind: 'spell',
        fixed: ['character:spell/spark'],
        key: 'giftedSpark',
        uses: { max: '1', recovery: [{ on: 'long', amount: 'all' }] },
      },
    ],
  };
  const extra = {
    localEntities: [level1('flame'), level1('mote'), level1('spark'), feat],
    systemData: { ...goldenA.systemData, feats: [{ id: feat.id }] },
  };
  const hint = (spell: string, grant: string) =>
    text(drawn(`character:spell/${spell}`, extra, goldenA, grant));

  it('says an at-will spell spends nothing', () => {
    expect(hint('flame', 'flame')).toContain(
      'this feature gives the spell at will: it spends nothing',
    );
  });

  it('says a Pact spell spends a use and a Pact slot', () => {
    expect(hint('mote', 'mote')).toContain(
      'to spend one use of the feature that gives this spell, and one Pact slot',
    );
  });

  it('says a spell with uses of its own spends one use', () => {
    const shown = hint('spark', 'spark');
    expect(shown).toContain('to spend one use of the feature that gives this spell');
    expect(shown).not.toContain('Pact slot');
  });
});

describe('CONT-202 the cast panel asks for the level of a staff cast and shows its cost', () => {
  // Made up: a staff whose spell costs 1 charge at level 1, one more for each level, up to 4.
  const level1 = (id: string) => ({ ...flicker, id: `character:spell/${id}`, level: 1 });
  const staff = {
    id: 'character:feat/staffy',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Staffy' },
    source,
    grants: [
      {
        id: 'heal',
        kind: 'spell',
        fixed: ['character:spell/heal'],
        key: 'staffyCharges',
        uses: { max: '10', recovery: [{ on: 'long', amount: 'all' }] },
        cost: 1,
        scaling: { max: 4 },
      },
      {
        id: 'bolt',
        kind: 'spell',
        fixed: ['character:spell/bolt'],
        key: 'staffyBolt',
        uses: { max: '10', recovery: [{ on: 'long', amount: 'all' }] },
        cost: 5,
        scaling: { from: 5, max: 7 },
      },
    ],
  };
  const extra = {
    localEntities: [level1('heal'), { ...level1('bolt'), level: 3 }, staff],
    systemData: { ...goldenA.systemData, feats: [{ id: staff.id }] },
  };
  const shown = (spell: string, grant: string) =>
    text(drawn(`character:spell/${spell}`, extra, goldenA, grant));

  it('lists the levels from the first to the last with the charges each costs', () => {
    const html = shown('heal', 'heal');
    for (const chip of [
      'Level 1 · 1 charge',
      'Level 2 · 2 charges',
      'Level 3 · 3 charges',
      'Level 4 · 4 charges',
    ]) {
      expect(html).toContain(chip);
    }
    expect(html).not.toContain('Level 5 · 5 charges');
    expect(html).toContain('This cast spends 1 charge.');
  });

  it("starts at the grant's own first level when it names one", () => {
    const html = shown('bolt', 'bolt');
    expect(html).toContain('Level 5 · 5 charges');
    expect(html).toContain('Level 7 · 7 charges');
    expect(html).toContain('This cast spends 5 charges.');
  });

  // CONT-214: the spell is 3rd level; the panel starts at level 5, two levels up: 1d8 + 2 * 1d8.
  it("shows the spell's dice at the level picked for the charges", () => {
    const healer = {
      ...level1('bolt'),
      level: 3,
      healing: { formula: '1d8', kind: 'hp' },
      scaling: { kind: 'slot', formula: '1d8' },
    };
    const own = { ...extra, localEntities: [level1('heal'), healer, staff] };
    expect(text(drawn('character:spell/bolt', own, goldenA, 'bolt'))).toContain('Healing: 3d8');
  });
});

describe('CONT-197 the cast panel offers a cast with no slot through a feature', () => {
  // The feat and its spells are made up; they stand for Natural Recovery and the circle spells.
  const level1 = (id: string) => ({ ...flicker, id: `character:spell/${id}`, level: 1 });
  const circle = {
    id: 'character:feat/circle',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Circle' },
    source,
    grants: [
      { id: 'spells', kind: 'spell', fixed: ['character:spell/ember'], alwaysPrepared: true },
    ],
  };
  const recovery = {
    id: 'character:feat/recovery',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Recovery' },
    source,
    grants: [
      {
        id: 'uses',
        kind: 'resource',
        key: 'recovered',
        label: { en: 'Recovered' },
        uses: { max: '1', recovery: [{ on: 'long', amount: 'all' }] },
      },
      { id: 'free', kind: 'freeCast', resource: 'recovered', from: [circle.id] },
    ],
  };
  const extra = (spent: number) => ({
    localEntities: [level1('ember'), level1('other'), circle, recovery],
    state: { ...goldenA.state, resources: { recovered: spent } },
    systemData: {
      ...goldenA.systemData,
      feats: [{ id: circle.id }, { id: recovery.id }],
    },
  });

  it('draws a switch for a spell the feature covers, with the uses left', () => {
    const shown = text(drawn('character:spell/ember', extra(0), goldenA));
    expect(shown).toContain('|Cast with no slot: Recovered|');
    expect(shown).toContain('spends one use; 1 of 1 uses left');
  });

  it('says no use is left once it is spent', () => {
    const shown = text(drawn('character:spell/ember', extra(1), goldenA));
    expect(shown).toContain('spends one use; 0 of 1 uses left');
  });

  it('draws no switch for a spell it does not cover', () => {
    const shown = text(drawn('character:spell/other', extra(0), goldenA));
    expect(shown).not.toContain('Cast with no slot');
  });
});
