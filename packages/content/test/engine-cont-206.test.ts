import {
  compute,
  markDepleted,
  recoveredOn,
  regainByDepletion,
  regainResource,
} from '@grimoire/engine';
import { fifthEditionModule, openFifthEditionCharacter } from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/characters-2014.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-206: a last-use die that ended a staff (a 1 on the Staff of Fire or Power, from the item
// text of the SRDs) is stored on the character, and goes when a use is back.

const stamp = {
  id: '3f2b8c1d-9e4a-4b7c-8d6e-5a1f0c2b3d4e',
  at: '2026-12-05T12:00:00.000Z',
  by: { role: 'player' as const, name: 'Wren' },
};
const built = buildEntities('2014');
const { index } = importedIndex(
  '2014',
  Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
);

function holding(slug: string, key: string, depleted?: Record<string, 'destroyed' | 'stripped'>) {
  const opened = openFifthEditionCharacter({
    ...goldenA,
    state: {
      ...goldenA.state,
      resources: { [key]: 10 },
      ...(depleted !== undefined && { depleted }),
    },
    systemData: {
      ...goldenA.systemData,
      inventory: [
        {
          uid: '5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b00',
          itemId: `srd-2014:item/${slug}`,
          qty: 1,
          equipped: true,
          attuned: true,
        },
      ],
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  const character = opened.value;
  return { character, computed: compute(character, index as never, fifthEditionModule) };
}

describe('CONT-206 the end of a staff is remembered', () => {
  it('stores a rolled 1 as destroyed on Fire and as stripped on Power', () => {
    const fire = holding('staff-of-fire', 'staffOfFire');
    const result = markDepleted(
      fire.character,
      fire.computed,
      { key: 'staffOfFire', face: 1 },
      stamp,
    );
    if (!result.ok) throw new Error(result.message);
    expect(result.character.state.depleted).toEqual({ staffOfFire: 'destroyed' });
    const power = holding('staff-of-power', 'staffOfPower');
    const stripped = markDepleted(
      power.character,
      power.computed,
      { key: 'staffOfPower', face: 1 },
      stamp,
    );
    if (!stripped.ok) throw new Error(stripped.message);
    expect(stripped.character.state.depleted).toEqual({ staffOfPower: 'stripped' });
  });

  it('refuses a face that ends nothing (10), a regain face (20), and a mark already there', () => {
    const power = holding('staff-of-power', 'staffOfPower');
    for (const face of [10, 20]) {
      expect(
        markDepleted(power.character, power.computed, { key: 'staffOfPower', face }, stamp),
      ).toMatchObject({ ok: false, code: 'notARoll' });
    }
    const marked = holding('staff-of-power', 'staffOfPower', { staffOfPower: 'stripped' });
    expect(
      markDepleted(marked.character, marked.computed, { key: 'staffOfPower', face: 1 }, stamp),
    ).toMatchObject({ ok: false, code: 'unchanged' });
  });

  it('takes the mark away with a use given back, and Undo of the entry puts it back', () => {
    const held = holding('staff-of-power', 'staffOfPower', { staffOfPower: 'stripped' });
    const back = regainResource(
      held.character,
      held.computed,
      { key: 'staffOfPower', amount: 1 },
      stamp,
    );
    if (!back.ok) throw new Error(back.message);
    expect(back.character.state.depleted).toEqual({});
    expect(back.character.state.resources).toEqual({ staffOfPower: 9 });
    const roll = regainByDepletion(
      held.character,
      held.computed,
      { key: 'staffOfPower', face: 20, roll: 7 },
      stamp,
    );
    if (!roll.ok) throw new Error(roll.message);
    expect(roll.character.state.depleted).toEqual({});
  });

  it('takes the mark away on a rest that gives uses back', () => {
    const feat = {
      id: 'character:feat/rod',
      type: 'feat',
      ruleset: 'any',
      name: { en: 'Rod' },
      source: { pack: 'character' },
      grants: [
        {
          id: 'charges',
          kind: 'resource',
          key: 'rod',
          label: { en: 'Rod' },
          uses: { max: '3', recovery: [{ on: 'dawn', amount: 'all' }] },
        },
      ],
    };
    const opened = openFifthEditionCharacter({
      ...goldenA,
      localEntities: [feat],
      state: { ...goldenA.state, resources: { rod: 3 }, depleted: { rod: 'destroyed' } },
      systemData: { ...goldenA.systemData, feats: [{ id: feat.id }] },
    });
    if (!opened.ok) throw new Error(opened.message);
    const computed = compute(opened.value, index as never, fifthEditionModule);
    const rest = recoveredOn(opened.value, computed, ['dawn']);
    expect(rest.changes.map((change) => change.path.join('.'))).toEqual([
      'state.resources.rod',
      'state.depleted.rod',
    ]);
  });
});
