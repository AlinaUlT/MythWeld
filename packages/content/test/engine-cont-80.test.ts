import { compute, resourceUses, reverseEntry } from '@grimoire/engine';
import {
  fifthEditionModule,
  openFifthEditionCharacter,
  slotRegainsOf,
  slotToUse,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenC2024 } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import type { Ruleset } from '../src/import/frame.ts';
import { importedIndex } from './real.ts';

// CONT-80: SRD 5.2.1's Font of Inspiration lets a Bard expend a spell slot to regain one expended
// use of Bardic Inspiration; SRD 5.1's says nothing of slots. A level 5 Bard with CHA 16 (+3) has 3
// uses (max(1, +3)) and, from the class table, four level 1 slots, three of level 2 and two of
// level 3. The numbers below are worked out by hand from those, never from a run.

const PACK = { '2014': 'srd-2014', '2024': 'srd-2024' } as const;
const FIRST = { '2014': goldenC2014, '2024': goldenC2024 } as const;
const stamp = {
  id: '3f2b8c1d-9e4a-4b7c-8d6e-5a1f0c2b3d4e',
  at: '2026-12-04T21:00:00.000Z',
  by: { role: 'player' as const, name: 'Wren' },
};

const built = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => {
    const result = buildEntities(ruleset);
    const replacing = Object.fromEntries(result.entities.map((entity) => [entity.id, entity]));
    return [ruleset, importedIndex(ruleset, replacing).index];
  }),
) as Record<Ruleset, never>;

/** A level 5 Bard with CHA 16, with these uses and slots spent. */
function bard(ruleset: Ruleset, spent: { uses?: number; slots?: Record<string, number> } = {}) {
  const pack = PACK[ruleset];
  const base = FIRST[ruleset];
  const opened = openFifthEditionCharacter({
    ...base,
    abilities: { base: { str: 10, dex: 14, con: 12, int: 10, wis: 10, cha: 16 } },
    choices: {},
    systemData: {
      ...base.systemData,
      classes: [{ id: `${pack}:class/bard`, level: 5, hp: ['max', 'avg', 'avg', 'avg', 'avg'] }],
      state: {
        ...base.systemData.state,
        slotsSpent: spent.slots ?? {},
      },
    },
    state: { ...base.state, resources: { bardicInspiration: spent.uses ?? 0 } },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return opened.value;
}

describe('CONT-80 a spell slot regains a use of Bardic Inspiration', () => {
  it('SRD 5.2.1 names the resource; SRD 5.1 names none', () => {
    const named = (ruleset: Ruleset) =>
      slotRegainsOf(compute(bard(ruleset), built[ruleset], fifthEditionModule).grants);
    expect(named('2024')).toEqual(['bardicInspiration']);
    expect(named('2014')).toEqual([]);
  });

  it('spends one level 1 slot and gives back one of 3 uses, in one entry that undoes whole', () => {
    const character = bard('2024', { uses: 2 });
    const result = slotToUse(
      character,
      built['2024'],
      { slot: { level: 1 }, resource: 'bardicInspiration' },
      stamp,
    );
    if (!result.ok) throw new Error(result.message);
    expect(result.entry).toMatchObject({ action: 'slotToUse', subject: 'bardicInspiration' });
    expect(result.entry.changes).toHaveLength(2);
    const after = result.character;
    expect(after.systemData.state.slotsSpent).toEqual({ '1': 1 });
    expect(after.state.resources).toEqual({ bardicInspiration: 1 });
    const uses = resourceUses(
      after,
      compute(after, built['2024'], fifthEditionModule),
      'bardicInspiration',
    );
    expect(uses).toMatchObject({ max: 3, spent: 1, left: 2 });
    const undone = reverseEntry(after, result.entry);
    if (!undone.ok) throw new Error(undone.message);
    expect(undone.character.systemData.state).toEqual(character.systemData.state);
    expect(undone.character.state).toEqual(character.state);
  });

  it('gives a use back with a level 3 slot as well (any slot level)', () => {
    const result = slotToUse(
      bard('2024', { uses: 3 }),
      built['2024'],
      { slot: { level: 3 }, resource: 'bardicInspiration' },
      stamp,
    );
    if (!result.ok) throw new Error(result.message);
    expect(result.character.systemData.state.slotsSpent).toEqual({ '3': 1 });
    expect(result.character.state.resources).toEqual({ bardicInspiration: 2 });
  });

  it('is refused, and changes nothing, when no use is spent', () => {
    const result = slotToUse(
      bard('2024'),
      built['2024'],
      { slot: { level: 1 }, resource: 'bardicInspiration' },
      stamp,
    );
    expect(result).toMatchObject({ ok: false, code: 'noUseSpent' });
  });

  it('is refused when no slot of that level is left: both level 3 slots are spent', () => {
    const result = slotToUse(
      bard('2024', { uses: 1, slots: { '3': 2 } }),
      built['2024'],
      { slot: { level: 3 }, resource: 'bardicInspiration' },
      stamp,
    );
    expect(result).toMatchObject({ ok: false, code: 'noSlotLeft', max: 2, spent: 2 });
  });

  it('is refused for a resource no grant lets a slot regain, and in SRD 5.1', () => {
    expect(
      slotToUse(
        bard('2024', { uses: 1 }),
        built['2024'],
        { slot: { level: 1 }, resource: 'luck' },
        stamp,
      ),
    ).toMatchObject({ ok: false, code: 'notOffered', resource: 'luck' });
    expect(
      slotToUse(
        bard('2014', { uses: 1 }),
        built['2014'],
        { slot: { level: 1 }, resource: 'bardicInspiration' },
        stamp,
      ),
    ).toMatchObject({ ok: false, code: 'notOffered' });
  });
});
