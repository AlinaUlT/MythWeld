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
import { formatNumber } from '../src/sheet/SheetNumber';
import { Items } from '../src/sheet/sections/Items';
import { Senses } from '../src/sheet/sections/Senses';
import { type AppCharacter, sheetSystemOf } from '../src/systems';

// CONT-141: the Main tab's senses and the Gear tab's carrying capacity, on golden B (SPEC §6.7):
// STR 17 (15 and the Soldier's +2), a human with no sense, carrying 61 lb. The capacity is
// Strength × 15 = 255 lb (SRD 5.2.1 "Carrying Capacity"); Darkvision 120 feet is a dwarf's (SRD 5.2.1).

void i18n;
const packs = installBuiltInPacks().packs;

function drawn(change: object, Section: () => ReactNode): string {
  const character: AppCharacter = fifthEditionCharacterSchema.parse({ ...goldenB, ...change });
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
        <Section />
      </SheetContext>
    </MemoryRouter>,
  );
}

const text = (html: string) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
// The built-in packs the app carries today hold no species with a sense, so a sense is set by hand:
// a manual edit wins at its path (SPEC §6.1 step 7), which is how a person gives a character one.
const sees = (path: string, value: number) => ({
  overrides: [{ path, value, note: 'Dwarf' }],
});
const carrying = (pounds: number) => ({
  systemData: {
    ...goldenB.systemData,
    inventory: [
      ...goldenB.systemData.inventory,
      {
        uid: 'e1000000-0000-4000-8000-0000000000bb',
        custom: { name: 'Anvil', weight: pounds },
        qty: 1,
        equipped: false,
        attuned: false,
      },
    ],
  },
});

describe('CONT-141 the senses on the Main tab', () => {
  it('draws nothing for a human, who has no sense', () => {
    expect(drawn({}, Senses)).toBe('');
  });

  it('shows a sense with its range, as a number whose breakdown opens', () => {
    const html = drawn(sees('senses.darkvision', 120), Senses);
    expect(text(html)).toContain('|Senses|');
    expect(text(html)).toContain('|Darkvision|120 ft|');
    expect(html).toContain('data-path="senses.darkvision"');
    expect(text(html)).not.toContain('Blindsight');
  });
});

describe('CONT-141 the carrying capacity on the Gear tab', () => {
  it('shows the capacity, Strength 17 × 15 = 255 lb, with no warning under it', () => {
    const html = drawn({}, Items);
    expect(text(html)).toContain('|Carrying 61 lb|');
    expect(text(html)).toContain('|Carrying capacity|255 lb|');
    expect(html).toContain('data-path="capacity.carry"');
    expect(html).not.toContain('role="alert"');
  });

  it('does not warn at the limit: 61 lb and 194 lb make 255 lb', () => {
    expect(drawn(carrying(194), Items)).not.toContain('you can carry');
  });

  it('warns, in amber and without removing anything, one pound past it', () => {
    const html = drawn(carrying(195), Items);
    expect(text(html)).toContain('|Carrying 256 lb: more than the 255 lb you can carry.|');
    expect(html).toContain('role="alert"');
    expect(html).toContain('bg-warn-bg');
    expect(text(html)).toContain('|Anvil|');
  });

  it('writes a weight in the unit the person chose', () => {
    const t = i18n.getFixedT('en', 'sheet');
    expect(formatNumber(255, 'weight', t, 'ft', 'lb')).toBe('255 lb');
    expect(formatNumber(255, 'weight', t, 'ft', 'kg')).toBe('115.7 kg');
  });
});
