import { type Computed, compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionModule,
  longRest,
  openFifthEditionPack,
  shortRest,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { done, resource, stamp, withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenA } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014 } from '../src/index.ts';

// CONT-34: the races and subraces of SRD 5.1 in the real built pack (the import merged with the
// files in `mechanics/`). The numbers are the SRD's: the Hill Dwarf gains
// 1 hit point per level; Dwarven Resilience, Hellish Resistance and each draconic ancestry give
// resistance to one damage type; Relentless Endurance and the Breath Weapon are each used once
// between rests; the Tiefling's Infernal Legacy gives two spells at levels 3 and 5, once each.

const built = buildEntities('2014');
expect(built.problems).toEqual([]);
const { entities: _mini, ...header } = srd2014;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

interface Options {
  lineage?: string;
  level?: number;
  picks?: Record<string, string[]>;
  spent?: Record<string, number>;
}

/** Golden A's person as a cleric of `level` with another race, its own choices left to `picks`. */
function person(race: string, { lineage, level = 1, picks, spent }: Options = {}) {
  const choices = {
    'srd-2014:background/acolyte#languages': ['celestial', 'elvish'],
    'srd-2014:class/cleric#skills': ['medicine', 'persuasion'],
    ...(lineage && { [`srd-2014:species/${race}#subrace`]: [`srd-2014:lineage/${lineage}`] }),
    ...picks,
  };
  return withTrackers(
    goldenA,
    { resources: spent ?? {} },
    {
      choices,
      systemData: {
        ...goldenA.systemData,
        species: { id: `srd-2014:species/${race}` },
        classes: [
          {
            id: 'srd-2014:class/cleric',
            subclass: 'srd-2014:subclass/life',
            level,
            hp: ['max', ...Array(level - 1).fill('avg')],
          },
        ],
      },
    },
  );
}

const run = (character: FifthEditionCharacter) => compute(character, index, fifthEditionModule);

const partsOf = (result: Computed<FifthEditionEntity>, path: string) =>
  result.breakdown[path]?.map((step) => ('part' in step ? step.part : ''));

const spellsOf = (result: Computed<FifthEditionEntity>) =>
  result.grants.flatMap(({ grant, chosen }) =>
    grant.kind === 'spell' ? [...(grant.fixed ?? []), ...chosen] : [],
  );

const feature = (slug: string) => {
  const found = built.entities.find((each) => each.id === `srd-2014:feature/${slug}`);
  return found?.type === 'feature' ? found : undefined;
};

describe('CONT-34 the build merges the race files', () => {
  it('has no problem and mechanizes the traits with something to compute', () => {
    expect(built.problems).toEqual([]);
    expect(built.mechanized).toEqual(
      expect.arrayContaining(
        [
          'dwarven-resilience',
          'dwarven-toughness',
          'fey-ancestry',
          'brave',
          'gnome-cunning',
          'hellish-resistance',
          'relentless-endurance',
          'breath-weapon',
          'infernal-legacy',
          'high-elf-cantrip',
          ...[
            'black',
            'blue',
            'brass',
            'bronze',
            'copper',
            'gold',
            'green',
            'red',
            'silver',
            'white',
          ].map((color) => `draconic-ancestry-${color}`),
        ].map((slug) => `srd-2014:feature/${slug}`),
      ),
    );
  });
});

describe('CONT-34 no race file warns', () => {
  // A trait whose effect names a path the engine does not compute warns `noTarget` on every sheet
  // that has it: Darkvision is left without a file for that (CONT-34 §11).
  it.each([
    ['dwarf', 'hill-dwarf'],
    ['elf', 'high-elf'],
    ['gnome', 'rock-gnome'],
    ['halfling', 'lightfoot-halfling'],
    ['half-orc', undefined],
    ['tiefling', undefined],
    ['dragonborn', undefined],
  ])('computes the %s with no warning', (race, lineage) => {
    expect(run(person(race, { lineage, level: 5 })).warnings).toEqual([]);
  });

  it('gives Darkvision its 60 feet as a sense (CONT-103 owns the sense path)', () => {
    expect(
      feature('darkvision')?.effects?.map(({ target, op, value }) => [target, op, value]),
    ).toEqual([['senses.darkvision', 'max', 60]]);
  });
});

describe('CONT-34 the dwarf', () => {
  it('gives poison resistance, and advantage on saves against poison as a situational one', () => {
    const dwarf = run(person('dwarf', { lineage: 'hill-dwarf' }));
    expect(dwarf.values['defenses.resist.poison']).toBe(1);
    expect(partsOf(dwarf, 'defenses.resist.poison')).toContain(
      'srd-2014:feature/dwarven-resilience#poison-resistance',
    );
    expect(feature('dwarven-resilience')?.effects).toMatchObject([
      { target: 'defenses.resist', value: 'poison' },
      { target: 'roll.save.all', op: 'advantage', situational: { en: 'Against poison' } },
    ]);
    expect(run(person('elf')).values['defenses.resist.poison'] ?? 0).toBe(0);
  });

  it('gives the Hill Dwarf 1 hit point per level, and the Mountain-less dwarf none', () => {
    for (const level of [1, 3, 5]) {
      const hill = run(person('dwarf', { lineage: 'hill-dwarf', level }));
      expect(hill.values['hp.max.bonus'], `level ${level}`).toBe(level);
      expect(partsOf(hill, 'hp.max.bonus')).toContain(
        'srd-2014:feature/dwarven-toughness#hit-points',
      );
    }
    expect(run(person('dwarf', { level: 3 })).values['hp.max.bonus'] ?? 0).toBe(0);
  });
});

describe('CONT-34 the situational saves', () => {
  it.each([
    ['fey-ancestry', ['roll.save.all'], 'Against being charmed'],
    ['brave', ['roll.save.all'], 'Against being frightened'],
    ['gnome-cunning', ['roll.save.int', 'roll.save.wis', 'roll.save.cha'], 'Against magic'],
  ])('keeps %s as an advantage on %j', (slug, targets, text) => {
    const effects = feature(slug)?.effects ?? [];
    expect(effects.map((effect) => effect.target)).toEqual(targets);
    for (const effect of effects) {
      expect(effect).toMatchObject({ op: 'advantage', value: true, situational: { en: text } });
    }
  });
});

describe('CONT-34 the damage resistances', () => {
  it('gives the Tiefling fire resistance', () => {
    const tiefling = run(person('tiefling'));
    expect(tiefling.values['defenses.resist.fire']).toBe(1);
    expect(partsOf(tiefling, 'defenses.resist.fire')).toContain(
      'srd-2014:feature/hellish-resistance#fire-resistance',
    );
  });

  // The draconic ancestry table: each dragon's damage type.
  it.each([
    ['black', 'acid'],
    ['blue', 'lightning'],
    ['brass', 'fire'],
    ['bronze', 'lightning'],
    ['copper', 'acid'],
    ['gold', 'fire'],
    ['green', 'poison'],
    ['red', 'fire'],
    ['silver', 'cold'],
    ['white', 'cold'],
  ])('gives the %s dragonborn resistance to %s, and to nothing else', (color, type) => {
    const result = run(
      person('dragonborn', {
        picks: {
          'srd-2014:feature/draconic-ancestry#subtraits': [
            `srd-2014:feature/draconic-ancestry-${color}`,
          ],
        },
      }),
    );
    for (const each of ['acid', 'cold', 'fire', 'lightning', 'poison']) {
      expect(result.values[`defenses.resist.${each}`] ?? 0, each).toBe(each === type ? 1 : 0);
    }
  });

  it('gives a dragonborn who has not picked an ancestry no resistance', () => {
    const result = run(person('dragonborn'));
    for (const each of ['acid', 'cold', 'fire', 'lightning', 'poison']) {
      expect(result.values[`defenses.resist.${each}`] ?? 0, each).toBe(0);
    }
  });
});

describe('CONT-34 the uses between rests', () => {
  it('gives the Half-Orc Relentless Endurance once, back on a long rest', () => {
    expect(run(person('half-orc')).values['resources.relentlessEndurance.max']).toBe(1);
    const spent = person('half-orc', { spent: { relentlessEndurance: 1 } });
    const rested = done(spent, longRest(spent, index, stamp));
    expect(rested.entry.changes).toContainEqual({
      path: resource('relentlessEndurance'),
      before: 1,
      after: 0,
    });
    expect(run(person('human')).values['resources.relentlessEndurance.max']).toBeUndefined();
  });

  it('gives the Dragonborn a Breath Weapon once, an action, back on a short rest', () => {
    expect(run(person('dragonborn')).values['resources.breathWeapon.max']).toBe(1);
    const spent = person('dragonborn', { spent: { breathWeapon: 1 } });
    const rested = done(spent, shortRest(spent, index, {}, stamp));
    expect(rested.entry.changes).toEqual([{ path: resource('breathWeapon'), before: 1, after: 0 }]);
    expect(feature('breath-weapon')?.activation).toBe('action');
  });
});

describe('CONT-34 the Tiefling’s Infernal Legacy', () => {
  const infernal = (level: number) => run(person('tiefling', { level }));

  it('gives Thaumaturgy at level 1, Hellish Rebuke at 3 and Darkness at 5', () => {
    const base = spellsOf(infernal(1));
    expect(base).toContain('srd-2014:spell/thaumaturgy');
    expect(base).not.toContain('srd-2014:spell/hellish-rebuke');
    expect(spellsOf(infernal(2))).not.toContain('srd-2014:spell/hellish-rebuke');
    const three = spellsOf(infernal(3));
    expect(three).toContain('srd-2014:spell/hellish-rebuke');
    expect(three).not.toContain('srd-2014:spell/darkness');
    expect(spellsOf(infernal(4))).not.toContain('srd-2014:spell/darkness');
    expect(spellsOf(infernal(5))).toContain('srd-2014:spell/darkness');
  });

  it('casts each of the two once between long rests, with their own uses from their level', () => {
    const key = (slug: string) => `resources.${slug}.max`;
    expect(infernal(2).values[key('infernalLegacyHellishRebuke')]).toBeUndefined();
    expect(infernal(3).values[key('infernalLegacyHellishRebuke')]).toBe(1);
    expect(infernal(4).values[key('infernalLegacyDarkness')]).toBeUndefined();
    expect(infernal(5).values[key('infernalLegacyDarkness')]).toBe(1);
    const spent = person('tiefling', { level: 5, spent: { infernalLegacyDarkness: 1 } });
    const rested = done(spent, longRest(spent, index, stamp));
    expect(rested.entry.changes).toContainEqual({
      path: resource('infernalLegacyDarkness'),
      before: 1,
      after: 0,
    });
  });
});

describe('CONT-34 the High Elf cantrip', () => {
  it('offers the 14 wizard cantrips, with Intelligence to cast them', () => {
    const grant = feature('high-elf-cantrip')?.grants?.[0];
    expect(grant).toMatchObject({ kind: 'spell', ability: 'int', choose: { count: 1 } });
    const from = grant && 'choose' in grant ? grant.choose?.from : undefined;
    expect(Array.isArray(from) ? from.length : 0).toBe(14);
  });

  it('waits for the pick, and then gives the cantrip', () => {
    const elf = person('elf', { lineage: 'high-elf' });
    expect(run(elf).pendingChoices.map((choice) => choice.part)).toContain(
      'srd-2014:feature/high-elf-cantrip#cantrip',
    );
    const picked = person('elf', {
      lineage: 'high-elf',
      picks: { 'srd-2014:feature/high-elf-cantrip#cantrip': ['srd-2014:spell/light'] },
    });
    expect(spellsOf(run(picked))).toContain('srd-2014:spell/light');
  });
});
