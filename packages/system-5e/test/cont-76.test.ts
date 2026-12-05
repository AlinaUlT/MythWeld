import { compute } from '@grimoire/engine';
import { describe, expect, it } from 'vitest';
import {
  applyDamage,
  endMaxRaise,
  type FifthEditionCharacter,
  fifthEditionModule,
  longRest,
  raiseMaxHp,
  shortRest,
} from '../src/index.ts';
import { done, indexOf, refused, stamp, withTrackers } from './action-checks.ts';
import { goldenA } from './golden/index.ts';

// CONT-76: a spell that raises the hit point maximum (Aid, Heroes' Feast) stores its amount in
// `state.hp.raised`; the maximum and the hit points both rise by it, and a long rest or
// `endMaxRaise` takes it away. Control numbers: the amounts given to the action (5 and 10, the
// SRD's Aid at slot 2 and 3), compared with golden A's own maximum before it (SPEC §6.7), never a
// number copied from a run.

const maxOf = (character: FifthEditionCharacter) =>
  compute(character, indexOf(character), fifthEditionModule).values['hp.max'] as number;

const start = withTrackers(goldenA, { current: 6 });
const base = maxOf(start);
const hpOf = (character: FifthEditionCharacter) => character.systemData.state.hp;

describe('CONT-76 a spell raises the hit point maximum', () => {
  it('raises the maximum and the hit points by the amount, in one entry', () => {
    const result = done(start, raiseMaxHp(start, indexOf(start), { amount: 5 }, stamp));
    expect(result.entry).toMatchObject({ action: 'raiseMaxHp', subject: 'hp' });
    expect(hpOf(result.character)).toEqual({ current: 11, temp: 0, raised: 5 });
    expect(maxOf(result.character)).toBe(base + 5);
  });

  it('adds up when a second spell raises it', () => {
    const first = done(start, raiseMaxHp(start, indexOf(start), { amount: 5 }, stamp));
    const second = done(
      first.character,
      raiseMaxHp(first.character, indexOf(first.character), { amount: 10 }, stamp),
    );
    expect(hpOf(second.character).raised).toBe(15);
    expect(maxOf(second.character)).toBe(base + 15);
  });

  it('shows the raise in the maximum breakdown', () => {
    const raised = done(start, raiseMaxHp(start, indexOf(start), { amount: 5 }, stamp)).character;
    const steps = compute(raised, indexOf(raised), fifthEditionModule).breakdown['hp.max'];
    expect(steps).toContainEqual(
      expect.objectContaining({ kind: 'rule', rule: 'hitPointsRaised', change: 5 }),
    );
  });

  it('refuses an amount that is not a whole number from 1', () => {
    expect(refused(raiseMaxHp(start, indexOf(start), { amount: 0 }, stamp))).toMatchObject({
      code: 'badAmount',
    });
    expect(refused(raiseMaxHp(start, indexOf(start), { amount: 2.5 }, stamp))).toMatchObject({
      code: 'badAmount',
    });
  });

  it('brings a character at 0 hit points up, with its death saves reset', () => {
    const down = withTrackers(goldenA, {
      current: 0,
      success: 1,
      failure: 2,
    });
    const result = done(down, raiseMaxHp(down, indexOf(down), { amount: 5 }, stamp));
    expect(hpOf(result.character).current).toBe(5);
    expect(result.character.systemData.state.deathSaves).toEqual({
      success: 0,
      failure: 0,
      stable: false,
    });
  });
});

describe('CONT-76 the raised maximum ends', () => {
  const raised = done(start, raiseMaxHp(start, indexOf(start), { amount: 5 }, stamp)).character;

  it('a long rest takes it away and fills the maximum the character had', () => {
    const rested = done(raised, longRest(raised, indexOf(raised), stamp));
    expect(hpOf(rested.character)).toEqual({ current: base, temp: 0 });
    expect(maxOf(rested.character)).toBe(base);
  });

  it('a short rest leaves it', () => {
    const rested = shortRest(raised, indexOf(raised), {}, stamp);
    const after = rested.ok ? rested.character : raised;
    expect(hpOf(after).raised).toBe(5);
  });

  it('endMaxRaise takes it away and cuts the hit points to the old maximum', () => {
    const full = withTrackers(goldenA, { current: base });
    const up = done(full, raiseMaxHp(full, indexOf(full), { amount: 5 }, stamp)).character;
    expect(hpOf(up).current).toBe(base + 5);
    const ended = done(up, endMaxRaise(up, indexOf(up), stamp));
    expect(hpOf(ended.character)).toEqual({ current: base, temp: 0 });
  });

  it('endMaxRaise keeps the hit points that are under the old maximum', () => {
    const ended = done(raised, endMaxRaise(raised, indexOf(raised), stamp));
    expect(hpOf(ended.character)).toEqual({ current: 11, temp: 0 });
  });

  it('endMaxRaise is unchanged when nothing was raised', () => {
    expect(refused(endMaxRaise(start, indexOf(start), stamp))).toMatchObject({
      code: 'unchanged',
    });
  });

  it('damage takes the raised hit points like any other', () => {
    const hit = done(raised, applyDamage(raised, indexOf(raised), { amount: 4 }, stamp));
    expect(hpOf(hit.character).current).toBe(7);
    expect(maxOf(hit.character)).toBe(base + 5);
  });
});
