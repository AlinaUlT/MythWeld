import {
  type ActionResult,
  type Computed,
  type ContentIndex,
  changeTo,
  compute,
  type LogStamp,
} from '@grimoire/engine';
import type { LogChange } from '@grimoire/schema';
import { HP_CURRENT_PATH, hitDiceSpentPath, isWhole, settled, type Unchanged } from './actions';
import { type SlotAsk, type SlotRefusal, spending } from './casting';
import type { FifthEditionCharacter } from './character';
import { RULE_STATS } from './combat';
import type { FifthEditionEntity } from './entity-types';
import { hitDicePath } from './hit-dice';
import { fifthEditionModule } from './module';
import { rulesOf } from './rulesets';
import { HIT_DIE_SIZES } from './system';

/** A computed number, 0 when it is not one. */
function numberAt(computed: Computed<FifthEditionEntity>, path: string): number {
  const value = computed.values[path];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

// CONT-225: what a hit's added dice spend. Eldritch Smite spends one Pact Magic slot and
// Lifedrinker one Hit Point Die, whose roll plus the Constitution modifier the character regains.
// The roll dialog asks for both in one action, so a hit that uses both is one entry and the second
// change is never made from a stale character.

/** Why spending on a hit changed nothing. */
export type HitSpendRefusal = { message: string } & (
  | SlotRefusal
  | { code: 'badDie'; die: number }
  | { code: 'badRoll'; die: number; roll: number }
  | { code: 'noHitDieLeft'; die: number; left: number }
);

/** What the action gives: the changed character and its entry, or why nothing changed. */
export type HitSpendResult = ActionResult<FifthEditionCharacter, HitSpendRefusal | Unchanged>;

/**
 * The character after a hit spends `ask.slot` (an ordinary or a Pact slot) and/or one hit die of
 * `ask.hitDie.die` that rolled `ask.hitDie.roll`, and the entry. The die gives its roll plus the
 * Constitution modifier, at least the edition's `hitDieMinimum`, up to the maximum and never down.
 * Refused for a slot none is left of, a die no class has, a roll it cannot show, and a die none is
 * left of.
 */
export function spendOnHit(
  character: FifthEditionCharacter,
  index: ContentIndex<FifthEditionEntity>,
  ask: {
    readonly slot?: SlotAsk;
    readonly hitDie?: { readonly die: number; readonly roll: number };
  },
  stamp: LogStamp,
): HitSpendResult {
  const changes: LogChange[] = [];
  if (ask.slot !== undefined) {
    const spent = spending(character, index, ask.slot);
    if (!spent.ok) return spent;
    changes.push(spent.change);
  }
  if (ask.hitDie !== undefined) {
    const { die, roll } = ask.hitDie;
    if (!(HIT_DIE_SIZES as readonly number[]).includes(die)) {
      return { ok: false, code: 'badDie', die, message: `d${die} is not a hit die.` };
    }
    if (!isWhole(roll, 1) || roll > die) {
      return { ok: false, code: 'badRoll', die, roll, message: `A d${die} cannot roll ${roll}.` };
    }
    const computed = compute(character, index, fifthEditionModule);
    const state = character.systemData.state;
    const spentBefore: Readonly<Partial<Record<string, number>>> = state.hitDiceSpent;
    const before = spentBefore[`d${die}`] ?? 0;
    const left = Math.max(0, Math.floor(numberAt(computed, hitDicePath(die))) - before);
    if (left < 1) {
      const message = `The character has no d${die} left.`;
      return { ok: false, code: 'noHitDieLeft', die, left, message };
    }
    const mod = numberAt(computed, `abilities.${RULE_STATS.hitPoints}.mod`);
    const gives = Math.max(rulesOf(character).hitDieMinimum, roll + mod);
    const max = Math.floor(numberAt(computed, 'hp.max'));
    const { current } = state.hp;
    changes.push(
      changeTo(character, hitDiceSpentPath(die), before + 1),
      changeTo(character, HP_CURRENT_PATH, Math.max(current, Math.min(max, current + gives))),
    );
  }
  return settled<HitSpendRefusal>(
    character,
    stamp,
    {
      action: 'spendOnHit',
      subject: ask.hitDie !== undefined ? `d${ask.hitDie.die}` : 'pact',
      changes,
    },
    'Spending on the hit changes nothing.',
  );
}
