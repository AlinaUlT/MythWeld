import { describe, expect, it } from 'vitest';
import { importedEntities } from '../../../packages/content/test/real.ts';
import type { AppEntity } from '../src/content/packs';
import i18n from '../src/i18n';
import { type TopicText, topicDef } from '../src/library/topic';

// CONT-158: the damage rows of a spell's window, on the spells as the import makes them. The
// expected lines are written by hand from the spells' own words (CONT-78 §8): SRD 5.1's Arcane
// Hand (4d8 force, 2d8 more for each slot level above 5th; @mod + 2d6 bludgeoning, 2d6 more),
// Prismatic Spray (10d6 for each color), Acid Arrow (2d4 on the next turn, 1d4 more) and SRD
// 5.2.1's Tsunami (5d10 from round 2, 1d10 less each round) and Storm of Vengeance.

const def = topicDef('spells');
const say = ({ key, values }: TopicText) =>
  i18n.t(key as never, { ns: def.ns, ...values } as never) as unknown as string;
const rows = (ruleset: '2014' | '2024', index: string) => {
  const entity = importedEntities(ruleset).find((e) => e.id === `srd-${ruleset}:spell/${index}`);
  if (entity === undefined) throw new Error(`${index} is not imported`);
  return (def.properties?.(entity as unknown as AppEntity, []) ?? [])
    .map((row) => [say(row.label), say(row.value)])
    .filter(([label]) => /damage|growth|\(/i.test(label ?? ''));
};

describe('CONT-158 the spell window lists a spell’s damage', () => {
  it('Arcane Hand: each option with its growth', () => {
    expect(rows('2014', 'arcane-hand')).toEqual([
      ['Clenched fist (caster picks)', '4d8 force, +2d8 for each slot level above'],
      ['Grasping hand (caster picks)', '@mod + 2d6 bludgeoning, +2d6 for each slot level above'],
    ]);
  });

  it('Prismatic Spray lists its five colors as random, Prismatic Wall as each in turn', () => {
    expect(rows('2014', 'prismatic-spray').map(([label]) => label)).toEqual([
      'Red (random)',
      'Orange (random)',
      'Yellow (random)',
      'Green (random)',
      'Blue (random)',
    ]);
    expect(rows('2024', 'prismatic-wall')[4]).toEqual(['Blue (each in turn)', '12d6 cold']);
  });

  it('Acid Arrow, Tsunami and Storm of Vengeance list the damage that comes later', () => {
    expect(rows('2014', 'acid-arrow').at(-1)).toEqual([
      'Later damage',
      'Next turn: 2d4 acid, +1d4 for each slot level above',
    ]);
    expect(rows('2024', 'tsunami')).toEqual([
      ['Damage', '6d10 bludgeoning'],
      ['Later damage', 'From round 2: 5d10 bludgeoning, less 1d10 each round'],
    ]);
    expect(
      rows('2014', 'storm-of-vengeance').filter(([label]) => label === 'Later damage')[0],
    ).toEqual(['Later damage', 'Round 2: 1d6 acid']);
  });
});

describe('CONT-203 the spell window lists a spell’s growth', () => {
  const growth = (ruleset: '2014' | '2024', index: string) =>
    rows(ruleset, index).filter(([label]) => label === 'Growth');

  it('a slot spell reads its growth for each slot level above', () => {
    expect(growth('2014', 'fireball')).toEqual([['Growth', '+1d6 for each slot level above']]);
  });

  it('a cantrip reads the character levels it grows at', () => {
    expect(growth('2014', 'fire-bolt')).toEqual([
      ['Growth', '+1d10 at character levels 5, 11 and 17'],
    ]);
  });
});
