import { compute, endedToggles, loadContentIndex, setToggle } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenA } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014 } from '../src/index.ts';

// CONT-215: a switch that spends a resource when it is turned on and ends after a time, on the real
// built SRD 5.1 pack: Elemental Affinity's resistance costs 1 sorcery point and lasts 1 hour
// (SRD 5.1, Draconic Bloodline, Elemental Affinity: "spend 1 sorcery point to gain resistance to
// that damage type for 1 hour"). A level 6 sorcerer has 6 sorcery points (the Sorcerer table).

const built = buildEntities('2014');
const { entities: _mini, ...header } = srd2014;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const PART = 'srd-2014:feature/dragon-ancestor-red-fire-damage#elemental-affinity-resistance';
const stamp = {
  id: '3f2b8c1d-9e4a-4b7c-8d6e-5a1f0c2b3d4e',
  at: '2026-12-06T12:00:00.000Z',
  by: { role: 'player' as const, name: 'Wren' },
};

function sorcerer(level: number, spent: number): FifthEditionCharacter {
  return withTrackers(
    goldenA,
    { resources: { sorceryPoints: spent } },
    {
      choices: {
        ...goldenA.choices,
        'srd-2014:feature/dragon-ancestor#subfeatures': [
          'srd-2014:feature/dragon-ancestor-red-fire-damage',
        ],
      },
      systemData: {
        ...goldenA.systemData,
        classes: [
          {
            id: 'srd-2014:class/sorcerer',
            subclass: 'srd-2014:subclass/draconic',
            level,
            hp: ['max', ...Array.from({ length: level - 1 }, () => 4)],
          },
        ],
      },
    },
  );
}

const run = (character: FifthEditionCharacter) => compute(character, index, fifthEditionModule);

describe('CONT-215 Elemental Affinity spends a point and ends after an hour', () => {
  it('turns on: spends 1 sorcery point, stores the end 60 minutes later, gives resistance', () => {
    const character = sorcerer(6, 0);
    const result = setToggle(character, run(character), { part: PART, on: true }, stamp);
    if (!result.ok) throw new Error(result.message);
    expect(result.character.state.resources.sorceryPoints).toBe(1);
    expect(result.character.state.toggleEnds).toEqual({ [PART]: '2026-12-06T13:00:00.000Z' });
    expect(result.character.state.toggles[PART]).toBe(true);
    expect(run(result.character).values['defenses.resist.fire']).toBe(1);
  });

  it('is refused with no point left, and changes nothing', () => {
    const character = sorcerer(6, 6);
    const result = setToggle(character, run(character), { part: PART, on: true }, stamp);
    expect(result).toMatchObject({ ok: false, code: 'notEnough', key: 'sorceryPoints', left: 0 });
  });

  it('turns off: removes the end, gives the point back to nobody', () => {
    const character = sorcerer(6, 0);
    const on = setToggle(character, run(character), { part: PART, on: true }, stamp);
    if (!on.ok) throw new Error(on.message);
    const off = setToggle(on.character, run(on.character), { part: PART, on: false }, stamp);
    if (!off.ok) throw new Error(off.message);
    expect(off.character.state.toggles[PART]).toBe(false);
    expect(off.character.state.resources.sorceryPoints).toBe(1);
    expect(off.character.state.toggleEnds?.[PART]).toBeUndefined();
    expect(run(off.character).values['defenses.resist.fire'] ?? 0).toBe(0);
  });

  it('lists the switches whose end has come, and no other', () => {
    const character = sorcerer(6, 0);
    const on = setToggle(character, run(character), { part: PART, on: true }, stamp);
    if (!on.ok) throw new Error(on.message);
    expect(endedToggles(on.character, '2026-12-06T12:59:59.000Z')).toEqual([]);
    expect(endedToggles(on.character, '2026-12-06T13:00:00.000Z')).toEqual([PART]);
    expect(endedToggles(character, '2027-01-01T00:00:00.000Z')).toEqual([]);
  });
});
