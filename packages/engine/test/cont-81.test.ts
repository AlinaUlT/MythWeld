import {
  type BreakdownStep,
  type ComputeWarning,
  compute,
  loadContentIndex,
  targetMatches,
} from '@grimoire/engine';
import { isWildcardTarget } from '@grimoire/schema';
import { describe, expect, it } from 'vitest';
import {
  ash as ashFile,
  openTalesCharacter,
  openTalesPack,
  type TalesCharacter,
  type TalesEntity,
  talesCore,
} from '../../schema/test/tales/index.ts';
import { talesModule } from './tales-module.ts';

// CONT-81: an effect whose target has a `*` step reaches every path of the pattern the character
// has. Ash (ENG-27): grit 7 (mod 3), wits 5 (mod 2), nerve 4 (mod 1); `skills.sneak.bonus` is 1
// (`shadow`), `skills.all.bonus` is -1. Every number below is worked out by hand from these.

function opened<T>(result: { ok: true; value: T } | { ok: false; message: string }): T {
  if (!result.ok) throw new Error(result.message);
  return result.value;
}

const { index } = loadContentIndex('tales', [opened(openTalesPack(talesCore))]);
const ash = opened(openTalesCharacter(ashFile));
const source = { pack: 'character' };

function talent(slug: string, effects: TalesEntity['effects']): TalesEntity {
  return {
    id: `character:talent/${slug}`,
    type: 'talent',
    ruleset: 'any',
    name: { en: slug },
    tier: 1,
    effects,
    source,
  };
}

/** A skill the character makes up: not in any pack. */
const lore: TalesEntity = {
  id: 'character:skill/lore',
  type: 'skill',
  key: 'lore',
  ruleset: 'any',
  name: { en: 'Lore' },
  ability: 'grit',
  source,
};

function ashWith(talents: TalesEntity[], extra: TalesEntity[] = []): TalesCharacter {
  return opened(
    openTalesCharacter({
      ...ash,
      localEntities: [...talents, ...extra],
      systemData: { ...ash.systemData, talents: talents.map(({ id }) => id) },
    }),
  );
}

const codes = (warnings: readonly ComputeWarning[]) =>
  warnings.map(({ message: _, ...rest }) => rest);

describe('CONT-81 the pattern', () => {
  it('matches a path of the same steps, `*` standing for any one step', () => {
    expect(targetMatches('skills.*.prof', 'skills.sneak.prof')).toBe(true);
    expect(targetMatches('skills.*.prof', 'skills.sneak.bonus')).toBe(false);
    expect(targetMatches('skills.*.prof', 'skills.prof')).toBe(false);
    expect(targetMatches('skills.*.prof', 'skills.a.b.prof')).toBe(false);
    expect(targetMatches('skills.*.prof', 'checks.sneak.prof')).toBe(false);
    expect(isWildcardTarget('skills.*.prof')).toBe(true);
    expect(isWildcardTarget('skills.sneak.prof')).toBe(false);
  });
});

describe('CONT-81 an effect on every skill', () => {
  const bump = talent('bump', [{ id: 'all', target: 'skills.*.bonus', op: 'add', value: 1 }]);
  const before = compute(ash, index, talesModule);
  const after = compute(ashWith([bump], [lore]), index, talesModule);

  it('adds to each skill the character has, a skill of its own included', () => {
    expect(after.values['skills.sneak.bonus']).toBe(2); // shadow 1 + 1
    expect(after.values['skills.lore.bonus']).toBe(1); // none + 1
    // Steady has no bonus of its own (0), Climb has Night Warden's `nimble`, wits mod 2.
    expect(before.values['skills.steady.bonus']).toBe(0);
    expect(after.values['skills.steady.bonus']).toBe(1);
    expect(before.values['skills.climb.bonus']).toBe(2);
    expect(after.values['skills.climb.bonus']).toBe(3);
  });

  it('leaves every other path alone', () => {
    // Tales' `all` is a path of the pattern too: weary's -1 + 1.
    expect(after.values['skills.all.bonus']).toBe(0);
    expect(after.values['abilities.grit.mod']).toBe(3);
    expect(after.values['skills.sneak.prof']).toBe(before.values['skills.sneak.prof']);
  });

  it('shows the effect in the breakdown of each skill it reached, under its own label', () => {
    const step = (path: string): BreakdownStep | undefined =>
      after.breakdown[path]?.find((each) => each.kind === 'effect' && each.source === bump.id);
    for (const path of ['skills.sneak.bonus', 'skills.lore.bonus']) {
      expect(step(path), path).toMatchObject({
        part: 'character:talent/bump#all',
        label: { en: 'bump' },
        op: 'add',
        value: 1,
        change: 1,
      });
    }
  });

  it('gives no warning', () => {
    expect(codes(after.warnings)).toEqual([]);
  });

  it('keeps gathering order between a named effect and a pattern one, and the phases', () => {
    const mixed = talent('mixed', [
      { id: 'double', target: 'skills.sneak.bonus', op: 'mul', value: 2 },
      { id: 'every', target: 'skills.*.bonus', op: 'add', value: 1 },
    ]);
    const result = compute(ashWith([mixed]), index, talesModule);
    // The character's own talent is gathered first, then Night Warden's `shadow` (+1): 0 × 2,
    // + 1, + 1.
    expect(result.breakdown['skills.sneak.bonus']?.map((each) => each.change)).toEqual([0, 1, 1]);
    expect(
      result.breakdown['skills.sneak.bonus']?.map((each) =>
        each.kind === 'effect' ? each.part : '',
      ),
    ).toEqual([
      'character:talent/mixed#double',
      'tales-core:talent/night-warden#shadow',
      'character:talent/mixed#every',
    ]);
    expect(result.values['skills.sneak.bonus']).toBe(2);
    const late = talent('late', [
      { id: 'every', target: 'skills.*.bonus', op: 'add', value: 1, phase: 'final' },
      { id: 'double', target: 'skills.sneak.bonus', op: 'mul', value: 2 },
    ]);
    // `every` is final, so it comes last whatever the order: 0 × 2, + 1 (shadow), + 1.
    expect(compute(ashWith([late]), index, talesModule).values['skills.sneak.bonus']).toBe(2);
  });

  it('is beaten by an override of one skill', () => {
    const result = compute(
      opened(
        openTalesCharacter({
          ...ashWith([bump]),
          overrides: [{ path: 'skills.sneak.bonus', value: 9 }],
        }),
      ),
      index,
      talesModule,
    );
    expect(result.values['skills.sneak.bonus']).toBe(9);
    expect(result.values['skills.lore.bonus']).toBeUndefined();
  });
});

describe('CONT-81 a pattern that reaches nothing, and a key', () => {
  it('warns noTarget once for a pattern no path of the character matches', () => {
    const none = talent('none', [{ id: 'x', target: 'senses.*.bonus', op: 'add', value: 1 }]);
    expect(codes(compute(ashWith([none]), index, talesModule).warnings)).toEqual([
      { code: 'noTarget', part: 'character:talent/none#x', target: 'senses.*.bonus' },
    ]);
  });

  it('sets the stat of every skill with a `set` on `skills.*.ability`', () => {
    const grit = talent('grit-all', [
      { id: 'g', target: 'skills.*.ability', op: 'set', value: 'grit' },
    ]);
    const result = compute(ashWith([grit]), index, talesModule);
    // sneak: grit mod 3 + 2 × prof 1 + shadow 1 - 1 = 5 (on wits, mod 2, it is 4: ENG-27).
    expect(result.values['skills.sneak.total']).toBe(5);
    expect(codes(result.warnings)).toEqual([]);
  });
});
