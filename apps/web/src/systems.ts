// SHEET-10: the system modules the app carries, by system id (ADR 004). A stored file names its
// system, and the app finds that module's opener here; no other code asks which system it is.
// SHEET-09: a pack file names its system too, and opens through that module's pack opener.
// SHEET-24: what My characters names under a character's name is its module's too.
// SHEET-27: the manual form makes a character through its system's maker, with its rules bases.
// SHEET-30: so is what the sheet's header and dock read, and the module `compute()` runs.
import type { Computed, ContentIndex, SystemModule } from '@grimoire/engine';
import type { EntityPartId, Opened } from '@grimoire/schema';
import {
  ABOUT_LISTS,
  type AbilityBonusShown,
  type AboutListName,
  type AboutShown,
  type Against,
  ATTACKS_PER_ACTION_PATH,
  type AttackShown,
  activeSpells,
  addCustomFeature,
  addCustomItem,
  applyDamage,
  applyHealing,
  attackKindsOffered,
  attackOutcome,
  BOND_COUNT_PATH,
  type BonusGiverShown,
  type CastWarning,
  type ChecksShown,
  CONCENTRATION_ROLL_TARGET,
  type CoinsShown,
  type ConditionsShown,
  canBond,
  castSpell,
  castWarnings,
  changeCoin,
  concentrationOf,
  concentrationSavePath,
  conditionsToAdd,
  convertOffersOf,
  criticalDamage,
  type DamageOutcome,
  DEATH_SAVE_PATH,
  type DeathSaveOutcome,
  type DeathSavesShown,
  d20Formula,
  damageReductionsOf,
  EDITION_RULES,
  type EditionTerms,
  editCustomFeature,
  editCustomItem,
  endConcentration,
  endMaxRaise,
  evasionOffered,
  type FeatureGroup,
  FIFTH_EDITION_HEADER_NUMBERS,
  FIFTH_EDITION_SYSTEM,
  type FifthEditionCharacter,
  type FifthEditionEntity,
  type FifthEditionPack,
  fatalLevelOf,
  featureHealOf,
  featurePoolOf,
  fifthEditionAbout,
  fifthEditionAgainst,
  fifthEditionAttacks,
  fifthEditionCasting,
  fifthEditionChecks,
  fifthEditionClassLine,
  fifthEditionCoins,
  fifthEditionConditions,
  fifthEditionDeathSaves,
  fifthEditionFeatures,
  fifthEditionGear,
  fifthEditionHitPoints,
  fifthEditionInspiration,
  fifthEditionJump,
  fifthEditionKeyOf,
  fifthEditionListLine,
  fifthEditionModule,
  fifthEditionPathParts,
  fifthEditionPendingKey,
  fifthEditionRestBonusDie,
  fifthEditionRestDice,
  fifthEditionRestLines,
  fifthEditionRollTest,
  fifthEditionSenses,
  fifthEditionShift,
  fifthEditionSituational,
  fifthEditionSpells,
  fifthEditionSurprise,
  fifthEditionTurn,
  firstAid,
  followMaximum,
  freeCastsOf,
  type GearShown,
  gainInspiration,
  type HeaderCasting,
  type HeaderHitPoints,
  type HeaderNumber,
  type HitRider,
  halveOffered,
  healFormula,
  type InspirationShown,
  itemSwitches,
  knockOutOffered,
  type ListLinePart,
  longRest,
  MAX_LEVEL,
  type MadeByHand,
  type ManualCharacterAsk,
  madeByHand,
  manualAbilityBonus,
  openFifthEditionCharacter,
  openFifthEditionPack,
  type PathPart,
  type PendingKeyAnswer,
  pinAcCalc,
  pinnedAcCalc,
  poolShareLimit,
  proficiencyBonus,
  type RestHitDie,
  type RestLine,
  type RollTest,
  raiseMaxHp,
  recoverSlots,
  reductionFormula,
  regainSlot,
  removeConditionOf,
  removeCustomFeature,
  removeRow,
  resourceRestore,
  resourceToSlot,
  restNeedsFood,
  revive,
  rollDeathSave,
  rollInitiative,
  rollModeOf,
  type Situational,
  type SpellDef,
  type SpellsShown,
  setConditionLevel,
  setItemSwitch,
  setPactWeapon,
  setRowAttuned,
  setRowBase,
  setRowContainer,
  setRowEquipped,
  setRowQuantity,
  setTempHp,
  shortRest,
  slotRecoveriesOf,
  slotRegainsOf,
  slotToResource,
  slotToUse,
  spellCastingStat,
  spellDice,
  spendInspiration,
  spendOnHit,
  spendSlot,
  stabilize,
  swapChoice,
  type TurnGroup,
  type TurnTiming,
} from '@grimoire/system-5e';

/** A character of any system the app carries. */
export type AppCharacter = FifthEditionCharacter;

/** A content pack of any system the app carries. */
export type AppPack = FifthEditionPack;

/** CONT-45: the proficiency bonus at a class level, for the library's level table. */
export const proficiencyBonusAt: (level: number) => number = proficiencyBonus;

/** What `compute()` gives for a character of any system the app carries. */
export type AppComputed = Computed<FifthEditionEntity>;

/** Opens a stored character of one system through its migration frame (SPEC §5.8). */
export type CharacterOpener = (file: unknown) => Opened<AppCharacter>;

/** Each system's character opener, by the system id a character stores in `system`. */
export const CHARACTER_OPENERS: Readonly<Record<string, CharacterOpener>> = {
  [FIFTH_EDITION_SYSTEM]: openFifthEditionCharacter,
};

/** The opener of the system `system` names, or `undefined` when the app carries no such system. */
export function characterOpenerOf(system: unknown): CharacterOpener | undefined {
  return typeof system === 'string' && Object.hasOwn(CHARACTER_OPENERS, system)
    ? CHARACTER_OPENERS[system]
    : undefined;
}

/** Opens a pack file of one system through its migration frame (SPEC §5.8). */
export type PackOpener = (file: unknown) => Opened<AppPack>;

/** Each system's pack opener, by the system id a pack stores in `system`. */
export const PACK_OPENERS: Readonly<Record<string, PackOpener>> = {
  [FIFTH_EDITION_SYSTEM]: openFifthEditionPack,
};

/** The pack opener of the system `system` names, or `undefined` when the app carries none. */
export function packOpenerOf(system: unknown): PackOpener | undefined {
  return typeof system === 'string' && Object.hasOwn(PACK_OPENERS, system)
    ? PACK_OPENERS[system]
    : undefined;
}

/** The entities a list card names under a character's name, with a class's level. */
export type ListLine = (character: AppCharacter) => readonly ListLinePart[];

/** Each system's list line, by system id. */
export const CHARACTER_LIST_LINES: Readonly<Record<string, ListLine>> = {
  [FIFTH_EDITION_SYSTEM]: fifthEditionListLine,
};

/** The entities a list card names under `character`'s name; none for a system without a line. */
export function listLineOf(character: AppCharacter): readonly ListLinePart[] {
  const line = Object.hasOwn(CHARACTER_LIST_LINES, character.system)
    ? CHARACTER_LIST_LINES[character.system]
    : undefined;
  return line === undefined ? [] : line(character);
}

/** A rules base a system's characters may have. */
export type AppRuleset = AppCharacter['ruleset'];

/** SHEET-27: what the manual form needs of a system: its rules bases, their words, its maker. */
export interface ManualFormSystem {
  system: string;
  rulesets: readonly AppRuleset[];
  /** The highest level a character reaches, its classes' levels added up. */
  maxLevel: number;
  /** The words a rules base uses where the editions differ: each an i18n key's last part. */
  terms: (ruleset: AppRuleset) => EditionTerms;
  /** The character the form describes, at full hit points, and its numbers. */
  make: (ask: ManualCharacterAsk, index: ContentIndex<AppPack['entities'][number]>) => MadeByHand;
  /** The ability score increases of two editions the person may choose between, or none (SHEET-29). */
  abilityBonus: typeof manualAbilityBonus;
}

/** The systems the manual form offers; one for now (BRIEF P3 step 1). */
export const MANUAL_FORM_SYSTEMS: readonly ManualFormSystem[] = [
  {
    system: FIFTH_EDITION_SYSTEM,
    rulesets: Object.keys(EDITION_RULES) as AppRuleset[],
    maxLevel: MAX_LEVEL,
    terms: (ruleset) => EDITION_RULES[ruleset].terms,
    make: madeByHand,
    abilityBonus: manualAbilityBonus,
  },
];

export type {
  AbilityBonusShown,
  AboutListName,
  Against,
  AttackShown,
  BonusGiverShown,
  CastWarning,
  CoinsShown,
  ConditionsShown,
  DamageOutcome,
  DeathSaveOutcome,
  DeathSavesShown,
  FeatureGroup,
  GearShown,
  HitRider,
  MadeByHand,
  ManualCharacterAsk,
  PathPart,
  PendingKeyAnswer,
  RestHitDie,
  RestLine,
  RollTest,
  Situational,
  SpellDef,
  SpellsShown,
  TurnGroup,
  TurnTiming,
};

/** What the sheet reads of one system: its module, and what its header and dock name. */
export interface SheetSystem {
  module: SystemModule<AppCharacter, FifthEditionEntity>;
  /** Each class with its level: the level shown next to the name (ADR 013 item 2). */
  classLine: ListLine;
  /** The header's stats row, left to right. */
  numbers: readonly HeaderNumber[];
  /** Each casting class's ability, spell save DC and spell attack (ADR 009 item 4). */
  casting(character: AppCharacter, computed: AppComputed): readonly HeaderCasting[];
  hitPoints(character: AppCharacter): HeaderHitPoints;
  /** CONT-145: the paths of the attacks made against the character, none without them. */
  against(computed: AppComputed): Against | undefined;
  /** The d20 test the number at `path` is, or none when it does not roll (SHEET-39). */
  rollTest(computed: AppComputed, path: string): RollTest | undefined;
  /**
   * The situational effects that name one of a test's `roll.*` targets (SHEET-39), or add to one of
   * the bonus paths of its d20 (`bonusTargets`) or of its damage (`damageTargets`, CONT-144).
   */
  situational(
    computed: AppComputed,
    targets: readonly string[],
    bonusTargets?: readonly string[],
    damageTargets?: readonly string[],
  ): readonly Situational[];
  /** The mode sources of these signs give: 1 advantage, −1 disadvantage, 0 neither. */
  rollMode: typeof rollModeOf;
  /** The d20 formula of a roll in a mode. */
  d20: typeof d20Formula;
  /** What an attack roll's natural face does: a critical hit, an automatic miss, or by total. */
  attackOutcome: typeof attackOutcome;
  criticalDamage: typeof criticalDamage;
  /** The entry for rolling initiative: it interrupts a knock-out's short rest (SHEET-19). */
  rollInitiative: typeof rollInitiative;
  /** How the pending key at `path` is answered, or none when this system cannot (SHEET-36). */
  pendingKey(path: string): PendingKeyAnswer | undefined;
  /** A pick's entry, with the current hit points following a maximum it raises (SHEET-85). */
  followMaximum: typeof followMaximum;
  /** CONT-173: the grant parts whose pick a long rest made swappable, and the action that reopens one. */
  swappable(character: AppCharacter): readonly EntityPartId[];
  swapChoice: typeof swapChoice;
  /** The slots, spell lists and granted spells of the Spells tab (SHEET-46). */
  spells(character: AppCharacter, computed: AppComputed): SpellsShown;
  spendSlot: typeof spendSlot;
  regainSlot: typeof regainSlot;
  /** CONT-80: a slot spent to regain a use of a resource, and the resources a grant offers it for. */
  slotToUse: typeof slotToUse;
  freeCastsOf: typeof freeCastsOf;
  slotRegainsOf: typeof slotRegainsOf;
  /** CONT-223: spent slots given back after a Short Rest, up to a budget, and what a grant offers. */
  recoverSlots: typeof recoverSlots;
  spendOnHit: typeof spendOnHit;
  slotRecoveriesOf: typeof slotRecoveriesOf;
  /** CONT-155: what one use of a resource heals (Second Wind), when a feature says so. */
  featureHealOf: typeof featureHealOf;
  featurePoolOf: typeof featurePoolOf;
  poolShareLimit: typeof poolShareLimit;
  healFormula: typeof healFormula;
  /** CONT-92: sorcery points and slots for each other, points back, and what the sheet offers. */
  slotToResource: typeof slotToResource;
  resourceToSlot: typeof resourceToSlot;
  resourceRestore: typeof resourceRestore;
  convertOffersOf: typeof convertOffersOf;
  /** The cast panel's spell: its cast, what forbids it now, its dice and its stat (SHEET-47). */
  castSpell: typeof castSpell;
  castWarnings: typeof castWarnings;
  spellDice: typeof spellDice;
  spellCastingStat: typeof spellCastingStat;
  /** The hit point actions the number pad runs (SHEET-40). */
  applyDamage: typeof applyDamage;
  applyHealing: typeof applyHealing;
  setTempHp: typeof setTempHp;
  /** CONT-76: a spell raises the hit point maximum; a long rest or this ends it. */
  raiseMaxHp: typeof raiseMaxHp;
  endMaxRaise: typeof endMaxRaise;
  /** Where the character stands for the death saves, and the counts (SHEET-43). */
  deathSaves(
    character: AppCharacter,
    computed: AppComputed,
    find: (id: string) => FifthEditionEntity | undefined,
  ): DeathSavesShown;
  /** The path a death save rolls by: the roll dialog is opened with it. */
  deathSavePath: string;
  rollDeathSave: typeof rollDeathSave;
  stabilize: typeof stabilize;
  firstAid: typeof firstAid;
  revive: typeof revive;
  /** The knock-out the pad offers for this much damage: the edition has it and it would drop to 0. */
  knockOutOffered: typeof knockOutOffered;
  /** CONT-152: the reaction that halves one hit taken (Uncanny Dodge), when the character has it. */
  attackKindsOffered: typeof attackKindsOffered;
  halveOffered: typeof halveOffered;
  /** CONT-227: the feature that takes no damage from a successful half-damage save (Evasion). */
  evasionOffered: typeof evasionOffered;
  /** CONT-186: the reductions of the damage taken a character has, and one as a formula. */
  damageReductionsOf: typeof damageReductionsOf;
  reductionFormula: typeof reductionFormula;
  /** The path of the saving throw that keeps concentration after damage, or none. */
  concentrationSave: typeof concentrationSavePath;
  /** CONT-221: the `roll.*` target an effect names to apply to that save only. */
  concentrationTarget: string;
  /** CONT-124: the spells with a switch on, each with its switches that are on (ADR 021). */
  activeSpells: typeof activeSpells;
  /** CONT-179: the switches of the carried items (a drunk potion), and the action that sets one. */
  itemSwitches: typeof itemSwitches;
  setItemSwitch: typeof setItemSwitch;
  /** The spell the character concentrates on, or none (SHEET-41). */
  concentration: typeof concentrationOf;
  endConcentration: typeof endConcentration;
  /** The hit dice a short rest can spend, the largest first (SHEET-45). */
  restDice: typeof fifthEditionRestDice;
  /** CONT-148: the faces of the extra die a short rest gives after a hit die is spent; 0 for none. CONT-149: a friendly Bard's die is the second argument. */
  restBonusDie: typeof fifthEditionRestBonusDie;
  /** What a rest that worked changed, line by line (SHEET-45). */
  restLines: typeof fifthEditionRestLines;
  /** Whether the edition's long rest lowers exhaustion only with food and drink (SHEET-45). */
  restNeedsFood: typeof restNeedsFood;
  shortRest: typeof shortRest;
  longRest: typeof longRest;
  /** The rows of the Gear tab, their weight and the rules they break (SHEET-50). */
  gear(
    character: AppCharacter,
    computed: AppComputed,
    find: (id: string) => FifthEditionEntity | undefined,
  ): GearShown;
  setRowEquipped: typeof setRowEquipped;
  /** CONT-219: the pact weapon's bond: set to a weapon's key, or ended. */
  setPactWeapon: typeof setPactWeapon;
  canBond: typeof canBond;
  bondCountPath: string;
  setRowAttuned: typeof setRowAttuned;
  setRowBase: typeof setRowBase;
  setRowQuantity: typeof setRowQuantity;
  setRowContainer: typeof setRowContainer;
  removeRow: typeof removeRow;
  /** The free text a person adds in edit mode: items, and features of their own (SHEET-52). */
  addCustomItem: typeof addCustomItem;
  addCustomFeature: typeof addCustomFeature;
  /** SHEET-80: a custom item or feature changed after it was added. */
  editCustomItem: typeof editCustomItem;
  editCustomFeature: typeof editCustomFeature;
  removeCustomFeature: typeof removeCustomFeature;
  /** The money of the Gear tab: each coin with its count, and the steps offered (SHEET-51). */
  coins: typeof fifthEditionCoins;
  changeCoin: typeof changeCoin;
  /**
   * The pick of the base calculation of a number (SHEET-35): `paths` maps each breakdown path that
   * offers it to the path whose candidates (`Computed.candidates`) are the choices; `pinned` is the
   * pick the character holds; `pin` stores one, or none to give the highest back.
   */
  baseChoice: {
    paths: Readonly<Record<string, string>>;
    pinned: typeof pinnedAcCalc;
    pin: typeof pinAcCalc;
  };
  /** The features grouped by when they are used: the Turn tab's lists (SHEET-49). */
  turn: typeof fifthEditionTurn;
  /** The attacks of the equipped weapons: bonus paths, dice, type and mastery (SHEET-44). */
  attacks(
    computed: AppComputed,
    character: AppCharacter,
    find: (id: string) => FifthEditionEntity | undefined,
  ): AttackShown[];
  /** CONT-89: the path of how many attacks the Attack action makes. */
  attackCountPath: string;
  /** The conditions the character has, stored or given, and the ones it cannot find (SHEET-42). */
  conditions(
    character: AppCharacter,
    computed: AppComputed,
    find: (id: string) => FifthEditionEntity | undefined,
  ): ConditionsShown;
  /** The conditions the person can add (SHEET-42). */
  conditionsToAdd: typeof conditionsToAdd;
  /** The level of a condition that is death, or none (exhaustion's highest, ENG-67). */
  fatalLevel: typeof fatalLevelOf;
  /** Gives a condition or sets its level; ends every attunement when the level kills (ENG-69). */
  setConditionLevel: typeof setConditionLevel;
  removeCondition: typeof removeConditionOf;
  /** The groups of the Features tab: what gave each feature (ADR 009 item 2, SHEET-48). */
  features(character: AppCharacter, computed: AppComputed): FeatureGroup[];
  /** The parts a computed path is named by in a breakdown (SHEET-33). */
  pathParts(path: string): readonly PathPart[];
  /** The stats, saves, skills and passive values the Main tab shows (SHEET-32). */
  checks(computed: AppComputed): ChecksShown;
  /** CONT-141: the senses the character has, for the Main tab. */
  senses: typeof fifthEditionSenses;
  /** CONT-199: the path of the move without provoking, when the character has one. */
  shift: typeof fifthEditionShift;
  /** CONT-232: the path of the "cannot be surprised" flag, when the character has it. */
  surprise: typeof fifthEditionSurprise;
  /** CONT-201: the jump line for the Main tab. */
  jump: typeof fifthEditionJump;
  /** SHEET-79: the key path behind a number, a skill's stat, when it has one. */
  keyOf: typeof fifthEditionKeyOf;
  /** The inspiration held, its stars and the edition's own maximum (ADR 009 item 5, SHEET-55). */
  inspiration(character: AppCharacter): InspirationShown;
  /** The origin details and proficiencies the About tab shows (ADR 009 item 3, SHEET-53). */
  about(character: AppCharacter, computed: AppComputed): AboutShown;
  /** Each About list's proficiency category, and the entity type that names its keys. */
  aboutLists: Readonly<Record<AboutListName, { category: string; type: string }>>;
  /** The words of the edition's species and lineage: a race and a subrace in 2014. */
  terms: (ruleset: AppRuleset) => EditionTerms;
  /** Gains or spends one inspiration; the action's entry, not yet stored. */
  gainInspiration: typeof gainInspiration;
  spendInspiration: typeof spendInspiration;
}

/** Each system's sheet, by system id. */
export const SHEET_SYSTEMS: Readonly<Record<string, SheetSystem>> = {
  [FIFTH_EDITION_SYSTEM]: {
    module: fifthEditionModule,
    classLine: fifthEditionClassLine,
    numbers: FIFTH_EDITION_HEADER_NUMBERS,
    casting: fifthEditionCasting,
    hitPoints: fifthEditionHitPoints,
    checks: fifthEditionChecks,
    senses: fifthEditionSenses,
    shift: fifthEditionShift,
    surprise: fifthEditionSurprise,
    jump: fifthEditionJump,
    keyOf: fifthEditionKeyOf,
    features: fifthEditionFeatures,
    conditions: fifthEditionConditions,
    attacks: fifthEditionAttacks,
    attackCountPath: ATTACKS_PER_ACTION_PATH,
    turn: fifthEditionTurn,
    conditionsToAdd,
    fatalLevel: fatalLevelOf,
    setConditionLevel,
    removeCondition: removeConditionOf,
    restDice: fifthEditionRestDice,
    restBonusDie: fifthEditionRestBonusDie,
    restLines: fifthEditionRestLines,
    restNeedsFood,
    shortRest,
    longRest,
    gear: fifthEditionGear,
    spells: fifthEditionSpells,
    spendSlot,
    regainSlot,
    slotToUse,
    freeCastsOf,
    slotRegainsOf,
    recoverSlots,
    spendOnHit,
    slotRecoveriesOf,
    featureHealOf,
    featurePoolOf,
    poolShareLimit,
    healFormula,
    slotToResource,
    resourceToSlot,
    resourceRestore,
    convertOffersOf,
    castSpell,
    castWarnings,
    spellDice,
    spellCastingStat,
    deathSaves: fifthEditionDeathSaves,
    deathSavePath: DEATH_SAVE_PATH,
    rollDeathSave,
    stabilize,
    firstAid,
    revive,
    applyDamage,
    applyHealing,
    setTempHp,
    raiseMaxHp,
    endMaxRaise,
    knockOutOffered,
    attackKindsOffered,
    halveOffered,
    evasionOffered,
    damageReductionsOf,
    reductionFormula,
    concentrationSave: concentrationSavePath,
    concentrationTarget: CONCENTRATION_ROLL_TARGET,
    activeSpells,
    itemSwitches,
    setItemSwitch,
    concentration: concentrationOf,
    endConcentration,
    setRowEquipped,
    setPactWeapon,
    canBond,
    bondCountPath: BOND_COUNT_PATH,
    setRowAttuned,
    setRowBase,
    setRowQuantity,
    setRowContainer,
    removeRow,
    addCustomItem,
    addCustomFeature,
    editCustomItem,
    editCustomFeature,
    removeCustomFeature,
    coins: fifthEditionCoins,
    changeCoin,
    baseChoice: {
      paths: { 'ac.total': 'ac.base', 'ac.base': 'ac.base' },
      pinned: pinnedAcCalc,
      pin: pinAcCalc,
    },
    pathParts: fifthEditionPathParts,
    pendingKey: fifthEditionPendingKey,
    followMaximum,
    swappable: (character) => character.systemData.state.swapReady ?? [],
    swapChoice,
    against: fifthEditionAgainst,
    rollTest: fifthEditionRollTest,
    situational: fifthEditionSituational,
    rollMode: rollModeOf,
    d20: d20Formula,
    attackOutcome,
    criticalDamage,
    rollInitiative,
    about: fifthEditionAbout,
    aboutLists: ABOUT_LISTS,
    terms: (ruleset) => EDITION_RULES[ruleset].terms,
    inspiration: fifthEditionInspiration,
    gainInspiration,
    spendInspiration,
  },
};

/** The sheet of `character`'s system, or `undefined` when the app has none for it. */
export function sheetSystemOf(character: AppCharacter): SheetSystem | undefined {
  return Object.hasOwn(SHEET_SYSTEMS, character.system)
    ? SHEET_SYSTEMS[character.system]
    : undefined;
}
