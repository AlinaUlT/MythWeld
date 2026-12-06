import { compute } from '@grimoire/engine';
import { fifthEditionCharacterSchema } from '@grimoire/system-5e';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { contentOf, installBuiltInPacks } from '../src/content/packs';
import i18n from '../src/i18n';
import { SheetContext, type SheetValue } from '../src/sheet/SheetContext';
import { Items } from '../src/sheet/sections/Items';
import { type AppCharacter, sheetSystemOf } from '../src/systems';

// CONT-179: the Gear tab's switch of a carried potion ("Drunk: its effect lasts 1 hour"), made up
// as the character's own item so no name or number is an SRD's.

void i18n;
const packs = installBuiltInPacks().packs;
const PART = 'character:item/dusk-draught#dusk';
const draught = {
  id: 'character:item/dusk-draught',
  type: 'item',
  ruleset: '2024',
  name: { en: 'Dusk Draught' },
  source: { pack: 'character' },
  category: 'gear',
  effects: [
    {
      id: 'dusk',
      target: 'abilities.str.score',
      op: 'max',
      value: 19,
      toggle: { label: { en: 'Drunk: lasts 1 hour' }, default: false },
    },
  ],
};

function drawn(on: boolean): { html: string; strength: number } {
  const character: AppCharacter = fifthEditionCharacterSchema.parse({
    ...goldenB,
    localEntities: [draught],
    state: { ...goldenB.state, toggles: on ? { [PART]: true } : {} },
    systemData: {
      ...goldenB.systemData,
      inventory: [
        {
          uid: '7b8c9d0e-1f2a-4b3c-8d4e-5f6a7b8c9d0e',
          itemId: draught.id,
          qty: 1,
          equipped: false,
          attuned: false,
        },
      ],
    },
  });
  const system = sheetSystemOf(character);
  if (system === undefined) throw new Error('no sheet');
  const content = contentOf(character, packs);
  const computed = compute(character, content.index, system.module);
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
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <SheetContext value={sheet}>
        <Items />
      </SheetContext>
    </MemoryRouter>,
  );
  return { html, strength: Number(computed.values['abilities.str.score']) };
}

describe('CONT-179 the switch of a carried potion', () => {
  it('shows the switch off, and the score unchanged (golden B STR 17)', () => {
    const { html, strength } = drawn(false);
    expect(html).toContain('Drunk: lasts 1 hour');
    expect(html).toContain('aria-checked="false"');
    expect(strength).toBe(17);
  });

  it('shows the switch on while drunk, and the score at the potion', () => {
    const { html, strength } = drawn(true);
    expect(html).toContain('aria-checked="true"');
    expect(strength).toBe(19);
  });
});
