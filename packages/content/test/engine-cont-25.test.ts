import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  fifthEditionModule,
  openFifthEditionCharacter,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenA, goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import type { Ruleset } from '../src/import/frame.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-25: the Druid's hand-written mechanics, built through the real build (CONT-16) over the real
// import. What each feature gives is read from the SRD text (the ticket's §8); the numbers below
// are the SRD's: SRD 5.1 Wild Shape "twice", SRD 5.2.1's Druid Features table (2 uses at levels 2
// to 5), and the circle spell lists of the source's Land subclass.

const built = { '2014': buildEntities('2014'), '2024': buildEntities('2024') };

function indexOf(ruleset: Ruleset) {
  const { entities: _mini, ...header } = ruleset === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({
    ...header,
    entities: built[ruleset].entities,
  });
  if (!opened.ok) throw new Error(opened.message);
  return loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;
}
const index = { '2014': indexOf('2014'), '2024': indexOf('2024') };

type Druid = {
  ruleset: Ruleset;
  level: number;
  subclass?: string;
  choices?: Record<string, string[]>;
};

function druid({ ruleset, level, subclass, choices = {} }: Druid) {
  const base = ruleset === '2014' ? goldenA : goldenB;
  const opened = openFifthEditionCharacter({
    ...base,
    choices: { ...base.choices, ...choices },
    systemData: {
      ...base.systemData,
      classes: [
        {
          id: `srd-${ruleset}:class/druid`,
          ...(subclass !== undefined && { subclass }),
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index[ruleset], fifthEditionModule);
}

/** The spells the character's grants give: the fixed ones, and the ones a pick chose. */
const idsOf = (result: ReturnType<typeof druid>) =>
  result.grants.flatMap(({ grant, chosen }) =>
    grant.kind === 'spell' ? [...(grant.fixed ?? []), ...chosen] : [],
  );

const DRUID_FILES = {
  '2014': [
    'bonus-cantrip',
    'circle-of-the-land-arctic',
    'circle-of-the-land-coast',
    'circle-of-the-land-desert',
    'circle-of-the-land-forest',
    'circle-of-the-land-grassland',
    'circle-of-the-land-mountain',
    'circle-of-the-land-swamp',
    'druidic',
    'natural-recovery',
    'wild-shape-cr-1-4-or-below-no-flying-or-swim-speed',
  ].map((slug) => `srd-2014:feature/${slug}`),
  '2024': ['druid-druidic', 'druid-wild-resurgence', 'druid-wild-shape'].map(
    (slug) => `srd-2024:feature/${slug}`,
  ),
} as const;

describe('CONT-25 the build merges the Druid files', () => {
  it.each(['2014', '2024'] as const)('has no problem and mechanizes the Druid of %s', (ruleset) => {
    expect(built[ruleset].problems).toEqual([]);
    expect(built[ruleset].mechanized).toEqual(expect.arrayContaining([...DRUID_FILES[ruleset]]));
  });

  it('mechanizes the Land subclass of SRD 5.1, for its terrain', () => {
    expect(built['2014'].mechanized).toContain('srd-2014:subclass/land');
  });
});

describe('CONT-25 when Wild Shape and Wild Resurgence are used', () => {
  const activation = (ruleset: Ruleset, id: string) => {
    const entity = built[ruleset].entities.find((found) => found.id === id);
    return entity?.type === 'feature' ? entity.activation : undefined;
  };

  it('is an action in SRD 5.1, a bonus action in SRD 5.2.1; Wild Resurgence needs no action', () => {
    expect(
      activation('2014', 'srd-2014:feature/wild-shape-cr-1-4-or-below-no-flying-or-swim-speed'),
    ).toBe('action');
    expect(activation('2024', 'srd-2024:feature/druid-wild-shape')).toBe('bonus');
    expect(activation('2024', 'srd-2024:feature/druid-wild-resurgence')).toBe('free');
  });
});

describe('CONT-25 SRD 5.1 Druid', () => {
  it('has Wild Shape twice from level 2, back on a short or a long rest, and none at level 1', () => {
    expect(druid({ ruleset: '2014', level: 1 }).values['resources.wildShape.max']).toBeUndefined();
    for (const level of [2, 4]) {
      expect(druid({ ruleset: '2014', level }).values['resources.wildShape.max']).toBe(2);
    }
    const wild = index['2014'].get(
      'srd-2014:feature/wild-shape-cr-1-4-or-below-no-flying-or-swim-speed',
    );
    expect(JSON.stringify(wild)).toContain('"short","amount":"all"');
  });

  it('CONT-84 knows Druidic, a language the pack adds by hand', () => {
    const one = druid({ ruleset: '2014', level: 1 });
    expect(one.proficiencies.some((p) => p.category === 'language' && p.key === 'druidic')).toBe(
      true,
    );
    expect(built['2014'].entities.find((e) => e.id === 'srd-2014:language/druidic')).toMatchObject({
      type: 'language',
      key: 'druidic',
      name: { en: 'Druidic' },
    });
  });

  it('has the Land circle: Natural Recovery once per long rest, and the terrain a person picks', () => {
    const picks = {
      'srd-2014:feature/circle-of-the-land#subfeatures': [
        'srd-2014:feature/circle-of-the-land-arctic',
      ],
    };
    const two = druid({
      ruleset: '2014',
      level: 2,
      subclass: 'srd-2014:subclass/land',
      choices: picks,
    });
    expect(two.values['resources.naturalRecovery.max']).toBe(1);
    const bonus = two.pendingChoices.find((c) => c.part.includes('bonus-cantrip'));
    expect(bonus?.options).toHaveLength(7);
    // Circle spells: arctic gives Hold Person and Spike Growth at level 3, Sleet Storm and Slow at 5.
    expect(idsOf(two)).not.toContain('srd-2014:spell/hold-person');
    const three = druid({
      ruleset: '2014',
      level: 3,
      subclass: 'srd-2014:subclass/land',
      choices: picks,
    });
    expect(idsOf(three)).toEqual(
      expect.arrayContaining(['srd-2014:spell/hold-person', 'srd-2014:spell/spike-growth']),
    );
    expect(idsOf(three)).not.toContain('srd-2014:spell/sleet-storm');
    const five = druid({
      ruleset: '2014',
      level: 5,
      subclass: 'srd-2014:subclass/land',
      choices: picks,
    });
    expect(idsOf(five)).toEqual(
      expect.arrayContaining(['srd-2014:spell/sleet-storm', 'srd-2014:spell/slow']),
    );
  });
});

describe('CONT-25 SRD 5.2.1 Druid', () => {
  it('has Wild Shape from the class table: none before level 2, 2 uses at levels 2 to 5', () => {
    expect(druid({ ruleset: '2024', level: 1 }).values['resources.wildShape.max']).toBeUndefined();
    for (const level of [2, 3, 4, 5]) {
      expect(druid({ ruleset: '2024', level }).values['resources.wildShape.max']).toBe(2);
    }
  });

  it('knows Druidic and always has Speak with Animals prepared', () => {
    const one = druid({ ruleset: '2024', level: 1 });
    expect(one.proficiencies.some((p) => p.category === 'language' && p.key === 'druidic')).toBe(
      true,
    );
    expect(idsOf(one)).toContain('srd-2024:spell/speak-with-animals');
  });

  it('has the Wild Resurgence slot once per long rest from level 5 only', () => {
    expect(
      druid({ ruleset: '2024', level: 4 }).values['resources.wildResurgenceSlot.max'],
    ).toBeUndefined();
    expect(druid({ ruleset: '2024', level: 5 }).values['resources.wildResurgenceSlot.max']).toBe(1);
  });
});
