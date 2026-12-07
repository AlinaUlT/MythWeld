import { compute, type DieSource, diceOf, parseRoll } from '@grimoire/engine';
import { rollRecordSchema } from '@grimoire/schema';
import { fifthEditionCharacterSchema } from '@grimoire/system-5e';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { goldenA } from '../../../packages/system-5e/test/golden/characters-2014.ts';
import { goldenB, goldenB4 } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { contentOf, installBuiltInPacks } from '../src/content/packs';
import i18n from '../src/i18n';
import { diceFields, readNothing, rollWith, typedDie } from '../src/shared/dice';
import { RollDialog } from '../src/shared/RollDialog';
import { allFaces, isFace, typedNumbers } from '../src/shared/TypedFaces';
import {
  d20Text,
  damageDice,
  damageFormula,
  damageParts,
  damageText,
  firstDice,
  flooringDie,
  hitRiders,
  hitSpentBy,
  joinDice,
  keptFace,
  NO_SWITCHES,
  type Rerolls,
  rerollingDie,
  rollTestWith,
  signedDice,
  signsOf,
  situationalBonus,
  situationalDice,
  situationalFloor,
  situationalReroll,
  slotSpentBy,
  spendGroup,
  withReplaced,
  withSlotLeft,
  withTypedDamage,
} from '../src/sheet/roll';
import { SheetContext, type SheetValue } from '../src/sheet/SheetContext';
import { type AppCharacter, sheetSystemOf } from '../src/systems';

// SHEET-39: the roll dialog's rules and its first look, on golden B (a human fighter 1: Athletics
// +5, a greatsword with 2d6), golden B4 (Remarkable Athlete: advantage on Athletics) and golden A
// (2014: inspiration is spent for advantage). The dice are scripted (`typedDie`); the expected
// totals are worked out by hand from the faces and SPEC §6.7's bonuses.

// The page's choices need a `document`, which a static render has none of: `rollMyself` is held here.
const settings = vi.hoisted(() => ({ rollMyself: false }));
vi.mock('../src/settings/useSettings', () => ({ useSettings: () => settings }));

void i18n;
const packs = installBuiltInPacks().packs;
const roller = { actorId: 'c', name: 'Golden B' };
const stamp = { id: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f', now: new Date('2026-11-03T12:00:00Z') };

function sheetOf(golden: object): SheetValue {
  const character: AppCharacter = fifthEditionCharacterSchema.parse(golden);
  const system = sheetSystemOf(character);
  if (system === undefined) throw new Error('no sheet');
  const content = contentOf(character, packs);
  const computed = compute(character, content.index, system.module);
  return {
    character,
    content,
    computed,
    system,
    editing: false,
    roll: () => {},
    breakdown: () => {},
    cast: () => {},
  };
}

function testOf(sheet: SheetValue, path: string) {
  const test = sheet.system.rollTest(sheet.computed, path);
  if (test === undefined) throw new Error(`${path} does not roll`);
  return test;
}

function rolled(sheet: SheetValue, path: string, mode: number, faces: number[]) {
  const made = rollTestWith({
    system: sheet.system,
    computed: sheet.computed,
    test: testOf(sheet, path),
    name: 'Test',
    mode,
    die: typedDie(faces),
    roller,
    ...stamp,
  });
  if (made === undefined) throw new Error('no roll');
  return made;
}

function dialog(sheet: SheetValue, path: string): string {
  return renderToStaticMarkup(
    <MemoryRouter>
      <SheetContext value={sheet}>
        <RollDialog path={path} onClose={() => {}} />
      </SheetContext>
    </MemoryRouter>,
  );
}

describe('SHEET-39 the mode of a roll', () => {
  const b = sheetOf(goldenB);
  const b4 = sheetOf(goldenB4);
  const mode = (sheet: SheetValue, path: string, on = NO_SWITCHES) => {
    const test = testOf(sheet, path);
    const offered = sheet.system.situational(sheet.computed, test.targets, test.bonusTargets);
    return sheet.system.rollMode(signsOf(sheet.computed, test, offered, on));
  };

  it('is the sheet’s sources and the dialog’s own: Athletics is straight for B, advantage for B4', () => {
    expect(mode(b, 'skills.athletics.total')).toBe(0);
    expect(mode(b4, 'skills.athletics.total')).toBe(1);
    expect(mode(b, 'skills.athletics.total', { ...NO_SWITCHES, advantage: true })).toBe(1);
    expect(mode(b, 'skills.athletics.total', { ...NO_SWITCHES, disadvantage: true })).toBe(-1);
  });

  it('cancels any advantage with any disadvantage, the sheet’s and the dialog’s together', () => {
    expect(mode(b4, 'skills.athletics.total', { ...NO_SWITCHES, disadvantage: true })).toBe(0);
    expect(
      mode(b, 'skills.athletics.total', { ...NO_SWITCHES, advantage: true, disadvantage: true }),
    ).toBe(0);
    expect(mode(b, 'skills.athletics.total', { ...NO_SWITCHES, inspiration: true })).toBe(1);
  });

  it('keeps the chain mail’s disadvantage on Stealth among the sheet’s sources', () => {
    expect(mode(b, 'skills.stealth.total')).toBe(-1);
    expect(mode(b, 'skills.stealth.total', { ...NO_SWITCHES, advantage: true })).toBe(0);
  });
});

describe('SHEET-39 the roll', () => {
  const b = sheetOf(goldenB);

  it('rolls d20 + 5 for Athletics: a 14 gives 19, and the record is the character’s', () => {
    expect(d20Text(b.system, 0, 5)).toBe('1d20 + 5');
    const made = rolled(b, 'skills.athletics.total', 0, [14]);
    expect(made.record.total).toBe(19);
    expect(made.face).toBe(14);
    expect(made.outcome).toBeUndefined();
    expect(made.record.label).toBe('Test');
    expect(made.record.path).toBe('skills.athletics.total');
    expect(made.record.by).toEqual({ role: 'player', name: 'Golden B', actorId: 'c' });
  });

  it('keeps the higher of two d20 with advantage, the lower with disadvantage', () => {
    expect(d20Text(b.system, 1, 5)).toBe('2d20kh1 + 5');
    const high = rolled(b, 'skills.athletics.total', 1, [14, 9]);
    expect([high.face, high.record.total]).toEqual([14, 19]);
    expect(high.record.breakdown[0]?.dice[0]?.kept).toEqual([true, false]);
    expect(d20Text(b.system, -1, 5)).toBe('2d20kl1 + 5');
    const low = rolled(b, 'skills.athletics.total', -1, [14, 9]);
    expect([low.face, low.record.total]).toEqual([9, 14]);
  });

  it('writes a negative number with its sign and leaves a zero out', () => {
    expect(d20Text(b.system, 0, -1)).toBe('1d20 - 1');
    expect(d20Text(b.system, 0, 0)).toBe('1d20');
    expect(rolled(b, 'checks.int.total', 0, [10]).record.total).toBe(9);
  });

  it('reads the kept face from a record with none kept as nothing', () => {
    const made = rolled(b, 'skills.athletics.total', 0, [14]);
    const none = {
      ...made.record,
      breakdown: [
        {
          ...made.record.breakdown[0],
          dice: [{ ...made.record.breakdown[0]?.dice[0], kept: [false] }],
        },
      ],
    };
    expect(keptFace(none as typeof made.record)).toBeUndefined();
  });

  it('scores a greatsword attack by its natural face: 20 hits hard, 1 misses, 11 is by total', () => {
    const attack = 'attacks.greatsword.hit';
    expect(rolled(b, attack, 0, [20]).outcome).toBe('criticalHit');
    expect(rolled(b, attack, 0, [1]).outcome).toBe('automaticMiss');
    const middle = rolled(b, attack, 0, [11]);
    expect(middle.outcome).toBe('byTotal');
    // SPEC §6.7 golden B: Strength +3 and proficiency +2 add up to +5 to hit.
    expect(middle.record.total).toBe(16);
  });

  it('doubles the damage dice on a critical hit: 2d6 + 3 becomes 4d6 + 3', () => {
    expect(damageText('2d6', 3)).toBe('2d6 + 3');
    const normal = damageFormula(b.system, '2d6 + 3', false);
    const critical = damageFormula(b.system, '2d6 + 3', true);
    expect(normal?.text).toBe('2d6 + 3');
    expect(critical?.text).toContain('4d6');
    expect(damageFormula(b.system, 'not a roll', true)).toBeUndefined();
  });
});

describe('SHEET-39 the dialog', () => {
  it('shows the formula with the test’s name, the switches and a Roll button', () => {
    const html = dialog(sheetOf(goldenB), 'skills.athletics.total');
    expect(html).toContain('>1d20 + 5 (Athletics)</p>');
    expect(html).toContain('>Advantage<');
    expect(html).toContain('>Disadvantage<');
    expect(html).toContain('>Roll<');
    expect(html).not.toContain('Roll again');
    expect(html).not.toContain('data-testid="roll-result"');
  });

  it('SHEET-83 names an attack by its weapon, not by its path', () => {
    const html = dialog(sheetOf(goldenB), 'attacks.greatsword.hit');
    expect(html).toContain('>1d20 + 5 (Greatsword)</p>');
    expect(html).not.toContain('Attacks greatsword');
  });

  it('shows the sheet’s advantage as a source and the d20 it rolls', () => {
    const html = dialog(sheetOf(goldenB4), 'skills.athletics.total');
    expect(html).toContain('2d20kh1 + 6 (Athletics)');
    expect(html).toContain('Rolling with advantage');
    expect(html).toContain(': advantage</li>');
  });

  it('offers a spent inspiration in 2014, where it gives advantage, and not in 2024', () => {
    const held = (golden: typeof goldenA | typeof goldenB) => ({
      ...golden,
      systemData: {
        ...golden.systemData,
        state: { ...golden.systemData.state, inspiration: 1 },
      },
    });
    expect(dialog(sheetOf(held(goldenA)), 'skills.insight.total')).toContain('Spend inspiration');
    expect(dialog(sheetOf(goldenA), 'skills.insight.total')).not.toContain('Spend inspiration');
    expect(dialog(sheetOf(held(goldenB)), 'skills.insight.total')).not.toContain(
      'Spend inspiration',
    );
  });

  it('says a number that does not roll does not, and never throws on an odd path', () => {
    for (const path of ['ac.total', 'toString', '__proto__', '']) {
      expect(dialog(sheetOf(goldenB), path)).toContain('This number does not roll.');
    }
  });
});

describe('SHEET-69 the roll dialog counts the faces a person types', () => {
  afterEach(() => {
    settings.rollMyself = false;
  });
  const fieldsIn = (html: string) => html.match(/aria-label="1d20[^"]*, die \d"/g) ?? [];

  it('draws no field for the faces while "I roll myself" is off', () => {
    const html = dialog(sheetOf(goldenB), 'skills.athletics.total');
    expect(html).not.toContain('What your dice show');
    expect(html).not.toContain('type="number"');
  });

  it('draws one field for the d20 of a straight roll, and the Roll button waits for its face', () => {
    settings.rollMyself = true;
    const html = dialog(sheetOf(goldenB), 'skills.athletics.total');
    expect(html).toContain('What your dice show');
    expect(fieldsIn(html)).toEqual(['aria-label="1d20, die 1"']);
    expect(html).toMatch(/disabled=""[^>]*>Roll</);
  });

  it('draws two fields for the two d20 of advantage', () => {
    settings.rollMyself = true;
    const html = dialog(sheetOf(goldenB4), 'skills.athletics.total');
    expect(html.match(/aria-label="2d20kh1, die \d"/g)).toEqual([
      'aria-label="2d20kh1, die 1"',
      'aria-label="2d20kh1, die 2"',
    ]);
  });

  it('takes the panel’s rules for a face: a whole number from 1 to the die’s faces', () => {
    expect(isFace('20', 20)).toBe(true);
    expect(isFace('1', 20)).toBe(true);
    expect(isFace('21', 20)).toBe(false);
    expect(isFace('0', 20)).toBe(false);
    expect(isFace('2.5', 20)).toBe(false);
    expect(isFace('', 20)).toBe(false);
  });

  it('counts the typed faces in the dialog’s d20 and a critical hit’s doubled damage dice', () => {
    const b = sheetOf(goldenB);
    const d20 = parsed(d20Text(b.system, 1, 5));
    const fields = diceFields(d20);
    expect(fields.map(({ faces }) => faces)).toEqual([20, 20]);
    expect(allFaces(fields, ['14'])).toBe(false);
    expect(allFaces(fields, ['14', '21'])).toBe(false);
    expect(allFaces(fields, ['14', '9'])).toBe(true);
    const made = rollTestWith({
      system: b.system,
      computed: b.computed,
      test: testOf(b, 'skills.athletics.total'),
      name: 'Test',
      mode: 1,
      die: typedDie(typedNumbers(fields, ['14', '9'])),
      roller,
      ...stamp,
    });
    expect([made?.face, made?.record.total]).toEqual([14, 19]);
    const damage = damageFormula(b.system, damageText('2d6', 3), true);
    if (damage === undefined) throw new Error('no damage formula');
    const dice = diceFields(damage);
    expect(dice.map(({ faces }) => faces)).toEqual([6, 6, 6, 6]);
    expect(allFaces(dice, ['6', '5', '4', '3'])).toBe(true);
    expect(allFaces(dice, ['6', '5', '4', '7'])).toBe(false);
  });
});

function parsed(text: string) {
  const made = parseRoll(text);
  if (!made.ok) throw new Error(text);
  return made.formula;
}

describe('CONT-144 a situational bonus on the roll', () => {
  // The built-in pack of the app holds only the goldens' entities, with no mechanics files, so the
  // bonuses come from a homebrew feat of the character (its own entity, the same engine). Golden
  // B's Athletics is proficient at +2, so Athletics is +5: a doubled bonus on a check about stone
  // is 4 in all, the effect's value (2 - 1) * 2 = 2. The feat's second effect is Dueling's +2 to
  // damage.
  const feat = {
    id: 'character:feat/stone',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Stone sense' },
    source: { pack: 'character' },
    effects: [
      {
        id: 'stone',
        target: 'skills.athletics.bonus',
        op: 'add',
        value: '(2 - @skills.athletics.prof) * @prof',
        situational: { en: 'On a check about stonework' },
      },
      {
        id: 'duel',
        target: 'damage.weapon.melee.bonus',
        op: 'add',
        value: 2,
        situational: { en: 'One melee weapon, no other' },
        label: { en: 'Dueling' },
      },
    ],
  };
  const a = sheetOf({
    ...goldenB,
    localEntities: [feat],
    systemData: { ...goldenB.systemData, feats: [...goldenB.systemData.feats, { id: feat.id }] },
  });
  const test = testOf(a, 'skills.athletics.total');
  const offered = a.system.situational(a.computed, test.targets, test.bonusTargets);
  const part = offered[0]?.part ?? '';
  const on = { ...NO_SWITCHES, situational: [part] };

  it('offers the bonus with its number, and leaves the sheet’s Athletics at +5', () => {
    expect(a.computed.values['skills.athletics.total']).toBe(5);
    expect(offered.map((each) => ('amount' in each ? each.amount : undefined))).toEqual([2]);
    expect(dialog(a, 'skills.athletics.total')).toContain('On a check about stonework: +2');
  });

  it('adds the number to the formula and the total only while the switch is on', () => {
    expect(situationalBonus(offered, NO_SWITCHES, 'd20')).toBe(0);
    expect(situationalBonus(offered, on, 'd20')).toBe(2);
    expect(situationalBonus(offered, on, 'damage')).toBe(0);
    const made = rollTestWith({
      system: a.system,
      computed: a.computed,
      test,
      name: 'Athletics',
      mode: 0,
      extra: 2,
      die: typedDie([10]),
      roller,
      ...stamp,
    });
    expect(made?.record.total).toBe(17);
  });

  it('offers a damage bonus on the weapon attack and adds it to the damage dice only', () => {
    const attack = testOf(a, 'attacks.greatsword.hit');
    const damage = a.system.situational(
      a.computed,
      attack.targets,
      attack.bonusTargets,
      attack.damage?.bonusTargets,
    );
    expect(damage.map((each) => ('amount' in each ? [each.amount, each.to] : []))).toEqual([
      [2, 'damage'],
    ]);
    const html = dialog(a, 'attacks.greatsword.hit');
    expect(html).toContain('One melee weapon, no other: +2 damage');
    expect(
      situationalBonus(damage, { ...NO_SWITCHES, situational: [damage[0]?.part ?? ''] }, 'd20'),
    ).toBe(0);
  });
});

describe('CONT-97 the dice a check adds', () => {
  it('adds the switched-on d20 dice after the number, and keeps them out of the damage', () => {
    const offered = [
      {
        part: 'a#mind',
        label: { en: 'Mind' },
        situation: { en: 'x' },
        dice: '1d10',
        to: 'd20' as const,
      },
      {
        part: 'b#smite',
        label: { en: 'Smite' },
        situation: { en: 'y' },
        dice: '2d8',
        to: 'damage' as const,
      },
    ];
    const on = { ...NO_SWITCHES, situational: ['a#mind', 'b#smite'] };
    expect(situationalDice(offered, on, 'd20')).toEqual(['1d10']);
    expect(situationalDice(offered, on)).toEqual(['2d8']);
    const system = { d20: () => '1d20' };
    expect(d20Text(system, 0, 3, ['1d10'])).toBe('1d20 + 3 + 1d10');
    expect(d20Text(system, 0, 0, ['1d10'])).toBe('1d20 + 1d10');
    expect(d20Text(system, 0, -1)).toBe('1d20 - 1');
  });
});

describe('CONT-94 the dice a hit adds', () => {
  it('adds the switched-on dice to the damage text, once each, before the number', () => {
    const offered = [
      {
        part: 'a#one',
        label: { en: 'Smite' },
        situation: { en: 'x' },
        dice: '2d8',
        to: 'damage' as const,
      },
      {
        part: 'b#two',
        label: { en: 'Other' },
        situation: { en: 'y' },
        dice: '1d8',
        to: 'damage' as const,
      },
    ];
    expect(situationalDice(offered, NO_SWITCHES)).toEqual([]);
    const on = { ...NO_SWITCHES, situational: ['a#one'] };
    expect(situationalDice(offered, on)).toEqual(['2d8']);
    expect(damageText(['2d6', ...situationalDice(offered, on)].join(' + '), 4)).toBe(
      '2d6 + 2d8 + 4',
    );
  });

  it('CONT-110 joins dice that are taken away with a minus, and shows the sign', () => {
    expect(joinDice(['2d6', '2d6', '-1d6'])).toBe('2d6 + 2d6 - 1d6');
    expect(damageText(joinDice(['2d6', '-1d6']), 4)).toBe('2d6 - 1d6 + 4');
    expect(signedDice('3d6')).toBe('+3d6');
    expect(signedDice('-1d6')).toBe('-1d6');
  });
});

describe('CONT-150 the dice a switched-on effect rolls again', () => {
  const offered = [
    {
      part: 'a#gwf',
      label: { en: 'Great Weapon Fighting' },
      situation: { en: 'x' },
      reroll: 2,
      to: 'damage' as const,
    },
  ];

  it('is the highest switched-on face, and 0 while nothing is on', () => {
    expect(situationalReroll(offered, NO_SWITCHES)).toBe(0);
    expect(situationalReroll(offered, { ...NO_SWITCHES, situational: ['a#gwf'] })).toBe(2);
  });

  it('the floor is the highest switched-on one, and 0 while nothing is on (CONT-164)', () => {
    const floors = [{ ...offered[0], reroll: undefined, floor: 3 }] as never;
    expect(situationalFloor(floors, NO_SWITCHES)).toBe(0);
    expect(situationalFloor(floors, { ...NO_SWITCHES, situational: ['a#gwf'] })).toBe(3);
    expect(situationalFloor(offered, { ...NO_SWITCHES, situational: ['a#gwf'] })).toBe(0);
  });

  it('rolls a 1 or 2 of the weapon dice again, once, and keeps the new face', () => {
    // 2d6 of the weapon, then 2d8 added by a hit. Drawn: 1 (then 6 again), 5, then 2 and 1.
    const faces = [1, 6, 5, 2, 1];
    const drawn = () => faces.shift() as number;
    const rerolls: Rerolls = { faces: [], dice: [] };
    const die = rerollingDie(drawn, 2, 2, rerolls);
    const rolled = [die(6), die(6), die(8), die(8)];
    // The first die gave 1 and takes the 6; the added dice keep their 2 and 1.
    expect(rolled).toEqual([6, 5, 2, 1]);
    expect(rerolls.faces).toEqual([1]);
    expect(rerolls.dice).toEqual([0]);
  });

  it('keeps the faces a reroll replaced in the record, on the die that was rerolled', () => {
    const parsed = parseRoll('2d6 + 2d8 + 4');
    if (!parsed.ok) throw new Error('parse');
    const faces = [5, 2, 4, 6, 1];
    const rerolls: Rerolls = { faces: [], dice: [] };
    const die = rerollingDie(() => faces.shift() as number, 2, 2, rerolls);
    const made = rollWith({
      formula: parsed.formula,
      read: readNothing,
      die,
      roller: { name: 'Wren' },
      id: '6ba7b810-9dad-41d1-80b4-00c04fd430c8',
      now: new Date('2026-10-01T18:30:00Z'),
    });
    const record = withReplaced(made.record, rerolls);
    // The 2 of the first term's second die was rolled again; the added 2d8 are not rerolled.
    expect(rerolls.faces).toEqual([2]);
    expect(made.record.total).toBe(5 + 4 + 6 + 1 + 4);
    expect(record.breakdown[0]?.dice.map((term) => term.replaced)).toEqual([
      [{ die: 1, face: 2 }],
      undefined,
    ]);
    expect(rollRecordSchema.safeParse(record).success).toBe(true);
    expect(withReplaced(made.record, { faces: [], dice: [] })).toBe(made.record);
  });

  it('keeps a new 1 or 2, and does nothing when no switch is on', () => {
    const rerolls: Rerolls = { faces: [], dice: [] };
    const faces = [1, 2];
    expect(rerollingDie(() => faces.shift() as number, 2, 1, rerolls)(6)).toBe(2);
    expect(rerolls.faces).toEqual([1]);
    const plain: DieSource = () => 1;
    expect(rerollingDie(plain, 0, 1, rerolls)).toBe(plain);
  });

  it('counts a low face as the floor on the weapon dice, with no second roll (CONT-164)', () => {
    const parsed = parseRoll('2d6 + 1d8 + 4');
    if (!parsed.ok) throw new Error('parse');
    const faces = [1, 2, 1];
    const raised: Rerolls = { faces: [], dice: [] };
    const die = flooringDie(() => faces.shift() as number, 3, 2, raised);
    const made = rollWith({
      formula: parsed.formula,
      read: readNothing,
      die,
      roller: { name: 'Wren' },
      id: '6ba7b810-9dad-41d1-80b4-00c04fd430c8',
      now: new Date('2026-10-01T18:30:00Z'),
    });
    // The 1 and the 2 of the weapon's 2d6 count as 3 each; the added 1d8 keeps its 1.
    expect(made.record.total).toBe(3 + 3 + 1 + 4);
    expect(raised.faces).toEqual([1, 2]);
    expect(raised.dice).toEqual([0, 1]);
    const record = withReplaced(made.record, raised);
    expect(record.breakdown[0]?.dice.map((term) => term.replaced)).toEqual([
      [
        { die: 0, face: 1 },
        { die: 1, face: 2 },
      ],
      undefined,
    ]);
    expect(rollRecordSchema.safeParse(record).success).toBe(true);
  });

  it('leaves a face at the floor or above, and does nothing with no floor on', () => {
    const raised: Rerolls = { faces: [], dice: [] };
    const faces = [3, 6];
    const die = flooringDie(() => faces.shift() as number, 3, 2, raised);
    expect([die(6), die(6)]).toEqual([3, 6]);
    expect(raised.faces).toEqual([]);
    const plain: DieSource = () => 1;
    expect(flooringDie(plain, 0, 1, raised)).toBe(plain);
  });

  it('counts the dice of the weapon terms of a formula', () => {
    const parsed = parseRoll('2d6 + 2d8 + 4');
    if (!parsed.ok) throw new Error('parse');
    expect(firstDice(parsed.formula, 1)).toBe(2);
    expect(firstDice(parsed.formula, 2)).toBe(4);
  });
});

describe('CONT-151 the dice of a hit that spend a slot', () => {
  const chip = (part: string, spendsSlot: number) => ({
    part,
    label: { en: 'Smite' },
    situation: { en: 'x' },
    dice: `${spendsSlot + 1}d8`,
    to: 'damage' as const,
    damageType: 'radiant',
    spendsSlot,
  });
  const offered = [chip('s#slot-1', 1), chip('s#slot-2', 2)];

  it('offers a chip only while a slot of its level is left', () => {
    const slots = [
      { slot: { level: 1 }, level: 1, max: 2, spent: 2 },
      { slot: { level: 2 }, level: 2, max: 2, spent: 1 },
    ];
    expect(withSlotLeft(offered, slots).map(({ part }) => part)).toEqual(['s#slot-2']);
    expect(withSlotLeft(offered, [])).toEqual([]);
  });

  it('CONT-180 offers a chip of the Pact slot level while a Pact slot is left, and spends it last', () => {
    const slots = [
      { slot: { level: 1 }, level: 1, max: 2, spent: 2 },
      { slot: 'pact', level: 1, max: 1, spent: 0 },
      { slot: { level: 2 }, level: 2, max: 2, spent: 0 },
    ];
    expect(withSlotLeft(offered, slots).map(({ part }) => part)).toEqual(['s#slot-1', 's#slot-2']);
    expect(withSlotLeft(offered, [{ slot: 'pact', level: 1, max: 1, spent: 1 }])).toEqual([]);
    const one = { ...NO_SWITCHES, situational: ['s#slot-1'] };
    expect(slotSpentBy(offered, one, slots)).toEqual({ part: 's#slot-1', level: 1, pact: true });
    const two = { ...NO_SWITCHES, situational: ['s#slot-2'] };
    expect(slotSpentBy(offered, two, slots)).toEqual({ part: 's#slot-2', level: 2 });
  });

  it('offers a chip that spends no slot whatever the slots', () => {
    const plain = { ...offered[0], part: 'u#undead' } as (typeof offered)[0];
    const { spendsSlot: _, ...noSlot } = plain;
    expect(withSlotLeft([noSlot], [])).toHaveLength(1);
  });

  it('names the slot the switched-on chip spends, and none when none is on', () => {
    expect(slotSpentBy(offered, NO_SWITCHES)).toBeUndefined();
    expect(slotSpentBy(offered, { ...NO_SWITCHES, situational: ['s#slot-2'] })).toEqual({
      part: 's#slot-2',
      level: 2,
    });
  });
});

describe('CONT-225 the dice of a hit that spend a Pact slot or a Hit Point Die', () => {
  const base = {
    label: { en: 'x' },
    situation: { en: 'x' },
    to: 'damage' as const,
  };
  const smite = {
    ...base,
    part: 'e#smite',
    dice: '3d8',
    damageType: 'force',
    spendsPact: true as const,
  };
  const drink = { ...base, part: 'l#necrotic', dice: '1d6', spendsHitDie: true as const };
  const drinkRadiant = { ...drink, part: 'l#radiant' };
  const divine = { ...base, part: 'd#slot-1', dice: '2d8', spendsSlot: 1 };

  it('offers Eldritch Smite only while a Pact slot is left, and Lifedrinker always', () => {
    const offered = [smite, drink];
    expect(withSlotLeft(offered, []).map(({ part }) => part)).toEqual(['l#necrotic']);
    expect(
      withSlotLeft(offered, [{ slot: 'pact', level: 3, max: 2, spent: 2 }]).map(({ part }) => part),
    ).toEqual(['l#necrotic']);
    expect(
      withSlotLeft(offered, [{ slot: 'pact', level: 3, max: 2, spent: 1 }]).map(({ part }) => part),
    ).toEqual(['e#smite', 'l#necrotic']);
  });

  it('names what the switched-on chips spend', () => {
    const offered = [smite, drink, drinkRadiant];
    expect(hitSpentBy(offered, NO_SWITCHES)).toEqual({ pact: false, hitDie: undefined });
    expect(hitSpentBy(offered, { ...NO_SWITCHES, situational: ['e#smite', 'l#radiant'] })).toEqual({
      pact: true,
      hitDie: 'l#radiant',
    });
  });

  it('groups the chips so one hit spends one slot and one die', () => {
    expect(spendGroup(smite)).toBe('slot');
    expect(spendGroup(divine)).toBe('slot');
    expect(spendGroup(drink)).toBe('die');
    expect(spendGroup({ ...base, part: 'u', dice: '1d6' })).toBeUndefined();
  });
});

describe('CONT-152 what a hit does besides its damage', () => {
  const poison = {
    part: 'a#poison',
    label: { en: 'Cunning Strike: Poison' },
    situation: { en: 'x' },
    dice: '-1d6',
    to: 'damage' as const,
    onHit: {
      save: { ability: 'con', dc: 12, path: 'hit.dc.cunningStrike' },
      condition: 'poisoned',
    },
  };
  const plain = { ...poison, part: 'b#plain', onHit: undefined };

  it('lists the riders of the switched-on effects only', () => {
    const offered = [poison, plain];
    expect(hitRiders(offered, NO_SWITCHES)).toEqual([]);
    expect(hitRiders(offered, { ...NO_SWITCHES, situational: ['b#plain'] })).toEqual([]);
    expect(
      hitRiders(offered, { ...NO_SWITCHES, situational: ['a#poison', 'b#plain'] }).map(
        (each) => each.onHit.save?.dc,
      ),
    ).toEqual([12]);
  });
});

describe('CONT-181 the damage of a hit listed by damage type', () => {
  const chip = (part: string, dice: string, damageType?: string) => ({
    part,
    label: { en: 'x' },
    situation: { en: 'x' },
    dice,
    to: 'damage' as const,
    ...(damageType !== undefined && { damageType }),
  });
  const offered = [
    chip('a', '2d8', 'radiant'),
    chip('b', '1d6'),
    chip('c', '1d8', 'radiant'),
    chip('d', '1d4', 'fire'),
  ];
  const on = { ...NO_SWITCHES, situational: ['a', 'b', 'c', 'd'] };

  it('groups the added dice by type and keeps the plain ones with the weapon', () => {
    const added = damageDice(offered, on);
    expect(added.plain).toEqual(['1d6']);
    expect(added.typed).toEqual([
      { type: 'radiant', dice: ['2d8', '1d8'] },
      { type: 'fire', dice: ['1d4'] },
    ]);
    expect(damageText(joinDice(damageParts('2d6', added)), 3)).toBe(
      '2d6 + 1d6 + 2d8 + 1d8 + 1d4 + 3',
    );
    expect(damageDice(offered, NO_SWITCHES)).toEqual({ plain: [], typed: [] });
  });

  it('splits the one damage entry by type, adding up to the same total, and passes the schema', () => {
    const added = damageDice(offered, on);
    const formula = parseRoll(damageText(joinDice(damageParts('2d6', added)), 3));
    if (!formula.ok) throw new Error('no formula');
    // 2d6 (2, 3), 1d6 (4), 2d8 (5, 6), 1d8 (7), 1d4 (2): then + 3.
    const made = rollWith({
      formula: formula.formula,
      read: readNothing,
      die: typedDie([2, 3, 4, 5, 6, 7, 2]),
      roller: { ...roller, actorId: stamp.id },
      id: stamp.id,
      now: stamp.now,
      label: 'Damage',
    });
    expect(made.record.total).toBe(2 + 3 + 4 + 5 + 6 + 7 + 2 + 3);
    const split = withTypedDamage(made.record, 2, [
      { type: 'radiant', terms: 2, label: 'Damage, radiant' },
      { type: 'fire', terms: 1, label: 'Damage, fire' },
    ]);
    expect(split.shares).toEqual([
      { type: 'radiant', total: 18 },
      { type: 'fire', total: 2 },
    ]);
    expect(split.record.total).toBe(made.record.total);
    expect(
      split.record.breakdown.map((entry) => [entry.label, entry.formula, entry.value]),
    ).toEqual([
      ['2d6 + 1d6 + 3', '2d6 + 1d6 + 3', 12],
      ['Damage, radiant', '2d8 + 1d8', 18],
      ['Damage, fire', '1d4', 2],
    ]);
    const checked = rollRecordSchema.safeParse(split.record);
    expect(checked.success ? [] : checked.error.issues).toEqual([]);
  });

  it('gives a record with no typed dice back as it is', () => {
    const formula = parseRoll('2d6 + 3');
    if (!formula.ok) throw new Error('no formula');
    const made = rollWith({
      formula: formula.formula,
      read: readNothing,
      die: typedDie([1, 2]),
      roller: { ...roller, actorId: stamp.id },
      id: stamp.id,
      now: stamp.now,
    });
    expect(withTypedDamage(made.record, 1, [])).toEqual({ record: made.record, shares: [] });
  });
});

describe('CONT-181 a critical hit keeps the number of dice terms', () => {
  it('doubles the dice of each term, not the terms the typed split counts', () => {
    const b = sheetOf(goldenB);
    const normal = damageFormula(b.system, '2d6 + 1d6 + 2d8 + 3', false);
    const critical = damageFormula(b.system, '2d6 + 1d6 + 2d8 + 3', true);
    if (normal === undefined || critical === undefined) throw new Error('no formula');
    expect(diceOf(critical)).toHaveLength(diceOf(normal).length);
  });
});
