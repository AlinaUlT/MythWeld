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

// CONT-77: SRD 5.2.1's Divine Order (Cleric level 1): the person takes one of two bundles.
// Protector: proficiency with Martial weapons and training with Heavy armor. Thaumaturge: one more
// cantrip from the Cleric list, and a bonus to Intelligence (Arcana or Religion) checks equal to
// the Wisdom modifier, minimum +1. The Cleric's cantrips are the seven of CONT-95 (read from
// `5e-SRD-Spells.json`, 5e-database e6edf9a).

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const { index } = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]);

const feature = 'srd-2024:feature/cleric-divine-order';
const protector = `${feature}-protector`;
const thaumaturge = `${feature}-thaumaturge`;
const order = `${feature}#order`;
const cantrip = `${thaumaturge}#cantrip`;

const cleric = (level: number, picks: Record<string, string[]> = {}, wis?: number) =>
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
            id: 'srd-2024:class/cleric',
            level,
            hp: ['max', ...Array(level - 1).fill('avg')],
          },
        ],
      },
    },
  );

const run = (character: ReturnType<typeof cleric>) => compute(character, index, fifthEditionModule);

const given = (character: ReturnType<typeof cleric>) =>
  run(character).proficiencies.map(({ category, key, from }) => `${category} ${key} ← ${from}`);

describe('CONT-77 Divine Order', () => {
  it('builds without a problem, with the two bundles as entities holding their SRD sentences', () => {
    expect(built.problems).toEqual([]);
    const named = (id: string) => built.entities.find((entity) => entity.id === id);
    expect(named(protector)?.name).toEqual({ en: 'Divine Order: Protector' });
    expect(named(protector)?.text?.en).toBe(
      'Trained for battle, you gain proficiency with Martial weapons and training with Heavy armor.',
    );
    expect(named(thaumaturge)?.name).toEqual({
      en: 'Divine Order: Thaumaturge',
    });
    expect(named(thaumaturge)?.text?.en).toMatch(
      /^You know one extra cantrip from the Cleric spell list\./,
    );
    expect(built.mechanized).toEqual(expect.arrayContaining([protector, thaumaturge]));
  });

  it('asks for one of the two bundles at level 1, and nothing while it is not picked', () => {
    const pending = run(cleric(1)).pendingChoices.find((each) => each.part === order);
    expect([...(pending?.options ?? [])].sort()).toEqual([protector, thaumaturge]);
    expect(given(cleric(1)).filter((each) => /martial|heavy/.test(each))).toEqual([]);
    expect(run(cleric(1)).values['skills.religion.bonus']).toBe(0);
  });

  it('Protector gives Martial weapons and Heavy armor, with the part that gave each', () => {
    const character = cleric(1, { [order]: [protector] });
    expect(run(character).pendingChoices.some((each) => each.part === order)).toBe(false);
    expect(given(character)).toEqual(
      expect.arrayContaining([
        `weapon martial ← ${protector}#weapons`,
        `armor heavy ← ${protector}#armor`,
      ]),
    );
    expect(run(character).pendingChoices.some((each) => each.part === cantrip)).toBe(false);
  });

  it('Thaumaturge asks for a Cleric cantrip and gives it, cast with Wisdom', () => {
    const character = cleric(1, { [order]: [thaumaturge] });
    const options = run(character).pendingChoices.find((each) => each.part === cantrip)?.options;
    expect([...(options ?? [])].sort()).toEqual(
      [
        'guidance',
        'light',
        'mending',
        'resistance',
        'sacred-flame',
        'spare-the-dying',
        'thaumaturgy',
      ].map((slug) => `srd-2024:spell/${slug}`),
    );
    const picked = cleric(1, {
      [order]: [thaumaturge],
      [cantrip]: ['srd-2024:spell/light'],
    });
    expect(run(picked).pendingChoices.some((each) => each.part === cantrip)).toBe(false);
    const known = fifthEditionSpells(picked, run(picked)).granted.filter(
      ({ spell }) => spell === 'srd-2024:spell/light',
    );
    expect(known).toHaveLength(1);
    expect(given(picked).filter((each) => /martial|heavy/.test(each))).toEqual([]);
  });

  it('Thaumaturge adds the Wisdom modifier to Arcana and Religion only, at least +1', () => {
    const picks = { [order]: [thaumaturge] };
    // Wisdom 8 has modifier -1 and 12 has +1: the minimum +1 holds for both. Wisdom 18 has +4.
    for (const [wis, bonus] of [
      [8, 1],
      [12, 1],
      [18, 4],
    ] as const) {
      const base = run(cleric(1, {}, wis));
      const result = run(cleric(1, picks, wis));
      for (const skill of ['arcana', 'religion']) {
        const key = `skills.${skill}.bonus`;
        expect(
          Number(result.values[key] ?? 0) - Number(base.values[key] ?? 0),
          `${skill} at Wisdom ${wis}`,
        ).toBe(bonus);
      }
      for (const skill of ['history', 'nature', 'medicine']) {
        const key = `skills.${skill}.bonus`;
        expect(result.values[key] ?? 0, skill).toBe(base.values[key] ?? 0);
      }
    }
  });
});
