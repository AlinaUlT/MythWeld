import type { ProficiencyGiven } from '@grimoire/engine';
import { describe, expect, it } from 'vitest';
import type { FifthEditionEntity } from '../src/entity-types';
import { isProficientWith } from '../src/proficient-with';

// CONT-90: a skill has Expertise when a `skill` proficiency names it at level 2 or more
// (SRD 5.1 and SRD 5.2.1 Expertise: the proficiency bonus is doubled). Level 1 is proficiency only.

const skill = (key: string) => ({ type: 'skill', key }) as unknown as FifthEditionEntity;
const given = (key: string, level?: number): ProficiencyGiven => ({
  category: 'skill',
  key,
  from: 'a:b/c#d',
  ...(level !== undefined && { level }),
});

describe('CONT-90 Expertise in a skill', () => {
  const all = [given('stealth', 2), given('perception'), given('arcana', 1)];

  it('is level 2 of a skill proficiency', () => {
    expect(isProficientWith(skill('stealth'), all, true)).toBe(true);
    expect(isProficientWith(skill('perception'), all, true)).toBe(false);
    expect(isProficientWith(skill('arcana'), all, true)).toBe(false);
    expect(isProficientWith(skill('history'), all, true)).toBe(false);
  });

  it('leaves proficiency as it was: any level above 0', () => {
    expect(isProficientWith(skill('stealth'), all)).toBe(true);
    expect(isProficientWith(skill('perception'), all)).toBe(true);
    expect(isProficientWith(skill('history'), all)).toBe(false);
  });
});
