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
import { FeatureList } from '../src/sheet/sections/FeatureList';
import { type AppCharacter, sheetSystemOf } from '../src/systems';

// SHEET-48: the Features tab of golden B (a human fighter 1, Soldier: Second Wind has 2 uses, 1 back
// on a short rest, all on a long rest, SRD 5.2.1) and golden A (a hill dwarf Life cleric 1, 2014).
// The names are the packs'. The feat below is made up.

void i18n;
const packs = installBuiltInPacks().packs;

function drawn(golden: object): string {
  const character: AppCharacter = fifthEditionCharacterSchema.parse(golden);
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
        <FeatureList />
      </SheetContext>
    </MemoryRouter>,
  );
}

const text = (html: string) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const rowOf = (html: string, id: string) =>
  html.split(`data-feature="${id}"`)[1]?.split('</li>')[0] ?? '';

describe('SHEET-48 golden B’s features', () => {
  const html = drawn(goldenB);

  it('groups them under Human, Fighter and Soldier, each with its source line', () => {
    const headings = [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map((found) => found[1]);
    expect(headings).toEqual(['Human', 'Fighter', 'Soldier']);
    expect(text(html)).toContain('|species|');
    expect(text(html)).toContain('|class · level 1|');
    expect(text(html)).toContain('|background|');
  });

  it('says the fighter’s subclass is chosen at level 3, and lists the level 1 features', () => {
    expect(html).toContain('Subclass: chosen at level 3');
    for (const name of ['Second Wind', 'Weapon Mastery', 'Alert', 'Savage Attacker']) {
      expect(text(html)).toContain(`|${name}|`);
    }
  });

  it('shows Second Wind’s two uses, what comes back and when, and a Use button', () => {
    const row = rowOf(html, 'srd-2024:feature/fighter-second-wind');
    expect(row.match(/data-left="true"/g)).toHaveLength(2);
    expect(text(row)).toContain('|2 of 2 left|');
    expect(text(row)).toContain('back on a short rest');
    expect(text(row)).toContain('all on a long rest');
    expect(row).toContain('aria-label="Use secondWind"');
    expect(row).toContain('data-path="resources.secondWind.recovery.short"');
  });

  it('CONT-155: offers "Use and heal 1d10 + 1" beside the use, for golden B at level 1', () => {
    const row = rowOf(html, 'srd-2024:feature/fighter-second-wind');
    expect(row).toContain('data-testid="use-heal"');
    expect(text(row)).toContain('|Use and heal 1d10 + 1|');
  });

  it('shows a use spent as an empty circle, and none left as a disabled button', () => {
    const spend = (spent: number) =>
      drawn({
        ...goldenB,
        state: { ...goldenB.state, resources: { secondWind: spent } },
      });
    const one = rowOf(spend(1), 'srd-2024:feature/fighter-second-wind');
    expect(text(one)).toContain('|1 of 2 left|');
    expect(one.match(/data-left="true"/g)).toHaveLength(1);
    expect(one.match(/data-left="false"/g)).toHaveLength(1);
    const none = rowOf(spend(2), 'srd-2024:feature/fighter-second-wind');
    expect(text(none)).toContain('|0 of 2 left|');
    expect(none).toMatch(/<button[^>]*disabled[^>]*aria-label="Use secondWind"/);
  });
});

describe('SHEET-48 golden A’s features', () => {
  const html = drawn(goldenA);

  it('uses the 2014 words: a race, and the Life subclass on the line below the class', () => {
    const headings = [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map((found) => found[1]);
    expect(headings).toEqual(['Dwarf', 'Cleric', 'Acolyte']);
    expect(text(html)).toContain('|race|');
    expect(html).toContain('Subclass: Life');
    expect(text(html)).toContain('|Disciple of Life|');
    expect(text(html)).toContain('|Dwarven Toughness|');
  });
});

describe('SHEET-48 a feat’s switch', () => {
  const feat = {
    id: 'character:feat/furious',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Furious' },
    source: { pack: 'character' },
    effects: [
      {
        id: 'rage',
        target: 'checks.str.bonus',
        op: 'add',
        value: 1,
        toggle: { label: { en: 'Raging' }, default: false },
      },
    ],
  };
  const withFeat = (toggles: Record<string, boolean>) =>
    drawn({
      ...goldenB,
      localEntities: [feat],
      state: { ...goldenB.state, toggles },
      systemData: { ...goldenB.systemData, feats: [{ id: feat.id }] },
    });

  it('shows the character’s own feats last, with the switch in its default state', () => {
    const html = withFeat({});
    const headings = [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map((found) => found[1]);
    expect(headings).toEqual(['Human', 'Fighter', 'Soldier', 'Feats']);
    expect(html).toContain('role="switch"');
    expect(html).toMatch(/role="switch" aria-checked="false"/);
    expect(text(html)).toContain('|Raging|');
  });

  it('shows the stored switch over the default', () => {
    expect(withFeat({ 'character:feat/furious#rage': true })).toMatch(
      /role="switch" aria-checked="true"/,
    );
  });
});

// CONT-215: a timed switch that is on says when it ends; one that is off, or has no stored end, says
// nothing.
describe('CONT-215 a timed switch', () => {
  const feat = {
    id: 'character:feat/ward',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Ward' },
    source: { pack: 'character' },
    effects: [
      {
        id: 'hour',
        target: 'checks.str.bonus',
        op: 'add',
        value: 1,
        toggle: { label: { en: 'Warded' }, default: false, lasts: { minutes: 60 } },
      },
    ],
  };
  const part = 'character:feat/ward#hour';
  const withState = (on: boolean, ends?: string) =>
    drawn({
      ...goldenB,
      localEntities: [feat],
      state: {
        ...goldenB.state,
        toggles: { [part]: on },
        ...(ends !== undefined && { toggleEnds: { [part]: ends } }),
      },
      systemData: { ...goldenB.systemData, feats: [{ id: feat.id }] },
    });

  it('shows its end while it is on', () => {
    expect(text(withState(true, '2026-12-06T13:00:00.000Z'))).toContain('|Ends at ');
  });

  it('shows no end while it is off or has none stored', () => {
    expect(text(withState(false, '2026-12-06T13:00:00.000Z'))).not.toContain('Ends at');
    expect(text(withState(true))).not.toContain('Ends at');
  });
});

describe('SHEET-48 a character with no features', () => {
  it('says so', () => {
    const html = drawn({
      ...goldenB,
      systemData: { ...goldenB.systemData, classes: [], species: undefined, background: undefined },
    });
    expect(html).toContain('No features yet.');
  });
});

// CONT-124: a spell whose switch is on shows as "Active: <spell>" with its switch, in a card above
// the groups. The spell is made up; nothing is shown while its switch is off.
describe('CONT-124 active spells on the Features tab', () => {
  const ward = {
    id: 'character:spell/ward',
    type: 'spell',
    ruleset: 'any',
    name: { en: 'Ward' },
    source: { pack: 'character' },
    level: 1,
    school: 'abjuration',
    castingTime: { value: 1, unit: 'action' },
    range: { kind: 'self' },
    components: { v: true, s: true },
    duration: { kind: 'instant' },
    concentration: false,
    ritual: false,
    classes: ['cleric'],
    effects: [
      {
        id: 'ward',
        target: 'ac.bonus',
        op: 'add',
        value: 2,
        toggle: { label: { en: 'Ward is on' }, default: false },
      },
    ],
  };
  const withWard = (on: boolean) =>
    drawn({
      ...goldenA,
      localEntities: [ward],
      state: { ...goldenA.state, toggles: { 'character:spell/ward#ward': on } },
      systemData: {
        ...goldenA.systemData,
        spells: { 'srd-2014:class/cleric': { known: [ward.id] } },
      },
    });

  it('shows the card with the spell and its switch on', () => {
    const html = withWard(true);
    expect(html).toContain('aria-label="Active spells"');
    expect(text(html)).toContain('|Active: Ward|');
    expect(html).toMatch(/role="switch"[^>]*aria-checked="true"/);
  });

  it('shows no card while the switch is off', () => {
    expect(withWard(false)).not.toContain('Active spells');
  });
});

describe('CONT-80 a spell slot regains a use on the Features tab', () => {
  // Golden A: a cleric 1 with two level 1 slots. The made-up feat has 2 uses of `spark` and lets a
  // slot give one back.
  const feat = {
    id: 'character:feat/sparked',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Sparked' },
    source: { pack: 'character' },
    grants: [
      {
        id: 'spark',
        kind: 'resource',
        key: 'spark',
        label: { en: 'Spark' },
        uses: { max: '2', recovery: [{ on: 'long', amount: 'all' }] },
      },
      { id: 'for-spark', kind: 'slotRegain', resource: 'spark' },
    ],
  };
  const sparked = (uses: number, slots: Record<string, number> = {}) =>
    drawn({
      ...goldenA,
      localEntities: [feat],
      state: { ...goldenA.state, resources: { spark: uses } },
      systemData: {
        ...goldenA.systemData,
        feats: [{ id: feat.id }],
        state: { ...goldenA.systemData.state, slotsSpent: slots },
      },
    });

  it('offers the level 1 slot while a use is spent: "Level 1 slot, 2 left"', () => {
    const html = sparked(1);
    expect(html).toContain('data-testid="slot-regain"');
    expect(text(html)).toContain('|Regain one use with a spell slot|');
    expect(text(html)).toContain('|Level 1 slot, 2 left|');
  });

  it('offers nothing while no use is spent, nor when every slot is spent', () => {
    expect(sparked(0)).not.toContain('data-testid="slot-regain"');
    expect(sparked(1, { '1': 2 })).not.toContain('data-testid="slot-regain"');
  });
});

describe('CONT-92 points and slots turn into each other on the Features tab', () => {
  // Golden A: a cleric 1 with two level 1 slots. The made-up feat has 4 points of `gem` and 1 use
  // of `again`, and its grants let a slot give points, points make a slot (level 1 costs 2; level 2
  // costs 3 from cleric level 2), and spent points come back up to 2 with the use of `again`.
  const feat = {
    id: 'character:feat/gemmed',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Gemmed' },
    source: { pack: 'character' },
    grants: [
      {
        id: 'gem',
        kind: 'resource',
        key: 'gem',
        label: { en: 'Gem' },
        uses: { max: '4', recovery: [{ on: 'long', amount: 'all' }] },
      },
      {
        id: 'again',
        kind: 'resource',
        key: 'again',
        label: { en: 'Again' },
        uses: { max: '1', recovery: [{ on: 'long', amount: 'all' }] },
      },
      { id: 'from-slot', kind: 'slotToResource', resource: 'gem' },
      {
        id: 'to-slot',
        kind: 'resourceToSlot',
        resource: 'gem',
        class: 'cleric',
        slots: { '1': { cost: 2 }, '2': { cost: 3, minLevel: 2 } },
      },
      { id: 'restore', kind: 'resourceRestore', resource: 'gem', uses: 'again', limit: '2' },
    ],
  };
  const gemmed = (spent: { gem?: number; again?: number }, slots: Record<string, number> = {}) =>
    drawn({
      ...goldenA,
      localEntities: [feat],
      state: { ...goldenA.state, resources: { gem: spent.gem ?? 0, again: spent.again ?? 0 } },
      systemData: {
        ...goldenA.systemData,
        feats: [{ id: feat.id }],
        state: { ...goldenA.systemData.state, slotsSpent: slots },
      },
    });

  it('with 3 of 4 points spent: a slot gives points, level 2 is out of reach, 2 come back', () => {
    const html = gemmed({ gem: 3 });
    expect(html).toContain('data-testid="convert"');
    expect(text(html)).toContain('|Gain points from a spell slot|');
    expect(text(html)).toContain('|Level 1 slot: +1|');
    expect(text(html)).toContain('|Make a spell slot with points|');
    expect(html).toMatch(/<button[^>]*disabled[^>]*data-make="1"/);
    expect(html).toMatch(/<button[^>]*disabled[^>]*data-make="2"/);
    expect(text(html)).toContain('|Regain up to 2 spent points|');
    expect(text(html)).toContain('|Regain 2 points|');
  });

  it('with no point spent: level 1 can be made, level 2 needs cleric level 2, no gain, no regain', () => {
    const html = gemmed({});
    expect(html).not.toContain('data-gain=');
    expect(html).not.toContain('data-restore=');
    expect(html).toMatch(/<button(?![^>]*disabled)[^>]*data-make="1"/);
    expect(html).toMatch(/<button[^>]*disabled[^>]*data-make="2"/);
    expect(text(html)).toContain('|Level 1 slot: 2 points|');
  });

  it('offers no gain once every slot is spent, and no regain once the use is spent', () => {
    expect(gemmed({ gem: 3 }, { '1': 2 })).not.toContain('data-gain=');
    expect(gemmed({ gem: 3, again: 1 })).not.toContain('data-restore=');
  });
});

describe('CONT-171 a recovery that is a roll, and the die of the last use, on the Features tab', () => {
  // Golden A with a made-up feat that has a staff's resource: 4 uses, "1d6 + 4" back at dawn, and
  // when the last use goes a d20: a 1 loses it, a 20 gives back 1d8 + 2.
  const feat = {
    id: 'character:feat/wand',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Wand' },
    source: { pack: 'character' },
    grants: [
      {
        id: 'charges',
        kind: 'resource',
        key: 'wand',
        label: { en: 'Wand' },
        uses: {
          max: '4',
          recovery: [{ on: 'dawn', amount: '1d6 + 4' }],
          depletion: {
            die: 20,
            outcomes: [
              { on: 1, effect: 'destroyed' },
              { on: 20, effect: 'regain', regain: '1d8 + 2' },
            ],
          },
        },
      },
    ],
  };
  const wand = (spent: number) =>
    drawn({
      ...goldenA,
      localEntities: [feat],
      state: { ...goldenA.state, resources: { wand: spent } },
      systemData: { ...goldenA.systemData, feats: [{ id: feat.id }] },
    });

  it('shows "1d6 + 4 back at dawn", not the average 7.5', () => {
    const html = wand(1);
    expect(text(html)).toContain('|1d6 + 4 back at dawn|');
    expect(html).not.toContain('7.5');
  });

  it('offers the roll and a field for a total while a use is spent', () => {
    const html = wand(2);
    expect(html).toContain('data-testid="recovery-roll"');
    expect(text(html)).toContain('|Roll 1d6 + 4|');
    expect(html).toContain('data-testid="recovery-total"');
    expect(html).toContain('data-total-on="dawn"');
  });

  it('says nothing is spent when none is', () => {
    expect(text(wand(0))).toContain('|No use is spent.|');
  });

  it('offers the d20 only when no use is left', () => {
    expect(wand(3)).not.toContain('data-testid="depletion-roll"');
    const none = wand(4);
    expect(none).toContain('data-testid="depletion-roll"');
    expect(text(none)).toContain('|Roll the d20 for the last use|');
  });

  it('says the staff is gone, and not the die, once a rolled 1 is stored (CONT-206)', () => {
    const html = drawn({
      ...goldenA,
      localEntities: [feat],
      state: { ...goldenA.state, resources: { wand: 4 }, depleted: { wand: 'destroyed' } },
      systemData: { ...goldenA.systemData, feats: [{ id: feat.id }] },
    });
    expect(html).not.toContain('data-testid="depletion-roll"');
    expect(text(html)).toContain('|wand is destroyed. Remove it from the inventory.|');
  });
});

describe('CONT-223 giving spent slots back after a Short Rest, on the Features tab', () => {
  // Golden A (a cleric 1: two level 1 slots) with a made-up feat that stands for Arcane Recovery:
  // one use, a budget of 2 levels, no slot above level 5.
  const feat = {
    id: 'character:feat/recover',
    type: 'feat',
    ruleset: 'any',
    name: { en: 'Recover' },
    source: { pack: 'character' },
    grants: [
      {
        id: 'uses',
        kind: 'resource',
        key: 'recover',
        label: { en: 'Recover' },
        uses: { max: '1', recovery: [{ on: 'long', amount: 'all' }] },
      },
      { id: 'back', kind: 'slotRecovery', resource: 'recover', budget: '2', maxLevel: 5 },
    ],
  };
  const recovering = (spent: number, slots: Record<string, number>) =>
    drawn({
      ...goldenA,
      localEntities: [feat],
      state: { ...goldenA.state, resources: { recover: spent } },
      systemData: {
        ...goldenA.systemData,
        feats: [{ id: feat.id }],
        state: { ...goldenA.systemData.state, slotsSpent: slots },
      },
    });

  it('offers a stepper for each spent level and a button that waits for a choice', () => {
    const html = recovering(0, { '1': 1 });
    expect(html).toContain('data-testid="slot-recovery"');
    expect(text(html)).toContain(
      '|Give back spent slots after a Short Rest: levels added together up to 2, none above level 5|',
    );
    expect(text(html)).toContain('|Level 1 slots (1 spent)|');
    expect(html).toMatch(/<button[^>]*disabled[^>]*data-testid="recover-slots"/);
    expect(text(html)).toContain('|Give back slots (level 0 of 2)|');
  });

  it('offers nothing with no slot spent, and nothing once the use is spent', () => {
    expect(recovering(0, {})).not.toContain('data-testid="slot-recovery"');
    expect(recovering(1, { '1': 1 })).not.toContain('data-testid="slot-recovery"');
  });
});
