import { type Computed, compute, loadContentIndex } from '@grimoire/engine';
import {
  castSpell,
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionModule,
  longRest,
  openFifthEditionPack,
  shortRest,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import {
  done,
  refused,
  resource,
  stamp,
  withTrackers,
} from '../../system-5e/test/action-checks.ts';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-35: the SRD 5.2.1 species in the real built pack. The numbers are the SRD's: a trait with "a
// number of times equal to your Proficiency Bonus" has that many uses (2 at levels 1 to 4, 3 at 5);
// a resistance is the damage type the trait names; Dwarven Toughness is +1 hit point for each
// level; Resourceful is one Heroic Inspiration on a long rest; the elven, gnomish and fiendish
// lineages' spells come at levels 1, 3 and 5 and are cast once without a slot, back on a long rest.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const SPECIES = (name: string): `srd-2024:species/${string}` => `srd-2024:species/${name}`;
const hpFor = (level: number) => ['max', ...Array(level - 1).fill('avg')];

interface Options {
  /** The lineage id, without its pack. */
  lineage?: string;
  picks?: Record<string, string[]>;
  toggles?: Record<string, boolean>;
  spent?: Record<string, number>;
  current?: number;
}

/** The choices without one part. */
const omit = (choices: Record<string, string[]>, part: string) =>
  Object.fromEntries(Object.entries(choices).filter(([key]) => key !== part));

/** Golden B (a fighter) as a member of `species`, at `level`, with its Constitution at 14. */
function member(species: string, level: number, options: Options = {}): FifthEditionCharacter {
  const { lineage, picks, toggles, spent, current } = options;
  return withTrackers(
    goldenB,
    { resources: spent ?? {}, ...(current !== undefined && { current }) },
    {
      abilities: { base: { ...goldenB.abilities.base, con: 14 } },
      choices: {
        // CONT-61: golden B's own Origin feat pick (Alert, CONT-117) is left out: these tests
        // measure the species, and Alert would add the proficiency bonus to initiative.
        ...omit(goldenB.choices, 'srd-2024:feature/versatile#origin-feat'),
        ...(lineage !== undefined && {
          [`${SPECIES(species)}#lineage`]: [`srd-2024:lineage/${lineage}`],
        }),
        ...picks,
      },
      state: { ...goldenB.state, toggles: toggles ?? {} },
      systemData: {
        ...goldenB.systemData,
        species: { id: SPECIES(species), size: species === 'human' ? 'medium' : undefined },
        classes: [{ id: 'srd-2024:class/fighter', level, hp: hpFor(level) }],
      },
    },
  );
}

const run = (character: FifthEditionCharacter): Computed<FifthEditionEntity> =>
  compute(character, index, fifthEditionModule);

const max = (result: Computed<FifthEditionEntity>, key: string) =>
  result.values[`resources.${key}.max`];

const entity = (id: string) => built.entities.find((each) => each.id === id);

describe('CONT-35 the built pack', () => {
  it('builds with no problem, and every species trait with a rule has a file', () => {
    expect(built.problems).toEqual([]);
    // The traits of the species and lineages that the SRD gives a rule the engine computes. Each of
    // these is no longer `meta.manual`.
    for (const slug of [
      'adrenaline-rush',
      'brave',
      'draconic-flight',
      'dwarven-resilience',
      'dwarven-toughness',
      'fey-ancestry',
      'gnomish-cunning',
      'large-form',
      'powerful-build',
      'relentless-endurance',
      'resourceful',
      'stonecunning',
      'versatile',
    ]) {
      expect(entity(`srd-2024:feature/${slug}`)?.meta?.manual, slug).not.toBe(true);
    }
  });

  it('names only spells the pack has', () => {
    for (const each of built.entities) {
      if (each.type !== 'lineage') continue;
      for (const grant of each.grants ?? []) {
        if (grant.kind !== 'spell') continue;
        for (const id of grant.fixed ?? []) expect(entity(id)?.type, id).toBe('spell');
      }
    }
  });
});

describe('CONT-35 Dragonborn', () => {
  const red = (level: number, options?: Options) =>
    member('dragonborn', level, { lineage: 'draconic-ancestor-red', ...options });

  it('has Breath Weapon a number of times equal to the proficiency bonus, back on a long rest', () => {
    expect([1, 4, 5].map((level) => max(run(red(level)), 'breathWeapon'))).toEqual([2, 2, 3]);
    const spent = red(1, { spent: { breathWeapon: 2 } });
    expect(refused(shortRest(spent, index, {}, stamp))).toMatchObject({ code: 'unchanged' });
    const long = done(spent, longRest(spent, index, stamp));
    expect(long.entry.changes).toContainEqual({
      path: resource('breathWeapon'),
      before: 2,
      after: 0,
    });
  });

  it('has Resistance to the damage type of its ancestor, and to no other', () => {
    const fire = run(red(1));
    expect(fire.values['defenses.resist.fire']).toBe(1);
    expect(fire.values['defenses.resist.cold'] ?? 0).toBe(0);
    const silver = run(member('dragonborn', 1, { lineage: 'draconic-ancestor-silver' }));
    expect(silver.values['defenses.resist.cold']).toBe(1);
    expect(silver.values['defenses.resist.fire'] ?? 0).toBe(0);
  });

  it('has Draconic Flight once, from level 5', () => {
    expect(max(run(red(4)), 'draconicFlight')).toBeUndefined();
    expect(max(run(red(5)), 'draconicFlight')).toBe(1);
  });
});

describe('CONT-35 Dwarf', () => {
  it('has Resistance to Poison damage', () => {
    expect(run(member('dwarf', 1)).values['defenses.resist.poison']).toBe(1);
    expect(run(member('human', 1)).values['defenses.resist.poison'] ?? 0).toBe(0);
  });

  it('has Dwarven Toughness: 1 more hit point at level 1, and 1 more for each level', () => {
    const more = (level: number) =>
      Number(run(member('dwarf', level)).values['hp.max']) -
      Number(run(member('human', level)).values['hp.max']);
    expect([1, 3, 5].map(more)).toEqual([1, 3, 5]);
  });

  it('has Stonecunning a number of times equal to the proficiency bonus', () => {
    expect([1, 5].map((level) => max(run(member('dwarf', level)), 'stonecunning'))).toEqual([2, 3]);
  });
});

describe('CONT-35 Elf', () => {
  const drow = (level: number, options?: Options) =>
    member('elf', level, { lineage: 'elven-lineage-drow', ...options });
  const PICK = 'srd-2024:lineage/elven-lineage-drow#dancing-lights-ability';

  it('gives the lineage spell at level 3 and the next at level 5, once each without a slot', () => {
    const keys = (level: number) =>
      ['drowFaerieFire', 'drowDarkness'].map((key) => max(run(drow(level)), key));
    expect(keys(1)).toEqual([undefined, undefined]);
    expect(keys(3)).toEqual([1, undefined]);
    expect(keys(5)).toEqual([1, 1]);
  });

  it('casts Faerie Fire once through its grant, then it is spent until a long rest', () => {
    const character = drow(3, { picks: { [PICK]: ['wis'] } });
    const grant = 'srd-2024:lineage/elven-lineage-drow#faerie-fire';
    const cast = castSpell(character, index, { spell: 'srd-2024:spell/faerie-fire', grant }, stamp);
    expect(cast.ok).toBe(true);
    const spent = drow(3, { picks: { [PICK]: ['wis'] }, spent: { drowFaerieFire: 1 } });
    expect(
      castSpell(spent, index, { spell: 'srd-2024:spell/faerie-fire', grant }, stamp),
    ).toMatchObject({ ok: false, code: 'noUseLeft' });
    const long = done(spent, longRest(spent, index, stamp));
    expect(long.entry.changes).toContainEqual({
      path: resource('drowFaerieFire'),
      before: 1,
      after: 0,
    });
  });

  it('asks once for the casting stat of the lineage, from Intelligence, Wisdom and Charisma', () => {
    const pending = run(drow(5)).pendingChoices.filter((choice) =>
      JSON.stringify(choice).includes('-ability'),
    );
    expect(pending).toHaveLength(1);
    expect(JSON.stringify(pending[0])).toContain(PICK);
  });

  it('has a Speed of 35 feet as a Wood Elf, 30 as a High Elf', () => {
    expect(run(member('elf', 1, { lineage: 'elven-lineage-wood-elf' })).values['speed.walk']).toBe(
      35,
    );
    expect(run(member('elf', 1, { lineage: 'elven-lineage-high-elf' })).values['speed.walk']).toBe(
      30,
    );
  });
});

describe('CONT-35 Gnome', () => {
  it('has Advantage on Intelligence, Wisdom and Charisma saving throws, and on no other', () => {
    const result = run(member('gnome', 1, { lineage: 'gnomish-lineage-rock-gnome' }));
    for (const stat of ['int', 'wis', 'cha']) {
      expect(result.values[`abilities.${stat}.saveMode`], stat).toBe(1);
    }
    for (const stat of ['str', 'dex', 'con']) {
      expect(result.values[`abilities.${stat}.saveMode`] ?? 0, stat).toBe(0);
    }
  });

  it('casts Speak with Animals as a Forest Gnome a number of times equal to the bonus', () => {
    expect(
      [1, 5].map((level) =>
        max(
          run(member('gnome', level, { lineage: 'gnomish-lineage-forest-gnome' })),
          'forestGnomeSpeakWithAnimals',
        ),
      ),
    ).toEqual([2, 3]);
    expect(
      max(
        run(member('gnome', 1, { lineage: 'gnomish-lineage-rock-gnome' })),
        'forestGnomeSpeakWithAnimals',
      ),
    ).toBeUndefined();
  });
});

describe('CONT-35 Goliath', () => {
  const stone = (level: number, options?: Options) =>
    member('goliath', level, { lineage: 'giant-ancestry-stones-endurance', ...options });
  const LARGE = 'srd-2024:feature/large-form';
  const grown = Object.fromEntries(
    ['size', 'strength-checks', 'speed'].map((id) => [`${LARGE}#${id}`, true]),
  );

  it('has its Giant Ancestry boon a number of times equal to the proficiency bonus', () => {
    expect([1, 5].map((level) => max(run(stone(level)), 'giantAncestry'))).toEqual([2, 3]);
  });

  it('has Large Form once, from level 5: Large, +10 feet and Strength advantage while it lasts', () => {
    expect(max(run(stone(4)), 'largeForm')).toBeUndefined();
    expect(max(run(stone(5)), 'largeForm')).toBe(1);
    const off = run(stone(5));
    expect(off.values['speed.walk']).toBe(35);
    expect(off.values['abilities.str.checkMode'] ?? off.values['checks.str.mode'] ?? 0).toBe(0);
    const on = run(stone(5, { toggles: grown }));
    expect(on.values['speed.walk']).toBe(45);
    expect(on.keys.size?.key).toBe('large');
    expect(on.values['checks.str.mode']).toBe(1);
    expect(run(stone(4, { toggles: grown })).values['speed.walk']).toBe(35);
  });
});

describe('CONT-35 Human', () => {
  it('gives one Heroic Inspiration on a long rest, with its size chosen', () => {
    const human = member('human', 1, { current: 3 });
    expect(human.systemData.species?.size).toBe('medium');
    expect(run(human).values['inspiration.longRest']).toBe(1);
    const rested = done(human, longRest(human, index, stamp));
    expect(rested.entry.changes.map((change) => change.after)).toContain(1);
    expect(run(member('dwarf', 1)).values['inspiration.longRest']).toBe(0);
  });

  it('asks for one Origin feat', () => {
    const pending = run(member('human', 1)).pendingChoices;
    expect(JSON.stringify(pending)).toContain('srd-2024:feature/versatile#origin-feat');
  });
});

describe('CONT-35 Orc', () => {
  it('has Adrenaline Rush a number of times equal to the bonus, back on a short or a long rest', () => {
    expect([1, 5].map((level) => max(run(member('orc', level)), 'adrenalineRush'))).toEqual([2, 3]);
    const spent = member('orc', 1, { spent: { adrenalineRush: 2 } });
    const short = done(spent, shortRest(spent, index, {}, stamp));
    expect(short.entry.changes).toContainEqual({
      path: resource('adrenalineRush'),
      before: 2,
      after: 0,
    });
  });

  it('has Relentless Endurance once, back on a long rest only', () => {
    expect(max(run(member('orc', 1)), 'relentlessEndurance')).toBe(1);
    const spent = member('orc', 1, { spent: { relentlessEndurance: 1 } });
    expect(refused(shortRest(spent, index, {}, stamp))).toMatchObject({ code: 'unchanged' });
  });
});

describe('CONT-35 Tiefling', () => {
  it('has Resistance to the damage type of its legacy', () => {
    for (const [lineage, type] of [
      ['fiendish-legacy-abyssal', 'poison'],
      ['fiendish-legacy-chthonic', 'necrotic'],
      ['fiendish-legacy-infernal', 'fire'],
    ] as const) {
      expect(run(member('tiefling', 1, { lineage })).values[`defenses.resist.${type}`], type).toBe(
        1,
      );
    }
  });

  it('gives Darkness at level 5 as an Infernal, with the casting stat asked once', () => {
    const infernal = (level: number) =>
      member('tiefling', level, { lineage: 'fiendish-legacy-infernal' });
    expect([1, 3, 5].map((level) => max(run(infernal(level)), 'infernalHellishRebuke'))).toEqual([
      undefined,
      1,
      1,
    ]);
    expect([3, 5].map((level) => max(run(infernal(level)), 'infernalDarkness'))).toEqual([
      undefined,
      1,
    ]);
    const asked = run(infernal(5)).pendingChoices.filter((choice) =>
      JSON.stringify(choice).includes('-ability'),
    );
    expect(asked).toHaveLength(1);
  });
});

describe('CONT-35 Halfling', () => {
  it('names Advantage against the Frightened condition as a hint, not as a standing mode', () => {
    const brave = entity('srd-2024:feature/brave');
    expect(brave?.effects?.[0]).toMatchObject({ target: 'roll.save.all', op: 'advantage' });
    expect(brave?.effects?.[0]?.situational).toBeDefined();
    expect(run(member('halfling', 1)).values['abilities.wis.saveMode'] ?? 0).toBe(0);
  });
});
