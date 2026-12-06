import { compute } from '@grimoire/engine';
import {
  CONCENTRATION_ROLL_TARGET,
  fifthEditionModule,
  fifthEditionSituational,
  openFifthEditionCharacter,
  ROLL_TARGETS,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenC2024 } from '../../system-5e/test/golden/index.ts';
import { buildEntities } from '../src/build/build.ts';
import { importedIndex } from './real.ts';

// CONT-221: Eldritch Mind. The text is SRD 5.2.1 (the pinned PDF): "You have Advantage on
// Constitution saving throws that you make to maintain Concentration." The effect is situational and
// names `roll.save.concentration`, which only the concentration save's dialog adds to its targets.

const built = buildEntities('2024');
const index = importedIndex(
  '2024',
  Object.fromEntries(built.entities.map((entity) => [entity.id, entity])),
).index;
const feature = (slug: string) => `srd-2024:feature/eldritch-invocation-${slug}`;

function warlock(invocations: readonly string[], choices: Record<string, string[]> = {}) {
  const opened = openFifthEditionCharacter({
    ...goldenC2024,
    choices,
    systemData: {
      ...goldenC2024.systemData,
      inventory: [],
      feats: invocations.map((slug) => ({ id: feature(slug) })),
      classes: [
        {
          id: 'srd-2024:class/warlock',
          level: 5,
          hp: Array.from({ length: 5 }, (_, i) => (i === 0 ? 'max' : 4)),
        },
      ],
    },
  } as never);
  if (!opened.ok) throw new Error(opened.message);
  return opened.value;
}

describe('CONT-221 Eldritch Mind', () => {
  const offered = (list: string[], targets: readonly string[]) =>
    fifthEditionSituational(compute(warlock(list), index, fifthEditionModule), targets).map(
      (each) => each.part,
    );
  const part = `${feature('eldritch-mind')}#concentration`;

  it('is offered on the concentration save', () => {
    const targets = [...ROLL_TARGETS.save('con'), CONCENTRATION_ROLL_TARGET];
    expect(offered(['eldritch-mind'], targets)).toContain(part);
    expect(offered([], targets)).not.toContain(part);
  });

  it('is not offered on any other Constitution save, or on another save', () => {
    expect(offered(['eldritch-mind'], ROLL_TARGETS.save('con'))).not.toContain(part);
    expect(offered(['eldritch-mind'], ROLL_TARGETS.save('wis'))).not.toContain(part);
  });
});
