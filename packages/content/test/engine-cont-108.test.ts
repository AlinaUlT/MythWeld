import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  fifthEditionModule,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenA } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014 } from '../src/index.ts';

// CONT-108: SRD 5.1's Tinker lists Tinker's Tools among its proficiencies. The source's structure
// gives the grant at import (CONT-09); this test holds it on the real built pack, after the merge
// with `mechanics/`, and on a computed Rock Gnome.

const built = buildEntities('2014');
const { entities: _mini, ...header } = srd2014;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const gnome = (lineage: string): FifthEditionCharacter =>
  withTrackers(
    goldenA,
    { resources: {} },
    {
      choices: {
        'srd-2014:background/acolyte#languages': ['celestial', 'elvish'],
        'srd-2014:class/cleric#skills': ['medicine', 'persuasion'],
        'srd-2014:species/gnome#subrace': [`srd-2014:lineage/${lineage}`],
      },
      systemData: {
        ...goldenA.systemData,
        species: { id: 'srd-2014:species/gnome' },
      },
    },
  );

const tools = (lineage: string) =>
  compute(gnome(lineage), index, fifthEditionModule)
    .proficiencies.filter((p) => p.category === 'tool')
    .map((p) => p.key);

describe('CONT-108 the Tinker grants its tools', () => {
  it('has the grant on the built feature', () => {
    const tinker = built.entities.find((e) => e.id === 'srd-2014:feature/tinker');
    expect(tinker?.grants).toEqual([
      { id: 'tools', kind: 'proficiency', category: 'tool', fixed: ['tinkersTools'] },
    ]);
  });

  it('gives a Rock Gnome the proficiency and a Forest Gnome not', () => {
    expect(tools('rock-gnome')).toContain('tinkersTools');
    expect(tools('forest-gnome')).not.toContain('tinkersTools');
  });
});
