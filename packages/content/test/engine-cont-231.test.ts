import { describe, expect, it } from 'vitest';
import { buildEntities } from '../src/build/build.ts';

// CONT-231: a feature whose rule changes what another creature does, or what the table rules, says
// `meta.tableRule` and keeps its `activation`; it is a finished entity, so it carries no `manual`.
// The SRD 5.1 text of each (the built pack's) names a creature or a ruling no number can hold.

const TABLE_RULES = [
  'superior-hunters-defense-stand-against-the-tide',
  'hunters-prey-horde-breaker',
  'hunters-prey-giant-killer',
  'fighting-style-protection',
  'fighter-fighting-style-protection',
  'channel-divinity-turn-undead',
  'channel-divinity-turn-the-unholy',
  'primeval-awareness',
];

const built = buildEntities('2014');

describe('CONT-231 the features the table settles', () => {
  it('builds with no problem', () => {
    expect(built.problems).toEqual([]);
  });

  it.each(TABLE_RULES)(
    'marks %s as a table rule, with its activation and no manual mark',
    (slug) => {
      const entity = built.entities.find((e) => e.id === `srd-2014:feature/${slug}`);
      expect(entity?.meta?.tableRule).toBe(true);
      expect(entity?.meta?.manual).toBeUndefined();
      expect(entity?.type === 'feature' && entity.activation).toBeTruthy();
      expect(built.mechanized).toContain(`srd-2014:feature/${slug}`);
    },
  );

  it('marks nothing else a table rule, in either SRD', () => {
    for (const ruleset of ['2014', '2024'] as const) {
      const marked = buildEntities(ruleset)
        .entities.filter((e) => e.meta?.tableRule === true)
        .map((e) => e.id);
      expect(marked.sort()).toEqual(
        ruleset === '2014' ? TABLE_RULES.map((s) => `srd-2014:feature/${s}`).sort() : [],
      );
    }
  });
});
