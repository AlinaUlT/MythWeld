import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../system-5e/test/golden/characters-2014.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-200: SRD 5.1's Ioun Stone of Awareness: "You can't be surprised while this dark blue
// rhomboid orbits your head." Its effect adds 1 to `init.cannotBeSurprised`: 1 while the stone is
// attuned, 0 otherwise.
const PATH = 'init.cannotBeSurprised';
const built = buildEntities('2014');
const { index } = importedIndex(
  '2014',
  Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
);

function carrying(attuned: boolean | undefined): Computed<FifthEditionEntity> {
  const inventory =
    attuned === undefined
      ? []
      : [
          {
            uid: '5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b00',
            itemId: 'srd-2014:item/ioun-stone-of-awareness',
            qty: 1,
            equipped: true,
            attuned,
          },
        ];
  const opened = openFifthEditionCharacter({
    ...goldenA,
    systemData: { ...goldenA.systemData, inventory },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index as never, fifthEditionModule);
}

describe('CONT-200 the Ioun Stone of Awareness, SRD 5.1', () => {
  it('has the effect and is no longer manual', () => {
    const stone = built.entities.find((e) => e.id === 'srd-2014:item/ioun-stone-of-awareness');
    expect(stone?.meta?.manual).toBeUndefined();
    expect(stone?.effects).toEqual([
      { id: 'cannot-be-surprised', target: PATH, op: 'add', value: 1 },
    ]);
    expect(built.problems).toEqual([]);
  });

  it('cannot be surprised only while the stone is attuned', () => {
    expect(carrying(undefined).values[PATH] ?? 0, 'control').toBe(0);
    expect(carrying(false).values[PATH] ?? 0, 'not attuned').toBe(0);
    const worn = carrying(true);
    expect(worn.values[PATH]).toBe(1);
    expect(worn.breakdown[PATH]?.length).toBeGreaterThan(0);
  });
});
