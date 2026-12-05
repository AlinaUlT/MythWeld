import { compute, reverseEntry } from '@grimoire/engine';
import {
  castSpell,
  fifthEditionModule,
  fifthEditionSpells,
  longRest,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-87: SRD 5.1's invocations cast a spell at will, or once with a Pact slot until a long rest.
// The Warlock table gives 2 Pact slots of level 1 at level 2, and 2 of level 3 at level 5. Armor of
// Shadows names mage armor (level 1); Thief of Five Fates names bane (level 1); Mire the Mind names
// slow (level 3); Sign of Ill Omen names bestow curse (level 3). Every number is worked out by hand
// from those, never from a run.

const stamp = {
  id: '3f2b8c1d-9e4a-4b7c-8d6e-5a1f0c2b3d4e',
  at: '2026-12-05T12:00:00.000Z',
  by: { role: 'player' as const, name: 'Wren' },
};
const built = buildEntities('2014');
const index = importedIndex(
  '2014',
  Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
).index;

const feature = (slug: string) => `srd-2014:feature/eldritch-invocation-${slug}`;
const spell = (slug: string) => `srd-2014:spell/${slug}`;

/** A Warlock (CHA 16) of `level` with these invocations, and this many Pact slots spent. */
function warlock(level: number, invocations: readonly string[], pactSpent = 0) {
  const opened = openFifthEditionCharacter({
    ...goldenC2014,
    abilities: { base: { str: 10, dex: 14, con: 12, int: 10, wis: 10, cha: 16 } },
    choices: {},
    systemData: {
      ...goldenC2014.systemData,
      inventory: [],
      feats: invocations.map((slug) => ({ id: feature(slug) })),
      classes: [
        {
          id: 'srd-2014:class/warlock',
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
      state: { ...goldenC2014.systemData.state, slotsSpent: {}, pactSlotsSpent: pactSpent },
    },
    state: { ...goldenC2014.state, resources: {} },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return opened.value;
}

const cast = (character: ReturnType<typeof warlock>, slug: string, spellSlug: string) =>
  castSpell(
    character,
    index,
    { spell: spell(spellSlug), grant: `${feature(slug)}#${spellSlug}` },
    stamp,
  );

describe('CONT-87 a spell a feature gives, cast at will or with a Pact slot', () => {
  it('lists each invocation spell with how it is cast', () => {
    const all = warlock(5, ['armor-of-shadows', 'thief-of-five-fates']);
    const { granted } = fifthEditionSpells(all, compute(all, index, fifthEditionModule));
    expect(granted.map(({ spell: id, cast: how }) => [id, how])).toEqual([
      [spell('mage-armor'), 'atWill'],
      [spell('bane'), 'pactSlot'],
    ]);
  });

  it('casts an at-will spell with no slot and no use, as often as the person likes', () => {
    const start = warlock(5, ['armor-of-shadows']);
    const first = cast(start, 'armor-of-shadows', 'mage-armor');
    if (!first.ok) throw new Error(first.message);
    expect(first.character.systemData.state.pactSlotsSpent).toBe(0);
    expect(first.character.state.resources).toEqual({});
    const second = cast(first.character, 'armor-of-shadows', 'mage-armor');
    expect(second.ok || second.code === 'unchanged').toBe(true);
  });

  it('casts bane once with a Pact slot: a use and a slot in one entry, undone whole', () => {
    const start = warlock(5, ['thief-of-five-fates']);
    const result = cast(start, 'thief-of-five-fates', 'bane');
    if (!result.ok) throw new Error(result.message);
    expect(result.character.systemData.state.pactSlotsSpent).toBe(1);
    expect(result.character.state.resources).toEqual({ thiefOfFiveFates: 1 });
    const undone = reverseEntry(result.character, result.entry);
    if (!undone.ok) throw new Error(undone.message);
    expect(undone.character.systemData.state).toEqual(start.systemData.state);
    expect(undone.character.state).toEqual(start.state);
  });

  it('refuses a second cast until a long rest, and gives the use back at the rest', () => {
    const first = cast(warlock(5, ['thief-of-five-fates']), 'thief-of-five-fates', 'bane');
    if (!first.ok) throw new Error(first.message);
    const again = cast(first.character, 'thief-of-five-fates', 'bane');
    expect(again).toMatchObject({ ok: false, code: 'noUseLeft', max: 1, spent: 1 });
    const rested = longRest(first.character, index, stamp);
    if (!rested.ok) throw new Error(rested.message);
    expect(rested.character.state.resources).toEqual({ thiefOfFiveFates: 0 });
    expect(rested.character.systemData.state.pactSlotsSpent).toBe(0);
    expect(cast(rested.character, 'thief-of-five-fates', 'bane').ok).toBe(true);
  });

  it('refuses when both Pact slots are spent, with the use untouched', () => {
    const spent = warlock(5, ['thief-of-five-fates'], 2);
    expect(cast(spent, 'thief-of-five-fates', 'bane')).toMatchObject({
      ok: false,
      code: 'noSlotLeft',
      max: 2,
      spent: 2,
    });
  });

  it('refuses a Pact slot below the spell: slow at level 2 (slot level 1), not at level 5', () => {
    const low = warlock(2, ['mire-the-mind']);
    expect(cast(low, 'mire-the-mind', 'slow')).toMatchObject({
      ok: false,
      code: 'slotTooLow',
      slotLevel: 1,
      spellLevel: 3,
    });
    const high = warlock(5, ['mire-the-mind']);
    const result = cast(high, 'mire-the-mind', 'slow');
    if (!result.ok) throw new Error(result.message);
    expect(result.character.state.resources).toEqual({ mireTheMind: 1 });
  });

  it('gives Sign of Ill Omen its own use, apart from the others', () => {
    const start = warlock(5, ['thief-of-five-fates', 'sign-of-ill-omen']);
    const first = cast(start, 'thief-of-five-fates', 'bane');
    if (!first.ok) throw new Error(first.message);
    const second = cast(first.character, 'sign-of-ill-omen', 'bestow-curse');
    if (!second.ok) throw new Error(second.message);
    expect(second.character.state.resources).toEqual({ thiefOfFiveFates: 1, signOfIllOmen: 1 });
    expect(second.character.systemData.state.pactSlotsSpent).toBe(2);
  });

  it('names all nine invocations with the right spell and way to cast it', () => {
    const table: Array<[string, string, 'atWill' | 'pactSlot']> = [
      ['armor-of-shadows', 'mage-armor', 'atWill'],
      ['beast-speech', 'speak-with-animals', 'atWill'],
      ['eldritch-sight', 'detect-magic', 'atWill'],
      ['fiendish-vigor', 'false-life', 'atWill'],
      ['mask-of-many-faces', 'disguise-self', 'atWill'],
      ['misty-visions', 'silent-image', 'atWill'],
      ['thief-of-five-fates', 'bane', 'pactSlot'],
      ['mire-the-mind', 'slow', 'pactSlot'],
      ['sign-of-ill-omen', 'bestow-curse', 'pactSlot'],
    ];
    for (const [slug, spellSlug, how] of table) {
      const one = warlock(5, [slug]);
      const { granted } = fifthEditionSpells(one, compute(one, index, fifthEditionModule));
      expect(granted, slug).toMatchObject([{ spell: spell(spellSlug), cast: how }]);
    }
  });
});
