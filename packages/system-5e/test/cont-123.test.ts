import { compute, loadContentIndex } from '@grimoire/engine';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import {
  FIFTH_EDITION_SYSTEM,
  type fifthEditionCharacterSchema,
  fifthEditionModule,
  openFifthEditionCharacter,
  openFifthEditionPack,
} from '../src/index.ts';
import { opened } from './golden/checks.ts';
import { goldenA, srd2014 } from './golden/index.ts';

// CONT-123: a known spell's effects count while its switch is on (ADR 021 item 1). The spell is
// made up (no book text): a toggled +2 to AC, its switch off by default. Golden A (SPEC §6.7) is a
// cleric 1 with the spell list below; the AC change is the effect's own +2, so the control number
// is the difference, 2, and nothing else moves.

type CharacterInput = z.input<typeof fifthEditionCharacterSchema>;
type EntityInput = CharacterInput['localEntities'][number];

const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened(openFifthEditionPack(srd2014))]);
const WARD = 'character:spell/ward';
const CLERIC = 'srd-2014:class/cleric';
const PART = `${WARD}#ward`;

const ward = (toggleDefault: boolean): EntityInput =>
  ({
    id: WARD,
    type: 'spell',
    ruleset: 'any',
    name: { en: 'Ward' },
    source: { pack: 'character' },
    level: 1,
    school: 'abjuration',
    castingTime: { value: 1, unit: 'action' },
    range: { kind: 'self' },
    components: { v: true, s: true },
    duration: { kind: 'instant' },
    concentration: false,
    ritual: false,
    classes: ['cleric'],
    effects: [
      {
        id: 'ward',
        target: 'ac.bonus',
        op: 'add',
        value: 2,
        toggle: { label: { en: 'Ward is on' }, default: toggleDefault },
      },
    ],
  }) as EntityInput;

function acOf(options: {
  listed?: boolean;
  toggles?: Record<string, boolean>;
  toggleDefault?: boolean;
}) {
  const { listed = true, toggles = {}, toggleDefault = false } = options;
  // The cleric's own list gets the spell; golden A names no spell.
  const spells = listed ? { [CLERIC]: { known: [WARD] } } : {};
  const character = opened(
    openFifthEditionCharacter({
      ...goldenA,
      localEntities: [ward(toggleDefault)],
      state: { ...goldenA.state, toggles },
      systemData: { ...goldenA.systemData, spells },
    } as CharacterInput),
  );
  return compute(character, index.index, fifthEditionModule).values['ac.total'];
}

describe('CONT-123 a spell’s effects count while its switch is on', () => {
  const base = acOf({ listed: false });

  it('is not had with its switch off: AC as without the spell', () => {
    expect(acOf({})).toBe(base);
    expect(acOf({ toggles: { [PART]: false } })).toBe(base);
  });

  it('is had with its switch on: AC is the effect’s 2 higher', () => {
    expect(acOf({ toggles: { [PART]: true } })).toBe((base as number) + 2);
  });

  it('follows the switch’s default when nothing is stored', () => {
    expect(acOf({ toggleDefault: true })).toBe((base as number) + 2);
  });

  it('is not had when the spell is on no list, whatever its switch', () => {
    expect(acOf({ listed: false, toggles: { [PART]: true } })).toBe(base);
  });
});
