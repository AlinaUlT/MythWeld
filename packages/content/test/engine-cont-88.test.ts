import { compute } from '@grimoire/engine';
import { fifthEditionModule, openFifthEditionCharacter } from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-88: the Eldritch Invocations choice of SRD 5.1 counts by the Warlock table's
// "Invocations Known" column. The SRD 5.1 table, read by hand: level 1 none, levels 2 and 3 two,
// levels 4 and 5 three. Every number below is from that table, never from a run.

const built = buildEntities('2014');
const index = importedIndex(
  '2014',
  Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
).index;
const PART = 'srd-2014:feature/eldritch-invocations#invocations';
const feature = (slug: string) => `srd-2014:feature/eldritch-invocation-${slug}`;

/** A Warlock of `level` that picked these invocations. */
function warlock(level: number, picked: readonly string[]) {
  const opened = openFifthEditionCharacter({
    ...goldenC2014,
    choices: picked.length === 0 ? {} : { [PART]: picked.map(feature) },
    systemData: {
      ...goldenC2014.systemData,
      inventory: [],
      feats: [],
      classes: [
        {
          id: 'srd-2014:class/warlock',
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index, fifthEditionModule);
}

const pending = (level: number, picked: readonly string[] = []) =>
  warlock(level, picked).pendingChoices.filter((choice) => choice.part === PART);

describe('CONT-88 Eldritch Invocations are a choice with the class table count', () => {
  it('offers no choice at level 1, and two picks at levels 2 and 3', () => {
    expect(pending(1)).toEqual([]);
    for (const level of [2, 3]) {
      const [choice] = pending(level);
      expect(choice?.grant).toMatchObject({ choose: { count: 2 } });
    }
  });

  it('asks for three at levels 4 and 5', () => {
    for (const level of [4, 5]) {
      expect(pending(level)[0]?.grant).toMatchObject({ choose: { count: 3 } });
    }
  });

  it('lists every invocation of the pack and nothing else', () => {
    const everyInvocation = built.entities
      .filter((entity) => entity.id.startsWith('srd-2014:feature/eldritch-invocation-'))
      .map((entity) => entity.id)
      .sort();
    expect(everyInvocation.length).toBeGreaterThan(20);
    expect([...(pending(2)[0]?.options ?? [])].sort()).toEqual(everyInvocation);
  });

  it('is made once two are picked at level 2, and asks one more at level 4', () => {
    expect(pending(2, ['agonizing-blast', 'beast-speech'])).toEqual([]);
    const [choice] = pending(4, ['agonizing-blast', 'beast-speech']);
    expect(choice?.chosen).toEqual([feature('agonizing-blast'), feature('beast-speech')]);
    expect(choice?.grant).toMatchObject({ choose: { count: 3 } });
  });

  it('gives what the picked invocations give', () => {
    const result = warlock(2, ['armor-of-shadows', 'beast-speech']);
    expect(result.warnings.filter((warning) => warning.code === 'noColumn')).toEqual([]);
    const had = result.entities.map((entity) => entity.entity.id);
    expect(had).toContain(feature('armor-of-shadows'));
    expect(had).toContain(feature('beast-speech'));
  });

  it('says so, and counts 0, when the class table has no such column', () => {
    const copy = structuredClone(built.entities);
    const feat = copy.find((entity) => entity.id === 'srd-2014:feature/eldritch-invocations') as {
      grants?: { choose?: { count: unknown } }[];
    };
    const choose = feat.grants?.[0]?.choose;
    if (choose === undefined) throw new Error('no choice');
    choose.count = { of: 'warlock', column: 'noSuchColumn' };
    const other = importedIndex(
      '2014',
      Object.fromEntries(copy.map((entity) => [entity.id, entity])),
    ).index;
    const opened = openFifthEditionCharacter({
      ...goldenC2014,
      systemData: {
        ...goldenC2014.systemData,
        inventory: [],
        feats: [],
        classes: [{ id: 'srd-2014:class/warlock', level: 2, hp: ['max', 'avg'] }],
      },
    } as never);
    if (!opened.ok) throw new Error(opened.message);
    const result = compute(opened.value, other, fifthEditionModule);
    expect(result.warnings.map((warning) => warning.code)).toContain('noColumn');
    expect(result.pendingChoices.filter((choice) => choice.part === PART)).toEqual([]);
  });
});
