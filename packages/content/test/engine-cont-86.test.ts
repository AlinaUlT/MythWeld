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
import { goldenA, goldenC2024 } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { srd2014, srd2024 } from '../src/index.ts';

// CONT-86: the features that add an ability modifier to damage of one spell or one school, in the
// real built packs. Expected values come from the SRD text (§8) and the golden characters'
// scores: golden A (2014) has Charisma 12 (+1) and Intelligence 8 (-1); golden C (2024) has
// Intelligence 15 (+2).

function indexOf(ruleset: '2014' | '2024') {
  const built = buildEntities(ruleset);
  expect(built.problems).toEqual([]);
  const { entities: _mini, ...header } = ruleset === '2014' ? srd2014 : srd2024;
  const opened = openFifthEditionPack({ ...header, entities: built.entities });
  if (!opened.ok) throw new Error(opened.message);
  return { built, index: loadContentIndex(FIFTH_EDITION_SYSTEM, [opened.value]).index };
}

const old = indexOf('2014');
const recent = indexOf('2024');

/** A golden with these features given by hand. */
function having(golden: FifthEditionCharacter, pack: string, slugs: string[]) {
  return withTrackers(
    golden,
    {},
    {
      systemData: {
        ...golden.systemData,
        feats: slugs.map((slug) => ({ id: `${pack}:feature/${slug}` })),
      },
    },
  );
}

const spellOf = (built: typeof old.built, id: string) =>
  built.entities.find((entity) => entity.id === id) as Extract<
    FifthEditionEntity,
    { type: 'spell' }
  >;

describe('CONT-86 Agonizing Blast of SRD 5.1', () => {
  const slug = 'eldritch-invocation-agonizing-blast';
  const blast = spellOf(old.built, 'srd-2014:spell/eldritch-blast');

  it('adds the Charisma modifier to the damage of eldritch blast', () => {
    const values = compute(
      having(goldenA, 'srd-2014', [slug]),
      old.index,
      fifthEditionModule,
    ).values;
    expect(values['damage.spell.id.eldritchBlast.bonus']).toBe(1);
    expect(spellDice(blast, values).damage).toEqual([
      { formula: '1d10 + @damage.spell.id.eldritchBlast.bonus', type: 'force' },
    ]);
  });

  it('does not reach another cantrip, and is not there without the feature', () => {
    const values = compute(
      having(goldenA, 'srd-2014', [slug]),
      old.index,
      fifthEditionModule,
    ).values;
    const fireBolt = spellOf(old.built, 'srd-2014:spell/fire-bolt');
    expect(spellDice(fireBolt, { ...values, 'cantrip.upgrades': 0 }).damage[0]?.formula).toBe(
      '1d10',
    );
    const bare = compute(having(goldenA, 'srd-2014', []), old.index, fifthEditionModule).values;
    expect(bare['damage.spell.id.eldritchBlast.bonus']).toBeUndefined();
  });
});

describe('CONT-86 Empowered Evocation', () => {
  it('adds the Intelligence modifier to a spell of the Evocation school, in SRD 5.1', () => {
    const values = compute(
      having(goldenA, 'srd-2014', ['empowered-evocation']),
      old.index,
      fifthEditionModule,
    ).values;
    expect(values['damage.spell.school.evocation.bonus']).toBe(-1);
    const ball = spellOf(old.built, 'srd-2014:spell/fireball');
    expect(spellDice(ball, values, { slot: 3 }).damage[0]?.formula).toBe(
      '8d6 + @damage.spell.school.evocation.bonus',
    );
    const other = spellOf(old.built, 'srd-2014:spell/cure-wounds');
    expect(spellDice(other, values, { slot: 1 }).damage).toEqual([]);
  });

  it('does the same in SRD 5.2.1', () => {
    const values = compute(
      having(goldenC2024, 'srd-2024', ['evoker-empowered-evocation']),
      recent.index,
      fifthEditionModule,
    ).values;
    expect(values['damage.spell.school.evocation.bonus']).toBe(2);
    const ball = spellOf(recent.built, 'srd-2024:spell/fireball');
    expect(spellDice(ball, values, { slot: 3 }).damage[0]?.formula).toBe(
      '8d6 + @damage.spell.school.evocation.bonus',
    );
  });

  it('mechanizes these three features', () => {
    expect([...old.built.mechanized]).toEqual(
      expect.arrayContaining([
        'srd-2014:feature/eldritch-invocation-agonizing-blast',
        'srd-2014:feature/empowered-evocation',
      ]),
    );
    expect([...recent.built.mechanized]).toContain('srd-2024:feature/evoker-empowered-evocation');
  });
});
