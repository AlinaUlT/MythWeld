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

// CONT-166 (on CONT-107's setup): SRD 5.2.1's Magic Initiate: "Choose a spell list: Cleric, Druid, or Wizard. You learn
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

const CANTRIPS = `${MI}#cantrips`;
const CANTRIPS_2 = `${MI}#cantrips-take-2`;
const warnedOf = (level: number, picks: Record<string, string[]>) =>
  computed(level, picks)
    .warnings.filter((warning) => warning.code === 'notAnOption')
    .map((warning) => (warning.code === 'notAnOption' ? warning.item : ''));

describe('CONT-166 Magic Initiate: the cantrips are of one list, and a take names a new one', () => {
  it('builds without a problem and offers all 24 cantrips before a pick', () => {
    expect(built.problems).toEqual([]);
    expect(options(4, {}, CANTRIPS)).toHaveLength(24);
  });

  it('narrows the second cantrip to the list the first is on', () => {
    // guidance is Cleric and Druid only; fire-bolt is Wizard (and Sorcerer): not offered after it.
    const afterGuidance = options(4, { [CANTRIPS]: spells('guidance') }, CANTRIPS);
    expect(afterGuidance).toContain(`${S}/light`);
    expect(afterGuidance).not.toContain(`${S}/fire-bolt`);
    expect(afterGuidance).not.toContain(`${S}/mage-hand`);
  });

  it('warns of cantrips on no common list, and not of two on one', () => {
    expect(warnedOf(4, { [CANTRIPS]: clericCantrips })).toEqual([]);
    expect(warnedOf(4, { [CANTRIPS]: wizardCantrips })).toEqual([]);
    expect(warnedOf(4, { [CANTRIPS]: spells('guidance', 'fire-bolt') })).toHaveLength(2);
  });

  it('keeps the cantrips of a second take off the list of the first', () => {
    const cleric = { [CANTRIPS]: clericCantrips };
    expect(warnedOf(8, { ...cleric, [CANTRIPS_2]: wizardCantrips })).toEqual([]);
    expect(warnedOf(8, { ...cleric, [CANTRIPS_2]: clericCantrips })).toHaveLength(2);
    const offered = options(8, cleric, CANTRIPS_2);
    expect(offered).toContain(`${S}/fire-bolt`);
    // sacred-flame is Cleric only; guidance is also Druid, a list the first take did not settle on.
    expect(offered).not.toContain(`${S}/sacred-flame`);
    expect(offered).toContain(`${S}/guidance`);
  });

  it('leaves nothing out while the first take names no single list', () => {
    // guidance alone is Cleric and Druid: the list is not settled yet.
    expect(options(8, { [CANTRIPS]: spells('guidance') }, CANTRIPS_2)).toHaveLength(24);
  });
});
