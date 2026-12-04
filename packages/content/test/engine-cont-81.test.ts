import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2014 } from '../../system-5e/test/golden/characters-2014.ts';
import { goldenC2024 } from '../../system-5e/test/golden/characters-2024.ts';
import { buildEntities } from '../src/build/build.ts';
import type { Ruleset } from '../src/import/frame.ts';
import { importedIndex } from './real.ts';

// CONT-81: Jack of All Trades is one effect on `skills.*.prof` (and, in SRD 5.1, one on
// `checks.*.total`), so a skill or a stat the person made up gets it too. A level 5 Bard has
// proficiency bonus +3, so half of it rounded down is 1. Scores: STR 10, DEX 14, CON 12, INT 10,
// WIS 10, CHA 16 and the made-up stat `san` 12 (modifier +1); every number is worked out by hand.

const PACK = { '2014': 'srd-2014', '2024': 'srd-2024' } as const;
const FIRST = { '2014': goldenC2014, '2024': goldenC2024 } as const;
const source = { pack: 'character' };

const homebrew = [
  {
    id: 'character:ability/san',
    type: 'ability',
    key: 'san',
    ruleset: 'any',
    name: { en: 'Sanity' },
    abbr: { en: 'SAN' },
    order: 7,
    source,
  },
  {
    id: 'character:skill/occultism',
    type: 'skill',
    key: 'occultism',
    ruleset: 'any',
    name: { en: 'Occultism' },
    ability: 'int',
    source,
  },
  {
    id: 'character:skill/composure',
    type: 'skill',
    key: 'composure',
    ruleset: 'any',
    name: { en: 'Composure' },
    ability: 'san',
    source,
  },
];

const built = Object.fromEntries(
  (['2014', '2024'] as const).map((ruleset) => {
    const result = buildEntities(ruleset);
    const replacing = Object.fromEntries(result.entities.map((entity) => [entity.id, entity]));
    return [ruleset, { result, index: importedIndex(ruleset, replacing).index }];
  }),
) as Record<Ruleset, { result: ReturnType<typeof buildEntities>; index: never }>;

function bard(ruleset: Ruleset, level: number): Computed<FifthEditionEntity> {
  const pack = PACK[ruleset];
  const base = FIRST[ruleset];
  const opened = openFifthEditionCharacter({
    ...base,
    abilities: { base: { str: 10, dex: 14, con: 12, int: 10, wis: 10, cha: 16, san: 12 } },
    localEntities: homebrew,
    systemData: {
      ...base.systemData,
      classes: [
        {
          id: `${pack}:class/bard`,
          level,
          hp: Array.from({ length: level }, (_, i) => (i === 0 ? 'max' : 'avg')),
        },
      ],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, built[ruleset].index, fifthEditionModule);
}

describe.each(['2014', '2024'] as const)('CONT-81 Jack of All Trades in SRD %s', (ruleset) => {
  const result = bard(ruleset, 5);

  it('builds with no problem', () => {
    expect(built[ruleset].result.problems).toEqual([]);
  });

  it('gives half the proficiency to a skill the person made up: Occultism 0 + 1, Composure 1 + 1', () => {
    expect(result.values['skills.occultism.prof']).toBe(0.5);
    expect(result.values['skills.occultism.total']).toBe(1);
    expect(result.values['skills.composure.total']).toBe(2);
  });

  it('still gives it to the 18 skills of the SRD: Arcana 0 + 1', () => {
    expect(result.values['skills.arcana.prof']).toBe(0.5);
    expect(result.values['skills.arcana.total']).toBe(1);
  });

  it('warns of nothing about the effects (the only warning is the Expertise pick not made)', () => {
    expect(result.warnings.map(({ code }) => code)).toEqual(['fewOptions']);
  });

  it('gives nothing at level 1: Occultism 0', () => {
    const first = bard(ruleset, 1);
    expect(first.values['skills.occultism.total']).toBe(0);
    expect(first.values['skills.arcana.total']).toBe(0);
  });
});

describe('CONT-81 a check with no skill', () => {
  it('SRD 5.1: a made-up stat gets half the proficiency too: SAN +1 and ⌊3 / 2⌋ = 2', () => {
    const result = bard('2014', 5);
    expect(result.values['checks.san.total']).toBe(2);
    expect(result.values['checks.str.total']).toBe(1); // STR +0, half 1
    expect(result.values['init.total']).toBe(3); // DEX +2, half 1
  });

  it('SRD 5.2.1: it does not; the check is the modifier alone', () => {
    const result = bard('2024', 5);
    expect(result.values['checks.san.total']).toBe(1);
    expect(result.values['checks.str.total']).toBe(0);
  });
});
