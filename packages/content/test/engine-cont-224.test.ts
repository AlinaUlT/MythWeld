import { compute, finderOf, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionAttacks,
  fifthEditionModule,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenC2024 } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-224: SRD 5.2.1's Pact of the Blade (pinned PDF): a hit with the bonded weapon deals the
// weapon's normal damage type or Necrotic, Psychic or Radiant damage, the Warlock's choice.
// The longsword's own type is slashing (the pack's item); the dagger's is piercing.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;
const BLADE = 'srd-2024:feature/eldritch-invocation-pact-of-the-blade';
const row = (uid: string, item: string) => ({
  uid,
  itemId: `srd-2024:item/${item}` as const,
  qty: 1,
  equipped: true,
  attuned: false,
});

function sheet(on: string | undefined) {
  const base = goldenC2024;
  const character: FifthEditionCharacter = withTrackers(
    base,
    {},
    {
      choices: {
        ...base.choices,
        'srd-2024:feature/warlock-eldritch-invocations#invocations': [BLADE],
      },
      state: {
        ...base.state,
        toggles: { [`${BLADE}#bond-${on}`]: on !== undefined },
      },
      systemData: {
        ...base.systemData,
        pactWeapon: 'longsword',
        inventory: [
          row('6a7b8c9d-0e1f-4a2b-9c3d-4e5f6a7b8c9d', 'longsword'),
          row('7b8c9d0e-1f2a-4b3c-8d4e-5f6a7b8c9d0e', 'dagger'),
        ],
        classes: [{ id: 'srd-2024:class/warlock', level: 5, hp: ['max', 4, 4, 4, 4] }],
      },
    },
  );
  const computed = compute(character, index, fifthEditionModule);
  const shown = fifthEditionAttacks(computed, character, finderOf(character, index));
  return Object.fromEntries(shown.map((each) => [each.key, each.damage?.type]));
}

describe('CONT-224 the pact weapon damage type', () => {
  it('has three toggles on Pact of the Blade and builds clean', () => {
    expect(built.problems).toEqual([]);
    const blade = built.entities.find((each) => each.id === BLADE);
    expect((blade?.effects ?? []).filter((e) => e.toggle !== undefined)).toHaveLength(3);
  });

  it('keeps the weapon own type with no toggle on', () => {
    expect(sheet(undefined)).toEqual({ longsword: 'slashing', dagger: 'piercing' });
  });

  it.each(['necrotic', 'psychic', 'radiant'])('%s changes the bonded weapon only', (type) => {
    expect(sheet(type)).toEqual({ longsword: type, dagger: 'piercing' });
  });
});
