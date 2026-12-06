import { compute, loadContentIndex } from '@grimoire/engine';
import {
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionPack,
  spellDice,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { withTrackers } from '../../system-5e/test/action-checks.ts';
import { goldenC2024 } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-220: SRD 5.2.1's Eldritch Spear (the chosen cantrip's range grows by 30 feet times the
// Warlock level) and Repelling Blast (a hit with the chosen cantrip pushes a Large or smaller
// creature up to 10 feet). Expected values come from the invocation texts (pinned PDF, pages 73
// and 74), not from a run: at Warlock level 5, Eldritch Blast's 120 feet and Poison Spray's 30.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;

const LEVEL = 5;
const SPEAR = 'eldritch-invocation-eldritch-spear';
const REPEL = 'eldritch-invocation-repelling-blast';

function warlock(invocation: string | undefined, cantrip: string | undefined) {
  const base = goldenC2024;
  const choices: Record<string, string[]> = { ...base.choices };
  if (invocation !== undefined) {
    choices['srd-2024:feature/warlock-eldritch-invocations#invocations'] = [
      `srd-2024:feature/${invocation}`,
    ];
    if (cantrip !== undefined)
      choices[`srd-2024:feature/${invocation}#cantrip`] = [
        `srd-2024:feature/${invocation}-${cantrip}`,
      ];
  }
  const value: FifthEditionCharacter = withTrackers(
    base,
    {},
    {
      choices,
      systemData: {
        ...base.systemData,
        inventory: [],
        classes: [
          {
            id: 'srd-2024:class/warlock',
            level: LEVEL,
            hp: Array.from({ length: LEVEL }, (_, i) => (i === 0 ? 'max' : 4)),
          },
        ],
      },
    },
  );
  return compute(value, index, fifthEditionModule).values;
}

const spellOf = (slug: string) =>
  built.entities.find((entity) => entity.id === `srd-2024:spell/${slug}`) as Extract<
    FifthEditionEntity,
    { type: 'spell' }
  >;
const feature = (slug: string) =>
  built.entities.find((each) => each.id === `srd-2024:feature/${slug}`);

describe('CONT-220 the five option entities', () => {
  it.each([
    'eldritch-invocation-eldritch-spear-eldritch-blast',
    'eldritch-invocation-eldritch-spear-poison-spray',
    'eldritch-invocation-repelling-blast-chill-touch',
    'eldritch-invocation-repelling-blast-eldritch-blast',
    'eldritch-invocation-repelling-blast-poison-spray',
  ])('%s has one effect', (slug) => {
    const own = feature(slug);
    expect(own?.type === 'feature' && own.effects?.length).toBe(1);
  });
});

describe('CONT-220 Eldritch Spear', () => {
  it('offers the Warlock cantrips that deal damage and have a range of 10+ feet', () => {
    const eligible = built.entities
      .filter(
        (each) =>
          each.type === 'spell' &&
          each.level === 0 &&
          each.classes?.includes('warlock') &&
          (each.damage?.length ?? 0) > 0 &&
          each.range.kind === 'distance' &&
          (each.range.distance ?? 0) >= 10,
      )
      .map((each) => each.id.split('/')[1])
      .sort();
    expect(eligible).toEqual(['eldritch-blast', 'poison-spray']);
    const own = feature(SPEAR);
    expect(own?.type === 'feature' && own.repeatable).toBe(true);
    expect(own?.type === 'feature' && own.grants).toMatchObject([
      {
        id: 'cantrip',
        choose: { count: 1, from: eligible.map((slug) => `srd-2024:feature/${SPEAR}-${slug}`) },
      },
    ]);
  });

  it.each([
    ['eldritch-blast', 'eldritchBlast', 120, 'poisonSpray', 'poison-spray'],
    ['poison-spray', 'poisonSpray', 30, 'eldritchBlast', 'eldritch-blast'],
  ] as const)(
    '%s: 30 feet per Warlock level on that spell only',
    (slug, key, own, otherKey, otherSlug) => {
      const values = warlock(SPEAR, slug);
      expect(values[`spell.id.${key}.range`]).toBe(30 * LEVEL);
      expect(values[`spell.id.${otherKey}.range`] ?? 0).toBe(0);
      expect(spellDice(spellOf(slug), values).range).toBe(own + 30 * LEVEL);
      const other = spellDice(spellOf(otherSlug), values).range;
      expect(other).toBeUndefined();
    },
  );

  it('adds nothing before a pick, or without the invocation', () => {
    for (const values of [warlock(SPEAR, undefined), warlock(undefined, undefined)]) {
      expect(spellDice(spellOf('eldritch-blast'), values).range).toBeUndefined();
    }
  });

  it('leaves Chill Touch (range Touch) alone', () => {
    const values = warlock(SPEAR, 'eldritch-blast');
    expect(spellDice(spellOf('chill-touch'), values).range).toBeUndefined();
  });
});

describe('CONT-220 Repelling Blast', () => {
  it('offers the Warlock cantrips that need an attack roll', () => {
    const eligible = built.entities
      .filter(
        (each) =>
          each.type === 'spell' &&
          each.level === 0 &&
          each.classes?.includes('warlock') &&
          each.attack !== undefined,
      )
      .map((each) => each.id.split('/')[1])
      .sort();
    expect(eligible).toEqual(['chill-touch', 'eldritch-blast', 'poison-spray']);
    const own = feature(REPEL);
    expect(own?.type === 'feature' && own.repeatable).toBe(true);
    expect(own?.type === 'feature' && own.grants).toMatchObject([
      {
        id: 'cantrip',
        choose: { count: 1, from: eligible.map((slug) => `srd-2024:feature/${REPEL}-${slug}`) },
      },
    ]);
  });

  it.each([
    ['chill-touch', 'chillTouch'],
    ['eldritch-blast', 'eldritchBlast'],
    ['poison-spray', 'poisonSpray'],
  ] as const)('%s: a push of 10 feet on that spell only', (slug, key) => {
    const values = warlock(REPEL, slug);
    for (const other of ['chill-touch', 'eldritch-blast', 'poison-spray']) {
      expect(spellDice(spellOf(other), values).push, other).toBe(other === slug ? 10 : undefined);
    }
    expect(values[`spell.id.${key}.push`]).toBe(10);
    expect(spellDice(spellOf(slug), values).range).toBeUndefined();
  });

  it('pushes nothing before a pick', () => {
    expect(spellDice(spellOf('eldritch-blast'), warlock(REPEL, undefined)).push).toBeUndefined();
  });

  it('puts the cantrip in the sentence of each option', () => {
    const text = (slug: string) => {
      const found = feature(slug);
      return found?.type === 'feature' ? found.text?.en : undefined;
    };
    expect(text(`${REPEL}-chill-touch`)).toContain('with Chill Touch, you can push');
    expect(text(`${SPEAR}-poison-spray`)).toContain('When you cast Poison Spray, its range');
  });
});
