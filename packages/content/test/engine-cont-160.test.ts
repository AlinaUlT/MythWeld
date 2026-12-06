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
import { goldenB, goldenC2024 } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2024 } from '../src/index.ts';

// CONT-160: SRD 5.2.1's Agonizing Blast (Charisma to one chosen Warlock cantrip), Blessed Strikes
// and Elemental Fury (Wisdom to all of the class's cantrips, one of two options). Expected values
// come from the SRD text and the golden scores (SPEC section 6.7): golden C 2024 has Charisma 14
// (+2 at least); golden B 2024 has Wisdom 12 (+1 at least). Each is compared with the computed
// modifier, which is the golden score's own.

const built = buildEntities('2024');
const { entities: _mini, ...header } = srd2024;
const opened = openFifthEditionPack({ ...header, entities: built.entities });
if (!opened.ok) throw new Error(opened.message);
const index = loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index;

const pick = (part: string, slug: string | undefined) =>
  slug === undefined ? {} : { [`srd-2024:feature/${part}`]: [`srd-2024:feature/${slug}`] };

function character(
  golden: FifthEditionCharacter,
  klass: string,
  level: number,
  choices: Record<string, string[]>,
): FifthEditionCharacter {
  return withTrackers(
    golden,
    {},
    {
      choices: { ...golden.choices, ...choices },
      systemData: {
        ...golden.systemData,
        inventory: [],
        classes: [
          {
            id: `srd-2024:class/${klass}`,
            level,
            hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 4)),
          },
        ],
      },
    },
  );
}

const run = (value: FifthEditionCharacter) => compute(value, index, fifthEditionModule);
const spellOf = (id: string) =>
  built.entities.find((entity) => entity.id === id) as Extract<
    FifthEditionEntity,
    { type: 'spell' }
  >;
const entity = (slug: string) =>
  built.entities.find((each) => each.id === `srd-2024:feature/${slug}`);

describe('CONT-160 Agonizing Blast of SRD 5.2.1', () => {
  const SPELLS = [
    ['chill-touch', 'chillTouch'],
    ['eldritch-blast', 'eldritchBlast'],
    ['poison-spray', 'poisonSpray'],
  ] as const;
  const warlock = (cantrip?: string, invocation = true) =>
    run(
      character(goldenC2024, 'warlock', 2, {
        ...(invocation && {
          'srd-2024:feature/warlock-eldritch-invocations#invocations': [
            'srd-2024:feature/eldritch-invocation-agonizing-blast',
          ],
        }),
        ...pick(
          'eldritch-invocation-agonizing-blast#cantrip',
          cantrip === undefined ? undefined : `eldritch-invocation-agonizing-blast-${cantrip}`,
        ),
      }),
    );

  it('offers the Warlock cantrips that deal damage as one pick', () => {
    const feature = entity('eldritch-invocation-agonizing-blast');
    expect(feature?.type === 'feature' && feature.grants).toMatchObject([
      {
        id: 'cantrip',
        kind: 'entity',
        choose: {
          count: 1,
          from: SPELLS.map(
            ([slug]) => `srd-2024:feature/eldritch-invocation-agonizing-blast-${slug}`,
          ),
        },
      },
    ]);
  });

  it('offers exactly the Warlock cantrips of the pack that deal damage', () => {
    const eligible = built.entities
      .filter(
        (each) =>
          each.type === 'spell' &&
          each.level === 0 &&
          each.classes?.includes('warlock') &&
          (each.damage?.length ?? 0) > 0,
      )
      .map((each) => each.id.split('/')[1])
      .sort();
    expect(eligible).toEqual(SPELLS.map(([slug]) => slug).sort());
  });

  it.each(SPELLS)('with %s picked adds Charisma to that spell only', (slug, key) => {
    const { values } = warlock(slug);
    const charisma = values['abilities.cha.mod'] as number;
    expect(charisma).toBeGreaterThanOrEqual(2);
    for (const [, other] of SPELLS) {
      expect(values[`damage.spell.id.${other}.bonus`] ?? 0, other).toBe(
        other === key ? charisma : 0,
      );
    }
  });

  it('puts the bonus in the damage of the picked cantrip and not of another', () => {
    const { values } = warlock('eldritch-blast');
    const dice = (id: string) => spellDice(spellOf(id), values).damage.map((each) => each.formula);
    expect(dice('srd-2024:spell/eldritch-blast')[0]).toContain(
      '+ @damage.spell.id.eldritchBlast.bonus',
    );
    expect(dice('srd-2024:spell/chill-touch')[0]).not.toContain('@damage.spell.id');
  });

  it('adds nothing before the cantrip is picked, or without the invocation', () => {
    for (const result of [warlock(undefined), warlock('eldritch-blast', false)]) {
      for (const [, key] of SPELLS) {
        expect(result.values[`damage.spell.id.${key}.bonus`] ?? 0, key).toBe(0);
      }
    }
  });

  it('writes the cantrip into the option’s words', () => {
    const option = entity('eldritch-invocation-agonizing-blast-poison-spray');
    expect(option?.text?.en).toBe(
      'You can add your Charisma modifier to Poison Spray’s damage rolls.',
    );
  });

  it('leaves SRD 5.1’s invocation as it was: fixed on Eldritch Blast, no pick', () => {
    const old = buildEntities('2014').entities;
    const feature = old.find(
      (each) => each.id === 'srd-2014:feature/eldritch-invocation-agonizing-blast',
    );
    expect(feature?.type === 'feature' && feature.grants).toBeUndefined();
    expect(
      old.filter((each) =>
        each.id.startsWith('srd-2014:feature/eldritch-invocation-agonizing-blast-'),
      ),
    ).toEqual([]);
  });
});

describe('CONT-160 the mechanized options', () => {
  it('writes an effect on each of the five', () => {
    for (const id of [
      'srd-2024:feature/cleric-blessed-strikes-potent-spellcasting',
      'srd-2024:feature/druid-elemental-fury-potent-spellcasting',
      'srd-2024:feature/eldritch-invocation-agonizing-blast-chill-touch',
      'srd-2024:feature/eldritch-invocation-agonizing-blast-eldritch-blast',
      'srd-2024:feature/eldritch-invocation-agonizing-blast-poison-spray',
    ]) {
      expect(built.mechanized, id).toContain(id);
    }
  });
});

describe('CONT-160 Blessed Strikes and Elemental Fury of SRD 5.2.1', () => {
  const cases = [
    ['cleric', 'cleric-blessed-strikes', 'divine-strike', 'sacred-flame', 'Cleric'],
    ['druid', 'druid-elemental-fury', 'primal-strike', 'produce-flame', 'Druid'],
  ] as const;

  it.each(cases)('offers the %s’s two options as one pick', (_klass, feature, other) => {
    const own = entity(feature);
    expect(own?.type === 'feature' && own.grants).toMatchObject([
      {
        id: 'option',
        kind: 'entity',
        choose: {
          count: 1,
          from: expect.arrayContaining([`srd-2024:feature/${feature}-potent-spellcasting`]),
        },
      },
    ]);
    expect(entity(`${feature}-${other}`)).toBeDefined();
  });

  it.each(cases)('with Potent Spellcasting adds Wisdom to the %s’s cantrips', (klass, feature) => {
    const { values } = run(
      character(goldenB, klass, 7, pick(`${feature}#option`, `${feature}-potent-spellcasting`)),
    );
    const wisdom = values['abilities.wis.mod'] as number;
    expect(wisdom).toBeGreaterThanOrEqual(1);
    expect(values[`damage.spell.cantrip.${klass}.bonus`]).toBe(wisdom);
    const other = klass === 'cleric' ? 'druid' : 'cleric';
    expect(values[`damage.spell.cantrip.${other}.bonus`] ?? 0).toBe(0);
  });

  it.each(cases)(
    'with the other option adds nothing to the %s’s cantrips',
    (klass, feature, other) => {
      const { values } = run(
        character(goldenB, klass, 7, pick(`${feature}#option`, `${feature}-${other}`)),
      );
      expect(values[`damage.spell.cantrip.${klass}.bonus`] ?? 0).toBe(0);
    },
  );

  it.each(cases)(
    'puts Wisdom in the first damage of a %s cantrip',
    (klass, feature, _o, cantrip) => {
      const { values } = run(
        character(goldenB, klass, 7, pick(`${feature}#option`, `${feature}-potent-spellcasting`)),
      );
      const formula = spellDice(spellOf(`srd-2024:spell/${cantrip}`), values).damage[0]?.formula;
      expect(formula).toContain(`+ @damage.spell.cantrip.${klass}.bonus`);
    },
  );

  it.each(cases)('adds nothing before the %s picks', (klass) => {
    const { values } = run(character(goldenB, klass, 7, {}));
    expect(values[`damage.spell.cantrip.${klass}.bonus`] ?? 0).toBe(0);
  });

  it('writes each option’s words from the feature’s text', () => {
    expect(entity('cleric-blessed-strikes-potent-spellcasting')?.text?.en).toBe(
      'Add your Wisdom modifier to the damage you deal with any Cleric cantrip.',
    );
    expect(entity('druid-elemental-fury-primal-strike')?.text?.en).toMatch(
      /^Once on each of your turns/,
    );
  });
});
