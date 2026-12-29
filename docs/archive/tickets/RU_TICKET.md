# RU — The Russian phase

**Why this theme:** The app reads in Russian next to phase 4: the interface, the glossary check, Russian names and the overlays of the SRD texts.
**SPEC:** §5.2, §5.7, §9, Appendix B; ADR 000, 003, 024.
**Order and status:** [`BACKLOG.md`](../../tickets/BACKLOG.md) — never repeated here.
**Theme is closed when:** every row from RU-01 to RU-71 is ✅ or ❌.
**Read before starting:** `CLAUDE.md`, `docs/tickets/README.md`, the phase RU section of `BACKLOG.md`.
**This file:** the theme's closed tickets, moved here as each one closed. Open tickets are in
[`docs/tickets/RU_TICKET.md`](../../tickets/RU_TICKET.md).

---

### RU-56 SRD 5.2.1 small rule types have a Russian overlay

**Hat:** Translate the texts of the SRD 5.2.1 small rule types
**Depends on:** RU-02, RU-03, RU-24
**Size:** S
**Screen:** No (the app's reading of an overlay is RU-25 and RU-26)
**SPEC:** §5.7 (the locale overlay), §9; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2024/small.json` — new, the source.
- `packages/content/built/ru/srd-2024/small.json` — new, built by `pnpm build-overlays`.

#### 2. What is missing now

No SRD 5.2.1 entity of a small type has a Russian text (RU-54 §11: ability 0 / 6, skill 0 / 18, condition 0 / 15, and so on).

#### 3. What it should look like when done

1. Every entity of the group (§4) has a `text`, and only `text`.
2. The numbers, paragraph breaks and markdown marks of each Russian text match the English one.
3. `pnpm build-overlays` builds the file with no problem from the glossary check.

#### 4. How to do it

The group: every entity of `built/srd-2024.json` whose `type` is `ability`, `skill`, `condition`, `damageType`, `language`, `weaponProperty`, `weaponMastery`, `spellSchool`, `toolKind`, `size`, `creatureType`, `itemRarity`, `areaShape` or `featCategory`, and that has an English `text`.
Translate from the English text of this pack with `glossary.ru.json` and the SRD 5.2.1 names files.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, an opened entry of one of these types shows the Russian text where the screen reads an overlay (RU-25, RU-26).

#### 7. Tests

`packages/content/test/overlay-build.test.ts` (RU-24) checks the source and the built file. No new test.

#### 8. Checked against the source

The source is the SRD 5.2.1 text in the pack (CC-BY-4.0). No other Russian text is used. ttg.club was not used. The Russian is a draft translation for the owner to read.

#### 9. Not in this ticket

- The SRD 5.1 small types: RU-43. Names: RU-22.
- Nested texts: RU-61.

#### 10. Rake check

- Licensing: the row's own translation; nothing copied from a reference site or a book.
- Stable ids: no id changes. No schema, engine, rule or app code changes.
- Stored units stay feet; no conversion.
- Nothing invisible in the files (checked by a script reading UTF-8).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 152.14 s (378 files), 2 passed (speed, 3.73 s), after the rebase onto RU-28; lint printed 11 warnings. `apps/web` is not touched, so no e2e. No test assertion was changed.
- Coverage (`pnpm build-overlays`): `srd-2024: 284 / 1493 entities with a Russian text (ability 6 / 6, background 0 / 4, class 0 / 12, condition 15 / 15, damageType 13 / 13, feat 0 / 17, feature 0 / 352, item 96 / 404, rule 110 / 275, skill 18 / 18, spell 0 / 339, spellSchool 8 / 8, subclass 0 / 12, weaponMastery 8 / 8, weaponProperty 10 / 10)`
- Measured: 78 ids, 12254 English characters (the cut said 14k). By type, with a text / in the pack: ability 6/6, skill 18/18, condition 15/15, damageType 13/13, weaponProperty 10/10, weaponMastery 8/8, spellSchool 8/8, language 0/19, toolKind 0/37, size 0/6, creatureType 0/14, itemRarity 0/7, areaShape 0/6, featCategory 0/4.
- A script checked that every id of the group has a text, that the digits, line breaks and `**` marks match the English, and that no Latin letters are left: 0 differences.
- The ids (all `srd-2024:…`): `ability/str`, `ability/dex`, `ability/con`, `ability/int`, `ability/wis`, `ability/cha`, `skill/acrobatics`, `skill/animal-handling`, `skill/arcana`, `skill/athletics`, `skill/deception`, `skill/history`, `skill/insight`, `skill/intimidation`, `skill/investigation`, `skill/medicine`, `skill/nature`, `skill/perception`, `skill/performance`, `skill/persuasion`, `skill/religion`, `skill/sleight-of-hand`, `skill/stealth`, `skill/survival`, `condition/blinded`, `condition/charmed`, `condition/deafened`, `condition/exhaustion`, `condition/frightened`, `condition/grappled`, `condition/incapacitated`, `condition/invisible`, `condition/paralyzed`, `condition/petrified`, `condition/poisoned`, `condition/prone`, `condition/restrained`, `condition/stunned`, `condition/unconscious`, `damageType/acid`, `damageType/bludgeoning`, `damageType/cold`, `damageType/fire`, `damageType/force`, `damageType/lightning`, `damageType/necrotic`, `damageType/piercing`, `damageType/poison`, `damageType/psychic`, `damageType/radiant`, `damageType/slashing`, `damageType/thunder`, `weaponProperty/ammunition`, `weaponProperty/finesse`, `weaponProperty/heavy`, `weaponProperty/light`, `weaponProperty/loading`, `weaponProperty/range`, `weaponProperty/reach`, `weaponProperty/thrown`, `weaponProperty/two-handed`, `weaponProperty/versatile`, `weaponMastery/cleave`, `weaponMastery/graze`, `weaponMastery/nick`, `weaponMastery/push`, `weaponMastery/sap`, `weaponMastery/slow`, `weaponMastery/topple`, `weaponMastery/vex`, `spellSchool/abjuration`, `spellSchool/conjuration`, `spellSchool/divination`, `spellSchool/enchantment`, `spellSchool/evocation`, `spellSchool/illusion`, `spellSchool/necromancy`, `spellSchool/transmutation`.
- Terms not sure of, for the owner:
  - "D20 Test" is «проверка к20», as in RU-54.
  - "Surprised" (a heading) is «Застигнуты врасплох», "Surprise" is «Неожиданность», "Concealed" is «Сокрытие».
  - "Inert" is «Неподвижность», "Unaware" is «Неосведомлённость», "Speechless" is «Немота», "Movable" is «Вас можно перемещать».
  - "charmer" is worded as «очаровавший»; "line of sight" is «линия обзора».
  - "normal range" and "long range" are «обычная дистанция» and «дальняя дистанция»; "Range" (the property) is «Дистанция», from the names file.
  - "venom" is «животный яд», "Concussive sound" is «Оглушающий шум», "searing radiation" is «опаляющее сияние», "Electricity" is «Электрический ток».
  - "Stay on your feet", "legerdemain" («фокус») and "poise" («самообладание») are free wording.
- Found, not fixed: the pack's English of `condition/petrified` repeats three paragraphs, and `condition/unconscious` has a paragraph that opens `**` and never closes it. The Russian keeps both as the pack has them. Filed as RU-100.
- Not checked: the texts were not opened in a browser.
- Changelog: one line.

---

### RU-28 SRD 5.1 spells of levels 3 to 4 have a Russian overlay

**Hat:** Translate the texts of the SRD 5.1 spells of levels 3 and 4
**Depends on:** RU-02, RU-03, RU-24
**Size:** M
**Screen:** No (the entry window already reads an overlay: RU-25, RU-26)
**SPEC:** §5.7 (the locale overlay), §9; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2014/spell.level-3-4.json` — new, the source.
- `packages/content/built/ru/srd-2014/spell.level-3-4.json` — new, built by `pnpm build-overlays`.

#### 2. What is missing now

No SRD 5.1 spell of level 3 or 4 has a Russian text. The pack has 73 of them, 57752 English characters in `text`.

#### 3. What it should look like when done

1. All 73 ids have a `text`, and only `text` (no name, no nested text).
2. Every number and die of each text matches the English one; dice are written with к.
3. Every text keeps the English lines, headings, tables and marks.
4. `pnpm build-overlays` builds the file with no problem from the glossary check.

#### 4. How to do it

The group is every spell of `built/srd-2014.json` with `level` 3 or 4. Translate from the English text with the glossary and the names files. A script compares ids, numbers, dice and line shapes.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, the entry window of a level 3 or 4 spell of SRD 5.1 shows the Russian text and the "Show original" switch (RU-26).

#### 7. Tests

`packages/content/test/overlay-build.test.ts` (RU-24) checks the source and the built file. No new test.

#### 8. Checked against the source

The source is the SRD 5.1 text in the pack (CC-BY-4.0). No other Russian text is used. The Russian is a draft translation for the owner to read.

#### 9. Not in this ticket

- Names: RU-16. Nested texts (material components): RU-60. The `translation` status: RU-58, RU-59.

#### 10. Rake check

- Licensing: the row's own translation; nothing copied from a reference site or a book.
- Stable ids: no id changes. No schema, engine, rule or app code changes.
- Nothing invisible in the files (checked by a script reading UTF-8).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 144.11 s (378 files), 2 passed (speed); lint printed 11 warnings, none in this row's files. `apps/web` is not touched, so no e2e. The speed test passed three runs before the translation started.
- After the rebase on RU-54: gate 4189 passed, 0 failed, 135.80 s (378 files), 2 passed (speed).
- After the rebase on RU-50: gate 4189 passed, 0 failed, 134.81 s (378 files), 2 passed (speed).
- Coverage (`pnpm build-overlays`): `srd-2014: 1087 / 1542 entities with a Russian text (ability 0 / 6, background 0 / 1, class 0 / 12, condition 0 / 15, damageType 0 / 13, feat 0 / 1, feature 446 / 446, item 273 / 473, language 0 / 6, lineage 0 / 4, monster 0 / 45, rule 49 / 143, skill 0 / 18, species 0 / 9, spell 319 / 319, spellSchool 0 / 8, subclass 0 / 12, weaponProperty 0 / 11)`. With this file every SRD 5.1 spell has a Russian text.
- Measured: 73 ids (42 of level 3, 31 of level 4); 57752 English characters, 61729 Russian. The row note's 60.8k differs.
- A script found every id, the same numbers, the same dice and the same line shapes, and no Latin word of two letters or more.
- The ids, picked as every `type: spell` of the pack with `level` 3 or 4:
  - Level 3: `animate-dead`, `beacon-of-hope`, `bestow-curse`, `blink`, `call-lightning`, `clairvoyance`, `conjure-animals`, `counterspell`, `create-food-and-water`, `daylight`, `dispel-magic`, `fear`, `fireball`, `fly`, `gaseous-form`, `glyph-of-warding`, `haste`, `hypnotic-pattern`, `lightning-bolt`, `magic-circle`, `major-image`, `mass-healing-word`, `meld-into-stone`, `nondetection`, `phantom-steed`, `plant-growth`, `protection-from-energy`, `remove-curse`, `revivify`, `sending`, `sleet-storm`, `slow`, `speak-with-dead`, `speak-with-plants`, `spirit-guardians`, `stinking-cloud`, `tiny-hut`, `tongues`, `vampiric-touch`, `water-breathing`, `water-walk`, `wind-wall`.
  - Level 4: `arcane-eye`, `banishment`, `black-tentacles`, `blight`, `compulsion`, `confusion`, `conjure-minor-elementals`, `conjure-woodland-beings`, `control-water`, `death-ward`, `dimension-door`, `divination`, `dominate-beast`, `fabricate`, `faithful-hound`, `fire-shield`, `freedom-of-movement`, `giant-insect`, `greater-invisibility`, `guardian-of-faith`, `hallucinatory-terrain`, `ice-storm`, `locate-creature`, `phantasmal-killer`, `polymorph`, `private-sanctum`, `resilient-sphere`, `secret-chest`, `stone-shape`, `stoneskin`, `wall-of-fire`.
- Differs from §3: nothing.
- Terms not sure of, for the owner: демиплан «малое измерение» (as in the Demiplane name), «уроженец плана» (native), sensor «датчик», "Explosive Runes" «взрывные руны» and "spell glyph" «глиф с заклинанием», the headings of Control Water («Наводнение», «Разделение вод», «Изменение течения», «Водоворот»), Sleet Storm "heavily obscured" «сильно затемнённая область», shapechanger «перевёртыш», troglodyte «троглодит», "Use an Object" «Использование объекта», Hide «Скрытие» (as the rule name), "planar travel" «планарные перемещения», "quasi-real" «квазиреальное», "force" (Tiny Hut dome, Resilient Sphere) «сила», "animating spirit" «оживляющий дух», "Heat shield / chill shield" «тёплый щит / холодный щит», "mental ability scores" «значения характеристик разума».
- Fire Shield's English is garbled (see below). The Russian writes what the spell means: the person chooses a warm or a cold shield, the warm one gives resistance to cold, the cold one to fire.
- Wall of Fire repeats a sentence in the English. The Russian repeats it too.
- The glossary check accepts no "ячеек заклинаний" (genitive plural of Spell Slot) and no "Сл спасброска ваших заклинаний", so sentences were reworded (RU-82).
- Found, not fixed: the pack's English has slips: "choose one the following" (Conjure Minor Elementals), "5th level of higher" (Blight), "bright light bright light", "flame are around you a heat shield or cold", "points of fire damage or cold" (Fire Shield), "10 feet o f that side" and a doubled last sentence (Wall of Fire), "range and you can see, the ability" (Water Breathing), "Each beast is also considered fey" as a list item (Conjure Animals). Filed as RU-98.
- Found, not fixed: the rule name of "Use an Object" is «Использование предмета», while the glossary writes Object as «объект». Filed as RU-99.
- Changelog: one line.

---

### RU-54 SRD 5.2.1 rules of abilities, actions, combat, movement have a Russian overlay

**Hat:** Translate the texts of the SRD 5.2.1 rules of seven topics
**Depends on:** RU-02, RU-03, RU-24
**Size:** M
**Screen:** No (the app's reading of an overlay is RU-25 and RU-26)
**SPEC:** §5.7 (the locale overlay), §9; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2024/rule.abilities-combat.json` — new, the source.
- `packages/content/built/ru/srd-2024/rule.abilities-combat.json` — new, built by `pnpm build-overlays`.

#### 2. What is missing now

No SRD 5.2.1 entity has a Russian text: 0 of 1493 entities with an English text (RU-24 §11).

#### 3. What it should look like when done

1. Every rule of the group (§4) has a `text`, and only `text`.
2. The numbers, dice, tables, paragraph breaks and markdown marks of each Russian text match the English one. Dice are written with к.
3. `pnpm build-overlays` builds the file with no problem from the glossary check.

#### 4. How to do it

The group: every entity of `built/srd-2024.json` with `type: rule`, a `topic` of `abilitiesAndSkills`, `action`, `bonusAction`, `reaction`, `otherActions`, `combat` or `move`, and an English `text`.
Translate from the English text of this pack with `glossary.ru.json` and the SRD 5.2.1 names files, not from the SRD 5.1 overlays.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, the entry window of one of these rules shows the Russian text and the "Show original" switch (RU-26).

#### 7. Tests

`packages/content/test/overlay-build.test.ts` (RU-24) checks the source and the built file. No new test.

#### 8. Checked against the source

The source is the SRD 5.2.1 text in the pack (CC-BY-4.0). No other Russian text is used. ttg.club was not used. The Russian is a draft translation for the owner to read.

#### 9. Not in this ticket

- The rules of the other topics: RU-55. The small types: RU-56. Names: RU-23.
- A rule's window outside the library does not show the badge or the switch: RU-80.

#### 10. Rake check

- Licensing: the row's own translation; nothing copied from a reference site or a book.
- Stable ids: no id changes. No schema, engine, rule or app code changes.
- Stored units stay feet and pounds; no conversion.
- Nothing invisible in the files (checked by a script reading UTF-8).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 135.57 s (378 files), 2 passed (speed, 3.42 s), after the rebase onto RU-39; lint printed 11 warnings. `apps/web` is not touched, so no e2e. No test assertion was changed.
- Coverage (`pnpm build-overlays`): `srd-2024: 110 / 1493 entities with a Russian text (ability 0 / 6, background 0 / 4, class 0 / 12, condition 0 / 15, damageType 0 / 13, feat 0 / 17, feature 0 / 352, item 0 / 404, rule 110 / 275, skill 0 / 18, spell 0 / 339, spellSchool 0 / 8, subclass 0 / 12, weaponMastery 0 / 8, weaponProperty 0 / 10)`
- Measured: 110 ids, 55522 English characters (the cut said 56.9k). No rule of these topics lacks an English text.
- A script compared numbers, line breaks, table columns, bullets and Latin words. One difference, meant: `high-jump` has "11/2 times your height" in the pack, a slip for 1½; the Russian says 1½. "D&D" stays where the English has it (`rhythm-of-play`). Dice are written with к.
- The ids (all `srd-2024:rule/…`): `ability-check`, `ability-checks`, `ability-checks-social-interaction`, `ability-modifier`, `ability-modifier-attack-rolls`, `ability-modifier-saving-throws`, `ability-modifiers`, `ability-score-and-modifier`, `ability-scores`, `actions`, `advantage`, `advantage-disadvantage`, `adventuring-equipment`, `armor-class`, `attack`, `attack-rolls`, `bonus-action`, `bonus-actions`, `breaking-objects`, `breaking-up-your-move`, `burrow-speed`, `carrying-objects`, `climb-speed`, `climbing`, `combat`, `combat-step-by-step`, `controlling-a-mount`, `crawling`, `creature-size`, `d20-test`, `d20-tests`, `dash`, `determining-skills`, `difficult-terrain`, `difficult-terrain-rules-glossary`, `difficulty-class`, `difficulty-class-rules-glossary`, `difficulty-class-saving-throws`, `disadvantage`, `disengage`, `dodge`, `dropping-prone`, `ending-combat`, `equipment-proficiencies`, `exceptions-supersede-general-rules`, `expertise`, `falling-off`, `finding-hidden-objects`, `fire-resistance`, `fly-speed`, `flying`, `friendly`, `help`, `hide`, `high-jump`, `hostile`, `hover`, `impeded-weapons`, `indifferent`, `influence`, `initiative`, `interacting-with-objects`, `interactions-with-rerolls`, `jumping`, `long-jump`, `magic`, `marching-order`, `mounted-combat`, `mounting-and-dismounting`, `movement-and-position`, `moving-around-other-creatures`, `occupied-space`, `one-thing-at-a-time`, `passive-perception`, `playing-on-a-grid`, `proficiency`, `proficiency-bonus`, `proficiency-bonus-attack-rolls`, `proficiency-bonus-saving-throws`, `proficiency-rules-glossary`, `reaction`, `reactions`, `ready`, `rhythm-of-play`, `roleplaying`, `roll-two-d20s`, `rolling-20-or-1`, `save`, `saving-throw`, `saving-throw-proficiencies`, `saving-throws`, `search`, `skill`, `skill-list`, `skill-proficiencies`, `social-interaction`, `speed`, `study`, `swim-speed`, `swimming`, `the-bonus-doesnt-stack`, `the-order-of-combat`, `the-six-abilities`, `they-dont-stack`, `time-limited-object-interactions`, `underwater-combat`, `unoccupied-space`, `utilize`, `what-is-an-object`, `your-turn`.
- Terms not sure of, for the owner:
  - "D20 Test" is «проверка к20»; "natural 20" is «натуральная 20».
  - "nonplayer character", "NPC" is «персонаж мастера»; "Game Master" and "GM" are «Мастер».
  - Chapter names: «Игровой процесс» (Playing the Game), «Создание персонажа», «Урон и лечение», «Снаряжение», «Снаряжение искателя приключений».
  - Actions: «Использование» (Utilize), «Влияние» (Influence), «Изучение» (Study), «Подготовка действия» (Ready); "Willing / Unwilling / Hesitant" is «Согласно / Не согласно / Колеблется».
  - "marching order" is «порядок движения»; "Initiative count" is «счёт Инициативы»; "Ties" is «Ничьи».
  - "mount" is «скакун», "independent mount" is «самостоятельный скакун»; "stat block" is «блок статистики».
  - "Only One at a Time" is «Только одно за раз»; "spaces" is «пространство», a grid square «клетка».
  - "Influence Checks" is «Проверки влияния»; "Areas of Knowledge" is «Области знаний».
  - "Carrying capacity" is «грузоподъёмность».
- Found, not fixed: the glossary check knows no «Классом доспеха», «священных символах», «проверок характеристики» or «бонусом мастерства»; four sentences were worded around them (RU-82 covers missing forms).
- Found, not fixed: the pack's English has import slips (RU-94). The Russian reads the intended meaning and keeps the paragraphs and the split sentences where the pack has them.
- Found, not fixed: the SRD 5.2.1 rule names write the die with a Latin d («Проверки d20», «Бросок двух d20»), while the texts write к. Filed as RU-95.
- Found, not fixed: the format block of `docs/CHANGELOG.md` is closed far below its example, so the newest entries, this one too, show as code. Filed as RU-96.
- Not checked: the texts were not opened in a browser.
- Changelog: one line.

---

### RU-50 SRD 5.2.1 mundane items have a Russian overlay

**Hat:** Translate the texts of the SRD 5.2.1 items that are not magic
**Depends on:** RU-02, RU-03, RU-24
**Size:** S
**Screen:** No (the entry window already reads an overlay: RU-25, RU-26)
**SPEC:** §5.7 (the locale overlay), §9; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2024/item.json` — new, the source.
- `packages/content/built/ru/srd-2024/item.json` — new, built by `pnpm build-overlays`.

#### 2. What is missing now

No SRD 5.2.1 item that is not magic has a Russian text. The pack has 196 such items; 96 of them have an English `text`, 20318 characters (measured by a script over `built/srd-2024.json`). The other 100 have no text to translate.

#### 3. What it should look like when done

1. All 96 ids have a `text`, and only `text`.
2. Every number and die of each text matches the English one; dice are written with к.
3. Every text keeps the English paragraph breaks and markdown marks.
4. `pnpm build-overlays` builds the file with no problem from the glossary check.

#### 4. How to do it

The group: every entity of `built/srd-2024.json` with `type` = `item`, no `magic` field, and a non-empty `text.en`. Translate from the English text with `glossary.ru.json` and the SRD 5.2.1 names files. The wording follows RU-35 where the English is the same. Items with the same English text get the same Russian text.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, the entry window of one of these items shows the Russian text and the "Show original" switch (RU-26). The name in the window is still English until RU-79.

#### 7. Tests

`packages/content/test/overlay-build.test.ts` (RU-24) checks the source and the built file. No new test.

#### 8. Checked against the source

The source is the SRD 5.2.1 text in the pack (CC-BY-4.0). No other Russian text is used. ttg.club is not reachable and was not used. The Russian is a draft translation for the owner to read.

#### 9. Not in this ticket

- Magic items: RU-51 to RU-53. Names: RU-18. Nested texts: RU-61.
- The slips in the English texts: RU-97.

#### 10. Rake check

- Licensing: the row's own translation; nothing copied from a reference site or a book.
- Stable ids: no id changes. No schema, engine, rule or app code changes.
- Stored units stay feet and pounds; no conversion.
- Nothing invisible in the files (checked by a script reading UTF-8).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 161.86 s (378 files), 2 passed (speed, 3.90 s); lint printed 11 warnings, none in this row's files. `apps/web` is not touched, so no e2e.
- Coverage (`pnpm build-overlays`, after the rebase onto RU-54): `srd-2024: 206 / 1493 entities with a Russian text (ability 0 / 6, background 0 / 4, class 0 / 12, condition 0 / 15, damageType 0 / 13, feat 0 / 17, feature 0 / 352, item 96 / 404, rule 110 / 275, skill 0 / 18, spell 0 / 339, spellSchool 0 / 8, subclass 0 / 12, weaponMastery 0 / 8, weaponProperty 0 / 10)`
- Measured: 96 ids, 93 distinct English texts, 20318 English characters, 22004 Russian. The row note says 196 items and 23.7k: 196 counts the items with no text too.
- A script found every id, the same numbers, the same dice, the same line breaks, asterisks and double spaces, and no Latin word of two letters or more.
- Numbers the English writes as words ("one", "two", "ten") are words in Russian.
- English slips kept as they are, so the Russian text shows the same: "11/2 pints" (Glass Bottle), "Lamp (5 SP)" at the end of the Ladder, no final period (Lamp, Lance, Oil). "10-footsquare" (Ball bearings) reads as a 10-foot square in Russian.
- Fixed wording chosen for 2024 terms: "Utilize action" is «действие «Использование»», "Attack action" is «действие «Атака»», a condition is «состояние «…»» with the glossary word.
- The ids (all `srd-2024:item/…`): `acid`, `alchemists-fire`, `amulet`, `antitoxin`, `assassins-blood`, `backpack`, `ball-bearings`, `barrel`, `basket`, `bedroll`, `bell`, `blanket`, `block-and-tackle`, `book`, `bottle-glass`, `bucket`, `burglars-pack`, `burnt-othur-fumes`, `caltrops`, `candle`, `case-crossbow-bolt`, `case-map-or-scroll`, `chain`, `chest`, `climbers-kit`, `clothes-fine`, `clothes-travelers`, `component-pouch`, `costume`, `crawler-mucus`, `crowbar`, `diplomat-pack`, `dungeoneer-pack`, `emblem`, `essence-of-ether`, `explorers-pack`, `flask`, `grappling-hook`, `healers-kit`, `holy-water`, `hunting-trap`, `ink`, `ink-pen`, `jug`, `ladder`, `lamp`, `lance`, `lantern-bullseye`, `lantern-hooded`, `lock`, `magnifying-glass`, `malice`, `manacles`, `map`, `midnight-tears`, `mirror`, `net`, `oil`, `oil-of-taggit`, `pale-tincture`, `paper`, `parchment`, `perfume`, `poison-basic`, `pole`, `pot-iron`, `potion-of-healing`, `pouch`, `priests-pack`, `purple-worm-poison`, `quiver`, `ram-portable`, `rations`, `reliquary`, `robe`, `rope`, `sack`, `scholars-pack`, `serpent-venom`, `shovel`, `signal-whistle`, `spell-scroll-cantrip`, `spell-scroll-level-1`, `spellbook`, `spiders-sting`, `spikes-iron`, `spyglass`, `string`, `tent`, `tinderbox`, `torch`, `torpor`, `truth-serum`, `vial`, `waterskin`, `wyvern-poison`.
- Terms not sure of, for the owner:
  - «Инструментарий игрового процесса» (Gameplay Toolbox, no name in the names files).
  - The poison types «Проглатываемый яд», «Вдыхаемый яд», «Контактный яд», «Раневой яд».
  - «яд оцепенения» (Torpor poison), «таблица «Священный символ»» (the Holy Symbol table).
  - «калтропы», «блок и лебёдка», «обвязка» (harness), «крючья» (pitons), «наконечники для ботинок» (boot tips), «седельная сумка».
  - «прыжок с упором» (to vault), «сильный холод» (extreme cold), «галеты» (hardtack).
  - «растолкает» (to shake awake), «бесплатные материальные компоненты» (free Material components).
  - Coin «см» (SP).
- The glossary check knows no «спасбросках», so the Bedroll says «спасброски … проходите успешно». It belongs to RU-82.
- Not checked: the texts were not opened in a browser.
- Found, not fixed: the slips above, filed as RU-97.
- Changelog: one line.

---

### RU-39 SRD 5.1 legendary magic items have a Russian overlay

**Hat:** Translate the texts of the SRD 5.1 magic items of legendary rarity
**Depends on:** RU-02, RU-03, RU-24
**Size:** S
**Screen:** No (the entry window already reads an overlay: RU-25, RU-26)
**SPEC:** §5.7 (the locale overlay), §9; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2014/item.magic.legendary.json` — new, the source.
- `packages/content/built/ru/srd-2014/item.magic.legendary.json` — new, built by `pnpm build-overlays`.

#### 2. What is missing now

No SRD 5.1 magic item of legendary rarity has a Russian text. The pack has 43 of them, 43846 English characters in `text`.

#### 3. What it should look like when done

1. All 43 ids have a `text`, and only `text` (no name, no nested text).
2. Every number and die of each text matches the English one; dice are written with к.
3. Every text keeps the English lines, headings, tables and marks.
4. `pnpm build-overlays` builds the file with no problem from the glossary check.

#### 4. How to do it

The group: every entity of `built/srd-2014.json` with `type` = `item` and `magic.rarity` = `legendary`. Translate from the English text with `glossary.ru.json` and the spell, monster and magic item names files. Sentences that RU-37 already translated take its wording. A script compares ids, numbers, dice and line shapes.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, the entry window of a legendary magic item of SRD 5.1 shows the Russian text and the "Show original" switch (RU-26).

#### 7. Tests

`packages/content/test/overlay-build.test.ts` (RU-24) checks the source and the built file. No new test.

#### 8. Checked against the source

The source is the SRD 5.1 text in the pack (CC-BY-4.0). No other Russian text is used. ttg.club was not reachable and was not used. The Russian is a draft translation for the owner to read.

#### 9. Not in this ticket

- Common, uncommon, artifact and varies: RU-36. Rare: RU-37. Very rare: RU-38.
- Names: RU-19. Nested texts: RU-60.

#### 10. Rake check

- Licensing: the row's own translation; nothing copied from a reference site or a book.
- Stable ids: no id changes. No schema, engine, rule or app code changes.
- Nothing invisible in the files (checked by a script reading UTF-8).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 134.13 s (378 files), 2 passed (speed, 3.11 s); run after the rebase onto RU-35; lint printed 11 warnings, none in this row's files. `apps/web` is not touched, so no e2e.
- Coverage (`pnpm build-overlays`): `srd-2014: 1014 / 1542 entities with a Russian text (ability 0 / 6, background 0 / 1, class 0 / 12, condition 0 / 15, damageType 0 / 13, feat 0 / 1, feature 446 / 446, item 273 / 473, language 0 / 6, lineage 0 / 4, monster 0 / 45, rule 49 / 143, skill 0 / 18, species 0 / 9, spell 246 / 319, spellSchool 0 / 8, subclass 0 / 12, weaponProperty 0 / 11)`
- Measured: 43 ids, 43 distinct English texts, 43846 English characters, 46640 Russian. The row note says 44.9k.
- A script found every id, the same numbers, the same dice, the same line breaks, table marks and asterisks, and no Latin word of two letters or more.
- Thousands are written with a plain space («10 000», «4 000»), as the earlier overlays write them.
- "XP" is written «опыта». "TM" in the Deck of Many Things is written «товарный знак».
- The ids (all `srd-2014:item/…`): `apparatus-of-the-crab`, `armor-3`, `armor-of-invulnerability`, `belt-of-giant-strength-cloud`, `belt-of-giant-strength-storm`, `crystal-ball-of-mind-reading`, `crystal-ball-of-telepathy`, `crystal-ball-of-true-seeing`, `cubic-gate`, `deck-of-many-things`, `defender`, `hammer-of-thunderbolts`, `holy-avenger`, `horn-of-valhalla-iron`, `ioun-stone-of-greater-absorption`, `ioun-stone-of-mastery`, `ioun-stone-of-regeneration`, `iron-flask`, `luck-blade`, `plate-armor-of-etherealness`, `potion-of-giant-strength-storm`, `ring-of-djinni-summoning`, `ring-of-elemental-command`, `ring-of-elemental-command-air`, `ring-of-elemental-command-earth`, `ring-of-elemental-command-fire`, `ring-of-elemental-command-water`, `ring-of-invisibility`, `ring-of-spell-turning`, `ring-of-three-wishes`, `robe-of-the-archmagi`, `rod-of-lordly-might`, `scarab-of-protection`, `sovereign-glue`, `spell-scroll-9th`, `sphere-of-annihilation`, `staff-of-the-magi`, `talisman-of-pure-good`, `talisman-of-the-sphere`, `talisman-of-ultimate-evil`, `universal-solvent`, `vorpal-sword`, `well-of-many-worlds`.
- Terms not sure of, for the owner: the Deck's card names («Визирь», «Мойры» for The Fates, «Темница» for Donjon, «Разорение» for Ruin, «Равновесие» for Balance, «Шут», «Дурак», «Плут»); «анабиоз»; «аватар смерти»; «мультивселенная»; «внепространственный» (extradimensional); «планарный портал»; the planes «Стихийный план Воздуха, Земли, Огня, Воды»; the languages «ауран», «терран», «игнан», «акван» (no names file has them); «парить» (hover); «фланцевое навершие»; «Погибель великанов» (Giant's Bane); «карающий удар» (retributive strike); «Похищение жизни», «Устрашение», «Паралич» (rod properties); «фляга» and «бутыль» (flask, bottle); «высший» and «низший» дьявол; «точка происхождения».
- The glossary check does not know «спасброске» or «спасброскам», so the texts say «успешно пройти спасбросок» (RU-82).
- "The spell's saving throw is 19" in `spell-scroll-9th` is written as «Сл спасброска заклинания равна 19», the meaning of the sentence.
- Not checked: the texts were not opened in a browser.
- Found, not fixed: the English texts have slips: "which last for" (`plate-armor-of-etherealness`), "saving throw is 19" with no "DC" (`spell-scroll-9th`), "Once well of many worlds" with no "the" (`well-of-many-worlds`), "death-a" with a hyphen for a dash (`deck-of-many-things`), "**The Fates.**" with two asterisks where the other cards have three (same entry), "from the Valhalla" (`horn-of-valhalla-iron`), "The apparatus of the Crab" (`apparatus-of-the-crab`). The Russian keeps the same lines and marks and reads the intended meaning. Filed as RU-92.
- Found, not fixed: the names of the four `ring-of-elemental-command-*` rings read «повелевания воздушных элементалей» (and земляных, огненных, водных), where the general ring reads «повелевания элементалями»; the text of `ring-of-elemental-command` uses the names file's form in its four headings. Filed as RU-93.
- Changelog: one line.

---

### RU-35 SRD 5.1 mundane items have a Russian overlay

**Hat:** Translate the texts of the SRD 5.1 items that are not magic
**Depends on:** RU-02, RU-03, RU-24
**Size:** S
**Screen:** No (the entry window already reads an overlay: RU-25, RU-26)
**SPEC:** §5.7 (the locale overlay), §9; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2014/item.json` — new, the source.
- `packages/content/built/ru/srd-2014/item.json` — new, built by `pnpm build-overlays`.

#### 2. What is missing now

No SRD 5.1 item that is not magic has a Russian text. The pack has 237 such items; 111 of them have an English `text`, 30894 characters (measured by a script over `built/srd-2014.json`). The other 126 have no text to translate.

#### 3. What it should look like when done

1. All 111 ids have a `text`, and only `text`.
2. Every number and die of each text matches the English one; dice are written with к.
3. Every text keeps the English paragraph breaks.
4. `pnpm build-overlays` builds the file with no problem from the glossary check.

#### 4. How to do it

The group: every entity of `built/srd-2014.json` with `type` = `item`, no `magic` field, and a non-empty `text.en`. Translate from the English text with `glossary.ru.json` and the SRD 5.1 names files. Items with the same English text get the same Russian text.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, the entry window of one of these items shows the Russian text and the "Show original" switch (RU-26). The name in the window is still English until RU-79.

#### 7. Tests

`packages/content/test/overlay-build.test.ts` (RU-24) checks the source and the built file. No new test.

#### 8. Checked against the source

The source is the SRD 5.1 text in the pack (CC-BY-4.0). No other Russian text is used. ttg.club was not reachable and was not used. The Russian is a draft translation for the owner to read.

#### 9. Not in this ticket

- Magic items: RU-36 to RU-39. SRD 5.2.1 mundane items: RU-50.
- Names: RU-18. Nested texts: RU-60.

#### 10. Rake check

- Licensing: the row's own translation; nothing copied from a reference site or a book.
- Stable ids: no id changes. No schema, engine, rule or app code changes.
- Stored units stay feet and pounds; no conversion.
- Nothing invisible in the files (checked by a script reading UTF-8).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 155.01 s (378 files), 2 passed (speed, 3.66 s); lint printed 11 warnings, none in this row's files. `apps/web` is not touched, so no e2e.
- Coverage (`pnpm build-overlays`, after the rebase onto RU-32): `srd-2014: 971 / 1542 entities with a Russian text (ability 0 / 6, background 0 / 1, class 0 / 12, condition 0 / 15, damageType 0 / 13, feat 0 / 1, feature 446 / 446, item 230 / 473, language 0 / 6, lineage 0 / 4, monster 0 / 45, rule 49 / 143, skill 0 / 18, species 0 / 9, spell 246 / 319, spellSchool 0 / 8, subclass 0 / 12, weaponProperty 0 / 11)`
- Measured: 111 ids, 63 distinct English texts, 30894 English characters, 35189 Russian. The row note says 237 items and 33.5k: 237 counts the items with no text too.
- A script found every id, the same numbers, the same dice, the same line breaks and marks, and no Latin word of two letters or more. "Appendix B" is «приложении B».
- Numbers the English writes as words ("twenty", "ten", "five", "two", "one") are words in Russian.
- The ids (all `srd-2014:item/…`): `acid-vial`, `alchemists-fire-flask`, `alchemists-supplies`, `alms-box`, `amulet`, `antitoxin-vial`, `bagpipes`, `ball-bearings-bag-of-1000`, `barding-breastplate`, `barding-chain-mail`, `barding-chain-shirt`, `barding-half-plate`, `barding-hide`, `barding-leather`, `barding-padded`, `barding-plate`, `barding-ring-mail`, `barding-scale-mail`, `barding-splint`, `barding-studded-leather`, `block-and-tackle`, `block-of-incense`, `book`, `brewers-supplies`, `calligraphers-supplies`, `caltrops`, `candle`, `carpenters-tools`, `cartographers-tools`, `case-crossbow-bolt`, `case-map-or-scroll`, `censer`, `chain-10-feet`, `climbers-kit`, `cobblers-tools`, `component-pouch`, `cooks-utensils`, `crowbar`, `crystal`, `dice-set`, `disguise-kit`, `drum`, `dulcimer`, `emblem`, `fishing-tackle`, `flute`, `forgery-kit`, `glassblowers-tools`, `healers-kit`, `herbalism-kit`, `holy-water-flask`, `horn`, `hunting-trap`, `jewelers-tools`, `keelboat`, `lamp`, `lance`, `lantern-bullseye`, `lantern-hooded`, `leatherworkers-tools`, `little-bag-of-sand`, `lock`, `lute`, `lyre`, `magnifying-glass`, `manacles`, `masons-tools`, `mess-kit`, `navigators-tools`, `net`, `oil-flask`, `orb`, `painters-supplies`, `pan-flute`, `playing-card-set`, `poison-basic-vial`, `poisoners-kit`, `potters-tools`, `pouch`, `quiver`, `ram-portable`, `rations-1-day`, `reliquary`, `rod`, `rope-hempen-50-feet`, `rope-silk-50-feet`, `rowboat`, `saddle-exotic`, `saddle-military`, `scale-merchants`, `shawm`, `small-knife`, `smiths-tools`, `spellbook`, `sprig-of-mistletoe`, `spyglass`, `staff`, `string-10-feet`, `tent-two-person`, `thieves-tools`, `tinderbox`, `tinkers-tools`, `torch`, `totem`, `vestments`, `viol`, `wand`, `weavers-tools`, `woodcarvers-tools`, `wooden-staff`, `yew-wand`.
- Terms not sure of, for the owner:
  - «Арканная фокусировка», «арканные заклинания», «друидическая фокусировка».
  - «конструкты», «исчадие», «обвязка» (harness), «крючья» (pitons), «наконечники для ботинок» (boot tips).
  - «калтропы», «блок и лебёдка», «шкивы», «коромысло» (the balance of a merchant's scale).
  - «нажимная пластина», «шип», «сургуч», «сусальное золото», «ножницы для растений» (clippers).
  - «гномьи приспособления», «скипетр», «остролист», «тисовый», «инструменты ремесленника».
  - Coin «зм»; «ячейка заклинаний 1 уровня».
- The glossary check knows no «спасброске» in one place where a text has no other form of «спасбросок», so `hunting-trap` says «успешно пройти спасбросок». It also knows no dative plural «проверкам характеристики», so the texts say «к любой проверке характеристики». Both belong to RU-82.
- Not checked: the texts were not opened in a browser.
- Found, not fixed: nothing else outside the hat.
- Changelog: one line.

---

### RU-32 SRD 5.1 features of the Monk to the Wizard have a Russian overlay

**Hat:** Translate the texts of the SRD 5.1 features that the classes Monk to Wizard grant
**Depends on:** RU-02, RU-03, RU-24
**Size:** S
**Screen:** No (the entry window already reads an overlay: RU-25, RU-26)
**SPEC:** §5.7 (the locale overlay), §9; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2014/feature.monk-wizard.json` — new, the source.
`packages/content/built/ru/srd-2014/feature.monk-wizard.json` — new, written by `pnpm build-overlays`.

#### 2. What is missing now

None of these 178 features has a Russian text.

#### 3. What it should look like when done

1. Every feature of the group (§4) has a `text`, and only `text`.
2. The numbers, dice and line breaks of each Russian text match the English one. Dice are written with к.
3. `pnpm build-overlays` builds the file with no problem from the glossary check.

#### 4. How to do it

The group: every `type: feature` of `built/srd-2014.json` whose id is in a `grants[].fixed` (at any depth) of the class Monk, Paladin, Ranger, Rogue, Sorcerer, Warlock or Wizard, or of a subclass whose `classKey` is one of those seven.
Translate from the English text with `glossary.ru.json` and the names files. Features with the same English text get the same Russian text. A sentence that RU-31 or RU-33 already translated takes their wording.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, the entry window of one of these features shows the Russian text and the "Show original" switch (RU-26).

#### 7. Tests

`packages/content/test/overlay-build.test.ts` (RU-24) checks the source and the built file. No new test.

#### 8. Checked against the source

The source is the SRD 5.1 text in the pack (CC-BY-4.0). No other Russian text is used. ttg.club was not reachable and was not used. The Russian is a draft translation for the owner to read.

#### 9. Not in this ticket

- The features of the other five classes: RU-31. Features no class grants: RU-33. SRD 5.2.1: RU-47, RU-48.
- Names: RU-21. Nested texts (`grants[].label`): RU-60.

#### 10. Rake check

- Licensing: the row's own translation; nothing copied from a reference site or a book.
- Stable ids: no id changes. No schema, engine, rule or app code changes.
- Nothing invisible in the files (checked by a script reading UTF-8).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 152.60 s (378 files), 2 passed (speed, 3.73 s); lint printed 11 warnings, none in this row's files. `apps/web` is not touched, so no e2e.
- Coverage (`pnpm build-overlays`): `srd-2014: 860 / 1542 entities with a Russian text (ability 0 / 6, background 0 / 1, class 0 / 12, condition 0 / 15, damageType 0 / 13, feat 0 / 1, feature 446 / 446, item 119 / 473, language 0 / 6, lineage 0 / 4, monster 0 / 45, rule 49 / 143, skill 0 / 18, species 0 / 9, spell 246 / 319, spellSchool 0 / 8, subclass 0 / 12, weaponProperty 0 / 11)`
- Measured: 178 ids, 110 distinct English texts, 56501 English characters, 61168 Russian. No id of the group is also granted by one of the other five classes. These match the director's numbers (178 and 56501).
- With RU-31 and RU-33, every one of the 446 features of SRD 5.1 has a Russian text.
- A script found every id, the same numbers, the same dice, the same line breaks and list marks, and no Latin word of two letters or more.
- Three texts are copied whole from landed overlays because the English is identical (dragon ancestor, Ability Score Improvement, Extra Attack); other repeated sentences follow RU-31.
- The ids (all `srd-2014:feature/…`): `arcane-recovery`, `arcane-tradition`, `arcane-tradition-improvement-1`, `arcane-tradition-improvement-2`, `arcane-tradition-improvement-3`, `aura-improvements`, `aura-of-courage`, `aura-of-devotion`, `aura-of-protection`, `blindsense`, `channel-divinity`, `channel-divinity-sacred-weapon`, `channel-divinity-turn-the-unholy`, `cleansing-touch`, `cunning-action`, `dark-ones-blessing`, `dark-ones-own-luck`, `defensive-tactics`, `deflect-missiles`, `diamond-soul`, `divine-health`, `divine-sense`, `divine-smite`, `draconic-presence`, `draconic-resilience`, `dragon-ancestor`, `dragon-wings`, `eldritch-invocations`, `eldritch-master`, `elemental-affinity`, `elusive`, `empowered-evocation`, `empty-body`, `evocation-savant`, `fast-hands`, `favored-enemy-1-type`, `favored-enemy-2-types`, `favored-enemy-3-enemies`, `feral-senses`, `fiendish-resilience`, `flexible-casting-converting-spell-slot`, `flexible-casting-creating-spell-slots`, `flurry-of-blows`, `foe-slayer`, `font-of-magic`, `hide-in-plain-sight`, `holy-nimbus`, `hunters-prey`, `hurl-through-hell`, `improved-divine-smite`, `ki`, `ki-empowered-strikes`, `lay-on-hands`, `martial-arts`, `metamagic-1`, `metamagic-2`, `metamagic-3`, `monastic-tradition`, `monastic-tradition-improvement-1`, `monastic-tradition-improvement-2`, `monastic-tradition-improvement-3`, `monk-ability-score-improvement-1`, `monk-ability-score-improvement-2`, `monk-ability-score-improvement-3`, `monk-ability-score-improvement-4`, `monk-ability-score-improvement-5`, `monk-evasion`, `monk-extra-attack`, `monk-timeless-body`, `monk-unarmored-defense`, `multiattack`, `mystic-arcanum-6th-level`, `mystic-arcanum-7th-level`, `mystic-arcanum-8th-level`, `mystic-arcanum-9th-level`, `natural-explorer-1-terrain-type`, `natural-explorer-2-terrain-types`, `natural-explorer-3-terrain-types`, `oath-spells`, `open-hand-technique`, `otherworldly-patron`, `otherworldly-patron-improvement-1`, `otherworldly-patron-improvement-2`, `otherworldly-patron-improvement-3`, `overchannel`, `pact-boon`, `pact-magic`, `paladin-ability-score-improvement-1`, `paladin-ability-score-improvement-2`, `paladin-ability-score-improvement-3`, `paladin-ability-score-improvement-4`, `paladin-ability-score-improvement-5`, `paladin-extra-attack`, `paladin-fighting-style`, `patient-defense`, `perfect-self`, `potent-cantrip`, `primeval-awareness`, `purity-of-body`, `purity-of-spirit`, `quivering-palm`, `ranger-ability-score-improvement-1`, `ranger-ability-score-improvement-2`, `ranger-ability-score-improvement-3`, `ranger-ability-score-improvement-4`, `ranger-ability-score-improvement-5`, `ranger-archetype`, `ranger-archetype-improvement-1`, `ranger-archetype-improvement-2`, `ranger-archetype-improvement-3`, `ranger-extra-attack`, `ranger-fighting-style`, `ranger-lands-stride`, `reliable-talent`, `rogue-ability-score-improvement-1`, `rogue-ability-score-improvement-2`, `rogue-ability-score-improvement-3`, `rogue-ability-score-improvement-4`, `rogue-ability-score-improvement-5`, `rogue-ability-score-improvement-6`, `rogue-evasion`, `rogue-expertise-1`, `rogue-expertise-2`, `roguish-archetype`, `roguish-archetype-improvement-1`, `roguish-archetype-improvement-2`, `roguish-archetype-improvement-3`, `sacred-oath`, `sacred-oath-improvement-1`, `sacred-oath-improvement-2`, `sacred-oath-improvement-3`, `sculpt-spells`, `second-story-work`, `signature-spell`, `slippery-mind`, `slow-fall`, `sneak-attack`, `sorcerer-ability-score-improvement-1`, `sorcerer-ability-score-improvement-2`, `sorcerer-ability-score-improvement-3`, `sorcerer-ability-score-improvement-4`, `sorcerer-ability-score-improvement-5`, `sorcerous-origin`, `sorcerous-origin-improvement-1`, `sorcerous-origin-improvement-2`, `sorcerous-origin-improvement-3`, `sorcerous-restoration`, `spell-mastery`, `spellcasting-paladin`, `spellcasting-ranger`, `spellcasting-sorcerer`, `spellcasting-wizard`, `step-of-the-wind`, `stillness-of-mind`, `stroke-of-luck`, `stunning-strike`, `superior-hunters-defense`, `supreme-sneak`, `thiefs-reflexes`, `thieves-cant`, `tongue-of-the-sun-and-moon`, `tranquility`, `unarmored-movement-1`, `unarmored-movement-2`, `uncanny-dodge`, `use-magic-device`, `vanish`, `warlock-ability-score-improvement-1`, `warlock-ability-score-improvement-2`, `warlock-ability-score-improvement-3`, `warlock-ability-score-improvement-4`, `warlock-ability-score-improvement-5`, `wholeness-of-body`, `wizard-ability-score-improvement-1`, `wizard-ability-score-improvement-2`, `wizard-ability-score-improvement-3`, `wizard-ability-score-improvement-4`, `wizard-ability-score-improvement-5`.
- Terms not sure of, for the owner: «гримуар» (spellbook), «традиция», «покровитель» (patron), «мистические воззвания» (invocations), «арканум», «коронные заклинания» (signature spells), «по желанию» (at will), «очко ци / очки ци» (ki points), «монашеское оружие», «действие «Спрятаться»» (Hide), «действие «Использование объекта»» (Use an Object; the equipment rules of RU-42 write «Использование предмета»), «изгнано» (turned), «нижние планы», «плутовской архетип», «воровской жаргон», «Путь открытой ладони», «нунчаку» and «кама».
- Spell levels are written with «уровень», as the earlier overlays write them; the feature names of Mystic Arcanum use «круг».
- «ниже максимума», «сбита с ног и станет лежащей ничком»: "knocked prone" is written with both the verb and the glossary's condition word.
- Sorcery point amounts of 2 and 4 are written around the form «очка чародейства», which the glossary does not list (RU-82 covers missing forms). The glossary also lacks «спасброске», «спасбросках» and «спасбросками», so several sentences read «успешно совершить спасбросок», and Slippery Mind reads «владение спасброском Мудрости».
- RU-74 (singular "Hit Die" and "Hit Point") was not needed.
- Not checked: the texts were not opened in a browser.
- Found, not fixed: the English texts have slips: "the range of your auras increase" (`aura-improvements`), "the slot's level.." (`flexible-casting-converting-spell-slot`), "two- handed" (`martial-arts`), "6th- level" and "7th- level" (`mystic-arcanum-*`), "such those created" (`ranger-lands-stride`), a missing final period (`rogue-expertise-*`). The Russian reads the intended meaning. Filed as RU-91.
- Changelog: one line.

---

### RU-42 SRD 5.1 rules of environment, equipment, appendix, origins have a Russian overlay

**Hat:** Translate the texts of the SRD 5.1 rules of four topics
**Depends on:** RU-02, RU-03, RU-24
**Size:** M
**Screen:** No (the app's reading of an overlay is RU-25 and RU-26)
**SPEC:** §5.7 (the locale overlay), §9; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2014/rule.environment-appendix.json` — new, the source.
- `packages/content/built/ru/srd-2014/rule.environment-appendix.json` — new, built by `pnpm build-overlays`.

#### 2. What is missing now

No SRD 5.1 rule has a Russian text: 0 of 143 rules with an English text (measured with `pnpm build-overlays`).

#### 3. What it should look like when done

1. Every rule of the group (§4) has a `text`, and only `text`.
2. The numbers, dice, tables, paragraph breaks and markdown marks of each Russian text match the English one. Dice are written with к.
3. `pnpm build-overlays` builds the file with no problem from the glossary check.

#### 4. How to do it

The group: every entity of `built/srd-2014.json` with `type: rule`, a `topic` of `environment`, `equipment`, `appendix` or `origins`, and an English `text`.
Translate from the English text with `glossary.ru.json` and the SRD 5.1 names files.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, the entry window of one of these rules shows the Russian text and the "Show original" switch (RU-26).

#### 7. Tests

`packages/content/test/overlay-build.test.ts` (RU-24) checks the source and the built file. No new test.

#### 8. Checked against the source

The source is the SRD 5.1 text in the pack (CC-BY-4.0). No other Russian text is used. ttg.club was not used. The Russian is a draft translation for the owner to read.

#### 9. Not in this ticket

- The rules of the other topics: RU-40 and RU-41. SRD 5.2.1 rules: RU-54 and RU-55.
- Names: RU-23.
- A rule's window outside the library does not show the badge or the switch: RU-80.

#### 10. Rake check

- Licensing: the row's own translation; nothing copied from a reference site or a book.
- Stable ids: no id changes. No schema, engine, rule or app code changes.
- Stored units stay feet and pounds; no conversion.
- Nothing invisible in the files (checked by a script reading UTF-8).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 153.07 s (378 files), 2 passed (speed, 3.75 s); lint printed 11 warnings. `apps/web` is not touched, so no e2e.
- Coverage (`pnpm build-overlays`, after the rebase onto RU-37): `srd-2014: 542 / 1542 entities with a Russian text (ability 0 / 6, background 0 / 1, class 0 / 12, condition 0 / 15, damageType 0 / 13, feat 0 / 1, feature 128 / 446, item 119 / 473, language 0 / 6, lineage 0 / 4, monster 0 / 45, rule 49 / 143, skill 0 / 18, species 0 / 9, spell 246 / 319, spellSchool 0 / 8, subclass 0 / 12, weaponProperty 0 / 11)`
- Measured: 49 ids, 73670 English characters. Two rules of these topics have no English text and are not in the group: `adventuring`, `appendix`.
- A script found every id, the same numbers, the same line breaks and table columns, the same marks and dice written with к. The only Latin word of two letters or more is "PH" in "PH-A" (`vision-and-light`, `food-and-water`), the appendix code as the English prints it.
- A thousand is written without a separator (1000, 1500), because a comma reads as a decimal mark in Russian.
- The ids (all `srd-2014:rule/…`): `activating-an-item`, `attunement`, `beyond-the-material`, `chaotic-evil`, `chaotic-good`, `chaotic-neutral`, `charges`, `command-word`, `conflict`, `consumables`, `creating-sentient-magic-items`, `equipment`, `falling`, `fantasy-historical-pantheons`, `food-and-water`, `inner-planes`, `interacting-with-objects`, `lawful-evil`, `lawful-good`, `lawful-neutral`, `multiple-items-of-the-same-kind`, `neutral`, `neutral-evil`, `neutral-good`, `objects`, `outer-planes`, `paired-items`, `planar-travel`, `poisons`, `sample-poisons`, `sample-traps`, `sentient-magic-items`, `spells`, `standard-exchange-rates`, `statistics-for-objects`, `suffocating`, `the-celtic-pantheon`, `the-egyptian-pantheon`, `the-environment`, `the-greek-pantheon`, `the-material-plane`, `the-norse-pantheon`, `the-planes-of-existence`, `time`, `transitive-planes`, `traps`, `traps-in-play`, `vision-and-light`, `wearing-and-wielding-items`.
- Terms not sure of, for the owner:
  - Alignment abbreviations «ЗД, НД, ХД, ЗН, Н, ХН, ЗЗ, НЗ, ХЗ»; "Abbreviation." is «Аббревиатура.».
  - Coins «мм, см, эм, зм, пм», «электрумовая монета».
  - Poisons: «Дым жжёного отура», «Слизь ползуна» (crawler), «Злоба» (Malice), «Бледная настойка», «Оцепенение» (Torpor), «Масло таггита», «Эссенция эфира»; kinds «контактный», «принимаемый внутрь», «вдыхаемый», «ранящий».
  - Sentient items' purposes: «Приверженец», «Погибель» (Bane), «Храмовник», «Искатель судьбы».
  - Objects: «порог урона», «Хрупкий» / «Прочный», «Адамантин», «Мифрил».
  - Traps: «помеха» for a "setback" trap (the glossary also uses «помеха» for Disadvantage), «растяжка», «нажимная пластина».
  - Planes: «Пограничный Эфир», «Глубокий Эфир», «Переходные планы», «Стихийный хаос», «Малые измерения» (Demiplanes, after the spell's name), «Девять Преисподних», «Элизиум».
  - Deities: «Дагда», «Дианкехт», «Гоибниу», «Мат Матонви», «Тихе», «Ра-Хорахти», «Апоп», «Себек», «Хермод», «Одур», «Трюм»; domains «Обман» (Trickery), «Буря» (Tempest).
  - «Врата Балдура», «Уотердип», «змеиный народ» (serpentfolk).
- Spell and magic item names in italics keep the italics; a name without italics in the English is in «quotes» or plain.
- Found, not fixed: the glossary check knows no «спасброске» and «спасбросках» (RU-82 covers it); two sentences were worded around it.
- Found, not fixed: the English texts have slips: "The old piece is the standard unit" (`equipment`), a paragraph break inside "a DC 10 Strength check" and inside "a +8 bonus", a line break in "11 (2d10)", and "taking an 22" (`sample-traps`). The Russian reads the intended meaning and keeps the breaks. Filed as RU-89.
- Not checked: the texts were not opened in a browser.
- Changelog: one line.

---

### RU-31 SRD 5.1 features of the Barbarian to the Fighter have a Russian overlay

**Hat:** Translate the texts of the SRD 5.1 features that the classes Barbarian to Fighter grant
**Depends on:** RU-02, RU-03, RU-24
**Size:** S
**Screen:** No (the entry window already reads an overlay: RU-25, RU-26)
**SPEC:** §5.7 (the locale overlay), §9; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2014/feature.barbarian-fighter.json` — new, the source.
- `packages/content/built/ru/srd-2014/feature.barbarian-fighter.json` — new, built by `pnpm build-overlays`.

#### 2. What is missing now

No SRD 5.1 feature granted by the Barbarian, Bard, Cleric, Druid or Fighter has a Russian text.

#### 3. What it should look like when done

1. Every feature of the group (§4) has a `text`, and only `text`.
2. The numbers, dice and line breaks of each Russian text match the English one. Dice are written with к.
3. `pnpm build-overlays` builds the file with no problem from the glossary check.

#### 4. How to do it

The group: every `type: feature` of `built/srd-2014.json` whose id is in a `grants[].fixed`, at any depth, of a `class` with key `barbarian`, `bard`, `cleric`, `druid` or `fighter`, or of a `subclass` whose `classKey` is one of the five.
Translate from the English text with `glossary.ru.json` and the feature, spell, class, subclass, creature type and condition names files. Features with the same English text get the same Russian text.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, the entry window of one of these features shows the Russian text and the "Show original" switch (RU-26).

#### 7. Tests

`packages/content/test/overlay-build.test.ts` (RU-24) checks the source and the built file. No new test.

#### 8. Checked against the source

The source is the SRD 5.1 text in the pack (CC-BY-4.0). No other Russian text is used. ttg.club was not used. The Russian is a draft translation for the owner to read.

#### 9. Not in this ticket

- The features of the Monk to the Wizard: RU-32. The features no class grants: RU-33. SRD 5.2.1 features: RU-47 and RU-48.
- Names: RU-21. Nested texts (`grants[].label`): RU-60.

#### 10. Rake check

- Licensing: the row's own translation; nothing copied from a reference site or a book.
- Stable ids: no id changes. No schema, engine, rule or app code changes.
- Nothing invisible in the files (checked by a script reading UTF-8).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 184.11 s (378 files), 2 passed (speed, 3.90 s); lint printed 11 warnings, none in this row's files. `apps/web` is not touched, so no e2e.
- Coverage (`pnpm build-overlays`): `srd-2014: 633 / 1542 entities with a Russian text (ability 0 / 6, background 0 / 1, class 0 / 12, condition 0 / 15, damageType 0 / 13, feat 0 / 1, feature 268 / 446, item 119 / 473, language 0 / 6, lineage 0 / 4, monster 0 / 45, rule 0 / 143, skill 0 / 18, species 0 / 9, spell 246 / 319, spellSchool 0 / 8, subclass 0 / 12, weaponProperty 0 / 11)`
- After the rebase on RU-42: the same gate, 4189 passed, 0 failed, 175.49 s, 2 passed (speed, 4.06 s); `pnpm build-overlays` prints `srd-2014: 682 / 1542`, `feature 268 / 446`, `rule 49 / 143`, `spell 246 / 319`, `item 119 / 473`.
- Measured: 140 ids, 72 distinct English texts (24466 characters), 51749 English characters, 56186 Russian. The row note says 46.7k.
- The rule of §4, run by a script, gives the director's 140 and 51749. The classes are `barbarian`, `bard`, `cleric`, `druid`, `fighter`; the subclasses with those `classKey`s are `berserker`, `lore`, `life`, `land`, `champion`. The other `grants[].fixed` entries (proficiencies, items, spells) are not features.
- A script found every id, the same numbers, the same dice and the same line breaks and marks. The only Latin word of two letters or more is "SRD", in the five domain texts.
- `circle-of-the-land` has the English of RU-33's `circle-of-the-land-*` features, so it takes the same Russian.
- The ids (all `srd-2014:feature/…`): `action-surge-1-use`, `action-surge-2-uses`, `additional-fighting-style`, `additional-magical-secrets`, `archdruid`, `barbarian-ability-score-improvement-1`, `barbarian-ability-score-improvement-2`, `barbarian-ability-score-improvement-3`, `barbarian-ability-score-improvement-4`, `barbarian-ability-score-improvement-5`, `barbarian-extra-attack`, `barbarian-unarmored-defense`, `bard-ability-score-improvement-1`, `bard-ability-score-improvement-2`, `bard-ability-score-improvement-3`, `bard-ability-score-improvement-4`, `bard-ability-score-improvement-5`, `bard-college`, `bard-college-improvement-1`, `bard-college-improvement-2`, `bard-expertise-1`, `bard-expertise-2`, `bardic-inspiration-d10`, `bardic-inspiration-d12`, `bardic-inspiration-d6`, `bardic-inspiration-d8`, `beast-spells`, `blessed-healer`, `bonus-cantrip`, `bonus-proficiencies`, `bonus-proficiency`, `brutal-critical-1-die`, `brutal-critical-2-dice`, `brutal-critical-3-dice`, `channel-divinity-1-rest`, `channel-divinity-2-rest`, `channel-divinity-3-rest`, `channel-divinity-preserve-life`, `channel-divinity-turn-undead`, `circle-of-the-land`, `cleric-ability-score-improvement-1`, `cleric-ability-score-improvement-2`, `cleric-ability-score-improvement-3`, `cleric-ability-score-improvement-4`, `cleric-ability-score-improvement-5`, `countercharm`, `cutting-words`, `danger-sense`, `destroy-undead-cr-1-2-or-below`, `destroy-undead-cr-1-or-below`, `destroy-undead-cr-2-or-below`, `destroy-undead-cr-3-or-below`, `destroy-undead-cr-4-or-below`, `disciple-of-life`, `divine-domain`, `divine-domain-improvement-1`, `divine-domain-improvement-2`, `divine-domain-improvement-3`, `divine-domain-improvement-4`, `divine-intervention`, `divine-intervention-improvement`, `divine-strike`, `domain-spells-1`, `domain-spells-2`, `domain-spells-3`, `domain-spells-4`, `domain-spells-5`, `druid-ability-score-improvement-1`, `druid-ability-score-improvement-2`, `druid-ability-score-improvement-3`, `druid-ability-score-improvement-4`, `druid-ability-score-improvement-5`, `druid-circle`, `druid-circle-improvement-1`, `druid-circle-improvement-2`, `druid-circle-improvement-3`, `druid-lands-stride`, `druid-timeless-body`, `druidic`, `extra-attack-1`, `extra-attack-2`, `extra-attack-3`, `fast-movement`, `feral-instinct`, `fighter-ability-score-improvement-1`, `fighter-ability-score-improvement-2`, `fighter-ability-score-improvement-3`, `fighter-ability-score-improvement-4`, `fighter-ability-score-improvement-5`, `fighter-ability-score-improvement-6`, `fighter-ability-score-improvement-7`, `fighter-fighting-style`, `font-of-inspiration`, `frenzy`, `improved-critical`, `indomitable-1-use`, `indomitable-2-uses`, `indomitable-3-uses`, `indomitable-might`, `intimidating-presence`, `jack-of-all-trades`, `magical-secrets-1`, `magical-secrets-2`, `magical-secrets-3`, `martial-archetype`, `martial-archetype-improvement-1`, `martial-archetype-improvement-2`, `martial-archetype-improvement-3`, `martial-archetype-improvement-4`, `mindless-rage`, `natural-recovery`, `natures-sanctuary`, `natures-ward`, `peerless-skill`, `persistent-rage`, `primal-champion`, `primal-path`, `primal-path-improvement-1`, `primal-path-improvement-2`, `primal-path-improvement-3`, `rage`, `reckless-attack`, `relentless-rage`, `remarkable-athlete`, `retaliation`, `second-wind`, `song-of-rest-d10`, `song-of-rest-d12`, `song-of-rest-d6`, `song-of-rest-d8`, `spellcasting-bard`, `spellcasting-cleric`, `spellcasting-druid`, `superior-critical`, `superior-inspiration`, `supreme-healing`, `survivor`, `wild-shape-cr-1-2-or-below-no-flying-speed`, `wild-shape-cr-1-4-or-below-no-flying-or-swim-speed`, `wild-shape-cr-1-or-below`.
- Terms not sure of, for the owner: «Путь берсерка», «Путь воина тотема», «Коллегия знаний», the domain names (Знания, Жизни, Света, Природы, Бури, Обмана, Войны), «SRD с открытой игровой лицензией», «кость вдохновения барда», «архетип», «приложение A», the table names «Бард», «Облики зверей», the column «Известные заклинания», «действия в логове» (lair actions), «блок статистики» (stat block), «первобытная свирепость» (primal ferocity), «первозданная магия», «процентные кости», «конструкт», «растение» for a "plant creature", «расы» for "race", «преимущество» for "benefit" (the same word as Advantage).
- The glossary check knows no «спасброске» or «спасбросками» (RU-82), so two sentences are worded around them (`intimidating-presence`, the wild shape texts).
- Spell and feature names inside texts are written in «quotes».
- Not checked: the texts were not opened in a browser.
- Found, not fixed: the English text of `druid-lands-stride` reads "such those created by" (no "as"); `primal-path` names the Path of the Totem Warrior, which the pack has no subclass for. The Russian reads the intended meaning and keeps the name. Filed as RU-90.
- Changelog: one line.

---

### RU-37 SRD 5.1 rare magic items have a Russian overlay

**Hat:** Translate the texts of the SRD 5.1 magic items of rare rarity
**Depends on:** RU-02, RU-03, RU-24
**Size:** M
**Screen:** No (the entry window already reads an overlay: RU-25, RU-26)
**SPEC:** §5.7 (the locale overlay), §9; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2014/item.magic.rare.json` — new, the source.
- `packages/content/built/ru/srd-2014/item.magic.rare.json` — new, built by `pnpm build-overlays`.

#### 2. What is missing now

No SRD 5.1 magic item of rare rarity has a Russian text. The pack has 119 of them, 77948 English characters in `text`.

#### 3. What it should look like when done

1. All 119 ids have a `text`, and only `text` (no name, no nested text).
2. Every number and die of each text matches the English one; dice are written with к.
3. Every text keeps the English lines, headings, tables and marks.
4. `pnpm build-overlays` builds the file with no problem from the glossary check.

#### 4. How to do it

The group: every entity of `built/srd-2014.json` with `type` = `item` and `magic.rarity` = `rare`. `veryRare` is not in it (RU-38). Translate from the English text with `glossary.ru.json` and the spell, monster, magic item and spell school names files. A script compares ids, numbers, dice and line shapes.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, the entry window of a rare magic item of SRD 5.1 shows the Russian text and the "Show original" switch (RU-26). The name in the window is still English until RU-79.

#### 7. Tests

`packages/content/test/overlay-build.test.ts` (RU-24) checks the source and the built file. No new test.

#### 8. Checked against the source

The source is the SRD 5.1 text in the pack (CC-BY-4.0). No other Russian text is used. ttg.club was not reachable and was not used. The Russian is a draft translation for the owner to read.

#### 9. Not in this ticket

- Common, uncommon, artifact and varies: RU-36. Very rare: RU-38. Legendary: RU-39.
- Names: RU-19. Nested texts: RU-60.

#### 10. Rake check

- Licensing: the row's own translation; nothing copied from a reference site or a book.
- Stable ids: no id changes. No schema, engine, rule or app code changes.
- Nothing invisible in the files (checked by a script reading UTF-8).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 153.28 s (378 files), 2 passed (speed); lint printed 11 warnings, none in this row's files. `apps/web` is not touched, so no e2e.
- Coverage (`pnpm build-overlays`): `srd-2014: 493 / 1542 entities with a Russian text (ability 0 / 6, background 0 / 1, class 0 / 12, condition 0 / 15, damageType 0 / 13, feat 0 / 1, feature 128 / 446, item 119 / 473, language 0 / 6, lineage 0 / 4, monster 0 / 45, rule 0 / 143, skill 0 / 18, species 0 / 9, spell 246 / 319, spellSchool 0 / 8, subclass 0 / 12, weaponProperty 0 / 11)`
- Measured: 119 ids, 119 distinct English texts, 77948 English characters, 81304 Russian. The row note says 80.7k.
- A script found every id, the same numbers, the same dice, the same line breaks and table marks, and no Latin word of two letters or more.
- "1,000 pounds" is written «1 000 фунтов» (a plain space), as the earlier overlays write thousands.
- The ids (all `srd-2014:item/…`): `ammunition-2`, `amulet-of-health`, `armor-1`, `armor-of-resistance`, `armor-of-vulnerability`, `arrow-catching-shield`, `bag-of-beans`, `bead-of-force`, `belt-of-dwarvenkind`, `belt-of-giant-strength-hill`, `berserker-axe`, `boots-of-levitation`, `boots-of-speed`, `bowl-of-commanding-water-elementals`, `bracers-of-defense`, `brazier-of-commanding-fire-elementals`, `cape-of-the-mountebank`, `censer-of-controlling-air-elementals`, `chime-of-opening`, `cloak-of-displacement`, `cloak-of-the-bat`, `cube-of-force`, `dagger-of-venom`, `dimensional-shackles`, `dragon-slayer`, `elven-chain`, `feather-token`, `feather-token-anchor`, `feather-token-bird`, `feather-token-fan`, `feather-token-swan-boat`, `feather-token-tree`, `feather-token-whip`, `figurine-of-wondrous-power-bronze-griffon`, `figurine-of-wondrous-power-ebony-fly`, `figurine-of-wondrous-power-golden-lions`, `figurine-of-wondrous-power-ivory-goats`, `figurine-of-wondrous-power-marble-elephant`, `figurine-of-wondrous-power-onyx-dog`, `figurine-of-wondrous-power-serpentine-owl`, `flame-tongue`, `folding-boat`, `gem-of-seeing`, `giant-slayer`, `glamoured-studded-leather-armor`, `handy-haversack`, `helm-of-teleportation`, `horn-of-blasting`, `horn-of-valhalla-brass`, `horn-of-valhalla-silver`, `horseshoes-of-speed`, `instant-fortress`, `ioun-stone-of-awareness`, `ioun-stone-of-protection`, `ioun-stone-of-reserve`, `ioun-stone-of-sustenance`, `iron-bands-of-binding`, `mace-of-disruption`, `mace-of-smiting`, `mace-of-terror`, `mantle-of-spell-resistance`, `necklace-of-fireballs`, `necklace-of-prayer-beads`, `oil-of-etherealness`, `periapt-of-proof-against-poison`, `portable-hole`, `potion-of-clairvoyance`, `potion-of-diminution`, `potion-of-gaseous-form`, `potion-of-giant-strength-fire`, `potion-of-giant-strength-frost`, `potion-of-giant-strength-stone`, `potion-of-healing-superior`, `potion-of-heroism`, `potion-of-mind-reading`, `ring-of-animal-influence`, `ring-of-evasion`, `ring-of-feather-falling`, `ring-of-free-action`, `ring-of-protection`, `ring-of-resistance`, `ring-of-resistance-acid`, `ring-of-resistance-cold`, `ring-of-resistance-fire`, `ring-of-resistance-force`, `ring-of-resistance-lightning`, `ring-of-resistance-necrotic`, `ring-of-resistance-poison`, `ring-of-resistance-psychic`, `ring-of-resistance-radiant`, `ring-of-resistance-thunder`, `ring-of-spell-storing`, `ring-of-the-ram`, `ring-of-x-ray-vision`, `robe-of-eyes`, `rod-of-rulership`, `rope-of-entanglement`, `shield-of-missile-attraction`, `spell-scroll-4th`, `spell-scroll-5th`, `staff-of-charming`, `staff-of-healing`, `staff-of-the-woodlands`, `staff-of-withering`, `stone-of-controlling-earth-elementals`, `sun-blade`, `sword-of-life-stealing`, `sword-of-wounding`, `vicious-weapon`, `wand-of-binding`, `wand-of-enemy-detection`, `wand-of-fear`, `wand-of-fireballs`, `wand-of-lightning-bolts`, `wand-of-paralysis`, `wand-of-the-war-mage-2`, `wand-of-wonder`, `weapon-2`, `wings-of-flying`.
- Terms not sure of, for the owner: «преимущества» for "benefits" (the same word as Advantage); «командное слово»; «внепространственный» (extradimensional) and «межпространственный» (interdimensional); «камень Иоун» with «пророчества», «ромбоэдр», «веретено»; «повелитель мумий»; «перо-жетон»; «латинский парус»; «гелиотроп» (bloodstone), «гагат» (jet); «боевой посох» (quarterstaff), «длинное копьё» (lance), «кольчужная рубаха» (chain shirt), «клёпаный кожаный» (studded leather), «латы» (plate); «свиток», «жезл», «посох», «волшебная палочка», «кольцо», «зелье» in the type lines; «заклинатель» (spellcaster); «колдун» (warlock), «чародей» (sorcerer); «стихии» are not used, elementals are «элементали»; «осадное оружие»; «врата» (gate to the Astral Plane); «Общий язык».
- Spell names inside texts are written in «quotes», from the spell names file.
- The glossary check does not know «спасброске», so eight texts say «успешно пройти спасбросок» where the others say «преуспеть в спасброске» (RU-82).
- Not checked: the texts were not opened in a browser.
- Found, not fixed: the English texts have slips: "16-20 You cast gust of wind." sits inside the 11-15 row of the Wand of Wonder table; "Wondous item" (`bracers-of-defense`); "Wondrous Items" (`belt-of-dwarvenkind`); a paragraph is broken mid-sentence in `helm-of-teleportation` and `instant-fortress`; "Tree Form." is not a heading (`staff-of-the-woodlands`); "No Attack or other Effect can." lacks its verb's object (`bead-of-force`); `amulet-of-health` lacks its last period; the Cube of Force face rows lack the closing mark. The Russian keeps the same lines and reads the intended meaning; in `bracers-of-defense` it writes the correct words. Filed as RU-87.
- Found, not fixed: the name of `ring-of-resistance-thunder` ends «грому», while the glossary gives Thunder Damage «урон звуком», which the texts use. Filed as RU-88.
- Changelog: one line.

---

### RU-30 SRD 5.1 spells of levels 7 to 9 have a Russian overlay

**Hat:** Translate the texts of the SRD 5.1 spells of levels 7 to 9
**Depends on:** RU-02, RU-03, RU-24
**Size:** M
**Screen:** No (the entry window already reads an overlay: RU-25, RU-26)
**SPEC:** §5.7 (the locale overlay), §9; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2014/spell.level-7-9.json` — new, the source.
- `packages/content/built/ru/srd-2014/spell.level-7-9.json` — new, built by `pnpm build-overlays`.

#### 2. What is missing now

No SRD 5.1 spell of level 7, 8 or 9 has a Russian text. The pack has 51 of them, 64481 English characters in `text`.

#### 3. What it should look like when done

1. All 51 ids have a `text`, and only `text` (no name, no nested text).
2. Every number and die of each text matches the English one; dice are written with к.
3. Every text keeps the English lines, headings, tables and marks.
4. `pnpm build-overlays` builds the file with no problem from the glossary check.

#### 4. How to do it

The group is every spell of `built/srd-2014.json` with `level` 7, 8 or 9. Translate from the English text with the glossary and the names files. A script compares ids, numbers, dice and line shapes.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, the entry window of a level 7, 8 or 9 spell of SRD 5.1 shows the Russian text and the "Show original" switch (RU-26).

#### 7. Tests

- `packages/content/test/overlay-build.test.ts` (RU-24) checks the source and the built file. No new test.

#### 8. Checked against the source

The source is the SRD 5.1 text in the pack (CC-BY-4.0). No other Russian text is used. The Russian is a draft translation for the owner to read.

#### 9. Not in this ticket

- Names: RU-16. Nested texts (material components): RU-60. The `translation` status: RU-58, RU-59.

#### 10. Rake check

- Licensing: the row's own translation; nothing copied from a reference site or a book.
- Stable ids: no id changes. No schema, engine, rule or app code changes.
- Nothing invisible in the files (checked by a script reading UTF-8).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 159.82 s (378 files), 2 passed (speed). No `apps/web` file is touched, so no e2e.
- Coverage (`pnpm build-overlays`): `srd-2014: 119 / 1542 entities with a Russian text (ability 0 / 6, background 0 / 1, class 0 / 12, condition 0 / 15, damageType 0 / 13, feat 0 / 1, feature 0 / 446, item 0 / 473, language 0 / 6, lineage 0 / 4, monster 0 / 45, rule 0 / 143, skill 0 / 18, species 0 / 9, spell 119 / 319, spellSchool 0 / 8, subclass 0 / 12, weaponProperty 0 / 11)`
- After the rebase on RU-27 and RU-33: gate 4189 passed, 0 failed, 171.89 s, 2 passed (speed); `pnpm build-overlays` prints `feature 128 / 446`, `spell 246 / 319`.
- Measured: 51 ids (20 of level 7, 16 of level 8, 15 of level 9); 64481 English characters, 67105 Russian. The row note's 67.7k differs.
- A script found every id, the same numbers, the same dice and the same line shapes, and no Latin word of two letters or more.
- The ids, picked as every `type: spell` of the pack with `level` 7, 8 or 9:
  - Level 7: `arcane-sword`, `conjure-celestial`, `delayed-blast-fireball`, `divine-word`, `etherealness`, `finger-of-death`, `fire-storm`, `forcecage`, `magnificent-mansion`, `mirage-arcane`, `plane-shift`, `prismatic-spray`, `project-image`, `regenerate`, `resurrection`, `reverse-gravity`, `sequester`, `simulacrum`, `symbol`, `teleport`.
  - Level 8: `animal-shapes`, `antimagic-field`, `antipathy-sympathy`, `clone`, `control-weather`, `demiplane`, `dominate-monster`, `earthquake`, `feeblemind`, `glibness`, `holy-aura`, `incendiary-cloud`, `maze`, `mind-blank`, `power-word-stun`, `sunburst`.
  - Level 9: `astral-projection`, `foresight`, `gate`, `imprisonment`, `mass-heal`, `meteor-swarm`, `power-word-kill`, `prismatic-wall`, `shapechange`, `storm-of-vengeance`, `time-stop`, `true-polymorph`, `true-resurrection`, `weird`, `wish`.
- Differs from §3: nothing.
- Terms not sure of, for the owner: Border Ethereal «Пограничный эфир», Outer Planes «Внешние планы», demiplane «малое измерение», City of Brass «Медный город», Elemental Plane of Fire «Стихийный план Огня», Dispater «Диспатер», Nine Hells «Девять Преисподних», Street of Steel «Стальная улица», Gate of Ashes «Пепельные ворота», Sea of Fire «Огненное море», sigil «сигил», scrying sensor «датчик наблюдения», oozes «слизи», tarrasque «тарраск», goristro «гористро», hag «карга», shapechanger «перевёртыш», lair actions «действия в логове», gp «зм», rod of cancellation «жезл отмены» (no names entry), mental ability scores «значения характеристик разума»; the column names of the Teleport table (Неудача, Похожее место, Мимо цели, В цель) and its familiarity rows; the forms of Imprisonment (Погребение, Сковывание, Ограждённая тюрьма, Уменьшение и заключение, Сон); the options of Symbol (Смерть, Раздор, Страх, Безнадёжность, Безумие, Боль, Сон, Ошеломление).
- The glossary check knows no «спасброске», «спасброскам» or «спасбросками» (RU-82), so the sentences of Imprisonment and Shapechange are worded around them.
- Found, not fixed: the English texts have slips: "10d 10" (Symbol), "Fissures." and "Structures." without the marks the other sub-headings have (Earthquake). The Russian writes 10к10 and keeps the two sub-headings unmarked. Filed as RU-86.
- Changelog: one line.

---

### RU-33 SRD 5.1 features no class grants have a Russian overlay

**Hat:** Translate the texts of the SRD 5.1 features that no class or subclass grants
**Depends on:** RU-02, RU-03, RU-24
**Size:** M
**Screen:** No (the entry window already reads an overlay: RU-25, RU-26)
**SPEC:** §5.7 (the locale overlay), §9; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2014/feature.other.json` — new, the source.
- `packages/content/built/ru/srd-2014/feature.other.json` — new, built by `pnpm build-overlays`.

#### 2. What is missing now

No SRD 5.1 feature has a Russian text. The pack has 446 features.

#### 3. What it should look like when done

1. Every feature of the group (§4) has a `text`, and only `text`.
2. The numbers, dice and line breaks of each Russian text match the English one. Dice are written with к.
3. `pnpm build-overlays` builds the file with no problem from the glossary check.

#### 4. How to do it

The group: every `type: feature` of `built/srd-2014.json` whose id is in no `grants[].fixed` of any `type: class` or `type: subclass` entity.
A feature reached only through a `from` choice of a class, or granted by a species, a lineage, a background or another feature, is in this group.
Translate from the English text with `glossary.ru.json` and the spell, item, monster, creature type and background names files. Features with the same English text get the same Russian text.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, the entry window of one of these features shows the Russian text and the "Show original" switch (RU-26).

#### 7. Tests

`packages/content/test/overlay-build.test.ts` (RU-24) checks the source and the built file. No new test.

#### 8. Checked against the source

The source is the SRD 5.1 text in the pack (CC-BY-4.0). No other Russian text is used. ttg.club was not reachable and was not used. The Russian is a draft translation for the owner to read.

#### 9. Not in this ticket

- The features a class or subclass grants in `grants[].fixed`: RU-31 and RU-32. SRD 5.2.1 features: RU-47 and RU-48.
- Names: RU-21. Nested texts (`grants[].label`): RU-60.

#### 10. Rake check

- Licensing: the row's own translation; nothing copied from a reference site or a book.
- Stable ids: no id changes. No schema, engine, rule or app code changes.
- Nothing invisible in the files (checked by a script reading UTF-8).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 153.02 s (378 files), 2 passed (speed); lint printed 11 warnings, none in this row's files. `apps/web` is not touched, so no e2e.
- Coverage (`pnpm build-overlays`): `srd-2014: 323 / 1542 entities with a Russian text (ability 0 / 6, background 0 / 1, class 0 / 12, condition 0 / 15, damageType 0 / 13, feat 0 / 1, feature 128 / 446, item 0 / 473, language 0 / 6, lineage 0 / 4, monster 0 / 45, rule 0 / 143, skill 0 / 18, species 0 / 9, spell 195 / 319, spellSchool 0 / 8, subclass 0 / 12, weaponProperty 0 / 11)`
- Measured: 128 ids, 93 distinct English texts, 30128 English characters, 32599 Russian.
- A script found every id, the same numbers, the same dice, the same line breaks and marks, and no Latin word of two letters or more.
- Differs from the row: the row says 185 features (52.1k). 185 is the number when only `type: class` grants are excluded (measured: 261 class-granted, 185 left, 47656 characters). With subclass grants excluded too, as the rule says, it is 128. The other 57 are granted by a subclass and belong to RU-31 and RU-32, which therefore cover 318 features (measured), not 261.
- The ids (all `srd-2014:feature/…`): `artificers-lore`, `brave`, `breath-weapon`, `circle-of-the-land-arctic`, `circle-of-the-land-coast`, `circle-of-the-land-desert`, `circle-of-the-land-forest`, `circle-of-the-land-grassland`, `circle-of-the-land-mountain`, `circle-of-the-land-swamp`, `circle-spells-1`, `circle-spells-2`, `circle-spells-3`, `circle-spells-4`, `damage-resistance`, `darkvision`, `defensive-tactics-escape-the-horde`, `defensive-tactics-multiattack-defense`, `defensive-tactics-steel-will`, `draconic-ancestry`, `draconic-ancestry-black`, `draconic-ancestry-blue`, `draconic-ancestry-brass`, `draconic-ancestry-bronze`, `draconic-ancestry-copper`, `draconic-ancestry-gold`, `draconic-ancestry-green`, `draconic-ancestry-red`, `draconic-ancestry-silver`, `draconic-ancestry-white`, `dragon-ancestor-black-acid-damage`, `dragon-ancestor-blue-lightning-damage`, `dragon-ancestor-brass-fire-damage`, `dragon-ancestor-bronze-lightning-damage`, `dragon-ancestor-copper-acid-damage`, `dragon-ancestor-gold-fire-damage`, `dragon-ancestor-green-poison-damage`, `dragon-ancestor-red-fire-damage`, `dragon-ancestor-silver-cold-damage`, `dragon-ancestor-white-cold-damage`, `dwarven-combat-training`, `dwarven-resilience`, `dwarven-toughness`, `eldritch-invocation-agonizing-blast`, `eldritch-invocation-armor-of-shadows`, `eldritch-invocation-ascendant-step`, `eldritch-invocation-beast-speech`, `eldritch-invocation-beguiling-influence`, `eldritch-invocation-bewitching-whispers`, `eldritch-invocation-book-of-ancient-secrets`, `eldritch-invocation-chains-of-carceri`, `eldritch-invocation-devils-sight`, `eldritch-invocation-dreadful-word`, `eldritch-invocation-eldritch-sight`, `eldritch-invocation-eldritch-spear`, `eldritch-invocation-eyes-of-the-rune-keeper`, `eldritch-invocation-fiendish-vigor`, `eldritch-invocation-gaze-of-two-minds`, `eldritch-invocation-lifedrinker`, `eldritch-invocation-mask-of-many-faces`, `eldritch-invocation-master-of-myriad-forms`, `eldritch-invocation-minions-of-chaos`, `eldritch-invocation-mire-the-mind`, `eldritch-invocation-misty-visions`, `eldritch-invocation-one-with-shadows`, `eldritch-invocation-otherworldly-leap`, `eldritch-invocation-repelling-blast`, `eldritch-invocation-sculptor-of-flesh`, `eldritch-invocation-sign-of-ill-omen`, `eldritch-invocation-thief-of-five-fates`, `eldritch-invocation-thirsting-blade`, `eldritch-invocation-visions-of-distant-realms`, `eldritch-invocation-voice-of-the-chain-master`, `eldritch-invocation-whispers-of-the-grave`, `eldritch-invocation-witch-sight`, `elf-weapon-training`, `extra-language`, `fey-ancestry`, `fighter-fighting-style-archery`, `fighter-fighting-style-defense`, `fighter-fighting-style-dueling`, `fighter-fighting-style-great-weapon-fighting`, `fighter-fighting-style-protection`, `fighter-fighting-style-two-weapon-fighting`, `fighting-style-defense`, `fighting-style-dueling`, `fighting-style-great-weapon-fighting`, `fighting-style-protection`, `gnome-cunning`, `halfling-nimbleness`, `hellish-resistance`, `high-elf-cantrip`, `hunters-prey-colossus-slayer`, `hunters-prey-giant-killer`, `hunters-prey-horde-breaker`, `infernal-legacy`, `keen-senses`, `lucky`, `menacing`, `metamagic-careful-spell`, `metamagic-distant-spell`, `metamagic-empowered-spell`, `metamagic-extended-spell`, `metamagic-heightened-spell`, `metamagic-quickened-spell`, `metamagic-subtle-spell`, `metamagic-twinned-spell`, `multiattack-volley`, `multiattack-whirlwind-attack`, `naturally-stealthy`, `pact-of-the-blade`, `pact-of-the-chain`, `pact-of-the-tome`, `ranger-fighting-style-archery`, `ranger-fighting-style-defense`, `ranger-fighting-style-dueling`, `ranger-fighting-style-two-weapon-fighting`, `relentless-endurance`, `savage-attacks`, `shelter-of-the-faithful`, `skill-versatility`, `stonecunning`, `superior-hunters-defense-evasion`, `superior-hunters-defense-stand-against-the-tide`, `superior-hunters-defense-uncanny-dodge`, `tinker`, `tool-proficiency`, `trance`.
- Terms not sure of, for the owner: «Старая вера» (Old Faith), «первозданные тайны» (primal secrets), «заклинания круга», «Книга теней», «оружие договора», «покровитель» (patron), «гримуар», «согласный гуманоид», «особенность» (trait, in Infernal Legacy) next to «умение» (feature), «межпространственное место», «транс», «заводное устройство», «Заводная игрушка», «Зажигалка» (Fire Starter), «Музыкальная шкатулка», «кость урона», «прямая видимость», «на плане существования», «скромный образ жизни».
- Spell names inside texts are written in «quotes», from the spell names file.
- "against being frightened / charmed" is written «против состояния «испуганный» / «очарованный»».
- Sorcery point amounts of 2 and 3 are written «ценой 2 (3) очков чародейства»: the glossary has no form «очка чародейства».
- Not checked: the texts were not opened in a browser.
- Found, not fixed: the English texts have slips: "on saving throw against" (`brave`), "form the wizard spell list" (`high-elf-cantrip`), "instead. you cannot" (`relentless-endurance`). The Russian reads the intended meaning. Filed as RU-85.
- Found, not fixed: the glossary has no «спасброске» (RU-82), so one sentence of `lucky` was written around it.
- Changelog: one line.

---

### RU-27 SRD 5.1 spells of levels 0 to 2 have a Russian overlay

**Hat:** Write the Russian texts of the SRD 5.1 spells of levels 0 to 2
**Depends on:** RU-02, RU-03, RU-24
**Size:** M
**Screen:** No new screen (the text of an existing entry)
**SPEC:** §5.7 (the locale overlay), §9

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2014/spell.level-0-2.json` — new.
- `packages/content/built/ru/srd-2014/spell.level-0-2.json` — new, written by `pnpm build-overlays`.
- `apps/web/e2e/library-original.spec.ts` — changes: RU-26's test now blocks the built spell overlays.

#### 2. What is missing now

No Russian text exists for any SRD 5.1 entry: `packages/content/overlays/` did not exist.
The pack has 127 spells of levels 0 to 2 (24, 49 and 54), 72,209 characters of English `text`, and no `summary`.

#### 3. What it should look like when done

1. Each of the 127 spells has a `text` in the overlay.
2. The numbers, paragraph breaks, list marks and bold marks of each Russian text match the English one.
3. Dice are written with к, lengths in feet, weights in pounds.
4. The RU-02 glossary check reports nothing, and `pnpm build-overlays` writes the built file.

#### 4. How to do it

The text is a translation of the SRD 5.1 text in the pack (CC-BY-4.0), written from `glossary.ru.json`,
with spell, item and creature names from `names/ru/srd-2014/`. No other source is used.
It is a draft for the owner to read. A throwaway script checked the ids, the numbers, the paragraph
and mark layout, Latin words and invisible characters.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, the entry window of one of these spells shows its Russian text (RU-25) and the
"Show original" switch (RU-26).

#### 7. Tests

No new test: `overlay-build.test.ts` (RU-24) checks every source file and runs the glossary check.
The e2e test of RU-26 changes (§1).

#### 8. Checked against the source

The source is the English `text` of each entity in `built/srd-2014.json`. No rules fact is added.

#### 9. Not in this ticket

- Names, and nested texts (`components.m`): RU-16 and RU-60.
- Spells of levels 3 to 9: RU-28 to 30. SRD 5.2.1 spells: RU-44 to 46.

#### 10. Rake check

- Licensing: only a translation of the CC-BY-4.0 text of the pack; nothing copied from another source.
- No schema, engine, rule, wizard or app file is edited.
- Nothing invisible in the files.

#### 11. What came out of it

- Gate (after the rebase onto RU-29): `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 119.02 s (unit), 2 passed (speed); lint printed 11 warnings, none in this row's files. `pnpm e2e`: 187 passed, 0 failed, 3.0 m.
- Coverage, as `pnpm build-overlays` printed it before the rebase: `srd-2014: 127 / 1542 entities with a Russian text (ability 0 / 6, background 0 / 1, class 0 / 12, condition 0 / 15, damageType 0 / 13, feat 0 / 1, feature 0 / 446, item 0 / 473, language 0 / 6, lineage 0 / 4, monster 0 / 45, rule 0 / 143, skill 0 / 18, species 0 / 9, spell 127 / 319, spellSchool 0 / 8, subclass 0 / 12, weaponProperty 0 / 11)`
- After the rebase onto RU-29 it prints `srd-2014: 195 / 1542` entities, `spell 195 / 319`.
- Ids were picked as every entity of `srd-2014` with type `spell` and level 0, 1 or 2.
  - Level 0 (24): `acid-splash`, `chill-touch`, `dancing-lights`, `druidcraft`, `eldritch-blast`, `fire-bolt`, `guidance`, `light`, `mage-hand`, `mending`, `message`, `minor-illusion`, `poison-spray`, `prestidigitation`, `produce-flame`, `ray-of-frost`, `resistance`, `sacred-flame`, `shillelagh`, `shocking-grasp`, `spare-the-dying`, `thaumaturgy`, `true-strike`, `vicious-mockery`
  - Level 1 (49): `alarm`, `animal-friendship`, `bane`, `bless`, `burning-hands`, `charm-person`, `color-spray`, `command`, `comprehend-languages`, `create-or-destroy-water`, `cure-wounds`, `detect-evil-and-good`, `detect-magic`, `detect-poison-and-disease`, `disguise-self`, `divine-favor`, `entangle`, `expeditious-retreat`, `faerie-fire`, `false-life`, `feather-fall`, `find-familiar`, `floating-disk`, `fog-cloud`, `goodberry`, `grease`, `guiding-bolt`, `healing-word`, `hellish-rebuke`, `heroism`, `hideous-laughter`, `hunters-mark`, `identify`, `illusory-script`, `inflict-wounds`, `jump`, `longstrider`, `mage-armor`, `magic-missile`, `protection-from-evil-and-good`, `purify-food-and-drink`, `sanctuary`, `shield`, `shield-of-faith`, `silent-image`, `sleep`, `speak-with-animals`, `thunderwave`, `unseen-servant`
  - Level 2 (54): `acid-arrow`, `aid`, `alter-self`, `animal-messenger`, `arcane-lock`, `arcanists-magic-aura`, `augury`, `barkskin`, `blindness-deafness`, `blur`, `branding-smite`, `calm-emotions`, `continual-flame`, `darkness`, `darkvision`, `detect-thoughts`, `enhance-ability`, `enlarge-reduce`, `enthrall`, `find-steed`, `find-traps`, `flame-blade`, `flaming-sphere`, `gentle-repose`, `gust-of-wind`, `heat-metal`, `hold-person`, `invisibility`, `knock`, `lesser-restoration`, `levitate`, `locate-animals-or-plants`, `locate-object`, `magic-mouth`, `magic-weapon`, `mirror-image`, `misty-step`, `moonbeam`, `pass-without-trace`, `prayer-of-healing`, `protection-from-poison`, `ray-of-enfeeblement`, `rope-trick`, `scorching-ray`, `see-invisibility`, `shatter`, `silence`, `spider-climb`, `spike-growth`, `spiritual-weapon`, `suggestion`, `warding-bond`, `web`, `zone-of-truth`
- Differs from the row: `apps/web/e2e/library-original.spec.ts` is outside the lane's files. RU-26's test assumed no built overlay (it expected Cure Wounds untranslated), so it now blocks `assets/spell.level-*.js`. The RU-25 assertion "none today" also failed; RU-29 changed it first, and its version is kept.
- Differs from §3: `moonbeam` has "1dl0" in the English text (a letter l for the digit 1). The Russian says 1к10, so this one text differs from the English numbers. `locate-object` writes 1000 for "1,000", so the Russian comma is not read as a decimal mark.
- A saving throw is written "успешно совершить спасбросок": the glossary has no form "спасброске" (RU-82).
- Terms not sure of, for the owner to read:
  - Command words: Подойди, Брось, Убегай, Ложись, Стой.
  - Enhance Ability options: Медвежья выносливость, Бычья сила, Кошачья грация, Орлиное великолепие, Лисья хитрость, Совиная мудрость.
  - Other sub-headings: Водная адаптация, Смена внешности, Природное оружие, Ложная аура, Маска, Создание воды, Уничтожение воды.
  - фамильяр (familiar), квиппер (quipper), оборотень (shapechanger), межпространственное место (extradimensional space), Благо and Горе (Weal, Woe), грузоподъёмность (carrying capacity), стабильный (stable), вселиться and одержимый (possess), перемещение (movement), глиф (glyph), вербальный компонент (verbal component).
  - Святой Катберт and Тор (the deity examples of Spiritual Weapon).
  - "See through Ethereal" (See Invisibility) is written "видеть сквозь Эфирный план".
  - "use your action modifier" (Find Familiar) is written as it stands: "модификатор действия".
- Not checked: the texts were not opened in a browser.
- Found, not fixed: the glossary has no prepositional form of "Спасбросок" (RU-82). Some English spell texts hold typos (RU-84).
- Changelog: one line.

---

### RU-29 SRD 5.1 spells of levels 5 to 6 have a Russian overlay

**Hat:** Translate the texts of the SRD 5.1 spells of levels 5 and 6
**Depends on:** RU-02, RU-03, RU-24
**Size:** M
**Screen:** No (the entry window already reads an overlay: RU-25, RU-26)
**SPEC:** §5.7 (the locale overlay), §9; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/overlays/ru/srd-2014/spell.level-5-6.json` — new, the source.
- `packages/content/built/ru/srd-2014/spell.level-5-6.json` — new, built by `pnpm build-overlays`.
- `apps/web/test/ru-25-overlay.test.tsx` — one assertion changes (see §11).

#### 2. What is missing now

No SRD 5.1 spell of level 5 or 6 has a Russian text. The pack has 68 of them, 73461 English characters in `text`.

#### 3. What it should look like when done

1. All 68 ids have a `text`, and only `text` (no name, no nested text).
2. Every number and die of each text matches the English one; dice are written with к.
3. Every text keeps the English lines, headings, tables and marks.
4. `pnpm build-overlays` builds the file with no problem from the glossary check.

#### 4. How to do it

The group is every spell of `built/srd-2014.json` with `level` 5 or 6. Translate from the English text with the glossary and the spell and monster names files. A script compares ids, numbers, dice and line shapes.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With Russian chosen, the entry window of a level 5 or 6 spell of SRD 5.1 shows the Russian text and the "Show original" switch (RU-26). The name in the window is still English until RU-79.

#### 7. Tests

- `packages/content/test/overlay-build.test.ts` (RU-24) checks the source and the built file. No new test.

#### 8. Checked against the source

The source is the SRD 5.1 text in the pack (CC-BY-4.0). No other Russian text is used. The Russian is a draft translation for the owner to read.

#### 9. Not in this ticket

- Names: RU-16. Nested texts (material components): RU-60. The `translation` status: RU-58, RU-59.

#### 10. Rake check

- Licensing: the row's own translation; nothing copied from a reference site or a book.
- Stable ids: no id changes. No schema, engine, rule or app code changes.
- Nothing invisible in the files (checked by a script reading UTF-8).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 4189 passed, 0 failed, 152.47 s (378 files), 2 passed (speed). `pnpm e2e`: 187 passed, 0 failed, 3.6 m.
- Coverage (`pnpm build-overlays`): `srd-2014: 68 / 1542 entities with a Russian text (ability 0 / 6, background 0 / 1, class 0 / 12, condition 0 / 15, damageType 0 / 13, feat 0 / 1, feature 0 / 446, item 0 / 473, language 0 / 6, lineage 0 / 4, monster 0 / 45, rule 0 / 143, skill 0 / 18, species 0 / 9, spell 68 / 319, spellSchool 0 / 8, subclass 0 / 12, weaponProperty 0 / 11)`
- Measured: 68 ids (37 of level 5, 31 of level 6); 73461 English characters, 78661 Russian. The row note's 77.1k differs.
- A script found every id, the same numbers, the same dice and the same line shapes, and no Latin word of two letters or more.
- The ids, picked as every `type: spell` of the pack with `level` 5 or 6:
  - Level 5: `animate-objects`, `antilife-shell`, `arcane-hand`, `awaken`, `cloudkill`, `commune`, `commune-with-nature`, `cone-of-cold`, `conjure-elemental`, `contact-other-plane`, `contagion`, `creation`, `dispel-evil-and-good`, `dominate-person`, `dream`, `flame-strike`, `geas`, `greater-restoration`, `hallow`, `hold-monster`, `insect-plague`, `legend-lore`, `mass-cure-wounds`, `mislead`, `modify-memory`, `passwall`, `planar-binding`, `raise-dead`, `reincarnate`, `scrying`, `seeming`, `telekinesis`, `telepathic-bond`, `teleportation-circle`, `tree-stride`, `wall-of-force`, `wall-of-stone`.
  - Level 6: `blade-barrier`, `chain-lightning`, `circle-of-death`, `conjure-fey`, `contingency`, `create-undead`, `disintegrate`, `eyebite`, `find-the-path`, `flesh-to-stone`, `forbiddance`, `freezing-sphere`, `globe-of-invulnerability`, `guards-and-wards`, `harm`, `heal`, `heroes-feast`, `instant-summons`, `irresistible-dance`, `magic-jar`, `mass-suggestion`, `move-earth`, `planar-ally`, `programmed-illusion`, `sunbeam`, `transport-via-plants`, `true-seeing`, `wall-of-ice`, `wall-of-thorns`, `wind-walk`, `word-of-recall`.
- Differs from §3: nothing. One file outside the row's two changed: `ru-25-overlay.test.tsx` asserted that no overlay file exists ("none today"), so the first overlay failed it. It now asserts that each group found by the glob loads with texts, and that an unknown group rejects. No app code changed.
- Terms not sure of, for the owner: Shadowfell «Царство теней», Feywild «Страна фей», oozes «слизи», primordial «изначальное существо», sigils «сигилы», sensor «датчик», contest «состязание», gp «зм», reach weapons «оружие с досягаемостью»; the subraces with no names file (горный дварф, тёмный эльф, лесной эльф, лесной гном, коренастый полурослик); the disease names of Contagion (Слепящая немочь, Грязная лихорадка, Гниение плоти, Огонь разума, Судороги, Слизистая гибель); the options of Eyebite (Сон, Паника, Тошнота), of Arcane Hand (Сжатый кулак, Могучая рука, Хватающая рука, Заслоняющая рука) and of Hallow (Отвага, Защита от энергии, Уязвимость к энергии, Вечный покой, Внепространственная помеха).
- The glossary writes Object as «объект», while some spell names say «предмет» (Animate Objects is «Оживление предметов»). The texts use «объект»; the names are unchanged.
- Found, not fixed: the glossary lists no «спасброске», «спасброскам», «Большую» or «магическими предметами», so ten sentences were written around them on the first build. Filed as RU-82.
- Found, not fixed: the English texts of these spells have slips: "ores or trolls" (Hallow), "30 feet o f each other" and "level of location" (Hold Monster), "a humanoids body" (Magic Jar), "a d 100" (Reincarnate), "want it to. and then" (Contingency), "the effect a hallow spell" (Hallow). The Russian reads the intended meaning (орки, уровень ячейки). Filed as RU-83.
- Changelog: one line.

---

### RU-26 An entry has a show-original switch, an untranslated one an EN badge

**Hat:** An entry shows whether its text is translated
**Depends on:** RU-05, RU-25
**Size:** S
**Screen:** The entry window of the library (`V3-Entry`): a badge next to the source badge, a switch above the text
**SPEC:** §9

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/windows/EntryWindow.tsx` — changes.
- `apps/web/src/library/EnBadge.tsx` — new, the badge.
- `apps/web/src/content/descriptions.ts` — `translationOf(entity, language)`.
- `apps/web/src/content/overlays.ts` — `overlaySettled(language, id)`, the count of loading groups.
- `apps/web/src/locales/{en,ru}/libEntry.json` — `enBadge`, `enBadgeHint`, `showOriginal`.
- `apps/web/test/ru-26-original.test.tsx`, `apps/web/e2e/library-original.spec.ts` — new.

#### 2. What is missing now

With Russian chosen, an entry's window shows the English text with no mark, and a Russian text cannot be switched to the English one.

#### 3. What it should look like when done

1. In English: no badge and no switch.
2. In another language, a summary or text with no text in that language: an "EN" badge in the window's header. It waits until no overlay group is left or loading, so it does not flash.
3. A summary or text that has the language and an English original: a "Show original" switch, off. On, both show in English; the name and the source line do not change.
4. A half translated entry has both. An entry with no summary and no text has neither.
5. The switch is for the open window only; nothing is stored.

#### 4. How to do it

`translationOf` joins the loaded overlay fields (RU-25) and looks at `summary` and `text`. The original is `descriptionOf(entity, 'en')`. The switch is the existing `SwitchRow`. A group that fails now redraws too, so the badge appears after it.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

At 360x800, in a library entry's window: the badge "EN" next to the source badge, or the switch "Show original" above the text. Today no overlay file exists, so with Russian chosen every entry with a text shows the badge and no switch. Keys: `libEntry.enBadge` "EN", `libEntry.enBadgeHint` "No translation yet: the English text is shown." (the badge's title and its text for a screen reader), `libEntry.showOriginal` "Show original".

#### 7. Tests

- `apps/web/test/ru-26-original.test.tsx` — `translationOf` in each state, the wait for a loading group, a failed group, the window's markup. 8 tests.
- `apps/web/e2e/library-original.spec.ts` — 360x800: the test adds one invented Russian sentence to Bless as the built pack is served, turns Russian on, switches to the original and back, then opens Cure Wounds and finds the badge.
- The Russian words are invented in the tests; no rules text.

#### 8. Checked against the source

SPEC §9: with no translation, the English text with an "EN" badge; a "Show original" switch. No rules fact is used.

#### 9. Not in this ticket

- The rule window and the sheet's descriptions: RU-80.
- The line that says a Russian text is a translation: RU-57.
- A nested text (a monster's traits): RU-58. It stays English with no badge of its own.
- The overlay files: RU-27 to 56.

#### 10. Rake check

- No user-facing string in a component: three keys, English and Russian.
- No look in a component beyond tokens: the badge is the `chip` part, the switch is `SwitchRow`.
- Missing is not broken: a failed group leaves the English text and the badge.
- No wizard screen, engine, rule or schema file is edited.

#### 11. What came out of it

- Gate: `pnpm lint` (0 errors, 11 warnings) `&& pnpm typecheck && pnpm test`: 4125 passed, 0 failed, 158.80 s (unit, 377 files), 2 passed (speed, 3.90 s). `pnpm e2e --trace off`: 187 passed, 0 failed, 3.9 m.
- Differs from §3: nothing.
- The e2e needed no built overlay file: none exists yet, so the overlay path itself is covered by the unit tests only.
- Screenshots at 360x800 were shown in the chat.
- Found, not fixed: the app never loads the Russian names (no call of `loadRussianNames` in `apps/web/src`). Filed as RU-79.
- Found, not fixed: the rule window and the sheet's descriptions have no badge or switch. Filed as RU-80.
- Found, not fixed: the entry window's properties box shrinks to 0 px under a long text, in English too. Filed as RU-81.
- Found, not fixed: the button of `SwitchRow` measures 48x28 px, under the 44 px target height. It is SHEET-50's part, also used by the sheet's items.
- Changelog: one line.


### RU-13 The library's other topics read in Russian

**Hat:** The library's other topics read in Russian
**Depends on:** RU-05, RU-03
**Size:** M
**Screen:** No new screen. Ten existing library files change their words when the language is Russian.
**SPEC:** §9 (i18n); ADR 000

---

#### 1. Where the code lives

**Main files:** `apps/web/src/locales/ru/` — ten existing files, each filled from `{}`: `libClass`, `libClasses`, `libSpecies`, `libBackgrounds`, `libFeats`, `libArmor`, `libWeapons`, `libItems`, `libMagicItems`, `libConditions`.
- `apps/web/test/ru-13-library-topics.test.ts` — new.

#### 2. What is missing now

The ten Russian files are `{}`. In Russian, these library topics fall back to English. Measured: 218 English keys in these files, 0 Russian.

#### 3. What it should look like when done

1. Each Russian file has one text for every English key, with the same `{{placeholders}}`; plural families have the four Russian forms.
2. RU-05's key comparison reports no problem for these files.
3. RU-02's `checkTerms` reports nothing for any key, except two known false hits listed in the test.
4. A key whose English text is empty stays empty in Russian.
5. No invisible character and no non-breaking space in the files.

#### 4. How to do it

Write each Russian text from the glossary terms, in the informal register of `sheet.json`. Keep placeholders and numbers. Unit labels as in RU-06: `фт`, `фнт`. Copy the test of RU-11 with the new file list.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With language Russian, the class, species, background, feat, armor, weapon, item, magic item and condition topics of the library read in Russian. Layout is unchanged.

#### 7. Tests

- `apps/web/test/ru-13-library-topics.test.ts` — per file: same keys and placeholders (RU-05's functions), no glossary miss (RU-02), empty stays empty, no invisible character.
- Control values come from the English files and `packages/content/glossary.ru.json`.

#### 8. Checked against the source

Nothing to check. Terms come from the glossary.

#### 9. Not in this ticket

- The other interface files: RU-08, 12. The wizard's: RU-69. Formula dice shown as stored in the library: RU-77.

#### 10. Rake check

- No look or string in a component is touched; only locale data.
- Placeholders are kept as in English.
- No schema, engine, rule or wizard file is edited; the English files are not edited.

#### 11. What came out of it
- Gate: `pnpm lint && pnpm typecheck && pnpm test`: lint 0 errors (11 warnings, none new), typecheck 0, 4086 passed, 0 failed, 119.92 s (unit, 373 files, after the rebase on RU-12, RU-21, RU-23), 2 passed (speed). `pnpm e2e`: 186 passed, 0 failed, 3.3 min (no known flake failed).
- Measured: 10 files, 218 keys (libClass 15, libClasses 10, libSpecies 27, libBackgrounds 11, libFeats 24, libArmor 27, libWeapons 38, libItems 23, libMagicItems 37, libConditions 6 in English). `libConditions` has 10 Russian keys because its two plural families have four Russian forms each (`_one`, `_few`, `_many`, `_other`).
- Differs from §3: the RU-02 check reports two false hits, listed in `NOT_THE_TERM` in the test: `libClasses.hitDieLabel` ("Hit die" holds "Hit", the term is Hit Die, written "Кость хитов") and `libWeapons.property.throwRange` ("Thrown range" is a distance, not the property "Thrown"). No verb workaround was needed.
- Choices made: marker symbols (`libArmor.marker`, `libWeapons.marker`, `libMagicItems.marker`) are one or two Russian letters (Сил, Ск, У, М, О, Н, Р, ОР, Л, А, Рз, На), the owner may read them. "Common" is "Обычный" and "Artifact" is "Артефакт" (the glossary has neither). Rarity names are the glossary's masculine forms. `libBackgrounds.listAndChoose` reads "{{names}} и ещё на выбор: {{count}}".
- Found, not fixed: `apps/web/test/ru-07-dice.test.ts` (RU-07) was committed unformatted, so `pnpm lint` failed on a clean `main`; the gate needed it, so this commit also holds the formatter's output for that file (whitespace only, no change of meaning).
- Changelog: one line.

---

### RU-12 The library's main topics read in Russian

**Hat:** The library's main topics read in Russian
**Depends on:** RU-05, RU-03
**Size:** M
**Screen:** No new screen. The library shell, the spell and monster topics, the "who can cast it" list and the entry sheet change their words when the language is Russian.
**SPEC:** §9 (i18n); ADR 000

---

#### 1. Where the code lives

**Main files:** `apps/web/src/locales/ru/` - five existing files, each filled from `{}`: `library`, `libSpells`, `libMonsters`, `libSpellCasters`, `libEntry`.
- `apps/web/test/ru-12-library.test.ts` - new.

#### 2. What is missing now

The five Russian files are `{}`, so the library falls back to English. Measured: 232 English leaf keys (library 29, libSpells 20 top-level groups, libMonsters 13, libSpellCasters 5, libEntry 9 by the BACKLOG count), 0 Russian.

#### 3. What it should look like when done

1. Each Russian file has one text for every English key, with the same `{{placeholders}}` and plural families (`_one`, `_few`, `_many`, `_other`).
2. RU-05's key comparison reports no problem for these files.
3. RU-02's `checkTerms` reports nothing for any key.
4. No invisible character and no non-breaking space in the files.

#### 4. How to do it

Write each text from the glossary terms, in the informal register of the other Russian files. Keep placeholders, numbers and the `+`, `-`, `·`, `$t(...)` marks. Copy the test of RU-11 with the new file list.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With language Russian, the library's topic list, its search, filter, group and sort controls, the spell and monster lines and filters, the "who can cast it" list and the share and open buttons read in Russian. Layout is unchanged.

#### 7. Tests

- `apps/web/test/ru-12-library.test.ts` - per file: same keys and placeholders (RU-05's functions), no glossary miss (RU-02), empty stays empty, no invisible character.
- Control values come from the English files and `packages/content/glossary.ru.json`.

#### 8. Checked against the source

Nothing to check. Terms come from the glossary.

#### 9. Not in this ticket

- Unit labels, decimal comma, plural of a number: RU-06. The die as к: RU-07.
- The other library files: RU-13. The wizard's files: RU-69.
- Creature type names: no names file for them exists yet (RU-22 owns the small types).

#### 10. Rake check

- No look or string in a component is touched; only locale data.
- Placeholders, plural families and `$t(...)` references are kept as in English.
- No schema, engine, rule or wizard file is edited; the English files are not edited.

#### 11. What came out of it
- Gate (after the rebase onto RU-07): lint 0 errors (11 warnings, none new), typecheck 0, `pnpm test`: 4033 passed, 0 failed, 177.60 s (unit) and 2 passed (speed). `pnpm e2e`: 186 passed, 0 failed, 4.5 min (a first full run before the rebase had the known SHEET-11 flake RU-72: 185 passed, 1 failed; `-g SHEET-11` alone: 5 passed, 0 failed). Only locale data and a test changed.
- Measured: 5 files; each Russian file has the same keys as English, with the four Russian plural forms where English has `_one`/`_other`.
- Differs from §3: nothing. RU-02's check reports nothing, so the test's false-hit list is empty; no verb workaround was needed.
- Choices made: the monster type line is "{{type}}, {{sizes}}" (not "{{sizes}} {{type}}") because the size adjective cannot agree in gender with the creature type through one key. Challenge is "Опасность" (the glossary has only the long term, and "ПО" is already the long-rest tag). XP is "оч. опыта". Pack badge is "Пакет". Creature type names (Зверь, Нежить, ...) are my own draft until RU-22 gives names; the owner may read them. Spell areas are lowercase ("сфера 20 фт."). Level steps "каждые {{every}} ур." avoid a number agreement.
- Found, not fixed: RU-07's `apps/web/test/ru-07-dice.test.ts` failed the formatter (lint error) on main; this commit only ran `biome format` on that one file (no code change) so the gate is green.
- Changelog: one line.

---

### RU-07 A roll shows the die as к in Russian

**Hat:** Show a die with the language's letter
**Depends on:** RU-05
**Size:** S
**Screen:** No
**SPEC:** §9 (interface language); the parser is untouched (`formula.ts` reads `d` and `к`).

---

#### 1. Where the code lives

**Main file:** `apps/web/src/i18n/dice.ts` — new: the pure `shownDice(text, language)` and the hook `useShownDice()`.
Changed, one line each where a formula or a die is printed: `shared/DicePanel.tsx` (last roll, history, roll button), `shared/RollDialog.tsx` (the roll's formula line), `sheet/panels/RestPanel.tsx` (hit die lines), `sheet/panels/CastPanel.tsx` (damage and healing formulas), `sheet/sections/FeatureList.tsx` (heal button), `sheet/breakdown.ts` (a formula step).
- `apps/web/test/ru-07-dice.test.ts` — new.

#### 2. What is missing now

Measured: the die chips already read `к20` in Russian through the `die` key of `locales/ru/dice.json` (RU-10). The formulas did not: the roll button, the last roll, the history, the roll dialog's `d20 + 5`, the rest lines, the cast panel and a breakdown formula step printed the formula text as stored, `2d6`.

#### 3. What it should look like when done

1. `shownDice('2d6 + 3', 'ru')` is `2к6 + 3`; `shownDice('d20', 'ru')` is `к20`; English and any other language keep `d`.
2. A word or a path is not changed: `Add6`, `@a.d6`. The keep marks `kh` and `kl` are not changed.
3. A stored roll keeps its text; the conversion is applied when it is shown, so old log entries show `к` too.
4. The shown text still parses to the same dice.

#### 4. How to do it

One table row per language gives the die letter; no `if` on the language. One regex finds a die (a count, `d`, a digit) outside a word or a path. Each printing site passes its text through the function.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. In Russian: `2к6 + 3` in the roll button, the last roll, the history, the roll dialog, the rest lines, the cast panel and a breakdown step.

#### 7. Tests

- `apps/web/test/ru-07-dice.test.ts` — the statements of §3. Expected texts come from the rule in §3, not from a run.

#### 8. Checked against the source

Nothing to check: the parser's letters are read from `packages/engine/src/formula.ts` (`/([0-9]*)[dк]([0-9]+)(?:k([hl])([0-9]*))?/iy`).

#### 9. Not in this ticket

- The parser, the engine, the wizard's roll calculator (RU-69).
- The library's entry text and its tappable dice: the text is the source text, never changed (CONT-19); it is read from the overlay in Russian.

#### 10. Rake check

- No string literal in a component: only the die letter table, in `i18n/`.
- The parser still accepts both letters: untouched.
- Nothing invisible in any file.

#### 11. What came out of it

Gate: lint 0 errors (11 warnings, as before); typecheck 0 errors; `pnpm test` 369 files, 4010 passed, 0 failed, 208.0 s (plus 2 passed in the second project, 5.4 s); `pnpm e2e` 186 passed, 0 failed, 4.9 m (no known flake failed).

- Measured before: the die chips already read `к` (RU-10's `die` key); the formula texts did not. Now they do, at the six sites in §1.
- The roll's stored label keeps `d`; it is converted when shown, so old log entries read `к` too.
- Technical choice: the date of conversion is show time, not store time, so a person who changes the language sees the whole log in it.
- Found, not fixed: the library's formula values (`monsters.ts`, `weapons.ts`, `spells.ts` topics, e.g. a weapon's `1d8`) and the entry text still show `d`; they belong to lane A (`apps/web/src/library/`). Filed as RU-77. The wizard's roll calculator is RU-69.
- Changelog: one line.

---

### RU-11 The sheet's lists read in Russian

**Hat:** The sheet's lists read in Russian
**Depends on:** RU-05, RU-03
**Size:** M
**Screen:** No new screen. Five existing lists change their words when the language is Russian.
**SPEC:** §9 (i18n); ADR 000

---

#### 1. Where the code lives

**Main files:** `apps/web/src/locales/ru/` — five existing files, each filled from `{}`: `spells`, `gear`, `features`, `add`, `choices`.
- `apps/web/test/ru-11-lists.test.ts` — new.

#### 2. What is missing now

The five Russian files are `{}`. In Russian, these lists fall back to English. Measured: 202 English keys in these five files (spells 35, gear 26, features 84, add 36, choices 21), 0 Russian.

#### 3. What it should look like when done

1. Each Russian file has one text for every English key (202 keys), with the same `{{placeholders}}`.
2. RU-05's key comparison reports no problem for these files.
3. RU-02's `checkTerms` reports nothing for any key.
4. A key whose English text is empty stays empty in Russian.
5. No invisible character and no non-breaking space in the files.

#### 4. How to do it

Write each Russian text from the glossary terms, in the informal register of `sheet.json`. Keep placeholders, numbers and the `+`, `×`, `/`, `·` marks. Where English has a plain `{{count}}` key with no plural family, word the Russian so no plural is needed ("Внутри: {{count}}"). Copy the test of RU-10 with the new file list.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With language Russian, the spell list and slots, the item list, the feature list, the "Add to the sheet" dialogs and the "What needs choosing" list read in Russian. Layout is unchanged.

#### 7. Tests

- `apps/web/test/ru-11-lists.test.ts` — per file: same keys and placeholders (RU-05's functions), no glossary miss (RU-02), empty stays empty, no invisible character.
- Control values come from the English files and `packages/content/glossary.ru.json`.

#### 8. Checked against the source

Nothing to check. Terms come from the glossary.

#### 9. Not in this ticket

- Unit labels, decimal comma, plural of a number: RU-06. The die as к in a roll formula: RU-07 (here `features.depletionButton` writes "к{{die}}", as `dice.die` does).
- The other interface files: RU-08, 12, 13. The wizard's: RU-69.

#### 10. Rake check

- No look or string in a component is touched; only locale data.
- Placeholders and markup are kept as in English.
- No schema, engine, rule or wizard file is edited; the English files are not edited.

#### 11. What came out of it
- Gate: `pnpm lint && pnpm typecheck && pnpm test`: lint 0 errors (11 warnings, none new), typecheck 0, 3994 passed, 0 failed, 153.94 s (unit, 366 files), 2 passed (speed). `pnpm e2e`: 185 passed, 1 failed (SHEET-11, the known flake RU-72); `-g SHEET-11` alone: 5 passed, 0 failed, 16.5 s. No app code changed, so the failure is not this row's.
- Measured: 5 files, 202 keys (spells 35, gear 26, features 84, add 36, choices 21); each Russian file has the same keys as English.
- Differs from §3: nothing. The RU-02 check reports nothing for these files, so the test needs no known-false-positive list (it is empty, and a new miss shows). No verb workaround was needed.
- Choices made: keys with `{{count}}` and no plural family in English (`gear.inside`, `choices.need`, `features.healed`, `features.shared`, `features.convert.restoreButton`, `features.rollRegained`) are worded with no plural ("Внутри: {{count}}", "Исцелено хитов: {{count}}"). Recovery tags `КО` and `ПО` stand for Короткий отдых and Продолжительный отдых (the glossary has no short forms), so the owner may read them. `gear.weight.lb` is "фнт" and `kg` is "кг" until RU-06 sets unit labels. An entity name given by `{{name}}` in a sentence is shown inside «».
- Found, not fixed: nothing new.
- Changelog: one line.

---

### RU-10 The dice, rest, turn, cast panels read in Russian

**Hat:** The dice, rest, turn and cast panels read in Russian
**Depends on:** RU-05, RU-03
**Size:** M
**Screen:** No new screen. Eight existing panels change their words when the language is Russian.
**SPEC:** §9 (i18n); ADR 000

---

#### 1. Where the code lives

**Main files:** `apps/web/src/locales/ru/` — eight existing files, each filled from `{}`: `dice`, `roll`, `numberPad`, `rest`, `turn`, `actions`, `cast`, `coins`.
- `apps/web/test/ru-10-action-panels.test.ts` — new.

#### 2. What is missing now

The eight Russian files are `{}`. In Russian, these panels fall back to English. Measured: 319 English keys in these eight files, 0 Russian.

#### 3. What it should look like when done

1. Each Russian file has one text for every English key (319 keys), with the same `{{placeholders}}`; each English plural family has the four Russian forms.
2. RU-05's key comparison reports no problem for these files.
3. RU-02's `checkTerms` reports nothing for any key, except the listed false positives.
4. A key whose English text is empty stays empty in Russian.
5. No invisible character and no non-breaking space in the files.

#### 4. How to do it

Write each Russian text from the glossary terms, in the same informal register as `sheet.json`. Keep placeholders, numbers and the `+`, `−`, `→`, `/` marks. Give `rest.line.uses` and `cast.costChip` / `cast.costNow` the forms `_one`, `_few`, `_many`, `_other`. Copy the test of RU-09 with the new file list.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With language Russian, the dice panel, the roll dialog, the hit points pad, the rest dialog, the Turn tab, the Actions menu, the cast panel and the coins read in Russian. Layout is unchanged.

#### 7. Tests

- `apps/web/test/ru-10-action-panels.test.ts` — per file: same keys and placeholders (RU-05's functions), no glossary miss (RU-02), empty stays empty, no invisible character.
- Control values come from the English files and `packages/content/glossary.ru.json`.

#### 8. Checked against the source

Nothing to check. Terms come from the glossary.

#### 9. Not in this ticket

- Unit labels, decimal comma, plural of a number: RU-06. The die as к in a roll formula: RU-07 (here `dice.die` is "к{{faces}}").
- The other interface files: RU-08, 11 to 13. The wizard's: RU-69.

#### 10. Rake check

- No look or string in a component is touched; only locale data.
- Placeholders and markup are kept as in English.
- No schema, engine, rule or wizard file is edited; the English files are not edited.

#### 11. What came out of it
- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 3965 passed, 0 failed, 184.68 s (unit), 2 passed (speed). `pnpm e2e`: 186 passed, 0 failed, 4.6 m (no known flake failed).
- Measured: 8 files, 319 English keys (dice 41, roll 59, numberPad 45, rest 42, turn 23, actions 25, cast 68, coins 16). Russian has 323 leaves: `rest.line.uses` and `cast.costChip`, `cast.costNow` (two families) have `_one`, `_few`, `_many`, `_other` where English has two forms.
- Differs from §3: the RU-02 check finds "Hit" in "Hit Dice", "Hit Point Die" and "Hit point maximum" (`roll.hitDieLabel`, `rest.diceHeading`, `rest.line.hitDiceBack`, `cast.healingMax`, `cast.healingHitDice`): the dice entries are for one ruleset each and the check reads `both`, and the singular "Hit Point" is RU-74. The test lists these five as known false positives; the Russian ("кость хитов", "хиты") is not bent.
- Choices made: `dice.die` is "к{{faces}}" (RU-07 owns the roll formula). Coin short labels мм, см, эм, зм, пм are the usual Russian abbreviations; the glossary has none, so they are open for the owner to read. `coins.name.*` are genitive plural adjectives ("Убрать 5 золотых"). A condition or spell name given by `{{name}}` is shown as the entity's own name inside «».
- Found, not fixed: nothing new (RU-74 covers the false hits).
- Changelog: one line.

---

### RU-09 The sheet's core panels read in Russian

**Hat:** The sheet's core panels read in Russian
**Depends on:** RU-05, RU-03
**Size:** M
**Screen:** No new screen. Ten existing panels change their words when the language is Russian.
**SPEC:** §9 (i18n); ADR 000

---

#### 1. Where the code lives

**Main files:** `apps/web/src/locales/ru/` — ten existing files, each filled from `{}`: `sheet`, `breakdown`, `description`, `checks`, `conditions`, `concentration`, `deathSaves`, `attacks`, `inspiration`, `token`.
- `apps/web/test/ru-09-sheet-panels.test.ts` — new.

#### 2. What is missing now

The ten Russian files are `{}`. In Russian, every panel falls back to English. Measured: 267 English keys in these ten files, 0 Russian.

#### 3. What it should look like when done

1. Each of the ten Russian files has one text for every English key (267 keys), with the same `{{placeholders}}`.
2. RU-05's key comparison reports no problem for these files.
3. RU-02's `checkTerms` reports nothing for any key, except three listed false positives (the verb "Turn on Edit").
4. A key whose English text is empty stays empty in Russian.
5. No invisible character and no non-breaking space in the files.

#### 4. How to do it

Write each Russian text from the glossary terms. Keep the placeholders, the numbers and the `+`, `−`, `/` marks. Avoid plural families where the English has a plain key (`choices`): word the Russian so no plural is needed ("Нужно сделать выборов: {{count}}"). No rules text is copied from any source.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

With language Russian, the sheet header, tabs, number labels, breakdown sheet, checks, conditions, concentration, death saves, attacks, inspiration and portrait dialogs read in Russian. Layout is unchanged.

#### 7. Tests

- `apps/web/test/ru-09-sheet-panels.test.ts` — per file: same keys and placeholders (RU-05's functions), no glossary miss (RU-02), empty stays empty, no invisible character.
- Control values come from the English files and `packages/content/glossary.ru.json`.

#### 8. Checked against the source

Nothing to check. Terms come from the glossary.

#### 9. Not in this ticket

- Unit labels, decimal comma, plural of a number: RU-06. The die as к: RU-07.
- The other interface files: RU-08, 10 to 13. The wizard's: RU-69.

#### 10. Rake check

- No look or string in a component is touched; only locale data.
- Placeholders and markup are kept as in English.
- No schema, engine, rule or wizard file is edited; the English files are not edited.

#### 11. What came out of it
- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 3933 passed, 0 failed, 140.36 s (unit, after the rebase), 2 passed (speed). `pnpm e2e`: first run 185 passed, 1 failed (SHEET-59), second run 184 passed, 2 failed (SHEET-11, SHEET-71); each failed test passed alone at once. No app code changed, so the failures are not this row's.
- Measured: 10 files, 267 keys (sheet 53, breakdown 95, description 9, checks 27, conditions 23, concentration 5, deathSaves 19, attacks 16, inspiration 5, token 15); each has the same keys as English.
- Differs from §3: the RU-02 check finds "Turn" in "Turn on Edit" (the verb, not the combat Turn) in three `breakdown` keys. The test lists those three as known false positives, and the Russian text is not bent to fit.
- Choices made: `sheet.choices` and `choicesSwap` have no plural family in English, so the Russian is worded with no plural ("Нужно сделать выборов: {{count}}"). A spell name (Spare the Dying) was left out of `deathSaves.stabilizeHint` ("подобное заклинание"), because the glossary has no Russian name for it and spell names are RU-16's.
- Found, not fixed: word order of a name composed from path words (RU-75). Two e2e flakes (RU-76); the navigation one is RU-72.
- Changelog: one line.

---

### RU-03 The glossary holds the rules terms the SRD texts use most

**Hat:** Add the most-used rules terms to the glossary
**Depends on:** RU-01
**Size:** S
**Screen:** No
**SPEC:** §9, Appendix B; ADR 000, 003

---

#### 1. Where the code lives

**Main file:** `packages/content/glossary.ru.json` — changes. 144 entries are added after the 54 of RU-01.
- `packages/content/test/ru-glossary-terms.test.ts` — new, the one test.

#### 2. What is missing now

The glossary holds 54 terms (RU-01). The built packs' English texts use many more rules terms: the actions, the conditions, the damage types, the senses, the cover and light words, the item rarities, the sizes. A Russian overlay text that names one has nothing to be checked against (RU-02).

#### 3. What it should look like when done

1. The file holds 54 + 144 = 198 entries, and `readGlossary` reports no problem and `glossaryConflicts` reports none.
2. Every added English term is found at least once in the built English texts (`text` and `summary`) of its ruleset. A term that no text uses is not added.
3. Every added entry is `open`: the reference site cannot be reached from the container, so no spelling is confirmed. The note of each says so. The owner reads them later.
4. No entry is for the name of an entity (a spell, an item, a class): those are RU-16 to 23.

#### 4. How to do it

Count the English words of every `text` and `summary` in `built/srd-2014.json` and `built/srd-2024.json`. Take the rules terms the glossary lacks, most used first. Write each Russian spelling and its cases. Run `termsInEnglish` over every text with the new glossary to count the hits of each entry, and drop an entry that has none.

#### 5. Stored data

Nothing stored changes. The glossary's `schemaVersion` stays 1.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/ru-glossary-terms.test.ts` — the file reads, no conflict, 144 added entries (all `open`, none with the reference mark), every added English term occurs in the built texts of its ruleset, ten anchor spellings.
- Control numbers from: the built packs (measured by the run below) and the glossary file.

#### 8. Checked against the source

Nothing marked for checking. The English terms are the SRD's own wording, measured in the built packs. The Russian spellings are the row's own draft from the glossary's style; no text from ttg.club, the wikidot sites or any book is copied.

#### 9. Not in this ticket

- Names of entities: RU-16 to 23.
- A singular or plural variant of a term the check does not find ("Hit Point", "Hit Die"): RU-74.
- Confirming the spellings against the reference: the owner, later.

#### 10. Rake check

- Licensing: only terms, no text; the English side is the SRD wording.
- A one-word term matches with its capital letter only, so a lower-case plain use is not looked for (RU-02). One-word names of spells and items ("Fire", "Light", "Force") are therefore left out, because "Fire Bolt" would be reported as missing a Russian "огонь".
- No schema, engine, rule or wizard file is edited. Nothing invisible in the file (RU-01's test checks it).

#### 11. What came out of it

- Measured: 3035 English texts (1542 + 1493 entities with a `text`). With the 198 terms, 2181 of them hold at least one added term; 144 of 144 added terms occur. The first 50 added terms account for 4212 hits, the next 50 for 1089, the last 44 for 298, so the next hundred would add little.
- Three candidates had no hit and were not added: "Miss", "Innate Spellcasting", "Subclass".
- Gate: `pnpm lint` (0 errors, 11 existing warnings) `&& pnpm typecheck && pnpm test`: 3884 passed, 0 failed, 151.34 s (360 files), 2 passed (speed). No `apps/web` file is touched, so no e2e.
- Found, not fixed: the check matches one English term with an optional `s`/`es`, so "Hit Point" and "Hit Die" are not found by "Hit Points" and "Hit Dice", and a second entry would give one Russian spelling to two English terms. Filed as RU-74.
- Changelog: nothing for the changelog (no person sees it).


### RU-25 An opened entry reads its Russian overlay, loaded on demand

**Hat:** An opened entry reads its Russian overlay
**Depends on:** RU-04, RU-24
**Size:** M
**Screen:** No new screen (the text of an existing entry window and description)
**SPEC:** §5.7 (the locale overlay), §9

---

#### 1. Where the code lives

**Main file:** `apps/web/src/content/overlays.ts` — new. The store: `requestOverlay(language, id)`, `overlayFieldsOf`, the hook `useOverlay(language, ids)`.
- `packages/content/src/ru-overlay.ts` — new, the same shape as `ru-names.ts` (RU-14). Pure `withRussianText(entity, fields)`; `russianOverlays`, the source that lists and loads `built/ru/<pack>/<group>.json` with a lazy `import.meta.glob`. One export line in `packages/content/package.json`.
- `apps/web/src/content/descriptions.ts` — `descriptionOf` joins the loaded fields onto the entity before `textIn` reads it.
- The places that draw an entry's text call `useOverlay`: `shared/Description.tsx`, `library/windows/EntryWindow.tsx`, `quickRules/RuleWindow.tsx`, `quickRules/TopicWindow.tsx`, `sheet/panels/CastPanel.tsx`.
- `apps/web/test/ru-25-overlay.test.tsx` — new, the one test.

#### 2. What is missing now

No code reads a built overlay. An entity has no `text.ru` or `summary.ru`, so `textIn` always gives the English text.

#### 3. What it should look like when done

1. For language `ru`, opening an entry loads the overlay group that holds it, and the entry's `text` and `summary` read in Russian. English loads nothing.
2. A group loads once. A pack's groups load in their fixed (sorted) order, one at a time, until the entry is found.
3. An entry no group holds keeps its English text. A group that fails to load is logged and skipped; the app does not crash (SPEC §8.2).
4. A person who never turns Russian on never fetches an overlay file.
5. No manifest: the groups are found by the glob, as RU-24 and RU-14 decided.

#### 4. How to do it

Technical choice (ADR 002): no file says which group holds which entity (RU-24 has no manifest), so the loader takes the entry's pack, then its groups in order until one holds the id. A group is one chunk of the build.

Technical choice, the offline cache: **precache every overlay** (Workbox's default for every built file; no change to `vite.config.ts`). Measured: the English `text` and `summary` of the two built packs are 930,803 and 720,055 characters (1,650,858 together; 930,896 and 722,472 bytes). The built packs, already precached for every person, are 2,230,976 and 1,974,042 bytes. A Cyrillic letter is 2 bytes in UTF-8, so the Russian files will be in the same order as the packs (a few MB), and the 8 MiB per-file limit holds because each group is a file of its own. A cache on first use would leave an entry never opened online unreadable offline, which breaks offline-first; the precache costs a person who never uses Russian one download. The real size is measured again at RU-71, when the overlays exist.

#### 5. Stored data

Nothing stored changes. No schema, no `schemaVersion`.

#### 6. What a person will see

With language `ru` and an overlay file built, an opened entry shows its Russian text. Today no overlay file exists (RU-27 on write them), so nothing differs on screen yet. The page's language reaches `descriptionOf` through `i18n.language`, which RU-05 (closed) switches from the setting.

#### 7. Tests

- `apps/web/test/ru-25-overlay.test.tsx` — the join (English kept, nothing changed in place), no load for English, one group when the first holds the entry, the groups in order and none twice, another pack untouched, an entry no group holds, a failed group, an id with no pack or a language with no overlays, and the real glob (no overlay file today).
- The Russian words are test data invented in the test; no rules text.

#### 8. Checked against the source

Nothing to check. No rules text and no Russian text is added.

#### 9. Not in this ticket

- The EN badge and the "Show original" switch: RU-26.
- The language reaching `i18n.language`: RU-05.
- Names in Russian: RU-15 (RU-14's join).
- A nested text (`traits[].text`): RU-58. The overlay files themselves: RU-27 to 56.

#### 10. Rake check

- Everything is data: no entity type or field is named but `text` and `summary`, the fields RU-24 allows.
- Missing is not broken: a missing or failed group leaves the English text.
- No schema, engine, rule or wizard file is edited.
- Nothing invisible in the files.

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 3880 passed, 0 failed, 155.23 s (unit), 2 passed (speed). `pnpm e2e`: 186 passed, 0 failed, 4.2 m (after the rebase onto RU-05).
- Differs from §3: nothing. Nothing shows on screen yet: no overlay file exists (`built/ru/` is absent), so the glob finds no group.
- Found, not fixed: `e2e/navigation.spec.ts` "SHEET-11 every screen has its route, its title and a back arrow" failed once in a full run (`boundingBox()` of the back arrow was `undefined` right after `toBeVisible`), then passed alone, in the whole file twice, and in a full rerun. It is a timing race in `expectControlSize`, not caused by this row (it also failed once in the same full run with this row's files and passed with them stashed). Filed as RU-72.
- Found, not fixed: a library list row that shows a summary draws it without `useOverlay`; only the entry window and the sheet's descriptions call it. Filed as RU-73.
- Changelog: nothing (no person sees a change until RU-27 and RU-05 land).

### RU-05 The interface reads Russian files with an English fallback

**Hat:** The interface reads Russian files with an English fallback
**Depends on:** RU-04
**Size:** M
**Screen:** No (the language choice is RU-04's; no text changes yet, the Russian files are empty)
**SPEC:** §9 (i18n), §5.7

---

#### 1. Where the code lives

**Main file:** `apps/web/src/i18n/language.ts` — new. `setLanguage(language)` loads the Russian chunk once and changes the i18next language.
- `apps/web/src/i18n/namespaces.ru.ts` — new. Imports the 55 Russian files; exports `ru`. `namespaces.ts` is not edited.
- `apps/web/src/locales/ru/*.json` — 55 new files, each `{}`.
- `apps/web/src/i18n/index.ts` — changes. `supportedLngs: ['en', 'ru']`.
- `apps/web/src/settings/useSettings.ts` — changes. `show()` calls `setLanguage`.
- `apps/web/test/ru-05-locale-keys.test.ts` — new. `apps/web/e2e/settings.spec.ts` — changes.

#### 2. What is missing now

`supportedLngs` is `['en']`; `locales/ru/` does not exist; the language choice (RU-04) sets only `<html lang>`.

#### 3. What it should look like when done

1. `locales/ru/` has one file for each of the 55 English files, each `{}`.
2. `i18next` supports `en` and `ru`, falls back to `en`. An English start does not fetch the Russian files.
3. Choosing `ru` fetches one chunk (`namespaces.ru-*.js`, from the app's own files, precached by the service worker like any script), adds its bundles, and changes the language. A chunk that fails to load is logged and English stays.
4. Key test: every Russian key is an English key; placeholders (`{{name}}`) equal; plural keys compared as families (English `_one`/`_other`, Russian `_one`/`_few`/`_many`/`_other`). An English key with no Russian one is only counted and printed, until RU-70.

#### 4. How to do it

A dynamic `import('./namespaces.ru')` in `language.ts` makes Vite cut the chunk. `show()` in `useSettings.ts` is the one place every language change passes through (start and Settings page).

#### 5. Stored data

Nothing stored changes. No schema file is edited.

#### 6. What a person will see

Nothing yet: picking Russian keeps every text in English, because the files are empty. RU-08 to 13 fill them.

#### 7. Tests

- `apps/web/test/ru-05-locale-keys.test.ts` — the real files (55 each side, no stray Russian key, placeholders), the family comparison on made-up trees, `setLanguage` loads and falls back.
- `apps/web/e2e/settings.spec.ts` — no `namespaces.ru` request on an English start; one after picking Russian; one after a reload in Russian.
- Control values: the 55 comes from the row's note in `BACKLOG.md` and `ls` of the English folder.

#### 8. Checked against the source

Nothing to check. No Russian text is written.

#### 9. Not in this ticket

- Filling the Russian files: RU-08 to 13. Plural rules for the interface and the die function: RU-06, RU-07.
- Failing on a missing Russian key: RU-70.

#### 10. Rake check

- No user-facing string in a component: none added.
- No wizard screen, engine, rule or schema file is edited.
- Nothing invisible in the files.

#### 11. What came out of it

- Gate: `pnpm lint` (0 errors, 11 warnings, all in files this row does not touch) `&& pnpm typecheck && pnpm test`: 3854 passed, 0 failed, 181.04 s (unit, 357 files), 2 passed (speed). `pnpm e2e --trace off`: 186 passed, 0 failed, 4.4 min. The built chunk is `dist/assets/namespaces.ru-*.js`.
- Differs from §3: the e2e waits for the stored `language` row before reloading, because the save is asynchronous.
- Found, not fixed: nothing outside the hat.
- Changelog: nothing for the changelog (picking Russian changes no text yet).


### RU-24 Overlay source files are built into Russian overlay files, checked

**Hat:** An overlay source file is checked and built into a Russian overlay file
**Depends on:** Nothing (RU-02's glossary check is wired into the hook this row leaves)
**Size:** M
**Screen:** No
**SPEC:** §5.7 (the locale overlay), §9

---

#### 1. Where the code lives

**Main file:** `packages/content/src/overlay/overlay.ts` — new. Pure: `buildOverlay` (check one source), `overlayFileText`, `overlayCoverage`, `coverageLine`.
- `packages/content/src/overlay/files.ts` — new. Reads `overlays/ru/<pack>/<group>.json`, reads the pack's entities from `built/<pack>.json`, writes `built/ru/<pack>/<group>.json`.
- `packages/content/tools/build-overlays.run.ts`, `vitest.build-overlays.ts`, and the `build-overlays` script in `package.json` — new, the same shape as `build-packs` (CONT-233).
- `packages/content/test/overlay-build.test.ts` — new, the one test.

#### 2. What is missing now

No code reads or builds an overlay. `packages/content/overlays/` and `packages/content/built/ru/` do not exist (BACKLOG, phase RU section: "No code reads a locale overlay yet").

#### 3. What it should look like when done

1. A source file is the `texts` of a `LocaleOverlay`: entity id to field to Russian text. The pack is the folder name.
2. The check refuses: an id that is not an entity of the pack; a field that is not `text` or `summary`; a field the entity has no English text for; an empty text; a text the optional `TextCheck` reports on; a file that is not JSON; a folder of a pack with no built file.
3. `built/ru/<pack>/<group>.json` is a `LocaleOverlay` (`schemaVersion` 1, `locale: 'ru'`, `packId`) that `localeOverlaySchema` accepts, one entity to a line.
4. One test walks the folder: a row that adds a source file adds no test. It fails on a source problem, a missing or stale built file, and a built file no source makes.
5. Coverage per pack and type: entities with a Russian text, entities without (the line `pnpm build-overlays` prints).
6. No manifest. One built file per source file.

#### 4. How to do it

`buildOverlay(packId, source, entities, textCheck?)` collects every problem, then validates the result with `localeOverlaySchema`. `runOverlays()` walks the folders and never writes. `writeOverlays(run)` writes the built files and removes ones no source makes. `pnpm build-overlays` checks first and writes nothing if a problem exists.

#### 5. Stored data

Nothing stored changes. `LOCALE_OVERLAY_SCHEMA_VERSION` stays 1; no schema file is edited.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/overlay-build.test.ts` — the check's refusals and the build, over made-up entities; the folders in a temporary directory (write, stale, stray, missing pack, not JSON); then the real `overlays/ru` folder (today empty).
- Control numbers from: the entity counts in `built/srd-2014.json` and `built/srd-2024.json`, printed by the run.

#### 8. Checked against the source

Nothing to check. No rules text and no Russian text is added.

#### 9. Not in this ticket

- The glossary check itself: RU-02. It passes its function as `textCheck`, and runs it over every overlay.
- Names (`name`): RU-14. An overlay may not text `name`.
- A nested text (`traits[].text`, `components.m`): RU-58.
- The app reading a built overlay: RU-25. Any overlay file with text: RU-27 to 56.

#### 10. Rake check

- Licensing: no Russian text is written; the source folder is empty.
- Everything is data: the check names no ability or skill; `OVERLAY_FIELDS` is the only list.
- No schema, engine, rule or wizard file is edited.
- Nothing invisible in the files.

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 3826 passed, 0 failed, 144.00 s (unit), 2 passed (speed); `pnpm build-overlays` prints `0 overlay files built`. No `apps/web` file is touched, so no e2e.
- Coverage today (measured by `pnpm build-overlays`): srd-2014 0 / 1542 entities with an English `text`; srd-2024 0 / 1493. These count entities that have a `text`: the counts by type are in the run's output. (The 2058 / 2076 in the phase note count every entity, names-only types included.)
- Differs from §3: the glossary check is not run, because RU-02 does not exist yet. `buildOverlay` takes it as the optional `textCheck`, so RU-02 only passes its function in `overlay/files.ts` (`runOverlays`) and in the test.
- Found, not fixed: nothing outside the hat.
- Changelog: nothing for the changelog (no person sees it).

### RU-14 The build merges Russian names into the entities by id

**Hat:** Join the Russian names to the entities by id
**Depends on:** Nothing
**Size:** S
**Screen:** No
**SPEC:** §5.2 (an entity has `name.en` and `name.ru`), §9 (search finds both names)

---

#### 1. Where the code lives

**Main file:** `packages/content/src/build/names.ts` — new. Reads `names/ru/<pack>/<type>.json`, checks it against the pack's entities, makes the built files.
- `packages/content/src/ru-names.ts` — new, pure. `withRussianNames(entities, names)` joins the built names to the entities; `loadRussianNames(pack)` loads them lazily with `import.meta.glob`, so no manifest lists them.
- `packages/content/src/vite-glob.d.ts` — new, the type of `import.meta.glob` for this package.
- `packages/content/tools/build-packs.run.ts` — changes: `pnpm build-packs` also writes the built names.
- `packages/content/package.json` — one export, `./ru-names`.
- `packages/content/test/ru-14-names.test.ts` — new.

#### 2. What is missing now

No entity has `name.ru` (measured for the cut: 0 of 2058 in `srd-2014`, 0 of 2076 in `srd-2024`). No folder holds Russian names, and no code reads one.

#### 3. What it should look like when done

1. A names file is `packages/content/names/ru/<pack>/<type>.json`: an object from an entity id to the Russian name; an ability gives `{ "name": …, "abbr": … }`.
2. The build refuses, as a problem: an id the pack lacks, an id of another type than its file's, an entry that is not a visible text or a `{name, abbr}` object, an `abbr` on an entity that has none, a file that is not valid JSON, a file whose name is not an entity type.
3. The build writes one built file per source file, `built/names/ru/<pack>/<type>.json`, ids sorted, one id to a line. `built/srd-2014.json` and `built/srd-2024.json` are not rewritten.
4. `withRussianNames` sets `name.ru` (and `abbr.ru`), keeps `name.en`, and returns an entity with no name as it is.
5. A count per type is available: names given, entities of the type. A test fails when names given exceed the entities.
6. A test fails when a built names file differs from a fresh build, or a built file has no source.

#### 4. How to do it

Technical choice (ADR 002): the names do not go into the built packs. This keeps the two big built files unchanged, so the rows RU-16 to 23 each write only their own two files and never meet. The app joins the names when it loads, as the overlay will. The loader finds the built files by a glob.

#### 5. Stored data

Nothing stored changes. No schema, no `schemaVersion`.

#### 6. What a person will see

Not a screen. A name shows in Russian only after RU-15 reads the joined name and RU-16 to 23 write names.

#### 7. Tests

- `packages/content/test/ru-14-names.test.ts` — the build checks (sorted built text, counts, each refusal), the reader (a bad file, `README.md` left alone, a missing pack), the join, the committed names (no problem, built files fresh, given ≤ entities), the lazy loader (empty for a pack with no file).
- Control values: the Russian words in the fixtures are test data of the test itself; no rule value is involved.

#### 8. Checked against the source

Nothing to check. The test words are not taken from any book.

#### 9. Not in this ticket

- The names themselves: RU-16 to 23.
- The app reading the chosen language: RU-15. The wizard: RU-69.
- The text of an entity: the overlay rows (RU-24 and after).

#### 10. Rake check

- Everything is data: the types are not listed in code; a file's name is checked against the entity type name shape and the pack's entities.
- Ids are stable: a name is joined by id; an id is never made or changed.
- Missing is not broken: an entity with no name keeps `name.en`; a missing built file gives no names and no error.
- Only open content: the code holds no rules text.
- No look, no UI string: not a screen.

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 3835 passed (355 files) + 2 passed (speed), 0 failed, 151.22 s. `apps/web` is not touched, so no e2e.
- `pnpm build-packs` leaves `built/srd-2014.json` and `built/srd-2024.json` unchanged (git shows no change) and writes no names file: no names file exists yet, so 0 names are given in both packs.
- Technical choice: names are joined at load by `withRussianNames`, not written into the built packs. RU-15 calls `loadRussianNames(pack)` (export `@grimoire/content/ru-names`) and `withRussianNames`.
- Not tested: the loader with a real built file, because none exists. The first names row (RU-16) shows it when its built file is added.
- Found, not fixed: nothing outside the hat.
- Changelog: nothing for the changelog (no person sees it).


---

### RU-01 The glossary file exists, with its schema, seeded from the starting terms

**Hat:** The glossary file exists, with its schema, seeded from the starting terms
**Depends on:** Nothing
**Size:** S
**Screen:** No
**SPEC:** §9, Appendix B (Приложение Б)

---

#### 1. Where the code lives

**Main file:** `packages/content/glossary.ru.json` — new.
- `packages/content/src/glossary/schema.ts` — new: the Zod schema of the file.
- `packages/content/src/glossary/index.ts` — new: `readGlossary`, the checks a schema cannot make.
- `packages/content/package.json` — two exports: `./glossary`, `./glossary.ru.json`.
- `packages/content/test/ru-glossary.test.ts` — new.

#### 2. What is missing now

No glossary file, no schema, no reader (`ls packages/content`: `built mechanics package.json src test tools`).

#### 3. What it should look like when done

1. `glossary.ru.json` holds `schemaVersion`, `language` and `entries`. An entry has `id`, `en`, `ru`, `forms`, `ruleset` (`2014`, `2024`, `both`), `note`, `check` (`confirmed`, `open`).
2. It holds the terms of SPEC Appendix B, the six ability abbreviations and the 18 skills.
3. `readGlossary` refuses: a wrong shape, a repeated id, one English term written twice for overlapping rulesets, a repeated form, a form equal to the base, an invisible character, extra spaces, Russian text with no Cyrillic letter.
4. Every `[ПРОВЕРИТЬ]` term has `check: "open"` and a recorded answer in its note.

#### 4. How to do it

Entries are generated once from the Appendix B table and written one entry per line. The forms are the cases and plurals a text may use; the base form is not repeated. A term the 2014 and 2024 rules name differently (Hit Dice / Hit Point Dice, Race / Species) is two entries, each with its ruleset.

#### 5. Stored data

Nothing stored changes. The file has its own `schemaVersion` (1); it is not a pack and not a `CharacterDoc`.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/ru-glossary.test.ts` — the file reads with no problem; no invisible character in the raw text; the Appendix B terms, the 18 skills and the six abbreviations as SPEC writes them; every `[ПРОВЕРИТЬ]` term is open with a recorded answer; each refusal of the reader.
- Control values: SPEC Appendix B, read as written.

#### 8. Checked against the source

The `[ПРОВЕРИТЬ]` terms (abbreviations, Владение, Ячейка заклинаний, Истощение, the skill names) were to be checked against ttg.club. The site could not be reached from the build container (`curl` returned no response). So no spelling was changed and none was found to differ; each term stays as Appendix B writes it, with `check: "open"` and the answer in its note. Appendix B itself notes that the ttg.club 2024 glossary names the Exhaustion condition «Истощённый»: the note on `exhaustion` carries that.

#### 9. Not in this ticket

- The check that a text uses a term one way: RU-02.
- The rules terms the SRD texts use most (conditions, damage types, and so on): RU-03.

#### 10. Rake check

- No rules text: only names and short notes.
- Nothing invisible: the reader and the test refuse it.
- No tool attribution, no personal name.
- ttg.club was not copied from.

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: lint clean (11 existing warnings), typecheck clean, 3844 passed (356 files) + 2 passed (speed), 0 failed, 142.84 s. `apps/web` is not touched, so no e2e.
- The file holds 54 entries: 6 abilities, 6 abbreviations, 18 skills, 24 other terms.
- The reader found two repeated forms in the first draft of the file; they were fixed.
- Open: the 27 `[ПРОВЕРИТЬ]` entries stay `open` until someone with access to the reference confirms the spellings. This is not the owner's decision yet: no disagreement was found.
- Found, not fixed: nothing outside the hat.
- Changelog: nothing for the changelog (no person sees it).


---

### RU-04 The person picks the language in Settings

**Hat:** The person picks the language in Settings
**Depends on:** Nothing
**Size:** S
**Screen:** Yes, the Settings page (SHEET-13, not drawn yet in the mockups, so built from its parts); no new board
**SPEC:** §5.7, §7.5, §9

---

#### 1. Where the code lives

**Main file:** `apps/web/src/settings/settings.ts` — changes. `language` joins `settingValues`; `applySettings` sets `<html lang>`.
- `apps/web/src/pages/SettingsPage.tsx` — changes. A "Language" group with one `Choice`.
- `apps/web/src/locales/en/settings.json` — changes. Four English keys.
- `apps/web/test/settings.test.tsx`, `apps/web/e2e/settings.spec.ts` — change.

#### 2. What is missing now

`settingValues` has no `language`; `<html lang>` is the fixed `en` of `index.html`; the Settings page has no language control. A stored row named `language` is "a row the app does not know" and is left as it is (the SHEET-13 test used that very key).

#### 3. What it should look like when done

1. `settingValues.language` is `['en', 'ru']`; `DEFAULT_SETTINGS.language` is `'en'`.
2. `saveSetting('language', 'ru')` writes one row `{ key: 'language', value: 'ru' }`; `readSettings` reads it back.
3. A stored `language` that is not on the list (for example `'de'`) reads as `'en'` and is named in `refused`.
4. `applySettings` sets `document.documentElement.lang` to the choice.
5. The Settings page shows a "Language" group with two radio buttons, English checked first.
6. The first start does not read the device's language.

#### 4. How to do it

Add the list to `settingValues`, one line in `applySettings`, one `Choice` in a new first group, four keys in `locales/en/settings.json`. `i18next` itself does not change language here: that is RU-05.

#### 5. Stored data

Nothing stored changes. The choice is a row of the `settings` table keyed by its name (SHEET-07); no `schemaVersion` bump, no schema file.

#### 6. What a person will see

Settings → "Language" group at the top: "Language of the app", radio buttons "English" and "Russian". Picking one is kept on the device and sets `<html lang>`. The text of the app stays English until RU-05 loads the Russian files. English keys: `settings.language.title` "Language", `.label` "Language of the app", `.en` "English", `.ru` "Russian" (RU-08 translates them).

#### 7. Tests

- `apps/web/test/settings.test.tsx` — the list and the default; stored and read back; refused when unknown (the exact message); `<html lang>` set; shown (the group's four texts, `language=en` checked, 12 radio buttons).
- `apps/web/e2e/settings.spec.ts` — pick Russian, `<html lang>` is `ru`, one stored row, kept after a reload, the heading stays English.
- Control values: from the row's note in `BACKLOG.md`, not from a run.

#### 8. Checked against the source

Nothing to check.

#### 9. Not in this ticket

- Loading Russian files and changing the i18next language: RU-05.
- Translating the four keys: RU-08.
- Reading the device's language on first start: refused by the row.

#### 10. Rake check

- No user-facing string literal in a component: all four go through i18next keys.
- No look in a component: the control is the existing `Choice`.
- Missing is not broken: an unknown stored value reads as the default with a warning.
- No telemetry, no request: the choice stays on the device.

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 3847 passed + 2 passed (speed), 0 failed, 192.4 s (after the rebase on RU-01). `pnpm e2e`: 185 passed, 0 failed, 4.8 min.
- One existing test changed: SHEET-13 listed the whole settings object, so `language` was added to its expected lists; its "unknown key" row used the key `language`, which is now known, so it uses `colour`.
- Found, not fixed: nothing outside the hat.
- Changelog: the Settings page offers a language choice.

### RU-02 A check reports a glossary term translated two ways

**Hat:** Check a Russian text against the glossary
**Depends on:** RU-01
**Size:** M
**Screen:** No
**SPEC:** §9 ("a separate check that terms of the glossary are translated uniformly"), Appendix B

---

#### 1. Where the code lives

**Main file:** `packages/content/src/glossary/check.ts` — new. Pure: `checkTerms`, `termsInEnglish`, `hasRussianSpelling`, `glossaryConflicts`, `rulesetOfPack`.
- `packages/content/src/glossary/file.ts` — new, Node only. `loadGlossaryFile`, `glossaryTextCheck(pack)`.
- `packages/content/src/glossary/index.ts` — changes: re-exports `check.ts`.
- `packages/content/src/overlay/overlay.ts` — changes: `TextCheck` also gets the English text.
- `packages/content/src/overlay/files.ts` — changes: `runOverlays` runs the glossary check on every file (RU-24 left the hook).
- `packages/content/test/ru-glossary-check.test.ts` — new.

#### 2. What is missing now

Nothing compares a Russian text with its English one. `runOverlays` passes no `TextCheck` (RU-24 §11), and `TextCheck` has no English text to compare with.

#### 3. What it should look like when done

1. `checkTerms(english, russian, glossary, ruleset)` returns one problem per glossary term that is in the English text and whose Russian term or listed form is not in the Russian text. Each problem has the entry id, the English term, the Russian term and a message.
2. A term of several words is found in any letter case. A term of one word is found as the glossary writes it. An English plural matches. A term inside a longer term found in the text is not counted again.
3. The Russian spelling is a whole word, any letter case.
4. An entry for the other ruleset is not looked for. Ruleset `both` takes only the `both` entries.
5. `glossaryConflicts(glossary)` returns each Russian spelling used for two English terms of one ruleset. The same Russian term for the 2014 and the 2024 term is not a conflict.
6. Nothing is rewritten.
7. `runOverlays()` with no argument checks each text against its English text and the glossary, for the ruleset of its pack. A problem is reported with the entity id and the term.

#### 4. How to do it

Pure functions in `check.ts`. `file.ts` reads the glossary and gives the overlay build a `TextCheck` per pack. `buildOverlay` passes the entity's English text as a fourth argument. `runOverlays` takes a function from a pack to a `TextCheck`, and uses the glossary one when none is given.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/ru-glossary-check.test.ts` — the rules of §3 over a made-up glossary; the real glossary has no conflict; `runOverlays` in a temporary folder refuses a text without its term; the committed overlays pass.
- Control numbers from: the spellings in `glossary.ru.json` (SPEC Appendix B).

#### 8. Checked against the source

Nothing to check. No rules text and no Russian text is added.

#### 9. Not in this ticket

- The interface files (RU-08 to 13) run the check with their own English files; those rows add the call.
- Terms that RU-03 adds to the glossary.

#### 10. Rake check

- No schema, engine, rule or wizard file is edited.
- No Russian text from outside the glossary is added.
- Nothing invisible in the files.

#### 11. What came out of it

<!-- filled below -->- Gate: `pnpm lint && pnpm typecheck && pnpm test`: 3864 passed, 0 failed, 126.80 s (unit), 2 passed (speed). No `apps/web` file is touched, so no e2e.
- `ru-glossary-check.test.ts`: 17 tests, all pass. The real glossary (54 entries) has no Russian spelling used for two English terms.
- Differs from §3: a one-word term is matched as the glossary writes it, so "nature" in lower case is not the skill. The check cannot tell the SRD's lower-case use of a one-word term ("advantage", "concentration") from plain prose, so those are not looked for. A multi-word term is found in any case.
- Interface files (RU-08 to 13) call `checkTerms` with their English file; the function takes two strings, so they need nothing more from this row.
- Found, not fixed: a glossary entry has no field that says "match this one-word term in any case". RU-03 may add terms where this matters; a flag needs a glossary schema change (RU-01's file).
- Changelog: nothing for the changelog (no person sees it).


---

### RU-15 Names show in the chosen language outside the wizard

**Hat:** Names show in the chosen language outside the wizard
**Depends on:** RU-04, RU-14
**Size:** S
**Screen:** No (no text changes while the packs hold no Russian names; RU-16 to 23 add them)
**SPEC:** §5.7, §9

---

#### 1. Where the code lives

**Main file:** `apps/web/src/sheet/names.ts` — changes. `nameIn(name, language?)` reads the interface language (`i18next.language`) unless a caller passes one, and falls back to the other language.
- `apps/web/src/library/list.ts`, `class-table.ts`, `LinkedText.tsx`, `SourceBadge.tsx`, `topics/{backgrounds,classes,equipment,feats}.ts` — change.
- `apps/web/src/quickRules/topics.ts`, `pages/{QuickRulesPage,CharactersPage,AboutPage,LibraryPage}.tsx`, `content/sources.ts` — change.
- `apps/web/test/ru-15-names.test.ts` — new.

#### 2. What is missing now

24 lines in `apps/web/src` read `.en` of a name or a title, 22 of them `name.en ?? name.ru`, so a Russian name would never show.

#### 3. What it should look like when done

1. One function, `nameIn`, picks a name or a title by language. No other file outside `pages/create/` picks one itself.
2. With language `ru`, an entity named `{ en: 'Fireball', ru: 'Огненный шар' }` shows `Огненный шар`; with `en`, `Fireball`. A missing language falls back to the other; nothing at all gives `''`.
3. The library list sorts by the shown name, in the chosen language.
4. A test fails if a `name.en` or `title.en` read comes back anywhere outside `pages/create/`.

#### 4. How to do it

Reuse the existing `nameIn` of the sheet (it already had the call sites in the sheet), give it the language, and point every other place at it. A place that holds a title as a string (`pack.title`) calls it too.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. A name shows in Russian once a Russian name is in a pack and the language is `ru`.

#### 7. Tests

- `apps/web/test/ru-15-names.test.ts` — the language pick, both fallbacks, the library list's name, and a scan of `apps/web/src` for `name.en` / `title.en` reads.

#### 8. Checked against the source

Nothing to check.

#### 9. Not in this ticket

- `apps/web/src/pages/create/` — RU-69.
- Texts (a summary, an attunement line, a material component): RU-25 and RU-26 read them from the overlays.
- Names themselves: RU-16 to 23.

#### 10. Rake check

- Entity names stay bilingual: nothing is removed from `name`. Ids are not touched.
- No look is written in a component and no new string is added.

#### 11. What came out of it

Gate: lint 0 errors (11 warnings, as before); typecheck 0 errors; `pnpm test` 359 files, 3876 passed, 0 failed, 155.3 s (plus 2 passed in the second project, 3.4 s); `pnpm e2e` 186 passed, 0 failed, 4.2 m. The new test file has 5 tests.

- Changed: 9 places read `.name.en ?? .name.ru` or `.title.en`; they all call `nameIn` now. The library sort uses `i18next.language` as its collation locale.
- Not changed on purpose: `sheet/sections/Attacks.tsx:116` stores `{ en: weapon.name.en }` as a pact weapon's label. That is stored data, not a shown name; the scan test lists it as the one allowed read.
- Found, not fixed:
  - The list rows are memoised by their callers in places; a language change redraws them because every screen reads `useTranslation`, but a memo that holds a name string would keep the old one. The e2e run (English only) cannot show it; RU-25's Russian e2e should look.
  - `topics/magicItems.ts` (`attunement` text) and `topics/spells.ts` (`components.m`) read `.en ?? .ru` of a text, not a name. RU-25/26 own texts.
- Changelog: nothing a person can see yet.


---

### RU-16 Spells have Russian names in both SRDs: "огнен" finds Fireball

**Hat:** Name every spell in Russian
**Depends on:** RU-01, RU-03, RU-14
**Size:** M
**Screen:** No
**SPEC:** §5.2 (`name.ru`), §9 (search finds both names), Appendix B

---

### RU-06 A shown number takes its Russian plural, unit label or decimal comma

**Hat:** A shown number takes its Russian plural, unit label or decimal comma
**Depends on:** RU-05
**Size:** S
**Screen:** No
**SPEC:** §7.5 (stored units), §9 (interface language)

---

#### 1. Where the code lives

**Main files:** `packages/content/names/ru/srd-2014/spell.json` and `packages/content/names/ru/srd-2024/spell.json` — new. The built files `packages/content/built/names/ru/<pack>/spell.json` are written by `pnpm build-packs`.
- `packages/content/test/ru-16-spell-names.test.ts` — new.
- `packages/content/test/ru-14-names.test.ts` — one line changes: the loader test asked for "no names" from `srd-2014`, which now has a file, so it asks a pack that does not exist.

#### 2. What is missing now

No names file exists (`packages/content/names/ru` was absent). 0 of 319 SRD 5.1 spells and 0 of 339 SRD 5.2.1 spells have `name.ru`, so a search for "огнен" finds nothing.

#### 3. What it should look like when done

1. Each of the 319 / 339 spells has a Russian name in its pack's file; the build reports no problem.
2. No two spells of one pack share a Russian name.
3. Over the built packs, "огнен", "Огненный", "огненый" and "fireb" each find `<pack>:spell/fireball` in both packs.
4. "оживление мертвых" (е for ё) finds `<pack>:spell/animate-dead`.

#### 4. How to do it

One list of 341 spell ids (the union of the two packs) gets one short title each, written from the glossary and the common Russian names players use (terms only, no sentence). The same name is used in both packs for a spell both have. Both files are written from that one list, then formatted with biome, then built.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. With the language set to Russian (RU-04), RU-15's screens show these names, and the library search finds them.

#### 7. Tests

- `packages/content/test/ru-16-spell-names.test.ts` — per pack: the spell count, every spell named in Cyrillic, no repeated name, the four queries, the ё query.
- Control values: the spell counts are measured from the built packs; the names are the row's own draft.

#### 8. Checked against the source

Nothing of a rule is relied on. ttg.club could not be reached from the container and was not used; the names are written from what is known of the common Russian terms, and the doubtful ones are listed in §11.

#### 9. Not in this ticket

- The text of a spell: the overlay rows (RU-27 to 30, RU-44 to 47).
- The other entity types: RU-17 to 23.

#### 10. Rake check

- Ids are stable: the ids are the packs' own; only names are added.
- Only open content: a name is a short title, no text is copied.
- No tool attribution, no personal name, nothing invisible (checked by a UTF-8 script).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: lint clean (11 existing warnings), typecheck clean, 3895 passed (362 files) + 2 passed (speed), 0 failed, 162.68 s + 4.28 s. `apps/web` is not touched, so no e2e.
- Counts: 319 SRD 5.1 spells and 339 SRD 5.2.1 spells named; 341 distinct spell ids, 0 spells left without a name.
- Search, measured over each built pack with the names joined (same in both packs): "огнен" 7 hits, Fireball first; "Огненный" 6 hits, first; "огненый" 5 hits, first; "fireb" 7 hits, first; "оживление мертвых" 1 hit, `animate-dead`.
- `pnpm build-packs` wrote 1 built names file per pack; `built/srd-2014.json` and `built/srd-2024.json` did not change.
- Names the owner may want to read (not sure they are the common ones): Burning Hands "Огненные ладони", Flame Strike "Небесный огонь", Spare the Dying "Уход за умирающим", Tiny Hut "Крошечная хижина", Arcanist's Magic Aura "Магическая аура Аркана", Mirage Arcane "Магический мираж", Eldritch Blast "Мистический заряд", Shillelagh "Дубинка-шилейли", Find Familiar "Поиск фамильяра", Hex "Сглаз", Bane "Порча", Weird "Жуть", Seeming "Подобие", Befuddlement "Одурманивание", Sorcerous Burst "Колдовской взрыв", Starry Wisp "Звёздный огонёк", Elementalism "Элементализм", and the 2024 smites ("кара").
- Technical choice: the source names files are biome-formatted (`"id": "name"`), the built files keep RU-14's one-line form.
- Found, not fixed: nothing outside the hat.

**Main file:** `apps/web/src/i18n/numbers.ts` — new. `LinkedText.tsx` and `LibraryPage.tsx` (the two `say` functions that fill a library text), `shared/OverrideEditor.tsx` (`typedNumber`), and the Russian unit labels in `locales/ru/gear.json` (`sheet.json` got the same labels from RU-09).

#### 2. What is missing now

Measured: 23 English plural families in 8 locale files (`_one` / `_other`); i18next picks the Russian form from the language's own rule, so no code was missing there. Three gaps:
- The sheet's `distance.*` and `weight.*` keys and the Items list's `weight.*` keys use `{{value, number}}`, which already writes a decimal comma in Russian, but the Russian files were empty, so the unit read `ft`, `m`, `sq`, `lb`, `kg`.
- The library fills its texts with raw numbers (`{{weight}} lb`, `{{amount}} {{unit}}`): 2.5 lb would show as "2.5", and a cost of 10000 with no space.
- `typedNumber` refused "1,5", the text a Russian keyboard's decimal key types (SHEET-34 had that as a test).

#### 3. What it should look like when done

1. `shownNumber(1.5, 'ru')` is "1,5"; `shownNumber(10000, 'ru')` is "10", a no-break space, "000"; English stays "1.5" and "10000".
2. `shownValues` writes every number of a library text in the language except `count`, which stays a number for the plural.
3. With a four-form Russian key, 0, 1, 2, 5, 11, 21, 22, 25 and 1.5 pick many, one, few, many, many, one, few, many, other.
4. Russian: 30 ft is "30 фт", 45 ft in metres is "13,5 м", 30 ft in squares is "6 кл.", 10 lb is "10 фнт", 10 lb in kilograms is "4,5 кг".
5. `typedNumber('1,5')` is 1.5.
6. A check fails when a Russian plural family has fewer than the four forms.

#### 4. How to do it

One table row per language (`en`: no grouping; `ru`: grouping) gives an `Intl.NumberFormat`; no `if` on the language. The two `say` functions pass their values through `shownValues`. The unit labels are keys in the two Russian files, as the English ones are.

#### 5. Stored data

Nothing stored changes. Units stay feet and pounds.

#### 6. What a person will see

Not a screen. In Russian, a metre or kilogram has a decimal comma and a unit label, a library weight or cost has a comma and a space, and a weight can be typed with a comma.

#### 7. Tests

- `apps/web/test/ru-06-numbers.test.ts` — the six statements of §3. Expected texts come from the Russian plural rule (CLDR) and from the units' definitions (`units.ts`), not from a run.
- `apps/web/test/override.test.tsx` — "1,5" moved from the refused list to the accepted one.

#### 8. Checked against the source

Nothing to check. The Russian unit labels are a draft of mine (фт, м, кл., фнт, кг); RU-09 wrote the same labels into `sheet.json` at the same time, and its file was kept.

#### 9. Not in this ticket

- The other Russian texts of `sheet.json` and `gear.json`, and the plural forms of every `count` key: RU-09, RU-11 and the other U rows.
- The die shown as к: RU-07.

#### 10. Rake check

- Stored units stay feet and pounds: only the shown text changes.
- No string literal in a component: the labels are i18next keys.
- No `if (language)`: one table.

#### 11. What came out of it

Gate: lint 0 errors (11 warnings, as before); typecheck 0 errors; `pnpm test` 366 files, 3977 passed, 0 failed, 162.2 s (plus 2 passed in the second project, 4.4 s); `pnpm e2e` 186 passed, 0 failed, 4.2 m.

- Changed on purpose: SHEET-34's test listed "1,5" as a text that is not a number. RU-06 reverses that, since a comma is the Russian decimal mark. The test now accepts it.
- A fractional `count` written as `{{count}}` shows a point; no key has a fractional count, so nothing is changed.
- Found, not fixed: the weight field in the edit panel is filled with the number as a plain string ("4.5"), not "4,5". Both are accepted when typed.
- Changelog: one line.

---

### RU-17 Monsters have Russian names in both SRDs

**Hat:** Name every monster in Russian
**Depends on:** RU-01, RU-03, RU-14
**Size:** M
**Screen:** No
**SPEC:** §5.2 (`name.ru`), §9 (search finds both names), Appendix B

---

#### 1. Where the code lives

**Main files:** `packages/content/names/ru/srd-2014/monster.json` and `packages/content/names/ru/srd-2024/monster.json` — new. The built files `packages/content/built/names/ru/<pack>/monster.json` are written by `pnpm build-packs`.
- `packages/content/test/ru-17-monster-names.test.ts` — new.

#### 2. What is missing now

No `monster.json` names file exists. 0 of 334 SRD 5.1 monsters and 0 of 341 SRD 5.2.1 monsters have `name.ru`, so a search for "гоблин" finds nothing.

#### 3. What it should look like when done

1. Each of the 334 / 341 monsters has a Russian name in its pack's file; the build reports no problem.
2. No two monsters of one pack share a Russian name.
3. Over the built packs, "гоблин", "Тролль", "тролл", "Аболет" and "gobl" each find the monster in both packs.
4. "зеленая карга" (е for ё) finds `<pack>:monster/green-hag`.

#### 4. How to do it

One map of 381 monster slugs (the union of the two packs) gets one short title each, from the common Russian names players use (terms only, no sentence). A monster both packs have gets the same name in both. Forms of one creature (the vampire, the lycanthropes) carry the form in brackets, so each name is its own. Both files are written from that one map, formatted with biome, then built.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. With the language set to Russian, the library and search show these names (RU-15).

#### 7. Tests

- `packages/content/test/ru-17-monster-names.test.ts` — per pack: the monster count, every monster named in Cyrillic, no repeated name, five queries, the ё query.
- Control values: the monster counts are measured from the built packs; the names are the row's own draft.

#### 8. Checked against the source

Nothing of a rule is relied on. ttg.club could not be reached from the container and was not used.

#### 9. Not in this ticket

- A monster's text, traits and actions: the overlay rows (RU-65 to 68).
- The other entity types: RU-18 to 23.

#### 10. Rake check

- Ids are stable: the ids are the packs' own; only names are added.
- Only open content: a name is a short title, no text is copied.
- No tool attribution, no personal name, nothing invisible (checked by a UTF-8 script).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: lint clean (11 existing warnings), typecheck clean, 3939 passed (364 files) + 2 passed (speed), 0 failed, 153.75 s + 4.09 s. `apps/web` is not touched, so no e2e.
- Counts: 334 SRD 5.1 monsters and 341 SRD 5.2.1 monsters named; 381 distinct monster slugs, 0 monsters left without a name. One slug has two English spellings (`will-o-wisp`, straight and curly apostrophe); it has one Russian name.
- Search, measured over each built pack with the names joined: see the test; all 6 tests pass.
- `pnpm build-packs` wrote 1 more built names file per pack; `built/srd-2014.json` and `built/srd-2024.json` did not change.
- Names the owner may want to read (not sure they are the common ones): Darkmantle "Даркмантл", Wraith "Привидение", Specter "Спектр", Treant "Трент", Quipper "Квиппер", Merfolk "Мерфолк", Merrow "Мерроу", Pit Fiend "Пит-фиенд", Gray Ooze "Серая слизь", Gibbering Mouther "Бормочущая пасть", Death Dog "Смертельный пёс", Blink Dog "Мерцающая собака", Axe Beak "Топороклюв", Shield Guardian "Щитоносный страж", Shambling Mound "Бредущий холм", Flying Sword "Летающий меч", Rug of Smothering "Удушающий ковёр", Awakened Shrub/Tree "Пробуждённый куст/Пробуждённое дерево", Magmin "Магмин", Sprite "Спрайт", Imp "Имп", Mummy Lord "Повелитель мумий", Troll Limb "Конечность тролля", Tough "Громила", Warrior Infantry "Воин-пехотинец", the lycanthrope forms ("Волк-оборотень (облик волка)" and the like) and the vampire forms ("Вампир (облик тумана)"), Sphinx of Wonder/Lore/Valor "Сфинкс чудес/знаний/доблести", Minotaur of Baphomet "Минотавр Бафомета".
- Technical choice: the source names files are biome-formatted, the built files keep RU-14's one-line form.
- Found, not fixed: nothing outside the hat.
- Changelog: one line.


---

### RU-19 Magic items have Russian names in both SRDs

**Hat:** Name every magic item in Russian
**Depends on:** RU-01, RU-03, RU-14
**Size:** M
**Screen:** No
**SPEC:** §5.2 (`name.ru`), §9 (search finds both names), Appendix B

---

#### 1. Where the code lives

**Main files:** `packages/content/names/ru/srd-2014/item.magic.json` and `packages/content/names/ru/srd-2024/item.magic.json` — new. The built files `packages/content/built/names/ru/<pack>/item.magic.json` are written by `pnpm build-packs`.
- `packages/content/src/build/names.ts` — `readNames` takes the type from the part of the file name before the first dot.
- `packages/content/test/ru-19-magic-item-names.test.ts` — new.

#### 2. What is missing now

No magic item has `name.ru`: 0 of 362 SRD 5.1 and 0 of 308 SRD 5.2.1 (items with `magic` set). Mundane items and magic items are one entity type (`item`), and RU-18 writes `item.json` for the mundane ones, so the magic ones cannot share that file.

#### 3. What it should look like when done

1. Each of the 362 / 308 magic items has a Russian name in its pack's file; the build reports no problem.
2. No two magic items of one pack share a Russian name.
3. Over the built packs, "бездонный мешок", "Кольцо защиты", "плащ защиты", "огненных шаров" and "bag of hold" each find the item in both packs.
4. "ковер-самолет" (е for ё) finds `<pack>:item/carpet-of-flying`.

#### 4. How to do it

Technical choice (ADR 002): the build reads `<type>.<part>.json` as a file of `<type>`, so RU-18 keeps `item.json` and this row writes `item.magic.json`; no two rows write one file. One map of 377 magic item slugs (the union of the two packs) gets one short title each, from the common Russian names players use (terms only, no sentence). An item both packs have gets the same name in both. A family that has a generic entity and variants (Armor, Weapon, Ammunition, Wand of the War Mage) names the generic one with "(+1, +2 или +3)". Both files are written from that one map, formatted with biome, then built.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. With the language set to Russian, the library and search show these names (RU-15).

#### 7. Tests

- `packages/content/test/ru-19-magic-item-names.test.ts` — the build reads `item.magic.json` as type `item`; per pack: the magic item count, every one named in Cyrillic, no repeated name, five queries, the ё query.
- Control values: the counts are measured from the built packs; the names are the row's own draft.

#### 8. Checked against the source

Nothing of a rule is relied on. ttg.club could not be reached from the container and was not used.

#### 9. Not in this ticket

- A magic item's text: the overlay rows (RU-36 to 39, RU-51 to 53).
- Mundane items: RU-18, in `item.json`.

#### 10. Rake check

- Ids are stable: the ids are the packs' own; only names are added.
- Only open content: a name is a short title, no text is copied.
- No tool attribution, no personal name, nothing invisible (checked by a UTF-8 script).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: lint clean (11 existing warnings), typecheck clean, 3984 passed (367 files, after the rebase onto RU-06) + 2 passed (speed), 0 failed, 193.24 s + 4.79 s. `apps/web` is not touched, so no e2e.
- Counts: 362 SRD 5.1 and 308 SRD 5.2.1 magic items named; 377 distinct slugs, 0 left without a name.
- `pnpm build-packs` wrote 1 more built names file per pack; `built/srd-2014.json` and `built/srd-2024.json` did not change.
- The row meets RU-18: both name `item` entities. The fix is the `<type>.<part>.json` file name above. RU-18 should write its file as `item.json` (or any `item.<part>.json` other than `item.magic.json`); the check "an entity of another type than the file's" still holds, and a mundane item named in the magic file is not refused, so each row names only its own part.
- Names the owner may want to read (not sure they are the common ones): Bag of Holding "Бездонный мешок", Apparatus of the Crab "Крабовый аппарат", Periapt "Талисман", Ioun Stone "Камень Иоун", Mantle "Мантия", Robe "Одеяние", Cube of Force "Куб силы", Efficient Quiver "Вместительный колчан", Handy Haversack "Удобный рюкзак", Eyes of Charming "Очарование глаз", Eyes of Minute Seeing "Очки мелкого зрения", Vorpal Sword "Меч-убийца", Defender "Защитник", Dwarven Thrower "Дварфийский метатель", Luck Blade "Клинок удачи", Oathbow "Лук клятвы", Flame Tongue "Пылающий язык", Frost Brand "Ледяной клинок", Sovereign Glue "Верховный клей", Marvelous Pigments "Чудесные краски", Horseshoes of a Zephyr "Подковы зефира", Wand "Палочка", Tome "Том", Manual "Руководство", Brazier "Жаровня", Censer "Кадило", Chime of Opening "Колокольчик открывания", Spell Scroll "Свиток заклинания (N круг)", the feather tokens and figurines ("Перо-жетон: якорь", "Фигурка чудесной силы: бронзовый грифон"), the giant strength items ("Пояс силы холмового великана"), Potion of Healing tiers ("Зелье большого лечения", "превосходного", "высшего"), Dragon Scale Mail "Доспех из чёрной драконьей чешуи", Potion of Healing (2014 common) "Зелье лечения (обычное)", Weapon of Warning "Оружие предупреждения", Mysterious Deck "Таинственная колода".
- Found, not fixed: nothing outside the hat.
- Changelog: one line.

### RU-21 Features have Russian names in both SRDs

**Hat:** Name every feature in Russian
**Depends on:** RU-01, RU-03, RU-14
**Size:** M
**Screen:** No
**SPEC:** §5.2 (`name.ru`), §9 (search finds both names), Appendix B

---

#### 1. Where the code lives

**Main files:** `packages/content/names/ru/srd-2014/feature.json` and `packages/content/names/ru/srd-2024/feature.json` — new. The built files `packages/content/built/names/ru/<pack>/feature.json` are written by `pnpm build-packs`.
- `packages/content/test/ru-21-feature-names.test.ts` — new.

#### 2. What is missing now

No feature has `name.ru`: 0 of 446 SRD 5.1 and 0 of 352 SRD 5.2.1.

#### 3. What it should look like when done

1. Each of the 446 / 352 features has a Russian name in its pack's file; the build reports no problem.
2. One English name has one Russian name, and two different English names never share one.
3. A feature with the same id in both packs and the same English name has the same Russian name in both.
4. Each name agrees with the glossary (RU-02's `checkTerms`).
5. Over the built packs, "второе дыхание", "скрытая атака", "ярость", "дикий облик" and "sneak atta" each find a feature in both packs.

#### 4. How to do it

Technical choice (ADR 002): the 446 + 352 features have 511 distinct English names, built from about 440 short parts (a name, or one part of "A: B (C)"). Each part gets one short title; a name is the parts joined in the same shape. A feature both SRDs have is named the same because the same English name always gets the same Russian one. Spell names used inside feature names agree with RU-16. Files are sorted by id and formatted with biome, then built.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. With the language set to Russian, the library and search show these names (RU-15).

#### 7. Tests

- `packages/content/test/ru-21-feature-names.test.ts` — per pack: the feature count, every one named in Cyrillic, one Russian name per English name and no shared Russian name, `checkTerms` clean, five search queries; across the packs: one name per shared id.
- Control values: the counts are measured from the built packs; the names are the row's own draft.

#### 8. Checked against the source

Nothing of a rule is relied on. ttg.club could not be reached from the container and was not used.

#### 9. Not in this ticket

- A feature's text: the overlay rows (RU-31 to 33, RU-47, 48). Nested texts: RU-60, 61.

#### 10. Rake check

- Ids are stable: only names are added.
- Only open content: a name is a short title, no text is copied.
- No tool attribution, no personal name, nothing invisible (checked by a UTF-8 script).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: lint clean (11 existing warnings), typecheck clean, 4042 passed (371 files) + 2 passed (speed), 0 failed, 163.01 s + 4.41 s. `apps/web` is not touched, so no e2e.
- Counts: 446 SRD 5.1 and 352 SRD 5.2.1 features named; 511 distinct English names, 0 left without a name.
- `pnpm build-packs` wrote 1 more built names file per pack; `built/srd-2014.json` and `built/srd-2024.json` did not change.
- One glossary exception in the test: "Channel Divinity: Turn the Unholy" ("Turn" there is the verb, not the glossary's combat "Turn"). The name is "Изгнание нечестивых".
- Names written to follow the glossary spelling, so the owner may find them stiff: "Мощное использование заклинаний" (Potent Spellcasting), "Создание ячейки заклинаний", "Бой двумя видами оружия", "Непревзойдённый навык".
- Names the owner may want to read (not sure they are the common ones): Action Surge "Всплеск действий", Evasion "Увёртливость", Blindsense "Слепое чутьё", Eldritch Invocation prefix "Воззвание", Dark One's Blessing "Благословение Тёмного", Disciple of Life "Ученик жизни", Overchannel "Сверхканал", Heightened Spell "Утяжелённое заклинание", Signature Spell "Коронное заклинание", Second-Story Work "Работа с верхних этажей", Sneak Attack "Скрытая атака", Thieves' Cant "Воровской жаргон", Tinker "Мастеровой", Roving "Бродяга", Primal Order: Magician "Маг", Land's Stride "Поступь земли", Stroke of Luck "Удар удачи", Powerful Build "Могучее сложение", Perfect Self "Совершенная личность", Retaliation "Ответный удар", Chains of Carceri "Цепи Карцери", Metamagic options ("Бережное", "Дальнее", "Усиленное", "Продлённое", "Утяжелённое", "Ускоренное", "Неприметное", "Сдвоенное заклинание"), "(к6)" dice in names, "ПО" for challenge rating in names, "фт." for feet in names.
- Found, not fixed: nothing outside the hat.
- Changelog: one line.

---

### RU-23 Rules have Russian names in both SRDs, topics included

**Hat:** Name every rule and rule topic in Russian
**Depends on:** RU-01, RU-03, RU-14
**Size:** M
**Screen:** No
**SPEC:** §5.2 (`name.ru`), §9 (search finds both names), Appendix B

---

#### 1. Where the code lives

**Main files:** `packages/content/names/ru/<pack>/rule.json` and `ruleTopic.json` for `srd-2014` and `srd-2024` (4 new source files). The built files `packages/content/built/names/ru/<pack>/rule.json` and `ruleTopic.json` are written by `pnpm build-packs`.
- `packages/content/test/ru-23-rule-names.test.ts` — new.
- No change to `names.ts`: RU-14 reads the file name `rule.json` and `ruleTopic.json` as the entity types `rule` and `ruleTopic`.

#### 2. What is missing now

No rule and no rule topic has `name.ru`: 0 of 146 rules and 17 topics (SRD 5.1), 0 of 275 rules and 16 topics (SRD 5.2.1), measured from the built packs.

#### 3. What it should look like when done

1. Every rule and rule topic has a Russian name in its pack's file; the build reports no problem.
2. One English name has one Russian name, and no two different English names share a Russian one, per pack and type.
3. "труднопроходимая местность", "преимущество и помеха", "продолжительный отдых", "укрытие", "Бонусное действие" and "difficult terr" each find the entity in both packs.

#### 4. How to do it

Technical choice (ADR 002): one map from the English title to the Russian title (about 400 titles) is applied to both packs, so a title the two SRDs share (and a title that repeats inside SRD 5.2.1, such as "Ability Modifier") has one name. Terms come from the glossary (Хиты, Спасбросок, Бонус мастерства, Сложность, Труднопроходимая местность, the conditions, the abilities, the damage words). The files are generated from the map, formatted with biome, then built. The generator is not committed; the source files are the data.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. With the language set to Russian, the library and search show these names (RU-15).

#### 7. Tests

- `packages/content/test/ru-23-rule-names.test.ts` — per pack and type: the counts, every name in Cyrillic, one Russian name per English name and the reverse; per pack: six search queries.
- Control values: the counts are measured from the built packs; the names are the row's own draft.

#### 8. Checked against the source

Nothing of a rule is relied on. ttg.club was not reachable and was not used.

#### 9. Not in this ticket

- A rule's text: the overlay rows (RU-40 to 42, RU-54, RU-55).

#### 10. Rake check

- Ids are stable: the ids are the packs' own; only names are added.
- Only open content: a name is a short title, no text is copied.
- No tool attribution, no personal name, nothing invisible (checked by a UTF-8 script).

#### 11. What came out of it

- Gate: lint clean (11 existing warnings), typecheck clean, `pnpm test`: 371 files, 4039 passed, 0 failed, 156.89 s; speed suite 2 passed, 4.21 s. `apps/web` is not touched, so no e2e.
- Counts: 146 rules and 17 topics (SRD 5.1), 275 rules and 16 topics (SRD 5.2.1) named, 0 left without a name. `built/srd-2014.json` and `built/srd-2024.json` did not change.
- Names the owner may want to read (not sure they are the common ones): Save "Спас" (the glossary gives Saving Throw "Спасбросок", so the short word needed a different one), Bloodied "Окровавленный", Hit Point Dice "Кость хитов", Ready "Подготовка действия", Cast a Spell "Наложение заклинания", Knocking Out a Creature "Лишение существа сознания", Being Prone "Лежание ничком", Dropping Prone "Падение ничком", Going Mad "Впадение в безумие", Impeded Weapons "Ограниченное оружие", Armor Training "Тренировка с доспехами", Utilize "Использование", Study "Изучение", Hazard "Опасность", Encounter "Столкновение", Stat Block "Блок характеристик", Emanation "Эманация", Typical Difficulty Classes "Типичные значения Сл", Roll Two D20s "Бросок двух d20", Adventuring "Приключения", Attunement "Настройка", Nonplayer Character "Неигровой персонаж", Player Character "Персонаж игрока", Hover "Парение", Per Day "В день".
- Found, not fixed: nothing outside the hat.
- Changelog: one line.

---

### RU-18 Mundane items have Russian names in both SRDs

**Hat:** Name every item that is not magic in Russian
**Depends on:** RU-01, RU-03, RU-14
**Size:** S
**Screen:** No
**SPEC:** §5.2 (`name.ru`), §9 (search finds both names), Appendix B

---

#### 1. Where the code lives

**Main files:** `packages/content/names/ru/srd-2014/item.json` and `packages/content/names/ru/srd-2024/item.json` — new. The built files `packages/content/built/names/ru/<pack>/item.json` are written by `pnpm build-packs`.
- `packages/content/test/ru-18-item-names.test.ts` — new.

#### 2. What is missing now

No item that is not magic has `name.ru`: 0 of 237 SRD 5.1 and 0 of 196 SRD 5.2.1 (entities of type `item` with `magic` not set, measured from the built packs).

#### 3. What it should look like when done

1. Each of the 237 / 196 items has a Russian name in its pack's `item.json`; the build reports no problem.
2. No item that is not magic shares its Russian name with another item of its pack, magic items included.
3. An item with the same id in both packs has the same Russian name in both.
4. Each name agrees with the glossary (RU-02's `checkTerms`).
5. Over the built packs, "длинный меч", "длиный меч" (one letter short), "кольчуга", "стеганый доспех" (е for ё), "воровские инструменты", "Факел" and "longsw" each find the item in both packs.

#### 4. How to do it

Technical choice (ADR 002): one map from the item slug to the Russian name. Two slugs that name one thing (`crossbow-light` and `light-crossbow`, `diplomats-pack` and `diplomat-pack`) take one name. An English name "X, y" keeps the noun first in Russian ("Бутылка стеклянная"). Both files are written from the map, formatted with biome, then built. The generator is not committed.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. With the language set to Russian, the library and search show these names (RU-15).

#### 7. Tests

- `packages/content/test/ru-18-item-names.test.ts` — per pack: the count, every one named in Cyrillic, no shared name, `checkTerms` clean, seven search queries; across the packs: one name per shared id.
- Control values: the counts are measured from the built packs; the names are the row's own draft.

#### 8. Checked against the source

Nothing of a rule is relied on. ttg.club was not reached and was not used.

#### 9. Not in this ticket

- A magic item: RU-19, in `item.magic.json`.
- An item's text: the overlay rows.

#### 10. Rake check

- Ids are stable: only names are added.
- Only open content: a name is a short title, no text is copied.
- No tool attribution, no personal name, nothing invisible (checked by a UTF-8 script).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: lint clean (11 existing warnings), typecheck clean, 4095 passed (374 files, after the rebase onto RU-13) + 2 passed (speed), 0 failed, 133.46 s + 3.28 s. `apps/web` is not touched, so no e2e.
- Counts: 237 SRD 5.1 and 196 SRD 5.2.1 items named, 237 and 196 distinct names, 0 left without a name. `built/srd-2014.json` and `built/srd-2024.json` did not change.
- "Small knife" is "Маленький нож", because the glossary check reads "Small" as its size term.
- Names the owner may want to read (a draft, not sure they are the common ones): Quarterstaff "Боевой посох", Greatclub "Палица", Javelin "Метательное копьё", Lance "Длинное копьё", Maul "Молот", Studded Leather "Проклёпанный кожаный доспех", Hide Armor "Шкурный доспех", Half Plate "Полулатный доспех", Ring Mail "Кольчатый доспех", Splint "Наборный доспех", Barding "Конский доспех: …", Ball bearings "Металлические шарики", Caltrops "Калтропы", Block and tackle "Блок и лебёдка", Orb "Сфера", Component pouch "Мешочек с компонентами", Lantern, hooded "Фонарь с заслонкой", Piton "Крюк альпинистский", Spike "Шип железный", Robes "Ряса", Robe "Мантия" (RU-19 also uses "Мантия" for a magic Mantle), Climber's Kit "Набор скалолаза", Mess Kit "Столовый набор", Dungeoneer's Pack "Набор подземелий", Priest's Pack "Набор священника", Supplies and Tools both "Инструменты …", Shawm "Шалмей", Viol "Виола", Longship "Драккар", Keelboat "Килевая лодка", Three-Dragon Ante "Ставка трёх драконов", Burnt Othur Fumes "Пары жжёного отура", Crawler Mucus "Слизь ползуна", Malice "Злоба", Torpor "Оцепенение", Pale Tincture "Бледная настойка", Oil of Taggit "Масло таггита".
- Found, not fixed: the nine "круг" spell scroll names of SRD 5.1, RU-78.
- Changelog: one line.

---

### RU-22 The small rule types have Russian names in both SRDs

**Hat:** Name every entity of the small rule types in Russian
**Depends on:** RU-01, RU-03, RU-14
**Size:** S
**Screen:** No
**SPEC:** §5.2 (`name.ru`), §9 (search finds both names), Appendix B

---

#### 1. Where the code lives

**Main files:** `packages/content/names/ru/<pack>/<type>.json` — new, 12 files for `srd-2014` and 14 for `srd-2024`: `ability`, `skill`, `condition`, `damageType`, `language`, `weaponProperty`, `spellSchool`, `toolKind`, `size`, `creatureType`, `itemRarity`, `areaShape`, and for SRD 5.2.1 also `weaponMastery` and `featCategory`. The built files of the same names are written by `pnpm build-packs`.
- `packages/content/test/ru-22-small-type-names.test.ts` — new.

#### 2. What is missing now

No entity of these types has `name.ru`: 0 of 158 (SRD 5.1) and 0 of 171 (SRD 5.2.1), counted from the built packs.

#### 3. What it should look like when done

1. Each of the 158 / 171 entities has a Russian name; the six abilities also have a Russian abbreviation. The build reports no problem.
2. No two entities of one type and pack share a Russian name; an id present in both packs has one name.
3. Each name and abbreviation agrees with the glossary (RU-02's `checkTerms`).
4. Creature types, sizes, rarities and feat categories are spelled as in the Russian interface files; a tool kind is spelled as the item of the same id (RU-18).
5. "внимательность", "внимателность", "ошеломленный", "нежить", "Некромантия" and "Perception" each find the entity in both packs.

#### 4. How to do it

Technical choice (ADR 002): one map per type from the slug to the name, applied to both packs; a tool kind takes the name of its item. The school of Evocation is "Вызывание", as RU-21's features say it. The files are written from the map, formatted with biome, then built. The generator is not committed.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. With the language set to Russian, the library, the sheet and the search show these names (RU-15).

#### 7. Tests

- `packages/content/test/ru-22-small-type-names.test.ts` — per pack: the counts, Cyrillic, no shared name in a type, `checkTerms` clean for names and abbreviations, the interface spellings, the tool item spellings, six search queries; across the packs: one name per shared id.
- Control values: the counts are measured from the built packs; the names are the row's own draft, the glossary's terms and the interface's spellings.

#### 8. Checked against the source

Nothing of a rule is relied on. ttg.club was not reached and was not used.

#### 9. Not in this ticket

- A small type's text: the overlay rows (RU-43, RU-56).
- Classes, species, backgrounds, feats: RU-20.

#### 10. Rake check

- Ids are stable: only names are added.
- Everything is data: names are joined by id; no code lists an ability or a skill.
- Only open content: a name is a short term, no text is copied.
- No tool attribution, no personal name, nothing invisible (checked by a UTF-8 script).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`: lint clean (11 existing warnings), typecheck clean, 4106 passed (375 files) + 2 passed (speed), 0 failed, 151.25 s + 3.88 s. `apps/web` is not touched, so no e2e.
- Counts: 158 (SRD 5.1) and 171 (SRD 5.2.1) named, 0 left without a name. `built/srd-2014.json` and `built/srd-2024.json` did not change.
- RU-12's interface spellings were checked: the 14 creature types in `libMonsters` (and "Гуманоид" in `libSpecies`) are used unchanged. The type line order "{{type}}, {{sizes}}" needs no change. No new row.
- Names the owner may want to read (a draft, not sure they are the common ones):
  - Languages: Abyssal "Абиссальный", Deep Speech "Глубинная речь", Primordial "Первичный", Sylvan "Сильван", Undercommon "Подземный", Halfling "Полуросличий", Dwarvish "Дварфийский", Common Sign Language "Общий язык жестов".
  - Weapon masteries: Cleave "Рассечение", Graze "Задевание", Nick "Надрез", Push "Толчок", Sap "Ослабление", Slow "Замедление", Topple "Опрокидывание", Vex "Досаждение".
  - Spell schools: Evocation "Вызывание" (another common word is "Воплощение"), Conjuration "Призыв", Abjuration "Ограждение", Enchantment "Очарование".
  - Damage types: Bludgeoning, Piercing, Slashing are adjectives ("Дробящий", "Колющий", "Рубящий"); the others are nouns.
  - Weapon properties: Monk "Монашеское", Reach "Досягаемость", Loading "Перезарядка", Special "Особое".
  - Rarity "Varies" is "Разная"; creature type Fey is "Фея".
  - Condition names are the glossary's adjectives ("Ослеплённый"), and Exhaustion is the noun "Истощение".
- Found, not fixed: nothing outside the hat.
- Changelog: one line.

---

### RU-20 Classes, species, backgrounds, feats have Russian names in both SRDs

**Hat:** Name every class, subclass, species, lineage, background, feat in Russian
**Depends on:** RU-01, RU-03, RU-14
**Size:** S
**Screen:** No
**SPEC:** §5.2 (`name.ru`), §9 (search finds both names), Appendix B

---

#### 1. Where the code lives

**Main files:** `packages/content/names/ru/<pack>/{class,subclass,species,lineage,background,feat}.json` for `srd-2014` and `srd-2024`, new. The built files of the same names under `packages/content/built/names/ru/` are written by `pnpm build-packs`.
- `packages/content/test/ru-20-class-names.test.ts`, new.

#### 2. What is missing now

No entity of these six types has `name.ru`: 0 of 39 in SRD 5.1 and 0 of 78 in SRD 5.2.1.

#### 3. What it should look like when done

1. All 39 / 78 entities have a Russian name; the build reports no problem.
2. Two entities of one type never share a name; a name both SRDs have is the same in both.
3. Each name agrees with the glossary (RU-02's `checkTerms`).
4. An English name that a feature, spell or rule also has reads the same way.
5. "волшебник", "следопт", "тифлинг", "послушник", "борец" and "wizar" each find the entity in both packs.

#### 4. How to do it

Write the names as short titles, agreeing with the spellings RU-21 gave the features of the same things (class names, "Наследие великанов: …", "Гномья родословная: …", "Боевой стиль" feats). Then `pnpm build-packs`.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. With the language set to Russian, the library and search show these names (RU-15).

#### 7. Tests

- `packages/content/test/ru-20-class-names.test.ts`: the counts per type, every name in Cyrillic, no shared name inside a type, `checkTerms` clean, agreement with features, spells and rules, six search queries, one name per shared entity across the packs.
- Control values: the counts are measured from the built packs; the names are the row's own draft.

#### 8. Checked against the source

Nothing of a rule is relied on. ttg.club could not be reached from the container and was not used.

#### 9. Not in this ticket

- A text of these entities: the overlay rows (RU-34, RU-49).
- Feat category names: RU-22.

#### 10. Rake check

- Ids are stable: only names are added.
- Only open content: a name is a short title, no text is copied.
- No tool attribution, no personal name, nothing invisible (checked by a UTF-8 script).

#### 11. What came out of it

- Gate: `pnpm lint && pnpm typecheck && pnpm test`, after the rebase onto RU-13 and RU-18: lint clean (11 existing warnings), typecheck clean, 4106 passed (375 files) + 2 passed (speed), 0 failed, 153.08 s + 3.98 s. `apps/web` is not touched by this row, so no e2e.
- Counts: SRD 5.1: 12 classes, 12 subclasses, 9 species, 4 lineages, 1 background, 1 feat (39). SRD 5.2.1: 12, 12, 9, 24, 4, 17 (78). `built/srd-2014.json` and `built/srd-2024.json` did not change.
- Background "Acolyte" is "Послушник", the same word as the monster Acolyte (RU-17). "Прислужник" is also in common use for the background.
- Names the owner may want to read (not sure they are the common ones): the SRD 5.1 subclasses written as short nouns ("Берсерк", "Знания", "Жизнь", "Земля", "Открытая ладонь", "Преданность", "Драконья родословная", "Исчадие", "Вызывание"); "Покровитель-исчадие", "Вызыватель", "Драконье чародейство"; "Драконий предок: …" (the feature reads "Драконье происхождение", another English name); "Абиссальное", "Хтоническое"; "Облачная прогулка", "Падение холма" and the other giant ancestries (RU-21's spellings); "Легконогий полурослик", "Борец", "Бдительный", "Свирепый атакующий", "Одарённый", "Дар боевой доблести", "Дар странствий между измерениями", "Дар неотразимого натиска", "Дар возвращения заклинаний".
- Found, not fixed: nothing outside the hat.
- Changelog: one line.

---

### RU-08 The app's shell screens read in Russian

**Hat:** The app's shell screens read in Russian
**Depends on:** RU-05, RU-03
**Size:** S
**Screen:** Yes — start, Player, Settings, character list, Sources, Quick rules, Bookmarks, About the app, the sheet's About tab, the undo toast. Layout unchanged.
**SPEC:** §9 (i18n)

---

#### 1. Where the code lives

**Main files:** `apps/web/src/locales/ru/` — `common`, `start`, `player`, `settings`, `characters`, `sections`, `toast`, `bookmarks`, `bookmarkButton`, `notes`, `sources`, `aboutApp`, `about`, `quickRules`, `rulesRule`, `rulesTopic`. Tests: `apps/web/test/ru-08-shell.test.ts` (new), `apps/web/test/ru-05-locale-keys.test.ts`, `apps/web/e2e/settings.spec.ts`.

#### 2. What is missing now

The 16 files are `{}`, so these screens read in English with Russian chosen. Measured: 201 English keys in the 16 files (197 when the row was cut), 0 Russian.

#### 3. What it should look like when done

1. Every English key of the 16 files has a Russian text with the same `{{placeholders}}`.
2. Plural keys have `_one`, `_few`, `_many`, `_other`. The character count keeps `_zero`.
3. RU-02's `checkTerms` reports nothing for any key.
4. No English file changes.

#### 4. How to do it

Write each text from the glossary. A toast names a thing of any gender, so it is worded as "Использовано: {{name}}", with no word that has to agree with the name.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The screens above in Russian when the language is Russian. English does not change.

#### 7. Tests

- `apps/web/test/ru-08-shell.test.ts` — per file: same keys and placeholders, no glossary miss, empty stays empty, no invisible character; the character count for 0, 1, 2, 5, 11, 21, 22.
- `ru-05-locale-keys.test.ts` and `e2e/settings.spec.ts` — changed, see §11.
- Control values: the English files, the glossary and the Russian plural rule.

#### 8. Checked against the source

Nothing to check: no rule and no rules text.

#### 9. Not in this ticket

- The library's other topics: RU-13. The wizard's strings: RU-69.
- The app's name is not in any of these 16 English files, so no string here writes it.

#### 10. Rake check

- No user-facing literal in a component: no component changes.
- Only open content: interface words only.
- Nothing invisible: checked by a UTF-8 script and by the test.

#### 11. What came out of it

- Gate: lint and typecheck clean, `pnpm test`: 378 files, 4189 passed, 0 failed, 148.01 s; speed suite 2 passed, 3.61 s; `pnpm e2e`: 187 passed, 0 failed, 3.7 min, no flake (measured after the last rebase, onto OPS-46).
- 201 English keys, 207 Russian (6 more because Russian has `_few` and `_many` for three counts).
- Differences from §3: none. Four test changes the filled files needed:
  - RU-05's key comparison now accepts a Russian `_zero` where the English family has one, and a new case checks that it refuses one elsewhere. Without it, i18next would say "0 персонажей" where the English says "No characters yet".
  - RU-05's loading test expected `common:back` to fall back to "Back". It now expects "Назад" and checks the fallback on a key made up for the test.
  - `settings.spec.ts` expected the Settings heading and the "Russian" radio to stay English after picking Russian. It now expects the Russian ones.
  - RU-26's `library-original.spec.ts` closed the entry window by the English "Close". It now uses the Russian one.
- Names and terms the owner may want to read (a draft; not sure they are the common ones): Subrace "Подраса", Lineage "Родословная" (as RU-21's feature names have it), DM "Мастер", Squares "Клетки", "I roll myself" "Бросаю свои кости", community packs "общие", Prefer 2014 "Предпочитать 2014", One-time tip "Разовый взнос", Revived "Персонаж возвращён к жизни", Stabilized "Персонаж стабилизирован", "worn changed" "изменено ношение", "attunement changed" "изменена настройка", pact weapon "оружие договора".
- The Russian text addresses the person as "ты", as the files of RU-09 to 12 do.
- Found, not fixed: nothing outside the hat.
- Changelog: one line.
