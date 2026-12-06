import type { ReachedGrant } from '@grimoire/engine';
import type { FifthEditionEntity } from './entity-types';

// CONT-197: a `freeCast` grant lets one use of a resource pay a cast with no slot (SRD 5.2.1's
// Natural Recovery). The spells it covers are the always-prepared spells that the entities in its
// `from` give through their reached `spell` grants. `castSpell` spends the use (`casting.ts`); the
// cast panel reads the offers here.

/** What one `freeCast` grant offers. */
export interface FreeCastOffer {
  /** The grant's part id: what a cast through it asks for. */
  part: string;
  /** The key of the resource whose use pays the cast. */
  resource: string;
  /** The spells it may cast, each once, in the order the grants give them. */
  spells: string[];
}

/** The offers of the `reached` grants: one for each `freeCast` grant that reaches the character. */
export function freeCastsOf(reached: readonly ReachedGrant<FifthEditionEntity>[]): FreeCastOffer[] {
  return reached.flatMap(({ part, grant }): FreeCastOffer[] => {
    if (grant.kind !== 'freeCast') return [];
    const from: readonly string[] = grant.from;
    const spells = reached.flatMap((each) =>
      each.grant.kind === 'spell' &&
      each.grant.alwaysPrepared === true &&
      from.includes(each.source)
        ? [...(each.grant.fixed ?? []), ...each.chosen]
        : [],
    );
    return [{ part, resource: grant.resource, spells: [...new Set<string>(spells)] }];
  });
}
