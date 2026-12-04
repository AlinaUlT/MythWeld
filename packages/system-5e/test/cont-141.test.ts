import { describe, expect, it } from 'vitest';
import { fifthEditionGear, fifthEditionSenses } from '../src/index.ts';

// CONT-141: the senses a sheet names, and the capacity the gear is held against. The ranges and
// the capacity are given here as `compute()` would give them; the module only reads them.

const none = () => undefined;
const gear = (values: Record<string, number>, weight: number) =>
  fifthEditionGear(
    {
      systemData: {
        inventory: [
          {
            uid: 'a',
            custom: { name: 'Anvil', weight },
            qty: 1,
            equipped: false,
            attuned: false,
          },
        ],
      },
    } as never,
    { warnings: [], values },
    none,
  );

describe('CONT-141 senses', () => {
  it('names only the senses above 0, in the module’s order', () => {
    const values = {
      'senses.truesight': 10,
      'senses.darkvision': 60,
      'senses.blindsight': 0,
      'senses.tremorsense': 30,
    };
    expect(fifthEditionSenses({ values }).map(({ kind }) => kind)).toEqual([
      'darkvision',
      'tremorsense',
      'truesight',
    ]);
    expect(fifthEditionSenses({ values: {} })).toEqual([]);
  });
});

describe('CONT-141 carrying capacity', () => {
  it('is over only when the weight is above it', () => {
    expect(gear({ 'capacity.carry': 255 }, 255).overCapacity).toBe(false);
    expect(gear({ 'capacity.carry': 255 }, 256).overCapacity).toBe(true);
    expect(gear({ 'capacity.carry': 255 }, 256).capacity).toBe(255);
  });

  it('holds no limit when compute() gives none', () => {
    const shown = gear({}, 9999);
    expect(shown.capacity).toBeUndefined();
    expect(shown.overCapacity).toBe(false);
  });
});
