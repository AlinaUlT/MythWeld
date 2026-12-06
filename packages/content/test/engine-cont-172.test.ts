import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  fifthEditionModule,
  fifthEditionSpells,
  openFifthEditionPack,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-172: SRD 5.2.1's Primal Order (Druid level 1): the person takes one of two bundles.
// Magician: one more cantrip from the Druid list, and a bonus to Intelligence (Arcana or Nature)
// checks equal to the Wisdom modifier, minimum +1. Warden: proficiency with Martial weapons and
// training with Medium armor. The Druid's cantrips are the eleven of `5e-SRD-Spells.json`
// (5e-database e6edf9a).

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const feature = 'srd-2024:feature/druid-primal-order';
const warden = `${feature}-warden`;
const magician = `${feature}-magician`;
const order = `${feature}#order`;
const cantrip = `${magician}#cantrip`;

const druid = (level: number, picks: Record<string, string[]> = {}, wis?: number) =>
  withTrackers(
    goldenB,
    { resources: {} },
    {
      choices: { ...goldenB.choices, ...picks },
      ...(wis !== undefined && {
        abilities: { base: { ...goldenB.abilities.base, wis } },
      }),
      systemData: {
        ...goldenB.systemData,
        classes: [
          {
            id: 'srd-2024:class/druid',
            level,
            hp: ['max', ...Array(level - 1).fill('avg')],
          },
        ],
      },
    },
  );

const run = (character: ReturnType<typeof druid>) => compute(character, index, fifthEditionModule);

const given = (character: ReturnType<typeof druid>) =>
  run(character).proficiencies.map(({ category, key, from }) => `${category} ${key} ← ${from}`);

describe('CONT-172 Primal Order', () => {
  it('builds without a problem, with the two bundles as entities holding their SRD sentences', () => {
    expect(built.problems).toEqual([]);
    const named = (id: string) => built.entities.find((entity) => entity.id === id);
    expect(named(warden)?.name).toEqual({ en: 'Primal Order: Warden' });
    expect(named(warden)?.text?.en).toBe(
      'Trained for battle, you gain proficiency with Martial weapons and training with Medium armor.',
    );
    expect(named(magician)?.name).toEqual({ en: 'Primal Order: Magician' });
    expect(named(magician)?.text?.en).toMatch(
      /^You know one extra cantrip from the Druid spell list\./,
    );
    expect(built.mechanized).toEqual(expect.arrayContaining([warden, magician]));
  });

  it('asks for one of the two bundles at level 1, and nothing while it is not picked', () => {
    const pending = run(druid(1)).pendingChoices.find((each) => each.part === order);
    expect([...(pending?.options ?? [])].sort()).toEqual([magician, warden]);
    expect(given(druid(1)).filter((each) => /martial|medium/.test(each))).toEqual([]);
    expect(run(druid(1)).values['skills.nature.bonus']).toBe(0);
  });

  it('Warden gives Martial weapons and Medium armor, with the part that gave each', () => {
    const character = druid(1, { [order]: [warden] });
    expect(run(character).pendingChoices.some((each) => each.part === order)).toBe(false);
    expect(given(character)).toEqual(
      expect.arrayContaining([
        `weapon martial ← ${warden}#weapons`,
        `armor medium ← ${warden}#armor`,
      ]),
    );
    expect(run(character).pendingChoices.some((each) => each.part === cantrip)).toBe(false);
  });

  it('Magician asks for a Druid cantrip and gives it, cast with Wisdom', () => {
    const character = druid(1, { [order]: [magician] });
    const options = run(character).pendingChoices.find((each) => each.part === cantrip)?.options;
    expect([...(options ?? [])].sort()).toEqual(
      [
        'druidcraft',
        'elementalism',
        'guidance',
        'mending',
        'message',
        'poison-spray',
        'produce-flame',
        'resistance',
        'shillelagh',
        'spare-the-dying',
        'starry-wisp',
      ].map((slug) => `srd-2024:spell/${slug}`),
    );
    const picked = druid(1, {
      [order]: [magician],
      [cantrip]: ['srd-2024:spell/druidcraft'],
    });
    expect(run(picked).pendingChoices.some((each) => each.part === cantrip)).toBe(false);
    const known = fifthEditionSpells(picked, run(picked)).granted.filter(
      ({ spell }) => spell === 'srd-2024:spell/druidcraft',
    );
    expect(known).toHaveLength(1);
    expect(given(picked).filter((each) => /martial|medium/.test(each))).toEqual([]);
  });

  it('Magician adds the Wisdom modifier to Arcana and Nature only, at least +1', () => {
    const picks = { [order]: [magician] };
    // Wisdom 8 has modifier -1 and 12 has +1: the minimum +1 holds for both. Wisdom 18 has +4.
    for (const [wis, bonus] of [
      [8, 1],
      [12, 1],
      [18, 4],
    ] as const) {
      const base = run(druid(1, {}, wis));
      const result = run(druid(1, picks, wis));
      for (const skill of ['arcana', 'nature']) {
        const key = `skills.${skill}.bonus`;
        expect(
          Number(result.values[key] ?? 0) - Number(base.values[key] ?? 0),
          `${skill} at Wisdom ${wis}`,
        ).toBe(bonus);
      }
      for (const skill of ['history', 'religion', 'medicine']) {
        const key = `skills.${skill}.bonus`;
        expect(result.values[key] ?? 0, skill).toBe(base.values[key] ?? 0);
      }
    }
  });
});
