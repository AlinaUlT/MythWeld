// RU-05: every Russian namespace, one file per English one, so the build can cut them into one lazy
// chunk (`./language.ts` imports this module only when the language is `ru`). A file is `{}` until
// its row of the Russian phase fills it; a key it lacks reads from English (the fallback).
// The English `namespaces.ts` is not edited by this phase.

import about from '../locales/ru/about.json' with { type: 'json' };
import aboutApp from '../locales/ru/aboutApp.json' with { type: 'json' };
import actions from '../locales/ru/actions.json' with { type: 'json' };
import add from '../locales/ru/add.json' with { type: 'json' };
import attacks from '../locales/ru/attacks.json' with { type: 'json' };
import bookmarkButton from '../locales/ru/bookmarkButton.json' with { type: 'json' };
import bookmarks from '../locales/ru/bookmarks.json' with { type: 'json' };
import breakdown from '../locales/ru/breakdown.json' with { type: 'json' };
import cast from '../locales/ru/cast.json' with { type: 'json' };
import characters from '../locales/ru/characters.json' with { type: 'json' };
import checks from '../locales/ru/checks.json' with { type: 'json' };
import choices from '../locales/ru/choices.json' with { type: 'json' };
import coins from '../locales/ru/coins.json' with { type: 'json' };
import common from '../locales/ru/common.json' with { type: 'json' };
import concentration from '../locales/ru/concentration.json' with { type: 'json' };
import conditions from '../locales/ru/conditions.json' with { type: 'json' };
import create from '../locales/ru/create.json' with { type: 'json' };
import deathSaves from '../locales/ru/deathSaves.json' with { type: 'json' };
import description from '../locales/ru/description.json' with { type: 'json' };
import dice from '../locales/ru/dice.json' with { type: 'json' };
import features from '../locales/ru/features.json' with { type: 'json' };
import gear from '../locales/ru/gear.json' with { type: 'json' };
import inspiration from '../locales/ru/inspiration.json' with { type: 'json' };
import libArmor from '../locales/ru/libArmor.json' with { type: 'json' };
import libBackgrounds from '../locales/ru/libBackgrounds.json' with { type: 'json' };
import libClass from '../locales/ru/libClass.json' with { type: 'json' };
import libClasses from '../locales/ru/libClasses.json' with { type: 'json' };
import libConditions from '../locales/ru/libConditions.json' with { type: 'json' };
import libEntry from '../locales/ru/libEntry.json' with { type: 'json' };
import libFeats from '../locales/ru/libFeats.json' with { type: 'json' };
import libItems from '../locales/ru/libItems.json' with { type: 'json' };
import libMagicItems from '../locales/ru/libMagicItems.json' with { type: 'json' };
import libMonsters from '../locales/ru/libMonsters.json' with { type: 'json' };
import library from '../locales/ru/library.json' with { type: 'json' };
import libSpecies from '../locales/ru/libSpecies.json' with { type: 'json' };
import libSpellCasters from '../locales/ru/libSpellCasters.json' with { type: 'json' };
import libSpells from '../locales/ru/libSpells.json' with { type: 'json' };
import libWeapons from '../locales/ru/libWeapons.json' with { type: 'json' };
import notes from '../locales/ru/notes.json' with { type: 'json' };
import numberPad from '../locales/ru/numberPad.json' with { type: 'json' };
import player from '../locales/ru/player.json' with { type: 'json' };
import quickRules from '../locales/ru/quickRules.json' with { type: 'json' };
import rest from '../locales/ru/rest.json' with { type: 'json' };
import roll from '../locales/ru/roll.json' with { type: 'json' };
import rulesRule from '../locales/ru/rulesRule.json' with { type: 'json' };
import rulesTopic from '../locales/ru/rulesTopic.json' with { type: 'json' };
import sections from '../locales/ru/sections.json' with { type: 'json' };
import settings from '../locales/ru/settings.json' with { type: 'json' };
import sheet from '../locales/ru/sheet.json' with { type: 'json' };
import sources from '../locales/ru/sources.json' with { type: 'json' };
import spells from '../locales/ru/spells.json' with { type: 'json' };
import start from '../locales/ru/start.json' with { type: 'json' };
import toast from '../locales/ru/toast.json' with { type: 'json' };
import token from '../locales/ru/token.json' with { type: 'json' };
import turn from '../locales/ru/turn.json' with { type: 'json' };

export const ru = {
  common,
  start,
  player,
  settings,
  characters,
  create,
  sheet,
  dice,
  toast,
  roll,
  breakdown,
  description,
  checks,
  conditions,
  concentration,
  deathSaves,
  attacks,
  turn,
  spells,
  gear,
  coins,
  features,
  about,
  notes,
  inspiration,
  token,
  numberPad,
  rest,
  cast,
  actions,
  choices,
  add,
  sections,
  library,
  quickRules,
  bookmarks,
  sources,
  aboutApp,
  libSpells,
  libClasses,
  libSpecies,
  libBackgrounds,
  libFeats,
  libArmor,
  libWeapons,
  libItems,
  libMagicItems,
  libConditions,
  libMonsters,
  libEntry,
  libSpellCasters,
  libClass,
  rulesTopic,
  rulesRule,
  bookmarkButton,
};
