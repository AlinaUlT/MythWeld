import { compute, resourceUses, reverseEntry } from '@grimoire/engine';
import {
  fifthEditionModule,
  longRest,
  openFifthEditionCharacter,
  resourceRestore,
  resourceToSlot,
  resourceToSlotsOf,
  slotToResource,
  slotToResourceOf,
  spendSlot,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenC2024 } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import type { Ruleset } from '../src/import/frame.ts';
import { importedIndex } from './real.ts';

// CONT-92: Flexible Casting (SRD 5.1) and Font of Magic (SRD 5.2.1) turn spell slots and sorcery
// points into each other; SRD 5.2.1's Sorcerous Restoration gives points back. A level 5 Sorcerer
// has, from the class tables, 5 sorcery points and slots 4 / 3 / 2 (levels 1 / 2 / 3). The
// Creating Spell Slots table costs 2 / 3 / 5 / 6 / 7 points for levels 1 to 5; SRD 5.2.1 adds the
// least Sorcerer level 2 / 3 / 5 / 7 / 9. Restoration gives at most half the level, rounded down:
// 2 at level 5. Every expected number is worked out by hand from those, never from a run.

const PACK = { '2014': 'srd-2014', '2024': 'srd-2024' } as const;
const FIRST = { '2014': goldenC2014, '2024': goldenC2024 } as const;
const stamp = {
  id: '3f2b8c1d-9e4a-4b7c-8d6e-5a1f0c2b3d4e',
  at: '2026-12-04T21:00:00.000Z',
  by: { role: 'player' as const, name: 'Wren' },
};
const NEXT = { ...stamp, id: '4a3c9d2e-0f5b-4c8d-9e7f-6b2a1d3c4e5f' };

const built = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => {
    const result = buildEntities(ruleset);
    const replacing = Object.fromEntries(result.entities.map((entity) => [entity.id, entity]));
    return [ruleset, importedIndex(ruleset, replacing).index];
  }),
) as Record<Ruleset, never>;

interface Spent {
  level?: number;
  points?: number;
  restoration?: number;
  slots?: Record<string, number>;
  created?: Record<string, number>;
}

/** A Sorcerer (CHA 16) of `level`, with these points, slots and uses spent. */
function sorcerer(ruleset: Ruleset, spent: Spent = {}) {
  const { level = 5 } = spent;
  const base = FIRST[ruleset];
  const opened = openFifthEditionCharacter({
    ...base,
    abilities: { base: { str: 10, dex: 14, con: 12, int: 10, wis: 10, cha: 16 } },
    choices: {},
    systemData: {
      ...base.systemData,
      inventory: [],
      classes: [
        {
          id: `${PACK[ruleset]}:class/sorcerer`,
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
      state: {
        ...base.systemData.state,
        slotsSpent: spent.slots ?? {},
        ...(spent.created !== undefined && { slotsCreated: spent.created }),
      },
    },
    state: {
      ...base.state,
      resources: { sorceryPoints: spent.points ?? 0, sorcerousRestoration: spent.restoration ?? 0 },
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return opened.value;
}

describe.each(['2014', '2024'] as const)(
  'CONT-92 sorcery points and slots in SRD %s',
  (ruleset) => {
    const index = built[ruleset];
    const grants = (spent?: Spent) => compute(sorcerer(ruleset, spent), index, fifthEditionModule);

    it('names sorcery points for both conversions, with the SRD costs', () => {
      const { grants: reached } = grants();
      expect(slotToResourceOf(reached)).toEqual(['sorceryPoints']);
      const [made] = resourceToSlotsOf(reached);
      const costs = Object.fromEntries(
        Object.entries(made?.slots ?? {}).map(([level, price]) => [level, price?.cost]),
      );
      expect(costs).toEqual({ '1': 2, '2': 3, '3': 5, '4': 6, '5': 7 });
      const least = Object.fromEntries(
        Object.entries(made?.slots ?? {}).map(([level, price]) => [level, price?.minLevel]),
      );
      expect(least).toEqual(
        ruleset === '2024'
          ? { '1': 2, '2': 3, '3': 5, '4': 7, '5': 9 }
          : { '1': undefined, '2': undefined, '3': undefined, '4': undefined, '5': undefined },
      );
    });

    it('turns a level 2 slot into 2 points, in one entry that undoes whole', () => {
      const character = sorcerer(ruleset, { points: 3 });
      const result = slotToResource(
        character,
        index,
        { slot: { level: 2 }, resource: 'sorceryPoints' },
        stamp,
      );
      if (!result.ok) throw new Error(result.message);
      expect(result.entry).toMatchObject({ action: 'slotToResource', subject: 'sorceryPoints' });
      expect(result.entry.changes).toHaveLength(2);
      const after = result.character;
      expect(after.systemData.state.slotsSpent).toEqual({ '2': 1 });
      expect(after.state.resources).toMatchObject({ sorceryPoints: 1 });
      const uses = resourceUses(after, compute(after, index, fifthEditionModule), 'sorceryPoints');
      expect(uses).toMatchObject({ max: 5, spent: 1, left: 4 });
      const undone = reverseEntry(after, result.entry);
      if (!undone.ok) throw new Error(undone.message);
      expect(undone.character.systemData.state).toEqual(character.systemData.state);
      expect(undone.character.state).toEqual(character.state);
    });

    it('refuses a slot that would pass the maximum, and a slot none is left of', () => {
      expect(
        slotToResource(
          sorcerer(ruleset, { points: 1 }),
          index,
          { slot: { level: 3 }, resource: 'sorceryPoints' },
          stamp,
        ),
      ).toMatchObject({ ok: false, code: 'overMaximum', gain: 3, spent: 1 });
      expect(
        slotToResource(
          sorcerer(ruleset, { points: 4, slots: { '3': 2 } }),
          index,
          { slot: { level: 3 }, resource: 'sorceryPoints' },
          stamp,
        ),
      ).toMatchObject({ ok: false, code: 'noSlotLeft', max: 2, spent: 2 });
    });

    it('makes a level 3 slot for 5 points: 3 slots of level 3, one more than the table', () => {
      const character = sorcerer(ruleset);
      const result = resourceToSlot(
        character,
        index,
        { level: 3, resource: 'sorceryPoints' },
        stamp,
      );
      if (!result.ok) throw new Error(result.message);
      expect(result.entry).toMatchObject({ action: 'resourceToSlot', subject: '3' });
      expect(result.entry.changes).toHaveLength(2);
      const after = result.character;
      expect(after.systemData.state.slotsCreated).toEqual({ '3': 1 });
      expect(after.state.resources).toMatchObject({ sorceryPoints: 5 });
      const computed = compute(after, index, fifthEditionModule);
      expect(computed.values['spell.slots.level3']).toBe(3);
      expect(computed.breakdown['spell.slots.level3']?.map((step) => step.change)).toEqual([2, 1]);
      expect(computed.breakdown['spell.slots.level3']?.at(-1)).toMatchObject({
        kind: 'rule',
        rule: 'createdSlots',
      });
      // The made slot is spent like any other, three times in all.
      let now = after;
      for (const id of [stamp.id, NEXT.id, '5b4d0e3f-1a6c-4d9e-8f80-7c3b2e4d5f60']) {
        const spent = spendSlot(now, index, { slot: { level: 3 } }, { ...stamp, id });
        if (!spent.ok) throw new Error(spent.message);
        now = spent.character;
      }
      expect(spendSlot(now, index, { slot: { level: 3 } }, NEXT)).toMatchObject({
        ok: false,
        code: 'noSlotLeft',
        max: 3,
      });
      const undone = reverseEntry(after, result.entry);
      if (!undone.ok) throw new Error(undone.message);
      expect(undone.character.state).toEqual(character.state);
    });

    it('a made slot vanishes on a long rest', () => {
      const made = sorcerer(ruleset, { created: { '3': 1 }, slots: { '3': 1 }, points: 5 });
      const rested = longRest(made, index, stamp);
      if (!rested.ok) throw new Error(rested.message);
      expect(rested.character.systemData.state.slotsCreated).toEqual({});
      expect(rested.character.systemData.state.slotsSpent).toEqual({ '3': 0 });
      const computed = compute(rested.character, index, fifthEditionModule);
      expect(computed.values['spell.slots.level3']).toBe(2);
      expect(resourceUses(rested.character, computed, 'sorceryPoints')).toMatchObject({ spent: 0 });
    });

    it('refuses a slot that costs more than the points left, or no table has', () => {
      expect(
        resourceToSlot(
          sorcerer(ruleset, { points: 3 }),
          index,
          { level: 3, resource: 'sorceryPoints' },
          stamp,
        ),
      ).toMatchObject({ ok: false, code: 'notEnoughPoints', cost: 5, left: 2 });
      expect(
        resourceToSlot(sorcerer(ruleset), index, { level: 6, resource: 'sorceryPoints' }, stamp),
      ).toMatchObject({ ok: false, code: 'noSuchSlot', level: 6 });
      expect(
        resourceToSlot(sorcerer(ruleset), index, { level: 3, resource: 'luck' }, stamp),
      ).toMatchObject({ ok: false, code: 'notOffered', resource: 'luck' });
    });

    it('level 4 costs 6 points: more than the 5 a level 5 Sorcerer has', () => {
      const result = resourceToSlot(
        sorcerer(ruleset),
        index,
        { level: 4, resource: 'sorceryPoints' },
        stamp,
      );
      expect(result).toMatchObject(
        ruleset === '2024'
          ? { ok: false, code: 'levelTooLow', need: 7, have: 5 }
          : { ok: false, code: 'notEnoughPoints', cost: 6, left: 5 },
      );
    });
  },
);

describe('CONT-92 the least Sorcerer level (SRD 5.2.1 only)', () => {
  it('a level 4 Sorcerer cannot make a level 3 slot: the table says level 5', () => {
    // 4 points at level 4 (the class table), so only the least level can refuse first.
    expect(
      resourceToSlot(
        sorcerer('2024', { level: 4 }),
        built['2024'],
        { level: 3, resource: 'sorceryPoints' },
        stamp,
      ),
    ).toMatchObject({ ok: false, code: 'levelTooLow', need: 5, have: 4 });
  });

  it('a level 3 Sorcerer makes a level 2 slot for 3 points (least level 3)', () => {
    const result = resourceToSlot(
      sorcerer('2024', { level: 3 }),
      built['2024'],
      { level: 2, resource: 'sorceryPoints' },
      stamp,
    );
    if (!result.ok) throw new Error(result.message);
    expect(result.character.state.resources).toMatchObject({ sorceryPoints: 3 });
  });
});

describe('CONT-92 Sorcerous Restoration (SRD 5.2.1 level 5)', () => {
  const index = built['2024'];

  it('gives back 2 of 5 spent points, half of level 5 rounded down, and spends its use', () => {
    const character = sorcerer('2024', { points: 5 });
    const result = resourceRestore(character, index, { resource: 'sorceryPoints' }, stamp);
    if (!result.ok) throw new Error(result.message);
    expect(result.entry).toMatchObject({ action: 'resourceRestore', subject: 'sorceryPoints' });
    expect(result.entry.changes).toHaveLength(2);
    expect(result.character.state.resources).toMatchObject({
      sorceryPoints: 3,
      sorcerousRestoration: 1,
    });
    const undone = reverseEntry(result.character, result.entry);
    if (!undone.ok) throw new Error(undone.message);
    expect(undone.character.state).toEqual(character.state);
  });

  it('gives back only what is spent: 1 point', () => {
    const result = resourceRestore(
      sorcerer('2024', { points: 1 }),
      index,
      { resource: 'sorceryPoints' },
      stamp,
    );
    if (!result.ok) throw new Error(result.message);
    expect(result.character.state.resources).toMatchObject({ sorceryPoints: 0 });
  });

  it('is refused once its use is spent, with no point spent, and in SRD 5.1', () => {
    expect(
      resourceRestore(
        sorcerer('2024', { points: 5, restoration: 1 }),
        index,
        { resource: 'sorceryPoints' },
        stamp,
      ),
    ).toMatchObject({ ok: false, code: 'noUseLeft', uses: 'sorcerousRestoration' });
    expect(
      resourceRestore(sorcerer('2024'), index, { resource: 'sorceryPoints' }, stamp),
    ).toMatchObject({ ok: false, code: 'nothingSpent' });
    expect(
      resourceRestore(
        sorcerer('2014', { points: 5 }),
        built['2014'],
        { resource: 'sorceryPoints' },
        stamp,
      ),
    ).toMatchObject({ ok: false, code: 'notOffered' });
  });

  it('is not offered to a level 4 Sorcerer: the feature starts at level 5', () => {
    expect(
      resourceRestore(
        sorcerer('2024', { level: 4, points: 4 }),
        index,
        { resource: 'sorceryPoints' },
        stamp,
      ),
    ).toMatchObject({ ok: false, code: 'notOffered' });
  });
});
