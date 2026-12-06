import { FIXTURE_PACKS } from '@grimoire/content';
import { describe, expect, it } from 'vitest';
import { type AppEntity, installBuiltInPacks } from '../src/content/packs';
import { listedFor } from '../src/library/list';
import { topicDef } from '../src/library/topic';

// CONT-51: the Conditions topic. The built-in packs hold one condition, Exhaustion of SRD 5.2.1,
// with `maxLevel: 6` (SRD 5.2.1's Exhaustion has levels 1 to 6).

const { packs } = installBuiltInPacks(FIXTURE_PACKS);
const def = topicDef('conditions');
const condition = (extra: Record<string, unknown>): AppEntity =>
  ({
    id: 'hb:condition/x',
    type: 'condition',
    ruleset: '2024',
    name: { en: 'X' },
    source: { kind: 'custom' },
    ...extra,
  }) as unknown as AppEntity;

describe('CONT-51 the Conditions topic', () => {
  it('lists Exhaustion with its six levels on the card, the type line and the box', () => {
    const listed = listedFor(def, packs);
    expect(listed.map(({ entity }) => entity.id)).toEqual(['srd-2024:condition/exhaustion']);
    const entity = listed[0]?.entity;
    if (!entity) throw new Error('the Conditions topic listed no entity');
    expect(def.secondLine?.(entity)).toEqual({ key: 'levels.count', values: { count: 6 } });
    expect(def.typeLine?.(entity)).toEqual({ key: 'typeLine.levels', values: { count: 6 } });
    const rows = def.properties?.(entity, []) ?? [];
    expect(rows).toEqual([
      { label: { key: 'levels.label' }, value: { key: 'levels.count', values: { count: 6 } } },
    ]);
  });

  it('leaves a condition with no levels plain', () => {
    const plain = condition({});
    expect(def.secondLine?.(plain)).toBeUndefined();
    expect(def.typeLine?.(plain)).toEqual({ key: 'typeLine.plain' });
    expect(def.properties?.(plain, [])).toEqual([]);
    expect(def.secondLine?.(condition({ maxLevel: 1 }))).toEqual({
      key: 'levels.count',
      values: { count: 1 },
    });
  });
});
