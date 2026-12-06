import { compute } from '@grimoire/engine';
import { fifthEditionCharacterSchema } from '@grimoire/system-5e';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { contentOf, installBuiltInPacks } from '../src/content/packs';
import i18n from '../src/i18n';
import { SheetContext, type SheetValue } from '../src/sheet/SheetContext';
import { Jump } from '../src/sheet/sections/Jump';
import { type AppCharacter, sheetSystemOf } from '../src/systems';

// CONT-201: the Main tab's jump line and the heavy load's disadvantage, on golden B (SPEC §6.7):
// STR 17, DEX and CON by the golden. Long jump = the Strength score = 17; high jump = 3 + the
// Strength modifier (+3) = 6 (SRD 5.1 "Jumping", SRD 5.2.1 "Long Jump" and "High Jump"). Under the
// variant rule a load above 10 times Strength, 170 lb, is "heavily encumbered": disadvantage on
// ability checks, attack rolls and saving throws that use Strength, Dexterity or Constitution
// (SRD 5.1 "Variant: Encumbrance"). The golden carries 61 lb.

void i18n;
const packs = installBuiltInPacks().packs;

function build(change: object) {
  const character: AppCharacter = fifthEditionCharacterSchema.parse({ ...goldenB, ...change });
  const system = sheetSystemOf(character);
  if (system === undefined) throw new Error('no sheet');
  const content = contentOf(character, packs);
  return { character, system, content, computed: compute(character, content.index, system.module) };
}

function drawn(change: object, Section: () => ReactNode): string {
  const { character, system, content, computed } = build(change);
  const sheet: SheetValue = {
    character,
    content,
    computed,
    system,
    editing: false,
    roll: () => {},
    breakdown: () => {},
    cast: () => {},
  };
  return renderToStaticMarkup(
    <MemoryRouter>
      <SheetContext value={sheet}>
        <Section />
      </SheetContext>
    </MemoryRouter>,
  );
}

const text = (html: string) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const variant = (pounds: number) => ({
  systemData: {
    ...goldenB.systemData,
    houseRules: { ...goldenB.systemData.houseRules, encumbrance: 'variant' },
    inventory: [
      ...goldenB.systemData.inventory,
      {
        uid: 'e2010000-0000-4000-8000-0000000000aa',
        custom: { name: 'Anvil', weight: pounds },
        qty: 1,
        equipped: false,
        attuned: false,
      },
    ],
  },
});

describe('CONT-201 the jump line', () => {
  it('shows the long and the high jump, each a number whose breakdown opens', () => {
    const html = drawn({}, Jump);
    expect(text(html)).toContain('|Jumping|');
    expect(text(html)).toContain('|Long jump|17 ft|');
    expect(text(html)).toContain('|High jump|6 ft|');
    expect(html).toContain('data-path="jump.long"');
    expect(html).toContain('data-path="jump.high"');
    expect(text(html)).toContain('half as far');
  });

  it('shows no leap for a character with none', () => {
    expect(text(drawn({}, Jump))).not.toContain('Leap');
  });

  it('shows the leap and its cost when a trait gives one (a manual edit here)', () => {
    const html = drawn(
      {
        overrides: [
          { path: 'jump.leap', value: 30, note: 'Jump' },
          { path: 'jump.leap.cost', value: 10, note: 'Jump' },
        ],
      },
      Jump,
    );
    expect(text(html)).toContain('|Leap|30 ft|');
    expect(text(html)).toContain('|Leap cost|10 ft|');
  });
});

describe('CONT-201 the heavily encumbered disadvantage', () => {
  const modes = (change: object) => {
    const { values } = build(change).computed;
    return {
      heavy: values['load.heavy'],
      strCheck: values['checks.str.mode'],
      dexSave: values['abilities.dex.saveMode'],
      conCheck: values['checks.con.mode'],
      wisCheck: values['checks.wis.mode'],
      athletics: values['skills.athletics.mode'],
      init: values['init.mode'],
    };
  };

  it('gives no disadvantage at 170 lb, exactly 10 times Strength 17', () => {
    expect(modes(variant(170 - 61)).heavy).toBe(0);
    expect(modes(variant(170 - 61)).strCheck).toBe(0);
  });

  it('gives disadvantage on Strength, Dexterity and Constitution tests at 171 lb', () => {
    const m = modes(variant(171 - 61));
    expect(m).toMatchObject({
      heavy: 1,
      strCheck: -1,
      dexSave: -1,
      conCheck: -1,
      athletics: -1,
      init: -1,
    });
    expect(m.wisCheck).toBe(0);
  });

  it('names the load in the breakdown', () => {
    const { breakdown } = build(variant(171 - 61)).computed;
    const steps = breakdown['checks.str.mode'] ?? [];
    expect(steps.some((s) => s.kind === 'rule' && s.rule === 'heavyLoad' && s.value === -1)).toBe(
      true,
    );
  });

  it('does nothing under the simple rule, however heavy the load', () => {
    const simple = { ...variant(500), systemData: { ...variant(500).systemData } };
    simple.systemData.houseRules = { ...simple.systemData.houseRules, encumbrance: 'simple' };
    expect(modes(simple).heavy).toBe(0);
    expect(modes(simple).strCheck).toBe(0);
  });
});
