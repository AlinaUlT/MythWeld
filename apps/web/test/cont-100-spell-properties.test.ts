import { describe, expect, it } from 'vitest';
import { importedEntities } from '../../../packages/content/test/real.ts';
import type { AppEntity } from '../src/content/packs';
import i18n from '../src/i18n';
import { type TopicText, topicDef } from '../src/library/topic';

// CONT-100: a spell window's properties box. Each spell is made up from the SRD's own spell lines;
// the expected words are written by hand from them (SRD 5.1 Fireball: 1 action, 150 feet, V S M
// (a tiny ball of bat guano and sulfur), instantaneous, a 20-foot-radius sphere; Detect Magic:
// self, V S, concentration up to 10 minutes; Revivify: touch, V S M (diamonds worth 300 gp, which
// the spell consumes); Shield: 1 reaction, self, V S, 1 round; Wish and Glyph of Warding for the
// kinds without a number).

const spell = (name: string, over: Record<string, unknown>): AppEntity =>
  ({
    id: `p:spell/${name}`,
    type: 'spell',
    ruleset: '2014',
    name: { en: name },
    level: 1,
    school: 'evocation',
    castingTime: { value: 1, unit: 'action' },
    range: { kind: 'self' },
    components: { v: true, s: true },
    duration: { kind: 'instant' },
    concentration: false,
    ritual: false,
    classes: [],
    ...over,
  }) as unknown as AppEntity;

const def = topicDef('spells');
const say = ({ key, values }: TopicText) =>
  i18n.t(key as never, { ns: def.ns, ...values } as never) as unknown as string;
const rows = (entity: AppEntity) =>
  (def.properties?.(entity, []) ?? []).map((row) => [say(row.label), say(row.value)]);

describe('CONT-100 the spell window properties', () => {
  it('Fireball: casting time, range with its sphere, the material, instantaneous', () => {
    const fireball = spell('fireball', {
      level: 3,
      range: { kind: 'distance', distance: 150, area: { shape: 'sphere', size: 20 } },
      components: { v: true, s: true, m: { en: 'a tiny ball of bat guano and sulfur' } },
    });
    expect(rows(fireball)).toEqual([
      ['Casting time', '1 action'],
      ['Range', '150 ft (20-ft sphere)'],
      ['Components', 'V, S, M (a tiny ball of bat guano and sulfur)'],
      ['Duration', 'Instantaneous'],
    ]);
  });

  it('Detect Magic: self and a concentration duration in words', () => {
    const detect = spell('detect-magic', {
      duration: { kind: 'timed', value: 10, unit: 'minute' },
      concentration: true,
      ritual: true,
    });
    expect(rows(detect)).toEqual([
      ['Casting time', '1 action'],
      ['Range', 'Self'],
      ['Components', 'V, S'],
      ['Duration', 'Concentration, up to 10 minutes'],
    ]);
  });

  it('Revivify: touch, a material with its cost row, consumed', () => {
    const revivify = spell('revivify', {
      level: 3,
      range: { kind: 'touch' },
      components: {
        v: true,
        s: true,
        m: { en: 'diamonds worth 300 gp, which the spell consumes' },
        mCost: { amount: 300, unit: 'gp' },
        mConsumed: true,
      },
    });
    expect(rows(revivify)).toEqual([
      ['Casting time', '1 action'],
      ['Range', 'Touch'],
      ['Components', 'V, S, M (diamonds worth 300 gp, which the spell consumes)'],
      ['Material cost', '300 gp, consumed'],
      ['Duration', 'Instantaneous'],
    ]);
  });

  it('Shield: a reaction, one round (not a concentration)', () => {
    const shield = spell('shield', {
      castingTime: { value: 1, unit: 'reaction' },
      duration: { kind: 'timed', value: 1, unit: 'round' },
    });
    expect(rows(shield).map(([, value]) => value)).toEqual([
      '1 reaction',
      'Self',
      'V, S',
      '1 round',
    ]);
  });

  it('says a cost that is kept and not used up, and the kinds with no number', () => {
    const kept = spell('kept', {
      range: { kind: 'sight' },
      components: { v: false, s: true, m: { en: 'a gem' }, mCost: { amount: 50, unit: 'gp' } },
      duration: { kind: 'untilDispelledOrTriggered' },
    });
    expect(rows(kept)).toEqual([
      ['Casting time', '1 action'],
      ['Range', 'Sight'],
      ['Components', 'S, M (a gem)'],
      ['Material cost', '50 gp'],
      ['Duration', 'Until dispelled or triggered'],
    ]);
    const special = spell('wish', {
      range: { kind: 'unlimited' },
      components: { v: true, s: false },
      duration: { kind: 'special' },
    });
    expect(rows(special).map(([, value]) => value)).toEqual([
      '1 action',
      'Unlimited',
      'V',
      'Special',
    ]);
    const hours = spell('hours', {
      castingTime: { value: 10, unit: 'minute' },
      duration: { kind: 'timed', value: 8, unit: 'hour' },
      range: { kind: 'self', area: { shape: 'emanation', size: 30 } },
    });
    expect(rows(hours).map(([, value]) => value)).toEqual([
      '10 minutes',
      'Self (30-ft emanation)',
      'V, S',
      '8 hours',
    ]);
  });

  it('shows a pack-own area shape as its key, and nothing for a non-spell', () => {
    const odd = spell('odd', {
      range: { kind: 'touch', area: { shape: 'wall', size: 10 } },
      components: { v: false, s: false },
    });
    expect(rows(odd)[1]).toEqual(['Range', 'Touch (10-ft wall)']);
    expect(rows(odd)[2]).toEqual(['Components', 'None']);
    expect(def.properties?.({ type: 'item' } as unknown as AppEntity, [])).toEqual([]);
  });
});

describe('CONT-100 every built-in spell', () => {
  it('says four or five rows, and no key or empty value is left unsaid', () => {
    const all = [
      ...importedEntities('2014'),
      ...importedEntities('2024'),
    ] as unknown as AppEntity[];
    const spells = all.filter((entity) => entity.type === 'spell');
    expect(spells.length).toBe(319 + 339);
    for (const each of spells) {
      const said = rows(each);
      // CONT-158: the damage rows come beside these; they are judged by the loop below as well.
      const base = new Set(['Casting time', 'Range', 'Components', 'Material cost', 'Duration']);
      expect([4, 5]).toContain(said.filter(([label]) => base.has(label ?? '')).length);
      for (const [label, value] of said) {
        expect(`${each.id} ${label}`).not.toMatch(/\b(property|range|duration|components)\./);
        expect(value, `${each.id} ${label}`).not.toBe('');
        expect(value, `${each.id} ${label}`).not.toMatch(
          /^(range|duration|components|areaShape)\./,
        );
        expect(value, `${each.id} ${label}`).not.toContain('$t(');
      }
    }
  });
});
