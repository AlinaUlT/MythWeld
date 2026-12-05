import { compute } from '@grimoire/engine';
import {
  fifthEditionEntitySchema,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-107: SRD 5.2.1's Magic Initiate: "Choose a spell list: Cleric, Druid, or Wizard. You learn
// two cantrips of your choice from that list, and one level 1 spell from it." The level 1 spell
// is of a list the cantrips are on, and each take casts its own spell once. Control values are the
// `classes` of the spells in `5e-SRD-Spells.json` (5e-database e6edf9a): guidance is Cleric and
// Druid; light is Bard, Cleric, Sorcerer and Wizard; fire-bolt is Sorcerer and Wizard; mage-hand
// is Bard, Sorcerer, Warlock and Wizard; bless is Cleric and Paladin; shield is Sorcerer and
// Wizard; cure-wounds is Bard, Cleric, Druid, Paladin and Ranger; magic-missile is Sorcerer and
// Wizard.

const MI = 'srd-2024:feat/magic-initiate';
const S = 'srd-2024:spell';
const built = buildEntities('2024');
const found = built.entities.find((entity) => entity.id === 'srd-2024:class/fighter');
if (found === undefined) throw new Error('the fighter is not built');
const fighter = fifthEditionEntitySchema.parse({
  ...found,
  grants: [
    ...(found.grants ?? []),
    { id: 'feat-4', kind: 'entity', atLevel: 4, fixed: [MI] },
    { id: 'feat-8', kind: 'entity', atLevel: 8, fixed: [MI] },
  ],
});
const replacing = Object.fromEntries(built.entities.map((entity) => [entity.id, entity]));
const { index } = importedIndex('2024', { ...replacing, [fighter.id]: fighter });

function computed(level: number, picks: Record<string, string[]> = {}) {
  const opened = openFifthEditionCharacter({
    ...goldenB,
    choices: { ...goldenB.choices, ...picks },
    systemData: {
      ...goldenB.systemData,
      classes: [
        {
          id: 'srd-2024:class/fighter',
          level,
          hp: ['max', ...Array(level - 1).fill('avg')],
        },
      ],
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index, fifthEditionModule);
}
const options = (level: number, picks: Record<string, string[]>, part: string) =>
  computed(level, picks).pendingChoices.find((each) => each.part === part)?.options ?? [];
const spells = (...slugs: string[]) => slugs.map((slug) => `${S}/${slug}`);
const clericCantrips = spells('guidance', 'light');
const wizardCantrips = spells('fire-bolt', 'mage-hand');

describe('CONT-107 Magic Initiate: one list for the cantrips and the level 1 spell', () => {
  const SPELL = `${MI}#level-1-spell`;

  it('builds without a problem', () => {
    expect(built.problems).toEqual([]);
  });

  it('offers all 24 cantrips and 48 level 1 spells before a cantrip is picked', () => {
    expect(options(4, {}, `${MI}#cantrips`)).toHaveLength(24);
    expect(options(4, {}, SPELL)).toHaveLength(48);
  });

  it('offers the level 1 spells of the list the cantrips are on', () => {
    // guidance (Cleric, Druid) and light (Bard, Cleric, Sorcerer, Wizard) share the Cleric list.
    const cleric = options(4, { [`${MI}#cantrips`]: clericCantrips }, SPELL);
    expect(cleric).toContain(`${S}/bless`);
    expect(cleric).toContain(`${S}/cure-wounds`);
    expect(cleric).not.toContain(`${S}/magic-missile`);
    expect(cleric).not.toContain(`${S}/shield`);
    // fire-bolt and mage-hand share the Sorcerer and Wizard lists; Sorcerer's is not offered
    // here, so a spell on the Wizard list is, and a spell on the Cleric list alone is not.
    const wizard = options(4, { [`${MI}#cantrips`]: wizardCantrips }, SPELL);
    expect(wizard).toContain(`${S}/magic-missile`);
    expect(wizard).toContain(`${S}/shield`);
    expect(wizard).not.toContain(`${S}/bless`);
    expect(wizard).not.toContain(`${S}/cure-wounds`);
  });

  it('warns of a level 1 spell off the cantrips list, and not of one on it', () => {
    const warned = (spell: string) =>
      computed(4, { [`${MI}#cantrips`]: clericCantrips, [SPELL]: [spell] }).warnings.filter(
        (warning) => warning.code === 'notAnOption',
      );
    expect(warned(`${S}/bless`)).toEqual([]);
    expect(warned(`${S}/shield`)).toHaveLength(1);
  });

  it('reads the second take from its own cantrips', () => {
    const picks = {
      [`${MI}#cantrips`]: clericCantrips,
      [`${MI}#cantrips-take-2`]: wizardCantrips,
    };
    const second = options(8, picks, `${MI}#level-1-spell-take-2`);
    expect(second).toContain(`${S}/shield`);
    expect(second).not.toContain(`${S}/bless`);
    expect(options(8, picks, SPELL)).toContain(`${S}/bless`);
  });
});

describe('CONT-107 Magic Initiate: each take casts its level 1 spell once', () => {
  it('has a resource for each take, of one use each', () => {
    const values = computed(8).values;
    expect(values['resources.magicInitiate.max']).toBe(1);
    expect(values['resources.magicInitiateTake2.max']).toBe(1);
    expect(computed(4).values['resources.magicInitiateTake2.max']).toBeUndefined();
  });
});
