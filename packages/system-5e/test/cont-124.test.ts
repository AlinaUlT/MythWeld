import { compute } from '@grimoire/engine';
import { describe, expect, it } from 'vitest';
import {
  applyDamage,
  castSpell,
  endConcentration,
  type FifthEditionCharacter,
  fifthEditionModule,
  longRest,
  shortRest,
} from '../src/index.ts';
import { type CharacterInput, done, indexOf, stamp, withTrackers } from './action-checks.ts';
import { goldenA } from './golden/index.ts';

// CONT-124: a cast switches on the spell's toggled effects, in the cast's own entry; a long rest
// and the end of concentration switch them off (ADR 021 items 2 and 3). The spells are made up (no
// book text): a toggled +2 to AC, so the control number is the effect's own 2 over golden A's AC
// without it (SPEC §6.7), never a number copied from a run. Golden A is a cleric 1, two level 1
// slots.

type Entity = NonNullable<CharacterInput['localEntities']>[number];
const CLERIC = 'srd-2014:class/cleric';
const WARD = 'character:spell/ward';
const AEGIS = 'character:spell/aegis';
const SOUL = 'character:spell/soul';

const spell = (name: string, concentration: boolean): Entity =>
  ({
    id: `character:spell/${name}`,
    type: 'spell',
    ruleset: 'any',
    name: { en: name },
    source: { pack: 'character' },
    level: 1,
    school: 'abjuration',
    castingTime: { value: 1, unit: 'action' },
    range: { kind: 'self' },
    components: { v: true, s: true },
    duration: { kind: 'instant' },
    concentration,
    ritual: false,
    classes: ['cleric'],
    effects: [
      {
        id: 'ward',
        target: 'ac.bonus',
        op: 'add',
        value: 2,
        toggle: { label: { en: `${name} is on` }, default: false },
      },
    ],
  }) as Entity;

const own = [spell('ward', false), spell('aegis', true), spell('soul', true)];

/** Golden A that lists the made-up spells, with `toggles` stored and `more` of its trackers set. */
const cleric = (
  toggles: Record<string, boolean> = {},
  trackers: Parameters<typeof withTrackers>[1] = {},
) =>
  withTrackers(goldenA, trackers, {
    localEntities: own,
    state: { ...goldenA.state, toggles },
    systemData: {
      ...goldenA.systemData,
      spells: { [CLERIC]: { known: [WARD, AEGIS, SOUL] } },
    },
  });

const acOf = (character: FifthEditionCharacter) =>
  compute(character, indexOf(character), fifthEditionModule).values['ac.total'];

const base = acOf(cleric());
const raised = (base as number) + 2;
const level1 = { level: 1 };

describe('CONT-124 casting switches a spell on, rest and concentration switch it off', () => {
  it('switches the spell on in the same entry as the slot it spends', () => {
    const a = cleric();
    const result = done(a, castSpell(a, indexOf(a), { spell: WARD, slot: level1 }, stamp));
    expect(result.entry.changes.map(({ path }) => path.join('.'))).toEqual([
      'systemData.state.slotsSpent.1',
      `state.toggles.${WARD}#ward`,
    ]);
    expect(result.character.state.toggles[`${WARD}#ward`]).toBe(true);
    expect(acOf(result.character)).toBe(raised);
  });

  it('casts without a slot and still switches it on', () => {
    const a = cleric();
    const result = done(a, castSpell(a, indexOf(a), { spell: WARD }, stamp));
    expect(acOf(result.character)).toBe(raised);
  });

  it('does not write a switch that is already on', () => {
    const a = cleric({ [`${WARD}#ward`]: true });
    const result = done(a, castSpell(a, indexOf(a), { spell: WARD, slot: level1 }, stamp));
    expect(result.entry.changes).toHaveLength(1);
  });

  it('a long rest switches every spell off', () => {
    const a = cleric({ [`${WARD}#ward`]: true, [`${AEGIS}#ward`]: true });
    expect(acOf(a)).toBe((base as number) + 4);
    const rested = done(a, longRest(a, indexOf(a), stamp));
    expect(rested.character.state.toggles).toEqual({
      [`${WARD}#ward`]: false,
      [`${AEGIS}#ward`]: false,
    });
    expect(acOf(rested.character)).toBe(base);
  });

  it('a short rest leaves the switch on', () => {
    const a = cleric({ [`${WARD}#ward`]: true }, { current: 3 });
    const rested = done(a, shortRest(a, indexOf(a), { hitDice: [{ die: 8, roll: 4 }] }, stamp));
    expect(acOf(rested.character)).toBe(raised);
  });

  it('ending the concentration switches off the spell held, and only it', () => {
    const a = cleric({ [`${AEGIS}#ward`]: true, [`${WARD}#ward`]: true }, { concentration: AEGIS });
    const ended = done(a, endConcentration(a, indexOf(a), stamp));
    expect(ended.character.state.toggles).toEqual({
      [`${AEGIS}#ward`]: false,
      [`${WARD}#ward`]: true,
    });
  });

  it('a new concentration switches off the spell it replaces', () => {
    const a = cleric({ [`${AEGIS}#ward`]: true }, { concentration: AEGIS });
    const result = done(a, castSpell(a, indexOf(a), { spell: SOUL, slot: level1 }, stamp));
    expect(result.character.state.toggles).toEqual({
      [`${AEGIS}#ward`]: false,
      [`${SOUL}#ward`]: true,
    });
    expect(result.character.systemData.state.concentration).toBe(SOUL);
  });

  it('damage that takes the character to 0 hit points ends the concentration and the switch', () => {
    const a = cleric({ [`${AEGIS}#ward`]: true }, { concentration: AEGIS });
    const hp = a.systemData.state.hp.current;
    const result = done(a, applyDamage(a, indexOf(a), { amount: hp }, stamp));
    expect(result.character.systemData.state.concentration).toBeUndefined();
    expect(result.character.state.toggles[`${AEGIS}#ward`]).toBe(false);
  });
});
