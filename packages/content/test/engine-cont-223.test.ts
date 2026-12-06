import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  fifthEditionModule,
  openFifthEditionCharacter,
  openFifthEditionPack,
  recoverSlots,
  slotRecoveriesOf,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-223: spent slots come back after a Short Rest, up to a budget. SRD 5.2.1 (5e-database
// e6edf9a, `2024/5e-SRD-Features.json`): Arcane Recovery, "The spell slots can have a combined
// level equal to no more than half your Wizard level (round up), and none of the slots can be level
// 6 or higher. ... if you're a level 4 Wizard, you can recover up to two levels' worth ... Once you
// use this feature, you can't do so again until you finish a Long Rest."; Natural Recovery, "up to
// half your Druid level (round up), and none of them can be level 6+. ... if you're a level 6
// Druid, you can recover up to three levels' worth". SRD 5.1 (`2014/5e-SRD-Features.json`): the
// same numbers, "none of the slots can be 6th level or higher".

function indexOf(year: '2014' | '2024') {
  const built = buildEntities(year);
  const { entities: _mini, ...header } = year === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({ ...header, entities: built.entities });
  if (!opened.ok) throw new Error(opened.message);
  return loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;
}
const index2024 = indexOf('2024');
const index2014 = indexOf('2014');

const stamp = {
  id: '3f2b8c1d-9e4a-4b7c-8d6e-5a1f0c2b3d4e',
  at: '2026-12-06T12:00:00.000Z',
  by: { role: 'player' as const, name: 'Wren' },
};

function caster(
  klass: string,
  level: number,
  spent: Record<string, number>,
  options: { subclass?: string; used?: Record<string, number>; ruleset?: '2014' | '2024' } = {},
) {
  const year = options.ruleset ?? '2024';
  const made = openFifthEditionCharacter({
    ...goldenB,
    state: { ...goldenB.state, resources: options.used ?? {} },
    systemData: {
      ...goldenB.systemData,
      classes: [
        {
          id: `srd-${year}:class/${klass}`,
          ...(options.subclass === undefined ? {} : { subclass: options.subclass }),
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
      state: { ...goldenB.systemData.state, slotsSpent: spent },
    },
  } as never);
  if (!made.ok) throw new Error(made.message);
  return made.value;
}
const land = 'srd-2024:subclass/circle-of-the-land';
const offerOf = (character: ReturnType<typeof caster>, index = index2024) =>
  slotRecoveriesOf(character, compute(character, index, fifthEditionModule));

describe('CONT-223 what Arcane Recovery offers', () => {
  it('is half the Wizard level rounded up, with no slot above level 5', () => {
    expect(offerOf(caster('wizard', 4, {}))[0]).toMatchObject({
      resource: 'arcaneRecovery',
      budget: 2,
      maxLevel: 5,
      ready: true,
      slots: [],
    });
    expect(offerOf(caster('wizard', 5, {}))[0]?.budget).toBe(3);
    expect(offerOf(caster('wizard', 11, {}))[0]?.budget).toBe(6);
  });

  it('lists the spent slots up to level 5 only, with the count spent', () => {
    const offer = offerOf(caster('wizard', 11, { '1': 2, '3': 1, '6': 1 }))[0];
    expect(offer?.slots).toEqual([
      { level: 1, spent: 2 },
      { level: 3, spent: 1 },
    ]);
  });

  it('is not ready once its use is spent, and is absent for another class', () => {
    expect(
      offerOf(caster('wizard', 4, { '1': 1 }, { used: { arcaneRecovery: 1 } }))[0]?.ready,
    ).toBe(false);
    expect(offerOf(caster('cleric', 4, { '1': 1 }))).toEqual([]);
  });

  it('is the same in SRD 5.1', () => {
    const offer = offerOf(caster('wizard', 4, { '2': 1 }, { ruleset: '2014' }), index2014)[0];
    expect(offer).toMatchObject({ resource: 'arcaneRecovery', budget: 2, maxLevel: 5 });
  });
});

describe('CONT-223 what Natural Recovery offers', () => {
  it('is absent before Druid level 6, and then half the level rounded up', () => {
    expect(offerOf(caster('druid', 5, { '1': 1 }, { subclass: land }))).toEqual([]);
    expect(offerOf(caster('druid', 6, { '1': 1 }, { subclass: land }))[0]).toMatchObject({
      resource: 'naturalRecoverySlots',
      budget: 3,
      maxLevel: 5,
    });
    expect(offerOf(caster('druid', 7, {}, { subclass: land }))[0]?.budget).toBe(4);
  });

  it('keeps its own use apart from the free cast', () => {
    const offer = offerOf(
      caster('druid', 6, { '1': 1 }, { subclass: land, used: { naturalRecovery: 1 } }),
    )[0];
    expect(offer?.ready).toBe(true);
  });
});

describe('CONT-223 giving slots back', () => {
  it('gives back two level 1 slots to a Wizard 4, spends the use, in one entry', () => {
    const wizard = caster('wizard', 4, { '1': 3, '2': 1 });
    const made = recoverSlots(
      wizard,
      index2024,
      { resource: 'arcaneRecovery', slots: { '1': 2 } },
      stamp,
    );
    if (!made.ok) throw new Error(made.message);
    expect(made.character.systemData.state.slotsSpent).toEqual({ '1': 1, '2': 1 });
    expect(made.character.state.resources).toEqual({ arcaneRecovery: 1 });
    expect(made.entry.changes).toHaveLength(2);
    expect(made.entry.action).toBe('recoverSlots');
  });

  it('gives back one level 2 slot to a Wizard 4, and a level 3 and a level 2 to a Druid 6', () => {
    const one = recoverSlots(
      caster('wizard', 4, { '2': 1 }),
      index2024,
      { resource: 'arcaneRecovery', slots: { '2': 1 } },
      stamp,
    );
    expect(one.ok).toBe(true);
    const druid = caster('druid', 6, { '2': 1, '3': 1 }, { subclass: land });
    const made = recoverSlots(
      druid,
      index2024,
      { resource: 'naturalRecoverySlots', slots: { '3': 1 } },
      stamp,
    );
    if (!made.ok) throw new Error(made.message);
    expect(made.character.systemData.state.slotsSpent).toEqual({ '2': 1, '3': 0 });
    expect(made.character.state.resources).toEqual({ naturalRecoverySlots: 1 });
  });

  it('refuses slots that add up past the budget: level 3 for a Wizard 4', () => {
    const wizard = caster('wizard', 4, { '1': 3, '2': 1 });
    expect(
      recoverSlots(
        wizard,
        index2024,
        { resource: 'arcaneRecovery', slots: { '1': 1, '2': 1 } },
        stamp,
      ),
    ).toMatchObject({ ok: false, code: 'overBudget', total: 3, budget: 2 });
  });

  it('refuses a slot of level 6 or more even when the budget allows it', () => {
    const wizard = caster('wizard', 11, { '6': 1 });
    expect(
      recoverSlots(wizard, index2024, { resource: 'arcaneRecovery', slots: { '6': 1 } }, stamp),
    ).toMatchObject({ ok: false, code: 'aboveLevel', level: 6, max: 5 });
  });

  it('refuses more slots than are spent, a bad count, nothing, and a second recovery', () => {
    const wizard = caster('wizard', 4, { '1': 1 });
    const ask = (slots: Record<string, number>) =>
      recoverSlots(wizard, index2024, { resource: 'arcaneRecovery', slots }, stamp);
    expect(ask({ '1': 2 })).toMatchObject({ ok: false, code: 'notSpent', spent: 1, count: 2 });
    expect(ask({ '1': 0.5 })).toMatchObject({ ok: false, code: 'badCount' });
    expect(ask({ '1': -1 })).toMatchObject({ ok: false, code: 'badCount' });
    expect(ask({})).toMatchObject({ ok: false, code: 'nothingChosen' });
    const used = caster('wizard', 4, { '1': 1 }, { used: { arcaneRecovery: 1 } });
    expect(
      recoverSlots(used, index2024, { resource: 'arcaneRecovery', slots: { '1': 1 } }, stamp),
    ).toMatchObject({ ok: false, code: 'noUseLeft' });
  });

  it('refuses a resource no grant names', () => {
    expect(
      recoverSlots(
        caster('cleric', 4, { '1': 1 }),
        index2024,
        { resource: 'arcaneRecovery', slots: { '1': 1 } },
        stamp,
      ),
    ).toMatchObject({ ok: false, code: 'notOffered' });
  });
});
