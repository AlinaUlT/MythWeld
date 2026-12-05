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

// CONT-121: the Gear tab's "Base item" pick of a magic weapon whose base the person chooses. Every
// item is made up (the character's own entities); no name or number is an SRD's.

void i18n;
const packs = installBuiltInPacks().packs;
const own = (slug: string, name: string, fields: object) => ({
  id: `character:item/${slug}`,
  type: 'item',
  ruleset: '2024',
  name: { en: name },
  source: { pack: 'character' },
  ...fields,
});
const blade = (slug: string, name: string, key: string) =>
  own(slug, name, {
    key,
    category: 'weapon',
    weapon: { group: 'simple', kind: 'melee', damage: { formula: '1d4', type: 'slashing' } },
  });
const entities = [
  blade('reed-knife', 'Reed Knife', 'reedKnife'),
  blade('glass-knife', 'Glass Knife', 'glassKnife'),
  own('lamp', 'Lamp', { category: 'gear' }),
  own('moon-edge', 'Moon Edge', {
    category: 'gear',
    magic: { rarity: 'rare', base: { category: 'weapon', of: ['reedKnife', 'glassKnife'] } },
  }),
];
const ROW = '7b8c9d0e-1f2a-4b3c-8d4e-5f6a7b8c9d0e';

function drawn(base?: string): string {
  const character: AppCharacter = fifthEditionCharacterSchema.parse({
    ...goldenB,
    localEntities: entities,
    systemData: {
      ...goldenB.systemData,
      inventory: [
        {
          uid: ROW,
          itemId: 'character:item/moon-edge',
          qty: 1,
          equipped: true,
          attuned: false,
          ...(base !== undefined && { base }),
        },
        {
          uid: '8c9d0e1f-2a3b-4c4d-9e5f-6a7b8c9d0e1f',
          itemId: 'character:item/lamp',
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
        <Items />
      </SheetContext>
    </MemoryRouter>,
  );
}

const text = (html: string) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const rowOf = (html: string, uid: string) =>
  html.split(`data-row="${uid}"`)[1]?.split('</li>')[0] ?? '';

describe('CONT-121 the base item pick on the Gear tab', () => {
  it('offers only the items the magic item may be, and a way to pick none', () => {
    const row = rowOf(drawn(), ROW);
    expect(text(row)).toContain('|Base item|');
    expect(row).toContain('id="base-7b8c9d0e-1f2a-4b3c-8d4e-5f6a7b8c9d0e"');
    expect(text(row)).toContain('|Pick one|');
    expect(row).toContain('value="character:item/reed-knife"');
    expect(row).toContain('value="character:item/glass-knife"');
    expect(row).not.toContain('value="character:item/lamp"');
    expect(row).not.toContain('value="character:item/moon-edge"');
  });

  it('shows the base picked, and says a base no pack holds is missing', () => {
    expect(rowOf(drawn('character:item/glass-knife'), ROW)).toMatch(
      /<option value="character:item\/glass-knife" selected/,
    );
    const lost = text(rowOf(drawn('character:item/gone'), ROW));
    expect(lost).toContain('|Missing: character:item/gone|');
  });

  it('warns in amber until a base fits, and not after', () => {
    expect(text(drawn())).toContain('This magic item has no base yet');
    expect(text(drawn('character:item/reed-knife'))).not.toContain(
      'This magic item has no base yet',
    );
  });

  it('has no pick on an item that leaves nothing to pick', () => {
    const html = drawn();
    expect(rowOf(html, '8c9d0e1f-2a3b-4c4d-9e5f-6a7b8c9d0e1f')).not.toContain('Base item');
  });
});
