import { compute, loadContentIndex } from '@grimoire/engine';
import {
  castSpell,
  FIFTH_EDITION_SYSTEM,
  fifthEditionModule,
  freeCastsOf,
  openFifthEditionCharacter,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-197: Natural Recovery casts one prepared circle spell of level 1 or more with no slot. SRD 5.2.1
// (5e-database e6edf9a, `2024/5e-SRD-Features.json`, `land-natural-recovery`): "You can cast one of
// the level 1+ spells that you have prepared from your Circle Spells feature without expending a
// spell slot, and you must finish a Long Rest before you do so again." Circle spells of the arid
// land at Druid levels 3 and 5 (read in CONT-176): blur (level 2), burning hands (1), fire bolt
// (cantrip), fireball (3); blight (4) joins at 7. Polar: ice storm at 7.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const feature = 'srd-2024:feature/land-circle-of-the-land-spells';
const stamp = {
  id: '3f2b8c1d-9e4a-4b7c-8d6e-5a1f0c2b3d4e',
  at: '2026-12-06T12:00:00.000Z',
  by: { role: 'player' as const, name: 'Wren' },
};
const spell = (slug: string) => `srd-2024:spell/${slug}`;

function druid(level: number, land = 'arid') {
  const base = goldenB;
  const made = openFifthEditionCharacter({
    ...base,
    choices: { ...base.choices, [`${feature}#land`]: [`${feature}-${land}`] },
    systemData: {
      ...base.systemData,
      classes: [
        {
          id: 'srd-2024:class/druid',
          subclass: 'srd-2024:subclass/circle-of-the-land',
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
    },
  } as never);
  if (!made.ok) throw new Error(made.message);
  return made.value;
}

const offerOf = (level: number, land = 'arid') =>
  freeCastsOf(compute(druid(level, land), index, fifthEditionModule).grants);

describe('CONT-197 what the free cast covers', () => {
  it('is absent before Druid level 6, where the feature is gained', () => {
    expect(offerOf(5)).toEqual([]);
  });

  it('covers the always-prepared circle spells reached, with the resource that pays', () => {
    const [offer, ...rest] = offerOf(6);
    expect(rest).toEqual([]);
    expect(offer?.resource).toBe('naturalRecovery');
    expect([...(offer?.spells ?? [])].sort()).toEqual(
      ['blur', 'burning-hands', 'fire-bolt', 'fireball'].map(spell).sort(),
    );
  });

  it("adds the level 7 circle spell, and only the chosen land's", () => {
    expect(offerOf(7)[0]?.spells).toContain(spell('blight'));
    expect(offerOf(7)[0]?.spells).not.toContain(spell('ice-storm'));
    expect(offerOf(7, 'polar')[0]?.spells).toContain(spell('ice-storm'));
    expect(offerOf(7, 'polar')[0]?.spells).not.toContain(spell('blight'));
  });
});

describe('CONT-197 casting with no slot', () => {
  const free = (character: ReturnType<typeof druid>, slug: string) => {
    const part = freeCastsOf(compute(character, index, fifthEditionModule).grants)[0]?.part;
    return castSpell(character, index, { spell: spell(slug), free: part ?? 'none' }, stamp);
  };

  it('casts a circle spell: one use spent, no slot spent, in one entry', () => {
    const made = free(druid(6), 'fireball');
    if (!made.ok) throw new Error(made.message);
    expect(made.character.state.resources).toEqual({ naturalRecovery: 1 });
    expect(made.character.systemData.state.slotsSpent).toEqual(
      druid(6).systemData.state.slotsSpent,
    );
    expect(made.entry.changes).toHaveLength(1);
    expect(made.entry.action).toBe('castSpell');
  });

  it('refuses a second cast: the one use is spent', () => {
    const first = free(druid(6), 'fireball');
    if (!first.ok) throw new Error(first.message);
    const second = free(first.character, 'burning-hands');
    expect(second).toMatchObject({ ok: false, code: 'noFreeUse', key: 'naturalRecovery' });
  });

  it("refuses a cantrip, a druid spell outside the circle, and another land's spell", () => {
    expect(free(druid(6), 'fire-bolt')).toMatchObject({ ok: false, code: 'notFree' });
    expect(free(druid(6), 'entangle')).toMatchObject({ ok: false, code: 'notFree' });
    expect(free(druid(7), 'ice-storm')).toMatchObject({ ok: false, code: 'notFree' });
  });

  it('refuses a free cast before the feature, and one that names a slot too', () => {
    expect(
      castSpell(druid(5), index, { spell: spell('fireball'), free: 'nothing' }, stamp),
    ).toMatchObject({ ok: false, code: 'noFreeCast' });
    const part = offerOf(6)[0]?.part ?? '';
    expect(
      castSpell(
        druid(6),
        index,
        { spell: spell('fireball'), free: part, slot: { level: 3 } },
        stamp,
      ),
    ).toMatchObject({ ok: false, code: 'freeAndPay' });
  });
});
