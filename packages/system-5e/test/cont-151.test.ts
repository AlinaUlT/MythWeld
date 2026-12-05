import { effectSchema } from '@grimoire/schema';
import { describe, expect, it } from 'vitest';
import {
  FIFTH_EDITION_CHARACTER_MIGRATIONS,
  FIFTH_EDITION_PACK_MIGRATIONS,
  FIFTH_EDITION_SCHEMA_VERSION,
  openFifthEditionCharacter,
} from '../src/index.ts';
import { goldenA } from './golden/index.ts';

// CONT-151: a situational effect may name its damage type and the slot level a roll spends. Both
// are new and optional, so the step from version 25 to 26 keeps a file as it is.

const dice = {
  id: 'slot-1',
  target: 'damage.weapon.melee.dice',
  op: 'add',
  value: '2d8',
  situational: { en: 'On a hit' },
} as const;

describe('CONT-151 the effect fields and the migration', () => {
  it('takes a damage type and a slot level on a situational effect', () => {
    expect(effectSchema.safeParse({ ...dice, damageType: 'radiant', spendsSlot: 1 }).success).toBe(
      true,
    );
  });

  it('refuses them on an effect that is not situational, and a slot level outside 1 to 9', () => {
    const { situational: _, ...plain } = dice;
    expect(effectSchema.safeParse({ ...plain, damageType: 'radiant' }).success).toBe(false);
    expect(effectSchema.safeParse({ ...plain, spendsSlot: 1 }).success).toBe(false);
    expect(effectSchema.safeParse({ ...dice, spendsSlot: 0 }).success).toBe(false);
    expect(effectSchema.safeParse({ ...dice, spendsSlot: 10 }).success).toBe(false);
  });

  it('has the step from 25 to 26, and it keeps the file as it is', () => {
    // The module's version moved on to 27 (CONT-121); the step 25 → 26 is the same.
    expect(FIFTH_EDITION_SCHEMA_VERSION).toBeGreaterThanOrEqual(26);
    const step = FIFTH_EDITION_CHARACTER_MIGRATIONS[25 - 1];
    const old = Object.freeze({ ...goldenA, systemSchemaVersion: 25 });
    expect(step?.(old)).toEqual(old);
    expect(step?.(old)).not.toBe(old);
    const packStep = FIFTH_EDITION_PACK_MIGRATIONS[25 - 1];
    expect(packStep?.(old)).toEqual(old);
    const opened = openFifthEditionCharacter({ ...goldenA, systemSchemaVersion: 25 });
    expect(opened).toMatchObject({ ok: true, from: { systemSchemaVersion: 25 } });
  });
});
