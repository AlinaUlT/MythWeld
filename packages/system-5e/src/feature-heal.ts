import { type Computed, diceOf, evaluateNumber, parseRoll } from '@grimoire/engine';
import type { L10n } from '@grimoire/schema';
import type { FifthEditionEntity } from './entity-types';

// CONT-155: a feature's use that heals (Second Wind, both SRDs: "regain Hit Points equal to 1d10
// plus your Fighter level"). The heal is data: situational `add` effects on `heal.<resource>`, where
// `<resource>` is the key of the uses it spends. No sheet number reads that path and no roll offers
// it as a switch; the Features tab's use button reads it here, rolls the dice, and applies the
// healing. An effect with dice adds a die roll, any other adds a number read from the sheet.

/** The path the effects of a feature's heal name: `heal.secondWind`. */
export function healPath(resource: string): string {
  return `heal.${resource}`;
}

/** The healing one use of a resource gives: its dice, its fixed number, and the labels of the effects. */
export interface FeatureHeal {
  /** The dice, as the effects write them (`1d10`), in the entities' order. */
  dice: string[];
  /** The numbers the other effects add, summed (the Fighter level). */
  bonus: number;
  labels: L10n[];
}

/**
 * What one use of `resource` heals, or none when no effect names it. A dormant entity's effect is
 * left out, as every effect of it is (ENG-44); a suppressed one is too (ENG-46).
 */
export function featureHealOf(
  computed: Computed<FifthEditionEntity>,
  resource: string,
): FeatureHeal | undefined {
  const target = healPath(resource);
  const found: FeatureHeal = { dice: [], bonus: 0, labels: [] };
  for (const { entity, dormant, suppressed } of computed.entities) {
    for (const effect of entity.effects ?? []) {
      if (effect.target !== target || effect.op !== 'add') continue;
      if (dormant === true && effect.when === undefined) continue;
      if (suppressed?.includes(effect.id) === true) continue;
      const text = String(effect.value);
      const parsed = parseRoll(text);
      if (parsed.ok && diceOf(parsed.formula).length > 0) found.dice.push(text);
      else found.bonus += evaluateNumber(text, (at) => computed.values[at]).value;
      found.labels.push(effect.label ?? entity.name);
    }
  }
  return found.labels.length === 0 ? undefined : found;
}

/** A heal as one formula: `1d10 + 5`. */
export function healFormula(heal: FeatureHeal): string {
  const bonus = Math.trunc(heal.bonus);
  const parts = [...heal.dice];
  const text = parts.join(' + ');
  if (bonus === 0) return text;
  return `${text} ${bonus < 0 ? '-' : '+'} ${Math.abs(bonus)}`;
}

// CONT-187: a pool of hit points a use shares out (Preserve Life, both SRDs: "restore a number of
// Hit Points equal to five times your Cleric level ... divide those Hit Points among them"). The
// pool is data: situational `add` effects on `pool.<resource>`. The sheet knows only its own
// character, so the use button asks how many of the pool go to the character; the rest goes to
// creatures the app does not track.

/** The path the effects of a feature's pool name: `pool.channelDivinity`. */
export function poolPath(resource: string): string {
  return `pool.${resource}`;
}

/** The hit points one use of a resource shares out, and the labels of the effects that make it. */
export interface FeaturePool {
  total: number;
  labels: L10n[];
}

/** What one use of `resource` shares out, or none when no effect names it (dormant and suppressed effects are left out). */
export function featurePoolOf(
  computed: Computed<FifthEditionEntity>,
  resource: string,
): FeaturePool | undefined {
  const target = poolPath(resource);
  const found: FeaturePool = { total: 0, labels: [] };
  for (const { entity, dormant, suppressed } of computed.entities) {
    for (const effect of entity.effects ?? []) {
      if (effect.target !== target || effect.op !== 'add') continue;
      if (dormant === true && effect.when === undefined) continue;
      if (suppressed?.includes(effect.id) === true) continue;
      found.total += evaluateNumber(String(effect.value), (at) => computed.values[at]).value;
      found.labels.push(effect.label ?? entity.name);
    }
  }
  if (found.labels.length === 0) return undefined;
  found.total = Math.max(0, Math.trunc(found.total));
  return found;
}

/** The most one creature takes from a pool: up to half its maximum, never below what it has. */
export function poolShareLimit(pool: FeaturePool, current: number, max: number): number {
  return Math.max(0, Math.min(pool.total, Math.floor(max / 2) - current));
}
