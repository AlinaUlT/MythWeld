// The fifth-edition module (ADR 004): the 2014 and 2024 rules, as a system the core runs.
// ENG-31: a package of its own. It imports the core; the core (`@grimoire/schema`,
// `@grimoire/engine`) never imports it, by name or by a relative path, which `biome.json` refuses.
// Every module is a `packages/system-<id>` package named `@grimoire/system-<id>`.
// ENG-41: its code is pure TypeScript, as the engine's is. Lint refuses here every global the
// engine refuses, `Math.random`, and any import but its own files, the core and `zod`.

export * from './ability-bonus';
export * from './about';
export * from './ac-calc';
export * from './actions';
export * from './attacks';
export * from './attunement';
export * from './casting';
export * from './casting-pick';
export * from './character';
export * from './checks';
export * from './classes';
export * from './coins';
export * from './combat';
export * from './conditions';
export * from './custom';
export * from './damage-reduce';
export * from './dead';
export * from './death-saves';
export * from './defenses';
export * from './entity-types';
export * from './equipment';
export * from './exhaustion';
export * from './expanded-spells';
export * from './feature-heal';
export * from './hit-dice';
export * from './hit-points';
export * from './hit-rider';
export * from './inspiration';
export * from './inventory';
export * from './knock-out';
export * from './languages';
export * from './level-up';
export * from './list-line';
export * from './manual';
export * from './manual-ability-bonus';
export * from './module';
export * from './origin';
export * from './pack';
export * from './proficient-with';
export * from './rests';
export * from './rolls';
export * from './rulesets';
export * from './sheet-attacks';
export * from './sheet-cast';
export * from './sheet-checks';
export * from './sheet-choices';
export * from './sheet-conditions';
export * from './sheet-death-saves';
export * from './sheet-features';
export * from './sheet-gear';
export * from './sheet-header';
export * from './sheet-hit-points';
export * from './sheet-paths';
export * from './sheet-rest';
export * from './sheet-roll';
export * from './sheet-senses';
export * from './sheet-spells';
export * from './sheet-turn';
export * from './short-rest-bonus';
export * from './size';
export * from './slot-convert';
export * from './slot-regain';
export * from './spell-dice';
export * from './spell-switches';
export * from './spell-uses';
export * from './spellcasting';
export * from './starting-equipment';
export * from './swap-choice';
export * from './system';
export * from './training';
export * from './unconscious';
