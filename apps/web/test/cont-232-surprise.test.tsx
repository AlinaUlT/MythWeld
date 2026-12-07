import { compute } from '@grimoire/engine';
import { fifthEditionCharacterSchema } from '@grimoire/system-5e';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { contentOf, installBuiltInPacks } from '../src/content/packs';
import i18n from '../src/i18n';
import { SheetContext, type SheetValue } from '../src/sheet/SheetContext';
import { SheetHeader } from '../src/sheet/SheetHeader';
import { type AppCharacter, sheetSystemOf } from '../src/systems';

// CONT-232: the header's "Can't be surprised" line, on golden B (SPEC §6.7): nothing grants it, so
// no line. A manual edit wins at its path (SPEC §6.1 step 7), as in CONT-199's test.

void i18n;
const packs = installBuiltInPacks().packs;

function drawn(change: object): string {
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
        <SheetHeader
          onChoices={() => {}}
          onRest={() => {}}
          onEdit={() => {}}
          onActions={() => {}}
        />
      </SheetContext>
    </MemoryRouter>,
  );
}

describe('CONT-232 the header says a character cannot be surprised', () => {
  it('draws no line for a character no effect says it of', () => {
    expect(drawn({})).not.toContain('data-testid="surprise-row"');
  });

  it('draws the line as a button that opens the path, when the path is 1', () => {
    const html = drawn({
      overrides: [{ path: 'init.cannotBeSurprised', value: 1, note: 'Stone' }],
    });
    expect(html).toContain('data-testid="surprise-row"');
    expect(html).toContain('data-path="init.cannotBeSurprised"');
    expect(html).toContain('Can&#x27;t be surprised');
  });
});
