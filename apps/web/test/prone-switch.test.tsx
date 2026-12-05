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
import { Conditions } from '../src/sheet/sections/Conditions';
import { type AppCharacter, sheetSystemOf } from '../src/systems';

// CONT-146: Prone's switch "the attacker is within 5 feet" on the Conditions card, on golden B
// (SPEC §6.7). The rule is both SRDs' Prone: advantage for an attacker within 5 feet, disadvantage
// otherwise. The built-in pack holds only Exhaustion for now, so Prone is the character's own, with
// the effects of `packages/content/mechanics/srd-2024/condition/prone.json`.

void i18n;
const packs = installBuiltInPacks().packs;

const prone = {
  id: 'character:condition/prone',
  type: 'condition',
  key: 'prone',
  ruleset: 'any',
  name: { en: 'Prone' },
  source: { pack: 'character' },
  effects: [
    {
      id: 'attacker-near',
      target: 'roll.attacked',
      op: 'advantage',
      value: true,
      toggle: { label: { en: 'The attacker is within 5 feet' }, default: false },
    },
    {
      id: 'attacker-far',
      target: 'roll.attacked',
      op: 'disadvantage',
      value: true,
      unless: 'attacker-near',
    },
  ],
};

function sheetOf(near?: boolean): SheetValue {
  const base = goldenB as { state: object };
  const character: AppCharacter = fifthEditionCharacterSchema.parse({
    ...goldenB,
    localEntities: [prone],
    state: {
      ...base.state,
      conditions: [{ id: prone.id }],
      toggles: near === undefined ? {} : { [`${prone.id}#attacker-near`]: near },
    },
  });
  const system = sheetSystemOf(character);
  if (system === undefined) throw new Error('no sheet');
  const content = contentOf(character, packs);
  return {
    character,
    content,
    computed: compute(character, content.index, system.module),
    system,
    editing: false,
    roll: () => {},
    breakdown: () => {},
    cast: () => {},
  };
}

const draw = (sheet: SheetValue, node: ReactNode) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <SheetContext value={sheet}>{node}</SheetContext>
    </MemoryRouter>,
  );

describe('CONT-146 the condition switch on the Conditions card', () => {
  it('shows the switch off and the disadvantage line by default', () => {
    const html = draw(sheetOf(), <Conditions />);
    expect(html).toContain('data-testid="condition-switches"');
    expect(html).toContain('>The attacker is within 5 feet<');
    expect(html).toContain('aria-checked="false"');
    expect(html).toContain('>Attacks against you have disadvantage<');
  });

  it('shows the switch on and the advantage line when it is on', () => {
    const html = draw(sheetOf(true), <Conditions />);
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('>Attacks against you have advantage<');
    expect(html).not.toContain('Attacks against you have disadvantage');
  });

  it('shows no switch when no condition has one', () => {
    const base = goldenB as { state: object };
    const character: AppCharacter = fifthEditionCharacterSchema.parse({
      ...goldenB,
      state: { ...base.state, conditions: [] },
    });
    const system = sheetSystemOf(character);
    if (system === undefined) throw new Error('no sheet');
    const content = contentOf(character, packs);
    const sheet = {
      ...sheetOf(),
      character,
      content,
      computed: compute(character, content.index, system.module),
      system,
    };
    expect(draw(sheet, <Conditions />)).not.toContain('condition-switches');
  });
});
