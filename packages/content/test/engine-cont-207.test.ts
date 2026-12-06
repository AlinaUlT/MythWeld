import { compute } from '@grimoire/engine';
import {
  castSpell,
  fifthEditionModule,
  fifthEditionSpells,
  longRest,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2024 } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-207: SRD 5.2.1's invocation options that give a spell, a sense or a speed. Each spell is
// the one the option's own text names (the pinned invocation file, CONT-183). At level 5 a Warlock
// has the Pact slots of the SRD 5.2.1 table; the casts below need none: "without expending a
// spell slot". Water Breathing is "once", regained at a Long Rest.

const stamp = {
  id: '3f2b8c1d-9e4a-4b7c-8d6e-5a1f0c2b3d4e',
  at: '2026-12-06T12:00:00.000Z',
  by: { role: 'player' as const, name: 'Wren' },
};
const built = buildEntities('2024');
const index = importedIndex(
  '2024',
  Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
).index;

const feature = (slug: string) => `srd-2024:feature/${slug}`;
const spell = (slug: string) => `srd-2024:spell/${slug}`;

/** The options of the row that give a spell, with the spell each one names. */
const SPELLS: readonly (readonly [string, string])[] = [
  ['eldritch-invocation-armor-of-shadows', 'mage-armor'],
  ['eldritch-invocation-ascendant-step', 'levitate'],
  ['eldritch-invocation-fiendish-vigor', 'false-life'],
  ['eldritch-invocation-mask-of-many-faces', 'disguise-self'],
  ['eldritch-invocation-master-of-myriad-forms', 'alter-self'],
  ['eldritch-invocation-misty-visions', 'silent-image'],
  ['eldritch-invocation-one-with-shadows', 'invisibility'],
  ['eldritch-invocation-otherworldly-leap', 'jump'],
  ['eldritch-invocation-pact-of-the-chain', 'find-familiar'],
  ['eldritch-invocation-visions-of-distant-realms', 'arcane-eye'],
  ['eldritch-invocation-whispers-of-the-grave', 'speak-with-dead'],
];

function warlock(level: number, invocations: readonly string[]) {
  const opened = openFifthEditionCharacter({
    ...goldenC2024,
    choices: {},
    systemData: {
      ...goldenC2024.systemData,
      inventory: [],
      feats: invocations.map((slug) => ({ id: feature(slug) })),
      classes: [
        {
          id: 'srd-2024:class/warlock',
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 4)),
        },
      ],
      state: { ...goldenC2024.systemData.state, slotsSpent: {}, pactSlotsSpent: 0 },
    },
    state: { ...goldenC2024.state, resources: {} },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return opened.value;
}

describe('CONT-207 SRD 5.2.1 invocation options with mechanics', () => {
  it.each(SPELLS)('%s lets a Warlock cast %s at will', (slug, spellSlug) => {
    const all = warlock(15, [slug]);
    const { granted } = fifthEditionSpells(all, compute(all, index, fifthEditionModule));
    expect(granted.map(({ spell: id, cast }) => [id, cast])).toEqual([
      [spell(spellSlug), 'atWill'],
    ]);
  });

  it('casts an at-will spell with no slot and no use', () => {
    const start = warlock(5, ['eldritch-invocation-armor-of-shadows']);
    const result = castSpell(
      start,
      index,
      {
        spell: spell('mage-armor'),
        grant: `${feature('eldritch-invocation-armor-of-shadows')}#mage-armor`,
      },
      stamp,
    );
    if (!result.ok) throw new Error(result.message);
    expect(result.character.systemData.state.pactSlotsSpent).toBe(0);
    expect(result.character.state.resources).toEqual({});
  });

  it('casts Water Breathing once, and the Long Rest gives the cast back', () => {
    const grant = {
      spell: spell('water-breathing'),
      grant: `${feature('eldritch-invocation-gift-of-the-depths')}#water-breathing`,
    };
    const first = castSpell(
      warlock(5, ['eldritch-invocation-gift-of-the-depths']),
      index,
      grant,
      stamp,
    );
    if (!first.ok) throw new Error(first.message);
    expect(first.character.state.resources).toEqual({ giftOfTheDepths: 1 });
    expect(castSpell(first.character, index, grant, stamp)).toMatchObject({
      ok: false,
      code: 'noUseLeft',
    });
    const rested = longRest(first.character, index, stamp);
    if (!rested.ok) throw new Error(rested.message);
    expect(castSpell(rested.character, index, grant, stamp).ok).toBe(true);
  });

  it('Gift of the Depths gives a Swim Speed equal to the Speed; nothing without it', () => {
    const run = (list: string[]) => {
      const start = warlock(5, list);
      return compute(
        {
          ...start,
          systemData: {
            ...start.systemData,
            species: { id: 'srd-2024:species/human', size: 'medium' },
          },
        },
        index,
        fifthEditionModule,
      ).values;
    };
    const walk = Number(run([])['speed.walk']);
    expect(walk).toBeGreaterThan(0);
    expect(run([])['speed.swim']).toBe(0);
    expect(run(['eldritch-invocation-gift-of-the-depths'])['speed.swim']).toBe(walk);
  });

  it('Witch Sight gives Truesight 30 feet; nothing without it', () => {
    const sight = (list: string[]) =>
      compute(warlock(15, list), index, fifthEditionModule).values['senses.truesight'];
    expect(sight([])).toBe(0);
    expect(sight(['eldritch-invocation-witch-sight'])).toBe(30);
  });
});
