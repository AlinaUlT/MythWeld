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
import { Shift } from '../src/sheet/sections/Shift';
import { type AppCharacter, sheetSystemOf } from '../src/systems';

// CONT-199: the Main tab's move without provoking, on golden B (SPEC §6.7): no feature grants it, so
// it is 0. A manual edit wins at its path (SPEC §6.1 step 7), as in CONT-141's senses test: 15 ft is
// half of a 30-foot Speed (SRD 5.2.1 Tactical Shift).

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

describe('CONT-199 the move without provoking on the Main tab', () => {
  it('draws nothing for a character no feature grants it to', () => {
    expect(drawn({}, Shift)).toBe('');
  });

  it('shows the distance as a number whose breakdown opens', () => {
    const html = drawn({ overrides: [{ path: 'speed.shift', value: 15, note: 'Fighter' }] }, Shift);
    expect(text(html)).toContain('|Movement|');
    expect(text(html)).toContain('|Move without provoking|15 ft|');
    expect(html).toContain('data-path="speed.shift"');
  });
});
