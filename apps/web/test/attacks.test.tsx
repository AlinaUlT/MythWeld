import { compute } from '@grimoire/engine';
import { fifthEditionCharacterSchema } from '@grimoire/system-5e';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { goldenA } from '../../../packages/system-5e/test/golden/characters-2014.ts';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { contentOf, installBuiltInPacks } from '../src/content/packs';
import i18n from '../src/i18n';
import { SheetContext, type SheetValue } from '../src/sheet/SheetContext';
import { Attacks } from '../src/sheet/sections/Attacks';
import { type AppCharacter, sheetSystemOf } from '../src/systems';

// SHEET-44: the Combat tab's attacks. Golden B (SPEC §6.7, a 2024 fighter 1): a greatsword, +5 to
// hit, 2d6 +3 slashing, mastery Graze. Golden A (a 2014 cleric 1): a warhammer, +3 to hit, 1d8 +1
// bludgeoning, no mastery.

void i18n;
const packs = installBuiltInPacks().packs;

function drawn(source: object, equipped = true, change: object = {}): string {
  const golden = { ...source, ...change };
  const base = golden as { systemData: { inventory: { equipped: boolean }[] } };
  const character: AppCharacter = fifthEditionCharacterSchema.parse({
    ...golden,
    systemData: {
      ...base.systemData,
      inventory: base.systemData.inventory.map((row) => ({
        ...row,
        equipped: equipped && row.equipped,
      })),
    },
  });
  const system = sheetSystemOf(character);
  if (system === undefined) throw new Error('no sheet');
  const content = contentOf(character, packs);
  const sheet: SheetValue = {
    character,
    content,
    computed: compute(character, content.index, system.module),
    system,
    editing: false,
    roll: () => {},
    breakdown: () => {},
    cast: () => {},
  };
  return renderToStaticMarkup(
    <MemoryRouter>
      <SheetContext value={sheet}>
        <Attacks />
      </SheetContext>
    </MemoryRouter>,
  );
}

const text = (html: string) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');

describe('SHEET-44 the Combat tab lists the attacks', () => {
  it("shows golden B's greatsword: +5 to hit, 2d6 +3 slashing, mastery Graze", () => {
    const html = drawn(goldenB);
    expect(text(html)).toContain('|Attacks|');
    expect(text(html)).toContain('|Greatsword|Melee · Mastery: Graze|');
    expect(text(html)).toContain('|Damage|2d6|Damage bonus|+3|Slashing|');
    expect(text(html)).toMatch(/\|Attack\|\+5\|/);
    expect(html).toContain('data-path="attacks.greatsword.hit"');
    expect(html).toContain('data-path="attacks.greatsword.damage"');
  });

  it("shows golden A's warhammer: +3 to hit, 1d8 +1 bludgeoning, no mastery", () => {
    const html = drawn(goldenA);
    expect(text(html)).toContain('|Warhammer|Melee|');
    expect(text(html)).toContain('|Damage|1d8|Damage bonus|+1|Bludgeoning|');
    expect(text(html)).toMatch(/\|Attack\|\+3\|/);
    expect(text(html)).not.toContain('Mastery');
  });

  it('says where to equip a weapon when none is equipped', () => {
    expect(text(drawn(goldenB, false))).toContain('|No attack. Equip a weapon on the Gear tab.|');
  });
});

// CONT-205: SRD 5.1 Shillelagh: "The weapon also becomes magical, if it isn't already." Golden A
// (a 2014 cleric 1) with a club and the spell switched on: the club is marked Magical, its damage
// is bludgeoning as before; with the spell off the club is not marked.
describe('CONT-205 the Combat tab marks a magical weapon', () => {
  const id = 'srd-2014:spell/shillelagh';
  function club(on: boolean): string {
    const base = goldenA as unknown as {
      state: object;
      systemData: { inventory: object[] };
    };
    const entity = packs
      .flatMap((installed) => installed.pack.entities)
      .find((each) => each.id === id);
    const toggles = Object.fromEntries(
      ((entity?.effects ?? []) as { id: string }[]).map((e) => [`${id}#${e.id}`, on]),
    );
    return drawn(goldenA, true, {
      state: { ...base.state, toggles },
      systemData: {
        ...base.systemData,
        spells: { 'srd-2014:class/cleric': { known: [id] } },
        inventory: [
          {
            uid: '5f6a7b8c-9d0e-4f1a-8b2c-3d4e5f6a7b00',
            itemId: 'srd-2014:item/club',
            qty: 1,
            equipped: true,
            attuned: false,
          },
        ],
      },
    });
  }

  it('says Magical on the club while Shillelagh is on, and not otherwise', () => {
    expect(text(club(true))).toContain('|Club|Melee · Magical|');
    expect(text(club(true))).toContain('|Bludgeoning|');
    expect(text(club(false))).toContain('|Club|Melee|');
    expect(text(club(false))).not.toContain('Magical');
  });
});

// CONT-219: a character with Pact of the Blade gets a Bond button on each weapon; the bonded weapon
// is named "Pact weapon" and offers to end the bond. Thirsting Blade shows its own attack count.
describe('CONT-219 the Combat tab offers the pact weapon bond', () => {
  function warlock(bond: string | undefined, picks: string[]): string {
    const base = goldenB as unknown as {
      choices: object;
      systemData: object;
    };
    return drawn(goldenB, true, {
      choices: {
        ...base.choices,
        'srd-2024:feature/warlock-eldritch-invocations#invocations': picks.map(
          (each) => `srd-2024:feature/eldritch-invocation-${each}`,
        ),
      },
      systemData: {
        ...base.systemData,
        classes: [{ id: 'srd-2024:class/warlock', level: 5, hp: ['max', 4, 4, 4, 4] }],
        ...(bond !== undefined && { pactWeapon: bond }),
      },
    });
  }

  it('offers Bond with the feature, and not without it', () => {
    expect(text(warlock(undefined, ['pact-of-the-blade']))).toContain('|Bond|');
    expect(text(warlock(undefined, ['devils-sight']))).not.toContain('Bond');
  });

  it('names the bonded weapon and offers to end the bond', () => {
    const html = text(warlock('greatsword', ['pact-of-the-blade', 'thirsting-blade']));
    expect(html).toContain('|Greatsword|Melee · Pact weapon · Graze, not mastered|');
    expect(html).toContain('|Pact weapon attacks per Attack action|2|');
    expect(html).toContain('|End bond|');
  });
});
