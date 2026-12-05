import { compute } from '@grimoire/engine';
import { fifthEditionCharacterSchema } from '@grimoire/system-5e';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { goldenB } from '../../../packages/system-5e/test/golden/characters-2024.ts';
import { contentOf, installBuiltInPacks } from '../src/content/packs';
import i18n from '../src/i18n';
import { RollDialog } from '../src/shared/RollDialog';
import { failsOf, NO_SWITCHES } from '../src/sheet/roll';
import { SheetContext, type SheetValue } from '../src/sheet/SheetContext';
import { Conditions } from '../src/sheet/sections/Conditions';
import { SavingThrows } from '../src/sheet/sections/SavingThrows';
import { Skills } from '../src/sheet/sections/Skills';
import { type AppCharacter, sheetSystemOf } from '../src/systems';

// CONT-145: what the conditions do to attacks against the character, and a save or a check that
// fails on its own, on golden B (SPEC §6.7, a human fighter 1 of the 2024 rules). The rules are the
// 2024 SRD's conditions (CONT-112 §8): Paralyzed gives advantage against, a critical hit within
// 5 feet and failed Strength and Dexterity saves; Invisible gives disadvantage; Blinded fails the
// checks that need sight; Deafened the ones that need hearing.

const settings = vi.hoisted(() => ({ rollMyself: false }));
vi.mock('../src/settings/useSettings', () => ({ useSettings: () => settings }));

void i18n;
const packs = installBuiltInPacks().packs;

// The built-in pack holds only Exhaustion for now, so the conditions are the character's own, each
// with the effects of its 2024 SRD file in `packages/content/mechanics/srd-2024/condition/`.
const mark = (id: string, target: string, op: string) => ({ id, target, op, value: 1 });
const rows: Record<string, { name: string; effects: object[] }> = {
  paralyzed: {
    name: 'Paralyzed',
    effects: [
      { id: 'attacked', target: 'roll.attacked', op: 'advantage', value: true },
      mark('str', 'autoFail.throw.str', 'max'),
      mark('dex', 'autoFail.throw.dex', 'max'),
      mark('crit', 'attacked.crit', 'max'),
    ],
  },
  blinded: {
    name: 'Blinded',
    effects: [
      { id: 'attacked', target: 'roll.attacked', op: 'advantage', value: true },
      mark('sight', 'autoFail.check.sight', 'max'),
    ],
  },
  deafened: { name: 'Deafened', effects: [mark('hearing', 'autoFail.check.hearing', 'max')] },
  invisible: {
    name: 'Invisible',
    effects: [{ id: 'attacked', target: 'roll.attacked', op: 'disadvantage', value: true }],
  },
};
const own = (key: string) => ({
  id: `character:condition/${key}`,
  type: 'condition',
  key,
  ruleset: 'any',
  name: { en: rows[key]?.name ?? key },
  source: { pack: 'character' },
  effects: rows[key]?.effects ?? [],
});

function sheetOf(...names: string[]): SheetValue {
  const base = goldenB as { state: object };
  const character: AppCharacter = fifthEditionCharacterSchema.parse({
    ...goldenB,
    localEntities: names.map(own),
    state: { ...base.state, conditions: names.map((key) => ({ id: own(key).id })) },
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
const dialog = (sheet: SheetValue, path: string) =>
  draw(sheet, <RollDialog path={path} onClose={() => {}} />);

describe('CONT-145 attacks against the character, on the Conditions card', () => {
  it('says nothing while no condition changes an attack against the character', () => {
    expect(draw(sheetOf(), <Conditions />)).not.toContain('data-testid="against"');
  });

  it('says advantage and the critical hit within 5 feet for Paralyzed', () => {
    const html = draw(sheetOf('paralyzed'), <Conditions />);
    expect(html).toContain('>Attacks against you have advantage<');
    expect(html).toContain('>A hit from within 5 feet is a critical hit<');
    expect(html).toContain('data-path="attacked.mode"');
    expect(html).toContain('data-path="attacked.crit"');
  });

  it('says disadvantage for Invisible, and no critical hit', () => {
    const html = draw(sheetOf('invisible'), <Conditions />);
    expect(html).toContain('>Attacks against you have disadvantage<');
    expect(html).not.toContain('critical hit');
  });

  it('says nothing about the mode when advantage and disadvantage cancel', () => {
    const html = draw(sheetOf('blinded', 'invisible'), <Conditions />);
    expect(html).not.toContain('Attacks against you');
  });
});

describe('CONT-145 a save or a check that fails on its own, on the sheet', () => {
  it('marks the Strength and Dexterity saves of a Paralyzed character, and no other', () => {
    const html = draw(sheetOf('paralyzed'), <SavingThrows />);
    expect(html.match(/>Fails</g)).toHaveLength(2);
    expect(html).toContain('data-path="autoFail.throw.str"');
    expect(html).toContain('data-path="autoFail.throw.dex"');
    expect(html).not.toContain('data-path="autoFail.throw.con"');
    expect(draw(sheetOf(), <SavingThrows />)).not.toContain('>Fails<');
  });

  it('says the checks that need sight fail for a Blinded character, hearing for Deafened', () => {
    expect(draw(sheetOf('blinded'), <Skills />)).toContain(
      '>Checks that need sight fail on their own<',
    );
    const deaf = draw(sheetOf('deafened'), <Skills />);
    expect(deaf).toContain('>Checks that need hearing fail on their own<');
    expect(deaf).not.toContain('need sight');
    expect(draw(sheetOf(), <Skills />)).not.toContain('fail on their own');
  });
});

describe('CONT-145 the roll dialog tells a failure instead of rolling', () => {
  it('tells a Paralyzed Strength save, names the condition and offers no Roll button', () => {
    const html = dialog(sheetOf('paralyzed'), 'abilities.str.save');
    expect(html).toContain('data-testid="roll-autofail"');
    expect(html).toContain('>Fails on its own<');
    expect(html).toContain('Paralyzed');
    expect(html).not.toContain('>Roll</button>');
  });

  it('rolls a Constitution save of a Paralyzed character as usual', () => {
    const html = dialog(sheetOf('paralyzed'), 'abilities.con.save');
    expect(html).not.toContain('roll-autofail');
    expect(html).toContain('>Roll</button>');
  });

  it('offers a Blinded character’s check the switch "Sight" and rolls until it is on', () => {
    const html = dialog(sheetOf('blinded'), 'skills.perception.total');
    expect(html).toContain('>Sight<');
    expect(html).not.toContain('>Hearing<');
    expect(html).not.toContain('roll-autofail');
    expect(html).toContain('>Roll</button>');
  });

  it('offers no sense switch while no condition takes a sense away', () => {
    const html = dialog(sheetOf(), 'skills.perception.total');
    expect(html).not.toContain('This check needs');
  });

  it('fails a check on the sense that is switched on, and only that one', () => {
    const blinded = sheetOf('blinded');
    const test = blinded.system.rollTest(blinded.computed, 'skills.perception.total');
    if (test === undefined) throw new Error('no test');
    expect(failsOf(blinded.computed, test, NO_SWITCHES)).toBeUndefined();
    expect(failsOf(blinded.computed, test, { needs: ['hearing'] })).toBeUndefined();
    expect(failsOf(blinded.computed, test, { needs: ['sight'] })).toBe('autoFail.check.sight');
  });

  it('never fails the death save, initiative or an attack', () => {
    const sheet = sheetOf('paralyzed', 'blinded');
    for (const path of ['deathSave.mode', 'init.total', 'attacks.greatsword.hit']) {
      const test = sheet.system.rollTest(sheet.computed, path);
      if (test === undefined) throw new Error(path);
      expect(failsOf(sheet.computed, test, { needs: ['sight', 'hearing'] }), path).toBeUndefined();
    }
  });
});
