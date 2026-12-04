import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenB } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-40: the conditions of both SRDs in the real built packs. Expected numbers are worked out by
// hand from the SRD text and SPEC §6.7: golden B (2024 fighter 1) has speed 30, hit points 12;
// golden A (2014 hill dwarf cleric 1) has speed 25, hit points 12, a warhammer.

const built = { '2014': buildEntities('2014'), '2024': buildEntities('2024') } as const;
const indexes = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => [
    ruleset,
    importedIndex(
      ruleset,
      Object.fromEntries(built[ruleset].entities.map((entity) => [entity.id, entity])),
    ).index,
  ]),
);

const DAMAGE = [
  'acid',
  'bludgeoning',
  'cold',
  'fire',
  'force',
  'lightning',
  'necrotic',
  'piercing',
  'poison',
  'psychic',
  'radiant',
  'slashing',
  'thunder',
];

/** Golden A (2014) or golden B (2024) with `condition` at `level`, computed. */
function having(
  ruleset: '2014' | '2024',
  condition: string,
  level?: number,
): Computed<FifthEditionEntity> {
  const golden = ruleset === '2014' ? goldenA : goldenB;
  const id = `srd-${ruleset}:condition/${condition}`;
  const opened = openFifthEditionCharacter({
    ...golden,
    state: { ...golden.state, conditions: [level === undefined ? { id } : { id, level }] },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, indexes[ruleset] as never, fifthEditionModule);
}

const plain = (ruleset: '2014' | '2024') => {
  const golden = ruleset === '2014' ? goldenA : goldenB;
  const opened = openFifthEditionCharacter(golden);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, indexes[ruleset] as never, fifthEditionModule);
};

const WEAPON = { '2014': 'warhammer', '2024': 'greatsword' } as const;
const attackMode = (c: Computed<FifthEditionEntity>, ruleset: '2014' | '2024') =>
  c.values[`attacks.${WEAPON[ruleset]}.mode`] ?? 0;

describe('CONT-40 the build', () => {
  it('has no problem, and mechanizes exactly the conditions with a path', () => {
    expect(built['2014'].problems).toEqual([]);
    expect(built['2024'].problems).toEqual([]);
    const conditions = (ruleset: '2014' | '2024') =>
      built[ruleset].mechanized.filter((id) => id.includes(':condition/')).sort();
    expect(conditions('2014')).toEqual(
      [
        'blinded',
        'deafened',
        'exhaustion',
        'frightened',
        'grappled',
        'invisible',
        'paralyzed',
        'petrified',
        'poisoned',
        'prone',
        'restrained',
        'stunned',
        'unconscious',
      ].map((slug) => `srd-2014:condition/${slug}`),
    );
    expect(conditions('2024')).toEqual(
      [
        'blinded',
        'deafened',
        'exhaustion',
        'frightened',
        'grappled',
        'incapacitated',
        'invisible',
        'paralyzed',
        'petrified',
        'poisoned',
        'prone',
        'restrained',
        'stunned',
        'unconscious',
      ].map((slug) => `srd-2024:condition/${slug}`),
    );
  });

  it('leaves Charmed (both) and Incapacitated of SRD 5.1 as text (Deafened has a path since CONT-112)', () => {
    const manual = (ruleset: '2014' | '2024') =>
      built[ruleset].entities
        .filter((entity) => entity.type === 'condition' && entity.meta?.manual === true)
        .map((entity) => entity.id)
        .sort();
    expect(manual('2014')).toEqual(
      ['charmed', 'incapacitated'].map((slug) => `srd-2014:condition/${slug}`),
    );
    expect(manual('2024')).toEqual(['charmed'].map((slug) => `srd-2024:condition/${slug}`));
  });
});

describe('CONT-40 exhaustion, SRD 5.2.1', () => {
  it("is golden D's numbers at level 2: speed 20, every d20 test −4", () => {
    const d = having('2024', 'exhaustion', 2);
    expect(d.values['speed.walk']).toBe(20);
    expect(d.values['d20.all.bonus']).toBe(-4);
    expect(having('2024', 'exhaustion', 6).values['speed.walk']).toBe(0);
  });

  it('has 6 levels, loses 1 on a long rest, and 1 on a revival', () => {
    const entity = built['2024'].entities.find((e) => e.id === 'srd-2024:condition/exhaustion');
    expect(entity).toMatchObject({
      maxLevel: 6,
      recovery: [
        { on: 'long', amount: '1' },
        { on: 'revive', amount: '1' },
      ],
    });
  });
});

describe('CONT-40 exhaustion, SRD 5.1: each level adds to the ones below', () => {
  const at = (level: number) => having('2014', 'exhaustion', level);

  it('level 1: disadvantage on ability checks only', () => {
    expect(at(1).values['checks.str.mode']).toBe(-1);
    expect(at(1).values['skills.athletics.mode']).toBe(-1);
    expect(at(1).values['speed.walk']).toBe(25);
    expect(attackMode(at(1), '2014')).toBe(0);
    expect(at(1).values['abilities.str.saveMode'] ?? 0).toBe(0);
  });

  it('level 2: speed halved, 25 → 12', () => {
    expect(at(2).values['speed.walk']).toBe(12);
    expect(at(1).values['speed.walk']).toBe(25);
  });

  it('level 3: disadvantage on attack rolls and saving throws', () => {
    expect(attackMode(at(3), '2014')).toBe(-1);
    expect(at(3).values['abilities.wis.saveMode']).toBe(-1);
    expect(at(3).values['checks.str.mode']).toBe(-1);
    expect(at(3).values['hp.max']).toBe(12);
  });

  it('level 4: hit point maximum halved, 12 → 6', () => {
    expect(at(4).values['hp.max']).toBe(6);
    expect(at(4).values['speed.walk']).toBe(12);
  });

  it('level 5: speed 0', () => {
    expect(at(5).values['speed.walk']).toBe(0);
    expect(at(5).values['hp.max']).toBe(6);
  });

  it('is the same character with none', () => {
    expect(plain('2014').values['hp.max']).toBe(12);
    expect(plain('2014').values['speed.walk']).toBe(25);
  });
});

describe.each(['2014', '2024'] as const)('CONT-40 the other conditions, SRD %s', (ruleset) => {
  const base = ruleset === '2014' ? 25 : 30;

  it('gives disadvantage on attack rolls: Blinded, Poisoned, Prone, Restrained', () => {
    for (const name of ['blinded', 'poisoned', 'prone', 'restrained'])
      expect(attackMode(having(ruleset, name), ruleset), name).toBe(-1);
    expect(attackMode(plain(ruleset), ruleset)).toBe(0);
  });

  it('gives Poisoned disadvantage on ability checks too, and Restrained on Dexterity saves', () => {
    expect(having(ruleset, 'poisoned').values['checks.wis.mode']).toBe(-1);
    expect(having(ruleset, 'restrained').values['abilities.dex.saveMode']).toBe(-1);
    expect(having(ruleset, 'restrained').values['abilities.wis.saveMode'] ?? 0).toBe(0);
    expect(having(ruleset, 'prone').values['checks.wis.mode'] ?? 0).toBe(0);
  });

  it('sets speed to 0: Grappled, Restrained, Paralyzed, Petrified, Unconscious', () => {
    for (const name of ['grappled', 'restrained', 'paralyzed', 'petrified', 'unconscious'])
      expect(having(ruleset, name).values['speed.walk'], name).toBe(0);
    expect(having(ruleset, 'prone').values['speed.walk']).toBe(base);
  });

  it('gives Paralyzed, Petrified, Stunned and Unconscious the Incapacitated condition', () => {
    for (const name of ['paralyzed', 'petrified', 'stunned', 'unconscious'])
      expect(having(ruleset, name).values['conditions.incapacitated.level'], name).toBe(1);
    expect(plain(ruleset).values['conditions.incapacitated.level'] ?? 0).toBe(0);
  });

  it('gives Petrified resistance to all 13 damage types', () => {
    const petrified = having(ruleset, 'petrified');
    for (const type of DAMAGE) expect(petrified.values[`defenses.resist.${type}`], type).toBe(1);
    expect(plain(ruleset).values['defenses.resist.fire'] ?? 0).toBe(0);
  });

  it('gives Invisible advantage on attack rolls (SRD 5.1) or on initiative (SRD 5.2.1)', () => {
    const invisible = having(ruleset, 'invisible');
    if (ruleset === '2014') expect(attackMode(invisible, ruleset)).toBe(1);
    else {
      expect(invisible.values['init.mode']).toBe(1);
      expect(attackMode(invisible, ruleset)).toBe(0); // the attack advantage is a switch
    }
  });

  it('gives Frightened its disadvantage as a hint, not a number: the source must be in sight', () => {
    const frightened = having(ruleset, 'frightened');
    expect(attackMode(frightened, ruleset)).toBe(0);
    expect(frightened.values['checks.wis.mode'] ?? 0).toBe(0);
  });
});

describe('CONT-40 what only SRD 5.1 or 5.2.1 says', () => {
  it('SRD 5.2.1: Petrified is immune to Poisoned; Incapacitated has disadvantage on initiative', () => {
    expect(having('2024', 'petrified').values['defenses.conditionImmune.poisoned']).toBe(1);
    expect(having('2024', 'incapacitated').values['init.mode']).toBe(-1);
    expect(having('2024', 'stunned').values['speed.walk']).toBe(30);
  });

  it('SRD 5.2.1: Unconscious has the Prone condition; SRD 5.1: Petrified is immune to poison damage', () => {
    expect(having('2024', 'unconscious').values['conditions.prone.level']).toBe(1);
    expect(having('2014', 'petrified').values['defenses.immune.poison']).toBe(1);
  });

  it('SRD 5.1: Stunned and Paralyzed "can\'t move"; Grappled speed becomes 0', () => {
    expect(having('2014', 'stunned').values['speed.walk']).toBe(0);
    expect(having('2014', 'paralyzed').values['speed.walk']).toBe(0);
  });
});
