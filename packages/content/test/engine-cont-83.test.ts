import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  fifthEditionModule,
  openFifthEditionCharacter,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-83: SRD 5.2.1's Circle of the Land Spells (Druid level 3): the person picks one of four
// lands and has that land's spells for their Druid level and lower prepared. The lists below are
// the SRD's (5e-database e6edf9a, `2024/5e-SRD-Features.json`, `land-circle-of-the-land-spells`),
// levels 3 and 5.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const feature = 'srd-2024:feature/land-circle-of-the-land-spells';
const land = `${feature}#land`;
const landId = (name: string) => `${feature}-${name}`;
const LANDS = ['arid', 'polar', 'temperate', 'tropical'];

const LISTS: Record<string, { 3: string[]; 5: string[] }> = {
  arid: { 3: ['blur', 'burning-hands', 'fire-bolt'], 5: ['fireball'] },
  polar: { 3: ['fog-cloud', 'hold-person'], 5: ['sleet-storm'] },
  temperate: { 3: ['misty-step'], 5: ['lightning-bolt'] },
  tropical: {
    3: ['acid-splash', 'ray-of-sickness', 'web'],
    5: ['stinking-cloud'],
  },
};

function druid(level: number, picks: Record<string, string[]> = {}) {
  const base = goldenB;
  const character = openFifthEditionCharacter({
    ...base,
    choices: { ...base.choices, ...picks },
    systemData: {
      ...base.systemData,
      classes: [
        {
          id: 'srd-2024:class/druid',
          subclass: 'srd-2024:subclass/circle-of-the-land',
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
    },
  } as never);
  if (!character.ok) throw new Error(character.message);
  return compute(character.value, index, fifthEditionModule);
}

const spellsOf = (result: ReturnType<typeof druid>) =>
  result.grants.flatMap(({ grant }) =>
    grant.kind === 'spell' && grant.alwaysPrepared === true ? (grant.fixed ?? []) : [],
  );
const landSpells = (spells: string[]) =>
  spells.filter((id) =>
    Object.values(LISTS).some((l) => [...l[3], ...l[5]].some((s) => id.endsWith(`/${s}`))),
  );

describe('CONT-83 Circle of the Land Spells', () => {
  it('builds without a problem, with a land entity for each land holding its SRD table', () => {
    expect(built.problems).toEqual([]);
    for (const name of LANDS) {
      const entity = built.entities.find((each) => each.id === landId(name));
      expect(entity?.type).toBe('feature');
      expect(entity?.text?.en).toMatch(
        new RegExp(`^${name} Land\\nDruid Level / Circle Spells\\n3 / `, 'i'),
      );
    }
    expect(built.entities.find((each) => each.id === landId('arid'))?.name).toEqual({
      en: 'Circle of the Land Spells: Arid',
    });
    expect(built.mechanized).toEqual(expect.arrayContaining(LANDS.map(landId)));
  });

  it('asks for one of the four lands at level 3, and no land spell applies before the pick', () => {
    const result = druid(3);
    const pending = result.pendingChoices.find((each) => each.part === land);
    expect([...(pending?.options ?? [])].sort()).toEqual(LANDS.map(landId));
    expect(landSpells(spellsOf(result))).toEqual([]);
  });

  for (const [name, list] of Object.entries(LISTS)) {
    it(`${name}: its level 3 spells at level 3, and the level 5 spells only from level 5`, () => {
      const picks = { [land]: [landId(name)] };
      const three = druid(3, picks);
      expect(three.pendingChoices.some((each) => each.part === land)).toBe(false);
      expect(landSpells(spellsOf(three)).sort()).toEqual(
        list[3].map((slug) => `srd-2024:spell/${slug}`).sort(),
      );
      const five = druid(5, picks);
      expect(landSpells(spellsOf(five)).sort()).toEqual(
        [...list[3], ...list[5]].map((slug) => `srd-2024:spell/${slug}`).sort(),
      );
    });
  }

  it('another land gives none of the first land’s spells', () => {
    const arid = landSpells(spellsOf(druid(5, { [land]: [landId('arid')] })));
    const polar = landSpells(spellsOf(druid(5, { [land]: [landId('polar')] })));
    expect(arid.filter((id) => polar.includes(id))).toEqual([]);
  });
});
