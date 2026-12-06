import { describe, expect, it } from 'vitest';
import { buildEntities } from '../src/build/build.ts';

// CONT-189: the 33 mechanized features no test named (found by CONT-60). Each expected value is
// read from the SRD text carried by the entity itself (5e-database e6edf9a for SRD 5.1, the SRD
// 5.2.1 PDF for SRD 5.2.1): Song of Rest's die, the cost of a spell slot, the spell an invocation
// casts, the damage type of a breath weapon, a resistance, the uses of a Giant Ancestry boon.

interface Grant {
  readonly id: string;
  readonly kind: string;
  readonly [key: string]: unknown;
}
interface Entity {
  readonly id: string;
  readonly text?: { readonly en: string };
  readonly effects?: readonly {
    id: string;
    target: string;
    op: string;
    value?: unknown;
  }[];
  readonly grants?: readonly Grant[];
  readonly activation?: string;
  readonly prerequisites?: readonly unknown[];
}

const built = {
  '2014': buildEntities('2014'),
  '2024': buildEntities('2024'),
};
const find = (ruleset: '2014' | '2024', id: string): Entity => {
  const entity = (built[ruleset].entities as unknown as Entity[]).find(
    (candidate) => candidate.id === `srd-${ruleset}:feature/${id}`,
  );
  if (!entity) throw new Error(`missing srd-${ruleset}:feature/${id}`);
  return entity;
};

describe('CONT-189 the untested mechanized features', () => {
  it('builds without a problem', () => {
    expect(built['2014'].problems).toEqual([]);
    expect(built['2024'].problems).toEqual([]);
  });

  describe('SRD 5.1 Song of Rest', () => {
    it.each(['song-of-rest-d6', 'song-of-rest-d8', 'song-of-rest-d10', 'song-of-rest-d12'])(
      '%s raises the short-rest bonus die from the Bard table',
      (slug) => {
        const feature = find('2014', slug);
        expect(feature.effects).toEqual([
          {
            id: 'extra-hit-points-die',
            target: 'rest.shortBonusDie',
            op: 'max',
            value: '@classes.bard.table.songOfRestDie',
          },
        ]);
        // The text: 1d6, 1d8 at 9th level, 1d10 at 13th, 1d12 at 17th.
        expect(feature.text?.en).toContain('1d6 hit points');
        expect(feature.text?.en).toContain('1d8 at 9th level');
        expect(feature.text?.en).toContain('1d10 at 13th level');
        expect(feature.text?.en).toContain('1d12 at 17th level');
      },
    );
  });

  describe('SRD 5.1 Flexible Casting', () => {
    it('flexible-casting-creating-spell-slots: 2, 3, 5, 6, 7 points for slots 1 to 5', () => {
      const [grant] = find('2014', 'flexible-casting-creating-spell-slots').grants ?? [];
      expect(grant).toMatchObject({
        kind: 'resourceToSlot',
        resource: 'sorceryPoints',
        slots: {
          '1': { cost: 2 },
          '2': { cost: 3 },
          '3': { cost: 5 },
          '4': { cost: 6 },
          '5': { cost: 7 },
        },
      });
    });

    it('flexible-casting-converting-spell-slot: a slot becomes sorcery points', () => {
      const [grant] = find('2014', 'flexible-casting-converting-spell-slot').grants ?? [];
      expect(grant).toMatchObject({
        kind: 'slotToResource',
        resource: 'sorceryPoints',
      });
    });
  });

  describe('SRD 5.1 Eldritch Invocations', () => {
    const atWill: readonly [string, string][] = [
      ['eldritch-invocation-armor-of-shadows', 'mage-armor'],
      ['eldritch-invocation-beast-speech', 'speak-with-animals'],
      ['eldritch-invocation-eldritch-sight', 'detect-magic'],
      ['eldritch-invocation-fiendish-vigor', 'false-life'],
      ['eldritch-invocation-mask-of-many-faces', 'disguise-self'],
      ['eldritch-invocation-misty-visions', 'silent-image'],
    ];
    it.each(atWill)('%s casts %s at will', (slug, spell) => {
      const feature = find('2014', slug);
      expect(feature.grants).toHaveLength(1);
      expect(feature.grants?.[0]).toMatchObject({
        kind: 'spell',
        fixed: [`srd-2014:spell/${spell}`],
        ability: 'cha',
        cast: 'atWill',
      });
      expect(feature.text?.en).toContain('at will');
    });

    const once: readonly [string, string, boolean][] = [
      ['eldritch-invocation-thief-of-five-fates', 'bane', false],
      ['eldritch-invocation-mire-the-mind', 'slow', true],
      ['eldritch-invocation-sign-of-ill-omen', 'bestow-curse', true],
    ];
    it.each(once)('%s casts %s once per long rest', (slug, spell, level5) => {
      const feature = find('2014', slug);
      expect(feature.grants?.[0]).toMatchObject({
        kind: 'spell',
        fixed: [`srd-2014:spell/${spell}`],
        ability: 'cha',
        cast: 'pactSlot',
        uses: { max: '1', recovery: [{ on: 'long', amount: 'all' }] },
      });
      expect(feature.text?.en).toContain('once using a warlock spell slot');
      expect(feature.prerequisites ?? []).toEqual(
        level5 ? [{ kind: 'level', min: 5, class: 'warlock' }] : [],
      );
    });
  });

  describe('SRD 5.2.1 Draconic Ancestry', () => {
    const types = ['acid', 'cold', 'fire', 'lightning', 'poison'];
    const BREATH: Record<string, string> = {
      acid: 'draconic-breath-weapon-acid',
      cold: 'draconic-breath-weapon-cold',
      fire: 'draconic-breath-weapon-fire',
      lightning: 'draconic-breath-weapon-lightning',
      poison: 'draconic-breath-weapon-poison',
    };
    const RESIST: Record<string, string> = {
      acid: 'draconic-damage-resistance-acid',
      cold: 'draconic-damage-resistance-cold',
      fire: 'draconic-damage-resistance-fire',
      lightning: 'draconic-damage-resistance-lightning',
      poison: 'draconic-damage-resistance-poison',
    };
    it.each(types)('draconic-breath-weapon-%s: Proficiency Bonus uses per Long Rest', (type) => {
      const feature = find('2024', BREATH[type] as string);
      expect(feature.grants).toEqual([
        {
          id: 'uses',
          kind: 'resource',
          key: 'breathWeapon',
          label: { en: 'Breath Weapon' },
          uses: { max: '@prof', recovery: [{ on: 'long', amount: 'all' }] },
        },
      ]);
      expect(feature.text?.en).toContain(`1d10 ${type} damage`);
      expect(feature.text?.en).toContain(
        'DC 8 plus your Constitution modifier and Proficiency Bonus',
      );
      expect(feature.text?.en).toContain('a number of times equal to your Proficiency Bonus');
    });

    it.each(types)('draconic-damage-resistance-%s: resistance to %s', (type) => {
      const feature = find('2024', RESIST[type] as string);
      expect(feature.effects).toEqual([
        {
          id: 'resistance',
          target: 'defenses.resist',
          op: 'append',
          value: type,
        },
      ]);
      expect(feature.text?.en).toContain(`Resistance to ${type} damage`);
    });
  });

  describe('SRD 5.2.1 Giant Ancestry', () => {
    const boons: readonly [string, string][] = [
      ['giant-ancestry-clouds-jaunt', 'bonus'],
      ['giant-ancestry-fires-burn', 'special'],
      ['giant-ancestry-frosts-chill', 'special'],
      ['giant-ancestry-hills-tumble', 'special'],
      ['giant-ancestry-storms-thunder', 'reaction'],
    ];
    it.each(boons)('%s: Proficiency Bonus uses per Long Rest, %s', (slug, use) => {
      const feature = find('2024', slug);
      expect(feature.grants).toEqual([
        {
          id: 'uses',
          kind: 'resource',
          key: 'giantAncestry',
          label: { en: 'Giant Ancestry' },
          uses: { max: '@prof', recovery: [{ on: 'long', amount: 'all' }] },
        },
      ]);
      expect(feature.activation).toBe(use);
    });

    it('states the numbers of each boon', () => {
      expect(find('2024', 'giant-ancestry-clouds-jaunt').text?.en).toContain(
        'teleport up to 30 feet',
      );
      expect(find('2024', 'giant-ancestry-fires-burn').text?.en).toContain('1d10 Fire damage');
      expect(find('2024', 'giant-ancestry-frosts-chill').text?.en).toContain('1d6 Cold damage');
      expect(find('2024', 'giant-ancestry-frosts-chill').text?.en).toContain('Speed by 10 feet');
      expect(find('2024', 'giant-ancestry-hills-tumble').text?.en).toContain('Prone condition');
      expect(find('2024', 'giant-ancestry-storms-thunder').text?.en).toContain(
        '1d8 Thunder damage',
      );
      expect(find('2024', 'giant-ancestry-storms-thunder').text?.en).toContain('within 60 feet');
    });
  });

  describe('SRD 5.2.1 Fiendish Legacy', () => {
    const LINEAGE: Record<string, string> = {
      fire: 'lineage-resistance-fire',
      necrotic: 'lineage-resistance-necrotic',
      poison: 'lineage-resistance-poison',
    };
    it.each(['fire', 'necrotic', 'poison'])('lineage-resistance-%s: resistance', (type) => {
      const feature = find('2024', LINEAGE[type] as string);
      expect(feature.effects).toEqual([
        {
          id: 'resistance',
          target: 'defenses.resist',
          op: 'append',
          value: type,
        },
      ]);
      expect(feature.text?.en?.toLowerCase()).toContain(`resistance to ${type} damage`);
    });
  });
});
