# Backlog

**The one place a ticket is ticked off.** Order, size and status for every ticket live here and
nowhere else. The expanded tickets live in `docs/tickets/<AREA>_TICKET.md`. How a ticket runs is in
[`README.md`](README.md).

| Column | Meaning |
|---|---|
| **ID** | `<AREA>-<NN>`, never reused. Areas are in [`README.md`](README.md). |
| **Hat** | One phrase, no "and". |
| **Size** | XS up to 1 h · S 1–3 h · M half a day. |
| **Status** | 🔲 not started · 🚧 in work · ✅ with the date · ❌ cancelled with a reason |

**Rows are written when a phase opens, not earlier.** A cut is a first guess: re-cut it when the
work shows it is wrong, and say so in the ticket's §11.

**Notes under a table are for open rows only.** When a row closes, its note is deleted; the
ticket in `docs/archive/tickets/` holds it.

**A phase closes** when all its rows are closed **and** that stage's "Готово, когда" list in
SPEC §12 has been shown true in the chat. The list is not copied here; SPEC §12 owns it.

---

## Phase 0 — The scaffold (SPEC stage 0)

Gate: SPEC §12 stage 0, with the English-only screenshot from ADR 000.

**Closed 2026-09-28.** The gate's proof is in SETUP-09 §11, in
[`docs/archive/tickets/SETUP_TICKET.md`](../archive/tickets/SETUP_TICKET.md).

| ID | Hat | Size | Status |
|---|---|---|---|
| SETUP-01 | An empty pnpm monorepo with the six packages builds and lints | S | ✅ 2026-09-27 |
| SETUP-02 | Vitest and Playwright (Pixel 7) each run one passing test | S | ✅ 2026-09-27 |
| SETUP-03 | CI runs lint, typecheck, test and build on every push to `main` | XS | ✅ 2026-09-27 |
| SETUP-04 | The app shell shows the bottom bar with four empty tabs | S | ✅ 2026-09-27 |
| SETUP-05 | Every visible string goes through an i18next key, enforced by lint | S | ✅ 2026-09-27 |
| SETUP-06 | Dexie opens its database and asks for persistent storage | XS | ✅ 2026-09-28 |
| SETUP-07 | The app installs to the home screen and opens offline | S | ✅ 2026-09-28 |
| SETUP-08 | Every push to `main` deploys to a public link | S | ✅ 2026-09-28 |
| SETUP-09 | `docs/RUNNING.md` and `docs/adr/001-platform.md` exist | XS | ✅ 2026-09-28 |

---

## Phase 1 — Schemas and the engine (SPEC stage 1)

Gate: SPEC §12 stage 1, widened by ADR 004 and ADR 005 — golden tests A, B, B4, C, D, E, F pass;
the made-up test system passes through the core; CI fails if the core imports a system module;
coverage of `engine` and of the fifth-edition module ≥ 90 %; the benchmark is within 10 ms; a
formula cycle stops with a readable message. No UI, no SRD import.

**Closed 2026-10-23.** The gate's proof is in ENG-64 §11, in
[`docs/archive/tickets/ENG_TICKET.md`](../archive/tickets/ENG_TICKET.md).

**The gate's proof.** Since ENG-23 the quality gate runs the gate's checks: the goldens, the
made-up system, the cycle message, coverage and speed in `pnpm test`; the core's imports in `pnpm
lint`. ENG-23 §11 names each check, with its measurement on 2026-10-05. The phase's last row to
close puts that run in its §11, with golden F, and measures "no UI, no SRD import" again.

**Re-cut on 2026-09-30 by OPS-05** (ADR 003, ADR 004, ADR 005), approved by the owner before it was
written. The game-free core comes first, and its compute rows are tested on the made-up test
system. The fifth-edition module follows, as its own package. The table is in work order, which
since the re-cut is not number order. An old row kept its id where its meaning stayed; a part
split off an old row got a new id.

| ID | Hat | Size | Status |
|---|---|---|---|
| **Core** | **schemas** | | |
| ENG-01 | CI fails if `engine` imports React, DOM, Dexie or the network | XS | ✅ 2026-09-30 |
| ENG-02 | The entity base has a core Zod schema, ids included | S | ✅ 2026-09-30 |
| ENG-03 | The core entity types have Zod schemas | S | ✅ 2026-09-30 |
| ENG-04 | Effects, grants, prerequisites have game-free Zod schemas | S | ✅ 2026-09-30 |
| ENG-24 | A system module adds its entity types to the schemas | S | ✅ 2026-10-01 |
| ENG-05 | The content pack has a schema, exported as JSON Schema | S | ✅ 2026-10-01 |
| ENG-06 | The core character document has a schema, with the migration frame | S | ✅ 2026-10-01 |
| ENG-39 | A pack records the schema version of its system's module | S | ✅ 2026-10-01 |
| ENG-25 | Packs are checked as they load into the content index | S | ✅ 2026-10-01 |
| **Core** | **formulas, dice** | | |
| ENG-07 | Formulas evaluate safely, returning the paths they read | M | ✅ 2026-10-01 |
| ENG-08 | Dice notation is rolled, in `d` or `к` | S | ✅ 2026-10-01 |
| ENG-26 | A roll result has the shape the table link will send | XS | ✅ 2026-10-01 |
| **Core** | **compute, tested on the made-up system** | | |
| ENG-27 | The made-up test system exists as core test data | S | ✅ 2026-10-01 |
| ENG-11 | `compute()` gathers every entity a character has, grants included | M | ✅ 2026-10-01 |
| ENG-12 | Stat scores are computed in the base phase | S | ✅ 2026-10-01 |
| ENG-28 | `compute()` runs the derived-value steps a system module supplies | S | ✅ 2026-10-01 |
| ENG-29 | Resource maximums are computed from their formulas | XS | ✅ 2026-10-01 |
| ENG-17 | Derived-phase effects, toggles, overrides apply with a breakdown | M | ✅ 2026-10-01 |
| ENG-18 | A formula cycle stops with a message naming the paths | S | ✅ 2026-10-01 |
| ENG-30 | Tracker actions return a log entry that undoes them | S | ✅ 2026-10-01 |
| ENG-40 | A content key never reads a field every object has | XS | ✅ 2026-10-01 |
| **Fifth edition** | **its own package** | | |
| ENG-31 | The fifth-edition module is a package the core cannot import | XS | ✅ 2026-10-01 |
| ENG-41 | Lint holds the fifth-edition module to the engine's purity rules | XS | ✅ 2026-10-01 |
| ENG-42 | A test holds the module's tsconfig to the language alone | XS | ✅ 2026-10-01 |
| ENG-32 | The fifth-edition entity types have Zod schemas | M | ✅ 2026-10-01 |
| ENG-33 | The fifth-edition part of the character document has a schema | S | ✅ 2026-10-01 |
| ENG-38 | The fifth-edition pack's JSON Schema is published as a file | S | ✅ 2026-10-02 |
| ENG-09 | 2014 fixtures: every SRD entity golden A or C needs | M | ✅ 2026-10-02 |
| ENG-10 | 2024 fixtures: every SRD entity golden B, B4, C or D needs | M | ✅ 2026-10-02 |
| ENG-13 | Check bonuses are computed: modifiers, proficiency, saves, skills, passives | M | ✅ 2026-10-02 |
| ENG-43 | An effect sets the stat a skill uses | S | ✅ 2026-10-02 |
| ENG-14 | Combat numbers are computed: hit points, armor class, initiative, speed | M | ✅ 2026-10-02 |
| ENG-44 | Equipped items count only as the rules allow | S | ✅ 2026-10-02 |
| ENG-45 | Heavy armor's Strength requirement slows its wearer | S | ✅ 2026-10-02 |
| ENG-47 | The person picks which base AC calculation counts | S | ✅ 2026-10-02 |
| ENG-48 | The character's size comes from its species | S | ✅ 2026-10-02 |
| ENG-15 | Spellcasting numbers are computed, multiclass slots included | M | ✅ 2026-10-02 |
| ENG-16 | Weapon attacks are computed, weapon mastery included | M | ✅ 2026-10-02 |
| ENG-49 | A spell or item a grant names that no pack has gives a warning | S | ✅ 2026-10-02 |
| ENG-52 | A roll formula's average is computed, kept dice included | S | ✅ 2026-10-02 |
| ENG-50 | A spell's dice are computed for the character's level | S | ✅ 2026-10-02 |
| ENG-51 | A spell a grant gives with its own stat has its casting numbers | S | ✅ 2026-10-02 |
| ENG-53 | A spell's healing is a roll formula of its own | S | ✅ 2026-10-03 |
| ENG-55 | A spell's damage adds `damage.spell.bonus` | S | ✅ 2026-10-03 |
| ENG-60 | A spell's healing adds what a feature gives it | S | ✅ 2026-10-03 |
| ENG-34 | Advantage, disadvantage, critical hits apply to fifth-edition rolls | M | ✅ 2026-10-03 |
| ENG-19 | The ruleset files hold every 2014/2024 rules difference | M | ✅ 2026-10-02 |
| ENG-46 | Armor worn without training has its edition's penalties | S | ✅ 2026-10-03 |
| ENG-35 | The ability-bonus source is a choice, the rules base by default | S | ✅ 2026-10-03 |
| ENG-56 | A mixed character's starting languages come from one place | S | ✅ 2026-10-03 |
| ENG-54 | The house rule's highest score caps every stat | S | ✅ 2026-10-03 |
| ENG-20 | Damage, healing, slots, concentration change by fifth-edition rules | M | ✅ 2026-10-03 |
| ENG-57 | A spell a grant gives is cast through its own uses | S | ✅ 2026-10-03 |
| ENG-58 | A death save roll changes the character by fifth-edition rules | S | ✅ 2026-10-03 |
| ENG-62 | Dropping to 0 hit points gives the Unconscious condition | S | ✅ 2026-10-03 |
| ENG-65 | Knocking a creature out leaves it unconscious at 1 hit point | S | ✅ 2026-10-03 |
| ENG-63 | Death ends attunement to magic items | XS | ✅ 2026-10-03 |
| ENG-59 | Inspiration is gained or spent up to its maximum | XS | ✅ 2026-10-03 |
| ENG-21 | A rest changes the character by its edition's rules | S | ✅ 2026-10-03 |
| ENG-61 | A long rest lowers a condition's level as its entry says | S | ✅ 2026-10-03 |
| ENG-66 | Coming back to life lowers a condition's level as its entry says | S | ✅ 2026-10-13 |
| ENG-67 | Exhaustion at level 6 makes the character dead | S | ✅ 2026-10-22 |
| ENG-64 | A long rest gives the inspiration a trait names | S | ✅ 2026-10-23 |
| ENG-69 | Dying of exhaustion ends attunement to magic items | S | ✅ 2026-10-22 |
| ENG-36 | Level-up changes the character through an undoable action | S | ✅ 2026-10-02 |
| ENG-22 | Golden E: the homebrew pack from Appendix Д changes character B | S | ✅ 2026-10-02 |
| ENG-68 | A mixed character's ability increases may come from neither side | S | ✅ 2026-10-05 |
| ENG-37 | Golden F: a character mixing both editions passes | M | ✅ 2026-10-05 |
| ENG-23 | The phase 1 gate runs in `pnpm test`: coverage, speed, every golden | S | ✅ 2026-10-05 |

---

## Phase 2 — The character sheet, made by hand (SPEC stage 2)

Gate: SPEC §12 stage 2, as ADR 000 changes it — characters A and B are made in the interface in
at most 5 minutes each and show their SPEC §6.7 values; the e2e scenario "damage while
concentrating → save → undo" passes; every tab has a screenshot at 360×800, in English. No
creation wizard, no homebrew editor. SHEET-60 is the phase's last row: its §11 carries the proof.

**Closed 2026-11-08.** The gate's proof is in SHEET-60 §11, in
[`docs/archive/tickets/SHEET_TICKET.md`](../archive/tickets/SHEET_TICKET.md). ADR 019 decided what the
gate needed (SHEET-85, 86 and 87) and what waits for phases 3 and 4: picking the spells of a class
list, and a person's own timing of the 5 minutes. SHEET-88, found after the gate, is closed too.

**Cut on 2026-10-22 by OPS-29**, before phase 1 closed: ENG-64 is phase 1's last open row, and the
owner asked for rows she can start in parallel chats once it lands. No phase 2 row starts before
phase 1's gate is proved. The rows come from SPEC §12 stage 2 and from the ADRs that put work in
phase 2: ADR 008 (navigation), ADR 009, 010, 011 and 013 (the sheet, dice, descriptions, the home
page) and ADR 015 (the skin layer comes first). Each phase 1 note that named phase 2 is now the
note of the row that takes it. A screen row builds from its boards in `docs/design/mockups/` and
its row in BRIEF Part 5 (OPS-22). It draws the backgrounds, the header, the dock, cards, buttons,
the portrait, the token frame and the dice with `<Slot>` (SHEET-03), and the shape of buttons,
icon buttons, cards, panels, chips, sheets and toasts with `<Part>` (SHEET-04). It moves an
element only with `<Motion>` and a preset (SHEET-05); a motion the presets lack joins
`apps/web/src/theme/motions.ts`, moves only position, size or opacity, and is measured on the
Pixel 7 profile (ADR 015 item 9). BRIEF's prompts
still hold text that later ADRs replaced, so a screen row reads its prompt with the ADRs, and the
ADRs win (OPS-27 §11).

**Running rows at the same time.** The table is in work order. The rows of one wave run in
parallel chats once every row of the waves before it is closed: each row owns files no other row
of its wave touches. Two rows make that possible. SHEET-11 gives every phase 2 screen its route,
an empty page and its own i18n namespace file, and creates empty the shared pieces later rows
fill. SHEET-30 gives each tab of the sheet one empty file per section, and one empty file for each
panel the sheet opens (its §11 lists each file, its row and its namespace). Every chat still edits
`BACKLOG.md`, `SHEET_TICKET.md` and the archive, so the second chat to push rebases, keeps both
sides and runs the gate again (`CLAUDE.md`, the steps). A wave holds at most one row that may
change a stored shape (SHEET-53, SHEET-57, SHEET-76), so two chats never claim one version number.

| Wave | Rows | Starts when |
|---|---|---|
| 1 | SHEET-01, 02, 07, 14, 15, 17, 19 | Phase 1 is closed |
| 2 | SHEET-03, 04, 05, 06, 08, 10, 16, 18, 20, 21, 61 | Wave 1 is closed |
| 3 | SHEET-09, 11, 22, 62, 63, 64 | Wave 2 is closed |
| 4 | SHEET-12, 13, 23, 24, 37, 65, 66, 67 | Wave 3 is closed |
| 5 | SHEET-25, 27, 30, 31, 38, 68 | Wave 4 is closed |
| 6 | SHEET-26, 28, 32, 33, 36, 39, 46, 48, 50, 53, 54, 55, 56 | Wave 5 is closed |
| 7 | SHEET-29, 34, 40, 41, 42, 43, 44, 45, 47, 49, 51, 52, 57, 58 | Wave 6 is closed |
| 8 | SHEET-35, 59, 69, 70, 72, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84 | Wave 7 is closed |
| 9 | SHEET-74 | Wave 8 is closed: it reuses the field SHEET-69 makes for typed faces |
| 10 | SHEET-85, 86, 87 | Wave 9 is closed; found by SHEET-60, needed by the gate (ADR 019) |
| 11 | SHEET-60 | Wave 10 is closed: the gate runs again and closes phase 2 |

| ID | Hat | Size | Status |
|---|---|---|---|
| **Skin layer** | **before the first screen (ADR 015 item 13)** | | |
| SHEET-01 | The base theme's tokens cover every token the mockups use | S | ✅ 2026-10-28 |
| SHEET-02 | Lint fails on a colour, font or animation written in a component | S | ✅ 2026-10-28 |
| SHEET-03 | Screens draw named slots the base theme fills | S | ✅ 2026-10-28 |
| SHEET-04 | Each part takes its style from a fixed menu | M | ✅ 2026-10-29 |
| SHEET-05 | Animations are presets that stop for reduced motion | S | ✅ 2026-10-29 |
| SHEET-06 | The app's fonts ship inside it, each licence read | S | ✅ 2026-10-29 |
| SHEET-67 | A part names its fill slot without a lint finding | XS | ✅ 2026-10-29 |
| **On the device** | **tables, the mini-pack, saved characters** | | |
| SHEET-07 | Phase 2's device tables arrive in one database version | XS | ✅ 2026-10-28 |
| SHEET-08 | The phase 1 fixtures ship as the built-in mini-pack | M | ✅ 2026-10-29 |
| SHEET-09 | Built-in packs load into the content index at start | S | ✅ 2026-10-29 |
| SHEET-10 | Characters are saved on the device, migrated as they open | S | ✅ 2026-10-29 |
| **Navigation** | **ADR 008, ADR 013** | | |
| SHEET-11 | The start page replaces the bottom bar | M | ✅ 2026-10-29 |
| SHEET-12 | The player page shows its six sections | S | ✅ 2026-10-29 |
| SHEET-13 | Settings keep the person's display choices | S | ✅ 2026-10-29 |
| SHEET-68 | Distances can be shown in squares | XS | ✅ 2026-10-29 |
| **Rules the screens need** | **engine and module, no screen** | | |
| SHEET-14 | An unmet prerequisite gives a warning | S | ✅ 2026-10-28 |
| SHEET-15 | Resistances, immunities, vulnerabilities are computed from effects | S | ✅ 2026-10-28 |
| SHEET-16 | Damage applies the character's defenses by its type | S | ✅ 2026-10-29 |
| SHEET-17 | Casting warns of what forbids it | S | ✅ 2026-10-28 |
| SHEET-18 | Attunement past the limit gives a warning | XS | ✅ 2026-10-29 |
| SHEET-19 | Rolling initiative interrupts a knock-out's rest | XS | ✅ 2026-10-28 |
| SHEET-20 | A use's recovery amount is computed with a breakdown | S | ✅ 2026-10-29 |
| SHEET-21 | Every base AC calculation is computed for the pin | S | ✅ 2026-10-29 |
| SHEET-22 | Removing an entity drops what was stored for it | S | ✅ 2026-10-29 |
| SHEET-61 | A condition the character is immune to has no effect | S | ✅ 2026-10-29 |
| SHEET-62 | Gaining the Incapacitated condition ends concentration | XS | ✅ 2026-10-29 |
| SHEET-63 | Attuning two copies of one item gives a warning | XS | ✅ 2026-10-29 |
| SHEET-64 | Exhaustion the character is immune to does not kill | XS | ✅ 2026-10-29 |
| SHEET-65 | Dying ends concentration | XS | ✅ 2026-10-29 |
| SHEET-66 | An effect may set the size to any size the packs hold | S | ✅ 2026-10-29 |
| **Characters** | **the list, the file, the manual form** | | |
| SHEET-23 | An undo toast reverses the last change | S | ✅ 2026-10-29 |
| SHEET-24 | My characters lists the saved characters | S | ✅ 2026-10-29 |
| SHEET-25 | A character's Actions copy, export or delete it | S | ✅ 2026-10-29 |
| SHEET-26 | A character file imports through its checks | S | ✅ 2026-11-03 |
| SHEET-27 | The manual form makes a character | M | ✅ 2026-10-29 |
| SHEET-28 | The manual form's equipment step adds items | S | ✅ 2026-11-03 |
| SHEET-29 | The manual form shows the ability bonus window | S | ✅ 2026-11-04 |
| **The sheet** | **the frame, the tabs, trackers, rolls** | | |
| SHEET-30 | The sheet's frame pins the header above the dock | M | ✅ 2026-10-29 |
| SHEET-31 | An entry's description opens in place | S | ✅ 2026-10-29 |
| SHEET-32 | The Main tab shows every check bonus | S | ✅ 2026-11-03 |
| SHEET-33 | A long press opens a number's breakdown | S | ✅ 2026-11-03 |
| SHEET-34 | A manual edit overrides a number | S | ✅ 2026-11-04 |
| SHEET-35 | The AC breakdown pins its base calculation | XS | ✅ 2026-11-04 |
| SHEET-36 | The choices badge opens every pending choice | M | ✅ 2026-11-03 |
| SHEET-37 | Rolls are kept in the roll log | S | ✅ 2026-10-29 |
| SHEET-38 | The dice panel rolls any formula fairly | M | ✅ 2026-10-29 |
| SHEET-39 | Tapping a number rolls it in the roll dialog | M | ✅ 2026-11-03 |
| SHEET-40 | The number pad changes the hit points | M | ✅ 2026-11-04 |
| SHEET-41 | Concentration shows until it ends | XS | ✅ 2026-11-04 |
| SHEET-42 | Conditions are set from the sheet | S | ✅ 2026-11-04 |
| SHEET-43 | The death saves tracker follows a dying character | S | ✅ 2026-11-04 |
| SHEET-44 | The Combat tab lists the attacks | S | ✅ 2026-11-04 |
| SHEET-45 | The Rest frames show what comes back | M | ✅ 2026-11-04 |
| SHEET-46 | The Spells tab shows the slot grid | M | ✅ 2026-11-03 |
| SHEET-47 | The cast panel casts a spell | M | ✅ 2026-11-04 |
| SHEET-48 | The Features tab groups features by source | M | ✅ 2026-11-03 |
| SHEET-49 | The Turn tab lists actions by timing | S | ✅ 2026-11-04 |
| SHEET-50 | The Gear tab equips items | M | ✅ 2026-11-03 |
| SHEET-51 | Coins change by quick steps | XS | ✅ 2026-11-04 |
| SHEET-52 | Custom entries are added as free text | S | ✅ 2026-11-04 |
| SHEET-53 | The About tab shows the origin details | S | ✅ 2026-11-03 |
| SHEET-54 | The Notes tab keeps free text | XS | ✅ 2026-11-03 |
| SHEET-55 | Inspiration is tracked as stars | S | ✅ 2026-11-03 |
| SHEET-56 | The portrait makes a round token | S | ✅ 2026-11-03 |
| SHEET-57 | Custom sections hold the person's own lists | S | ✅ 2026-11-04 |
| SHEET-58 | The sheet's "⋯" menu opens the character's actions | S | ✅ 2026-11-04 |
| SHEET-59 | The change history lists the last 50 changes | S | ✅ 2026-11-04 |
| SHEET-60 | The phase 2 gate is shown on golden characters made by hand | M | ✅ 2026-11-08 |
| SHEET-69 | The roll dialog counts the faces a person types | S | ✅ 2026-11-04 |
| SHEET-70 | The header keeps the class line whole beside the choices badge | XS | ✅ 2026-11-04 |
| SHEET-71 | The undo toast shows above an open panel | XS | ✅ 2026-11-04 |
| SHEET-72 | The number pad takes a damage type and a critical hit | S | ✅ 2026-11-04 |
| SHEET-73 | A key closes the panel on top, not every panel | XS | ✅ 2026-11-04 |
| SHEET-74 | A hit die takes the faces a person typed | S | ✅ 2026-11-04 |
| SHEET-75 | A long attribution line wraps in a description | XS | ✅ 2026-11-04 |
| SHEET-76 | The Turn tab lists feats and once-per-turn timings | S | ✅ 2026-11-04 |
| SHEET-77 | A disabled button looks different from an enabled one | XS | ✅ 2026-11-04 |
| SHEET-78 | A second context menu on the same number opens its breakdown | XS | ✅ 2026-11-04 |
| SHEET-79 | A skill's stat is overridden from the sheet | S | ✅ 2026-11-04 |
| SHEET-80 | A custom entry is edited after it is added | S | ✅ 2026-11-04 |
| SHEET-81 | The toast stops covering the round buttons | XS | ✅ 2026-11-04 |
| SHEET-82 | The toast goes after its time once Undo was tapped | XS | ✅ 2026-11-04 |
| SHEET-83 | The roll dialog names an attack by its own name | XS | ✅ 2026-11-04 |
| SHEET-84 | The packs hold every damage type of the SRD | S | ✅ 2026-11-04 |
| SHEET-85 | Current hit points follow a pick that raises the maximum | S | ✅ 2026-11-08 |
| SHEET-86 | The Spells tab shows how many spells are prepared and how many cantrips are known | S | ✅ 2026-11-08 |
| SHEET-87 | The SHEET-11 route test waits for the back arrow before it measures it | XS | ✅ 2026-11-08 |
| SHEET-88 | Current hit points stay inside the maximum when a pick is taken back | XS | ✅ 2026-11-11 |

---

## Phase 3 — The SRDs and the library (SPEC stage 3)

**Closed 2026-12-07.** The gate's proof is in CONT-62 §11, in
[`docs/archive/tickets/CONT_TICKET.md`](../archive/tickets/CONT_TICKET.md). The "one command" line holds in two steps; CONT-233 makes it one.

Gate: SPEC §12 stage 3, as ADR 000 changes it (the Russian overlays go to the Russian phase) and as
OPS-35 reads it: the import repeats with one command, every entity passes the schema and the counts
equal the source's; every feature of levels 1 to 5 is mechanized or marked `manual: true`; a typo
search ("fireb") finds Fireball; the About screen carries both SRDs' attribution. The "огнен" line
of the stage's list needs Russian names, so it moves to the Russian phase with them. CONT-62 is the
phase's last row: its §11 carries the proof.

**Cut on 2026-11-08 by OPS-35**, before phase 2 closed: SHEET-85, 86 and 87 and then SHEET-60 are
its last rows (ADR 019), and the owner asked for rows she can start in parallel chats. No phase 3
row starts before phase 2's gate is proved. The rows come from SPEC §12 stage 3, §3, §6.8, §7.3 and
§9 (search), and from the ADRs that put work in phase 3: ADR 003, 009, 010, 011, 012, 013 and 014. A
screen row builds from its boards in `docs/design/mockups/` and its row in BRIEF Part 5 (P7 Library
and an entry's card, P17 Player page), with `<Slot>`, `<Part>` and `<Motion>` as phase 2's rows do.
This cut is a first guess, as the sizes are: a row the work shows is wrong is re-cut, and its §11
says so.

**Running rows at the same time.** The rows of one wave run in parallel chats once every row of the
waves before it is closed (`PROMPTS.md` prompt 8 runs several in one chat). Each row owns files no
other row of its wave touches: an importer is one file in `packages/content/src/import/` (CONT-04
creates them empty); a mechanics file is one `packages/content/mechanics/<pack>/<type>/<slug>.json`
for one entity, so two class rows never meet; a topic's list and a window are files CONT-03 creates
empty. Every chat still edits `BACKLOG.md`, `CONT_TICKET.md` and the archive, so the second chat to
push rebases, keeps both sides and runs the gate again (`CLAUDE.md`, the steps). Two things a wave
holds at most one of: a row that edits the fifth-edition schemas and so the published JSON Schema
(CONT-05 in wave 1, CONT-06 in wave 2), and a row that claims a database version (CONT-02).
Mechanics rows check in their §8 what each SRD says before they write an effect, and what a
multiclass does with it (ENG-29: two `resource` grants of one key give one resource, with the
highest maximum; uses that add up are an effect `add` on `resources.<key>.max`).

| Wave | Rows | Starts when |
|---|---|---|
| 1 | CONT-01 to 05 | Phase 2 is closed (SHEET-60) |
| 2 | CONT-06 to 19, 63 to 67 | Wave 1 is closed |
| 3 | CONT-20 to 59, 68 to 70, 72 to 73 | Wave 2 is closed |
| 4 | CONT-60 to 61, 71 | Wave 3 is closed |
| 5 | CONT-62 | Wave 4 is closed |

| ID | Hat | Size | Status |
|---|---|---|---|
| CONT-01 | One command fetches the import source at a pinned commit | S | ✅ 2026-11-11 |
| CONT-02 | Phase 3's device tables arrive in one database version | XS | ✅ 2026-11-11 |
| CONT-03 | Every phase 3 screen has its own empty file | S | ✅ 2026-11-11 |
| CONT-04 | The import frame maps both SRDs' entries to our ids | S | ✅ 2026-11-11 |
| CONT-05 | The fifth-edition schemas hold the SRD values found so far | M | ✅ 2026-11-11 |
| CONT-06 | Monsters have an entity type | S | ✅ 2026-11-11 |
| CONT-07 | Spells are imported from both SRDs | M | ✅ 2026-11-11 |
| CONT-08 | Classes are imported with their subclasses | M | ✅ 2026-11-11 |
| CONT-09 | Species are imported with their subraces | S | ✅ 2026-11-11 |
| CONT-10 | Backgrounds are imported from both SRDs | S | ✅ 2026-11-11 |
| CONT-11 | Feats are imported from both SRDs | S | ✅ 2026-11-11 |
| CONT-12 | Equipment is imported from both SRDs | M | ✅ 2026-11-11 |
| CONT-13 | Magic items are imported from both SRDs | S | ✅ 2026-11-11 |
| CONT-14 | The small rule types are imported from both SRDs | S | ✅ 2026-11-11 |
| CONT-15 | The rules chapters are imported as rules with topics | M | ✅ 2026-11-11 |
| CONT-16 | The build merges hand-written mechanics into the imports by id | S | ✅ 2026-12-02 |
| CONT-17 | Search finds a name by prefix, case, accent or typo | M | ✅ 2026-12-02 |
| CONT-18 | The library page lists one topic under a search field | M | ✅ 2026-12-03 |
| CONT-19 | An entry opens in a floating window over its list | M | ✅ 2026-12-03 |
| CONT-20 | Monsters are imported from both SRDs | M | ✅ 2026-12-04 |
| CONT-21 | The import's entry counts match the sources | S | ✅ 2026-12-04 |
| CONT-22 | The Barbarian's levels 1 to 5 have mechanics in both SRDs | S | ✅ 2026-12-03 |
| CONT-23 | The Bard's levels 1 to 5 have mechanics in both SRDs | M | ✅ 2026-12-03 |
| CONT-24 | The Cleric's levels 1 to 5 have mechanics in both SRDs | M | ✅ 2026-12-03 |
| CONT-25 | The Druid's levels 1 to 5 have mechanics in both SRDs | M | ✅ 2026-12-03 |
| CONT-26 | The Fighter's levels 1 to 5 have mechanics in both SRDs | S | ✅ 2026-12-03 |
| CONT-27 | The Monk's levels 1 to 5 have mechanics in both SRDs | S | ✅ 2026-12-03 |
| CONT-28 | The Paladin's levels 1 to 5 have mechanics in both SRDs | M | ✅ 2026-12-03 |
| CONT-29 | The Ranger's levels 1 to 5 have mechanics in both SRDs | M | ✅ 2026-12-03 |
| CONT-30 | The Rogue's levels 1 to 5 have mechanics in both SRDs | S | ✅ 2026-12-03 |
| CONT-31 | The Sorcerer's levels 1 to 5 have mechanics in both SRDs | M | ✅ 2026-12-03 |
| CONT-32 | The Warlock's levels 1 to 5 have mechanics in both SRDs | M | ✅ 2026-12-03 |
| CONT-33 | The Wizard's levels 1 to 5 have mechanics in both SRDs | M | ✅ 2026-12-03 |
| CONT-34 | The 2014 races have mechanics | S | ✅ 2026-12-03 |
| CONT-35 | The 2024 species have mechanics | S | ✅ 2026-12-03 |
| CONT-36 | The backgrounds have mechanics | S | ✅ 2026-12-04 |
| CONT-37 | The feats have mechanics | S | ✅ 2026-12-03 |
| CONT-38 | The spells that give features have mechanics | M | ✅ 2026-12-04 |
| CONT-39 | The magic items with effects have mechanics | M | ✅ 2026-12-04 |
| CONT-40 | The conditions have mechanics | S | ✅ 2026-12-03 |
| CONT-41 | The device keeps the search index | S | ✅ 2026-12-03 |
| CONT-42 | Entry text links a word to its entry or rule | M | ✅ 2026-12-04 |
| CONT-43 | The Spells topic lists its spells by level with filters | M | ✅ 2026-12-03 |
| CONT-44 | A spell's window lists who can cast it in each ruleset | S | ✅ 2026-12-04 |
| CONT-45 | The Classes topic opens a class with its level table | M | ✅ 2026-12-03 |
| CONT-46 | The Species topic lists species or races by ruleset | S | ✅ 2026-12-03 |
| CONT-47 | The Backgrounds topic lists its entries | S | ✅ 2026-12-03 |
| CONT-48 | The Feats topic lists its entries | S | ✅ 2026-12-03 |
| CONT-49 | The equipment topics list their entries | M | ✅ 2026-12-04 |
| CONT-50 | The Magic items topic lists its entries | S | ✅ 2026-12-04 |
| CONT-51 | The Conditions topic lists its entries | XS | ✅ 2026-12-04 |
| CONT-52 | The Monsters topic lists its entries | M | ✅ 2026-12-04 |
| CONT-53 | Quick rules show their topics as cards | M | ✅ 2026-12-03 |
| CONT-54 | A Quick rules topic or rule opens in a floating window | M | ✅ 2026-12-04 |
| CONT-55 | A bookmark is kept from an entry's window | S | ✅ 2026-12-04 |
| CONT-56 | The Bookmarks page lists the person's bookmarks | S | ✅ 2026-12-04 |
| CONT-57 | The Sources page lists every book with its license | S | ✅ 2026-12-04 |
| CONT-58 | A ruleset switch hides the other edition's entries | S | ✅ 2026-12-04 |
| CONT-59 | The About screen shows both SRDs' attribution | S | ✅ 2026-12-04 |
| CONT-60 | Every feature of levels 1 to 5 is mechanized or marked manual | S | ✅ 2026-12-05 |
| CONT-61 | The built-in packs are the full SRDs | M | ✅ 2026-12-06 |
| CONT-62 | The phase 3 gate is shown on the built packs | M | ✅ 2026-12-07 |
| CONT-233 | One pnpm command writes the built packs from the fetched source | XS | ✅ 2026-12-08 |
| CONT-63 | A spell grant takes its casting stat from the person's pick | S | ✅ 2026-12-02 |
| CONT-64 | A choice's filter keeps what the character is proficient with | S | ✅ 2026-12-02 |
| CONT-65 | A spell's growth and healing fields reach the cast panel's dice | M | ✅ 2026-12-03 |
| CONT-66 | A feat taken twice has choices of its own for each take | S | ✅ 2026-12-02 |
| CONT-67 | A magic weapon counts as the weapon it is a kind of | S | ✅ 2026-12-02 |
| CONT-68 | The key and proficiency helpers live in the import frame | S | ✅ 2026-12-03 |
| CONT-69 | Alignments and poisons have a place in the packs | S | ✅ 2026-12-04 |
| CONT-70 | The item schema holds the equipment values the import left out | M | ✅ 2026-12-03 |
| CONT-71 | The schemas hold the class and background values the imports left out | M | ✅ 2026-12-04 |
| CONT-72 | SRD 5.2.1's spell areas and the damages the source lists no field for are imported | M | ✅ 2026-12-03 |
| CONT-73 | SRD 5.2.1's rules chapters are imported as rules with topics | M | ✅ 2026-11-11 |
| CONT-74 | The cast panel casts a granted spell with its grant's stat | S | ✅ 2026-12-02 |
| CONT-75 | The rogue's martial weapons follow SRD 5.2.1's text | S | ✅ 2026-12-03 |
| CONT-76 | A spell that raises the hit point maximum changes the character's maximum | S | ✅ 2026-12-05 |
| CONT-77 | A choice between two bundles of features has a place in a pack (SRD 5.2.1's Divine Order) | M | ✅ 2026-12-05 |
| CONT-78 | A spell's damage can be one of several, repeat on a later turn, or grow in two dice | M | ✅ 2026-12-05 |
| CONT-79 | Song of Rest's extra healing joins a short rest's Hit Dice | S | ✅ 2026-12-05 |
| CONT-80 | A feature can spend a spell slot to regain one use of a resource | S | ✅ 2026-12-04 |
| CONT-81 | An effect can name every skill or every stat at once | M | ✅ 2026-12-04 |
| CONT-82 | A weapon names its ammunition and a bundle its container | S | ✅ 2026-12-04 |
| CONT-83 | A spell list picked at each long rest is a choice a pack can say (SRD 5.2.1's Circle of the Land Spells) | M | ✅ 2026-12-05 |
| CONT-84 | A language the source lists no entry for has a place in the pack (SRD 5.1's Druidic) | S | ✅ 2026-12-05 |
| CONT-85 | A choice can name its list and still keep only what the character is proficient with (SRD 5.2.1's Scholar) | S | ✅ 2026-12-04 |
| CONT-86 | A bonus to damage can be limited to one spell, a school or a damage type | M | ✅ 2026-12-05 |
| CONT-87 | A spell a feature gives can be cast at will, or once with a Pact slot | M | ✅ 2026-12-05 |
| CONT-88 | Eldritch Invocations are a choice with the class table's count | M | ✅ 2026-12-05 |
| CONT-89 | Extra Attack sets how many attacks the Attack action makes | M | ✅ 2026-12-05 |
| CONT-90 | A choice's filter can keep the skills that lack Expertise | S | ✅ 2026-12-05 |
| CONT-91 | A fighting style's off-hand damage and a terrain's doubled proficiency have a path | M | ✅ 2026-12-05 |
| CONT-92 | Sorcery points can be gained from a slot, turned into a slot, and regained on a short rest up to a limit | M | ✅ 2026-12-05 |
| CONT-93 | A spell save DC or attack effect can name one class's spells | S | ✅ 2026-12-04 |
| CONT-94 | A feature adds to the attack or damage of one chosen weapon, or of a hit that spends a slot | M | ✅ 2026-12-05 |
| CONT-95 | A choice of spells can name another class's list (SRD 5.2.1's Blessed Warrior) | S | ✅ 2026-12-05 |
| CONT-96 | A feature can make the character immune to a disease (SRD 5.1's Divine Health) | S | ✅ 2026-12-05 |
| CONT-97 | A check's one-off die has a path: Tactical Mind's 1d10 is a switch in the roll dialog (the heal and the move are CONT-155 and CONT-156) | M | ✅ 2026-12-05 |
| CONT-98 | A feature's skill choice and a rage's Strength check have a path (SRD 5.2.1's Primal Knowledge) | S | ✅ 2026-12-05 |
| CONT-99 | An effect can be limited to Strength attacks, and a feature can give advantage against the character | M | ✅ 2026-12-04 |
| CONT-100 | A spell's window shows its range, casting time, components and duration | S | ✅ 2026-12-04 |
| CONT-101 | A spell's school and class show their pack's names, not their keys | S | ✅ 2026-12-04 |
| CONT-102 | The library's search field shows one clear button, not two | XS | ✅ 2026-12-04 |
| CONT-103 | A trait can give a sense, a Fly Speed and a larger carrying capacity | M | ✅ 2026-12-04 |
| CONT-104 | A cantrip a trait gives can be replaced after a long rest | S | ✅ 2026-12-05 |
| CONT-105 | A Monk with only a shield gets Armor Class from it, or the reason is written | XS | ✅ 2026-12-05 |
| CONT-106 | The epic boons have mechanics | S | ✅ 2026-12-05 |
| CONT-107 | A feat's choice keeps to one list and its uses count per take | S | ✅ 2026-12-05 |
| CONT-108 | A trait's tool proficiency that the source lists becomes a grant (the Rock Gnome's Tinker) | XS | ✅ 2026-12-05 |
| CONT-109 | A check about one thing can add double the proficiency bonus (Stonecunning, Artificer's Lore) | S | ✅ 2026-12-04 |
| CONT-110 | A feature's extra damage dice have a path: Sneak Attack and Cunning Strike | M | ✅ 2026-12-05 |
| CONT-111 | A proficiency choice can offer a skill or a tool, and SRD 5.1 has Thieves' Cant | S | ✅ 2026-12-05 |
| CONT-112 | Rolls made against a creature and automatic failures have a path (the conditions' attack, critical-hit and save rules) | M | ✅ 2026-12-04 |
| CONT-113 | A library card's second line can name pack entries (a background's skills) | XS | ✅ 2026-12-04 |
| CONT-114 | Settings opens the About screen, with thanks to ITS Theme and the support links | S | ✅ 2026-12-04 |
| CONT-115 | The library, search and Quick rules leave out the books switched off on Sources | S | ✅ 2026-12-04 |
| CONT-116 | A monster keeps its gear and the spells its spellcasting names | S | ✅ 2026-12-05 |
| CONT-117 | The golden characters' Versatile pick uses the real import's part name | XS | ✅ 2026-12-06 (covered by CONT-61, 70ec1cf) |
| CONT-118 | Quick rules' rules get icons by key | S | ✅ 2026-12-04 |
| CONT-119 | A resource's recovery can be a roll, and a spell can cost several charges (the staffs and wands) | M | ✅ 2026-12-05 |
| CONT-120 | An item can make a speed at least a value, and the Goggles of Night give a sense | S | ✅ 2026-12-04 |
| CONT-121 | A magic weapon or armor of "any" base, or of one of two, takes the base the person picks | M | ✅ 2026-12-05 |
| CONT-122 | The 2024 magic items that are one entity with a table, and the 2014 Dragon Scale Mail colors, have mechanics | M | ✅ 2026-12-05 |
| CONT-123 | A spell's effects count while its switch is on | M | ✅ 2026-12-04 |
| CONT-124 | Casting a spell turns its switch on, and a rest or the end of concentration turns it off | M | ✅ 2026-12-04 |
| CONT-125 | A spell keeps the subclasses that have it | S | ✅ 2026-12-05 |
| CONT-126 | Search leaves out the copy of an entry that the preferred edition does not have | S | ✅ 2026-12-04 |
| CONT-127 | The Quick rules page draws the topic and rule windows its cards and bookmarks open | S | ✅ 2026-12-04 |
| CONT-141 | The sheet shows the senses and the carrying capacity, and warns past the limit | S | ✅ 2026-12-04 |
| CONT-129 | A starting-equipment item keeps the note the SRD prints after it | S | ✅ 2026-12-06 |
| CONT-130 | The library names the class a prerequisite's level belongs to | S | ✅ 2026-12-04 |
| CONT-131 | A speed path holds a jump distance and an encumbered speed (Boots of Striding and Springing) | S | ✅ 2026-12-06 |
| CONT-142 | A weapon attack can use another stat and another damage die (Shillelagh) | M | ✅ 2026-12-05 |
| CONT-139 | The About screen's Support section says "Coming soon" while no support link is set (the links moved to CONT-184, after launch) | XS | ✅ 2026-12-05 |
| CONT-140 | The Sources e2e test waits for the switch's saved value before it leaves the page | XS | ✅ 2026-12-04 |
| CONT-143 | The Prefer 2014 e2e test waits for the saved setting before it checks the library list | XS | ✅ 2026-12-05 |
| CONT-144 | The roll dialog shows a situational bonus and adds it when the person switches it on (Stonecunning, Artificer's Lore, Dueling) | S | ✅ 2026-12-04 |
| CONT-145 | The sheet shows what a condition does to attacks against the character, and a save or check that fails on its own | S | ✅ 2026-12-05 |
| CONT-146 | Prone's attack rule has a switch for the attacker's distance | S | ✅ 2026-12-05 |
| CONT-148 | The Rest panel asks for the Song of Rest roll and shows it | S | ✅ 2026-12-05 |
| CONT-149 | A short rest takes the Song of Rest roll of a friendly Bard who is not on the sheet | S | ✅ 2026-12-06 |
| CONT-150 | A feature rerolls low damage dice and spends a reaction to cut a hit (SRD 5.1's Great Weapon Fighting and Protection) | M | ✅ 2026-12-05 |
| CONT-151 | A roll dialog's switch for a hit's added dice is shown only when the character can use it, names the damage type, and spends the slot | M | ✅ 2026-12-05 |
| CONT-152 | A hit's effect has a path: Cunning Strike's save and condition, Uncanny Dodge's halving, Steady Aim's Speed 0 | M | ✅ 2026-12-06 |
| CONT-153 | SRD 5.2.1's Druidic Warrior is two Druid cantrips the Ranger learns instead of a fighting style feat | S | ✅ 2026-12-06 |
| CONT-154 | A feature's "instead of" alternative is one choice, not two pending choices | S | ✅ 2026-12-06 |
| CONT-155 | A feature's use heals: Second Wind rolls 1d10 plus the Fighter level and the hit points come back | M | ✅ 2026-12-06 |
| CONT-156 | A feature lets the character move without provoking: Tactical Shift and Remarkable Athlete's half-Speed move | S | ✅ 2026-12-06 |
| CONT-157 | A choice of "another" proficiency leaves out what the character already has, without dropping its own pick (Primal Knowledge's skill) | S | ✅ 2026-12-06 |
| CONT-158 | The cast panel rolls a spell's damage options, its later damage and an option's growth, and the Library card lists them | M | ✅ 2026-12-06 |
| CONT-203 | The spell window lists a spell's growth by slot level (its `scaling`) beside its damage rows | S | ✅ 2026-12-06 |
| CONT-159 | Elemental Affinity adds Charisma to damage of the character's chosen type (SRD 5.1's draconic ancestry, SRD 5.2.1's own choice) | M | ✅ 2026-12-06 |
| CONT-204 | Elemental Affinity of SRD 5.1 can be switched on for 1 sorcery point: resistance to the ancestor's damage type for 1 hour | S | ✅ 2026-12-06 |
| CONT-215 | A switch can spend a resource when turned on and end after a time: Elemental Affinity's 1 sorcery point and 1 hour (found by CONT-204) | M | ✅ 2026-12-06 |
| CONT-216 | The full SRD 5.2.1 pack's feats say their `activation`, so the Turn tab lists Savage Attacker as once per turn and Alert and Defense as always on | S | ✅ 2026-12-06 |
| CONT-217 | Devil's Sight and Lessons of the First Ones of SRD 5.2.1 have mechanics (found by CONT-207) | M | ✅ 2026-12-06 |
| CONT-219 | SRD 5.2.1's pact weapon has a bond: Pact of the Blade, Thirsting Blade, Devouring Blade, Eldritch Smite and Lifedrinker act on it (split from CONT-217) | M | ✅ 2026-12-06 |
| CONT-224 | The pact weapon's damage type is a choice: Pact of the Blade lets the bonded weapon deal Necrotic, Psychic or Radiant damage or its own (split from CONT-219) | S | ✅ 2026-12-06 |
| CONT-225 | Eldritch Smite spends a Pact Magic slot and Lifedrinker a Hit Point Die from the roll dialog (split from CONT-219) | S | ✅ 2026-12-07 |
| CONT-220 | SRD 5.2.1's Eldritch Spear and Repelling Blast act on one chosen cantrip: a longer range, a push (split from CONT-217) | S | ✅ 2026-12-06 |
| CONT-221 | SRD 5.2.1's Eldritch Mind gives Advantage on the Constitution save that keeps Concentration (split from CONT-217) | S | ✅ 2026-12-06 |
| CONT-222 | SRD 5.2.1's Improved Blessed Strikes and Improved Elemental Fury (Potent Spellcasting) have effects: temporary hit points on a Cleric cantrip hit, +300 feet of range on a Druid cantrip (split from CONT-208) | M |✅ 2026-12-06 |
| CONT-160 | A damage bonus follows a chosen cantrip or option: SRD 5.2.1's Agonizing Blast, Blessed Strikes and Elemental Fury | M | ✅ 2026-12-06 |
| CONT-161 | SRD 5.2.1's Two-Weapon Fighting feat adds the ability modifier to the off-hand attack's damage | XS | ✅ 2026-12-06 |
| CONT-162 | A spell can make a weapon magical and change a weapon roll's stat in its mode and its Rage bonus (Shillelagh's rest) | S | ✅ 2026-12-06 |
| CONT-163 | The cast panel's hint for a spell a feature gives tells what that feature spends: nothing, a use, or a use and a Pact slot | XS | ✅ 2026-12-06 |
| CONT-164 | SRD 5.2.1's Great Weapon Fighting feat treats a 1 or 2 on a two-handed or versatile melee weapon's damage die as a 3 | S | ✅ 2026-12-06 |
| CONT-165 | A roll record keeps the faces a reroll replaced, and a switch is offered only for a weapon with the property it names | M | ✅ 2026-12-06 |
| CONT-166 | Magic Initiate's two cantrips come from one list, and a second take names a different list | S | ✅ 2026-12-06 |
| CONT-167 | A feat's choice can be a skill or a tool proficiency (SRD 5.2.1's Skilled) | S | ✅ 2026-12-06 |
| CONT-170 | A staff's charge cost can grow with the level a spell is cast at (Cure Wounds, the upcast Fireball) | S | ✅ 2026-12-06 |
| CONT-171 | The sheet rolls a staff's dawn recovery, shows its roll, and rolls the d20 when the last charge goes | M | ✅ 2026-12-06 |
| CONT-206 | A staff's last-charge die is rolled once: the sheet remembers it was rolled until a charge is back | S | ✅ 2026-12-06 |
| CONT-202 | The cast panel asks for the level of a staff's cast, and shows the charges it will cost (Cure Wounds 1 to 4, the upcast Fireball 5 to 9) | S | ✅ 2026-12-06 |
| CONT-214 | The cast panel shows the spell's dice at the level picked for a staff cast, not at its own level | S | ✅ 2026-12-06 |
| CONT-172 | The Druid's Primal Order (SRD 5.2.1) is a choice between two bundles | S | ✅ 2026-12-06 |
| CONT-173 | A pick that a long rest made swappable has a button to swap it, and a High Elf can start with Prestidigitation | S | ✅ 2026-12-06 |
| CONT-174 | The Druid's Nature's Ward and the Monk's Purity of Body (SRD 5.1) give their immunities: disease as a note, poison as a damage and a condition immunity | S | ✅ 2026-12-06 |
| CONT-175 | A pick of an `entity` grant can be swapped after a long rest (SRD 5.2.1's Circle of the Land Spells picks a land again at each long rest) | S | ✅ 2026-12-06 |
| CONT-176 | The Circle of the Land's lands give their spells of Druid levels 7 and 9, and Natural Recovery has its once-per-long-rest use | S | ✅ 2026-12-06 |
| CONT-177 | A raised hit point maximum can be ended by hand, and the sheet says it is raised | S | ✅ 2026-12-06 |
| CONT-178 | The Ioun Stones of Awareness and Mastery have effects in both rulesets | S | ✅ 2026-12-06 |
| CONT-179 | The kinds of SRD 5.2.1's Potion of Giant Strength and Potion of Resistance are items, and a drunk potion's effect lasts its hour | M | ✅ 2026-12-06 |
| CONT-180 | A Pact slot can pay a hit's added dice (Divine Smite of a Paladin who is also a Warlock) | S | ✅ 2026-12-06 |
| CONT-181 | The damage result lists the dice of a hit by damage type | S | ✅ 2026-12-06 |
| CONT-182 | The other magic weapons and armors that name a base item take the base the person picks | S | ✅ 2026-12-06 |
| CONT-195 | Shield +N, Shield of Missile Attraction and Ammunition +N take the shield or ammunition the person picks | S | ✅ 2026-12-06 |
| CONT-196 | Mithral Armor takes away the Strength requirement and the stealth disadvantage of the armor it is made of | S | ✅ 2026-12-06 |
| CONT-212 | A damage resistance can name the kind of attack it holds against, and Shield of Missile Attraction gives its resistance to ranged weapon attacks | S | ✅ 2026-12-06 |
| CONT-213 | An ammunition's bonus counts in the attack of the weapon that fires it: Ammunition +1 to +3 | S | ✅ 2026-12-06 |
| CONT-198 | The roll log shows the faces a reroll replaced (CONT-165 keeps them in the record) | XS | ✅ 2026-12-06 |
| CONT-199 | The sheet shows the move without provoking (`speed.shift`, CONT-156) beside the Speed for a character that has it | S | ✅ 2026-12-06 |
| CONT-200 | SRD 5.1's Ioun Stone of Awareness (you can't be surprised) has an effect | S | ✅ 2026-12-07 |
| CONT-226 | An ammunition's bonus makes the attack magical, and every fitting equipped ammunition is considered, not only the first (found by CONT-213) | S | ✅ 2026-12-07 |
| CONT-227 | SRD 5.1's Evasion pick of the Hunter's Superior Hunter's Defense has mechanics (found by CONT-211) | S | ✅ 2026-12-07 |
| CONT-228 | The cast panel's temporary hit points of Improved Blessed Strikes reach the sheet; Produce Flame keeps range Self, as the SRD 5.2.1 PDF says (found by CONT-222) | S | ✅ 2026-12-07 |
| CONT-229 | SRD 5.1's Stand Against the Tide (a pick of the Hunter's Superior Hunter's Defense) has mechanics (split from CONT-227) | S | ✅ 2026-12-07 |
| CONT-231 | A feature the table settles (a reaction on another creature's attack) is marked as such, not as a manual feature not yet built (split from CONT-229) | S | ✅ 2026-12-07 |
| CONT-230 | The Rogue's and the Monk's Evasion of both SRDs use `damage.taken.evasion` (found by CONT-227) | S | ✅ 2026-12-07 |
| CONT-232 | The header shows that a character cannot be surprised (`init.cannotBeSurprised`, CONT-200) under the initiative, with its breakdown (found by CONT-200) | XS | ✅ 2026-12-07 |
| CONT-201 | The sheet shows a jump line (long, high, the 30-foot leap) and the heavily-encumbered disadvantage is rolled | S | ✅ 2026-12-06 |
| CONT-183 | SRD 5.2.1's Eldritch Invocations are entities, and the Warlock's pick lists them | M | ✅ 2026-12-06 |
| CONT-186 | A reaction takes a number off the damage the character takes (Deflect Missiles, Deflect Attacks, Slow Fall) | S | ✅ 2026-12-06 |
| CONT-187 | Preserve Life's pool of hit points is divided among the creatures it heals | S | ✅ 2026-12-06 |
| CONT-188 | Colossus Slayer adds 1d8 to a hit on a creature below its hit point maximum, once a turn | S | ✅ 2026-12-06 |
| CONT-189 | The 33 mechanized features no test names get a test of their own | M | ✅ 2026-12-06 |
| CONT-190 | A number in the roll dialog's "On a hit" line opens its breakdown | S | ✅ 2026-12-06 |
| CONT-191 | The e2e specs that count list entries run on the full SRD packs, and the second build goes | M | ✅ 2026-12-06 |
| CONT-192 | The two built packs load apart from the first screen, so the first frame is not held by 4 MB of JSON | M | ✅ 2026-12-06 |
| CONT-218 | The Ranged guard e2e of CONT-212 finds its switch on the full packs | XS | ✅ 2026-12-06 |
| CONT-194 | A feature's heal honours "I roll myself": the Features tab's use-and-heal button counts the faces the person types | S | ✅ 2026-12-06 |
| CONT-197 | A feature can cast one prepared spell without a slot, so the Druid's Natural Recovery (SRD 5.2.1) casts a circle spell free; the Short Rest slot recovery is split into CONT-223 | M | ✅ 2026-12-06 |
| CONT-223 | The sheet gives back spent spell slots on a Short Rest, up to a level budget: SRD 5.2.1's Natural Recovery (half the Druid level, rounded up, no slot of level 6 or more) and Arcane Recovery (found by CONT-197) | M | ✅ 2026-12-06 |
| CONT-207 | SRD 5.2.1's 28 Eldritch Invocation options have no mechanics: the spells they let a Warlock cast, Agonizing Blast's Charisma bonus, the Pact weapons and the other effects are text only | M | ✅ 2026-12-06 |
| CONT-208 | SRD 5.2.1's Divine Strike and Primal Strike (extra weapon-hit dice, 2d8 from the Improved level) have mechanics; the temporary hit points and the longer range of the Improved features are split into CONT-222 (found by CONT-160) | M | ✅ 2026-12-06 |
| CONT-205 | The Combat tab marks an attack whose weapon is magical (`AttackShown.magical`, Shillelagh in SRD 5.1) and names its damage type as the sheet computes it | XS | ✅ 2026-12-06 |
| CONT-209 | The Heavy weapon property reads the swapped stat: a weapon whose attack stat an effect changed (Shillelagh) is judged Heavy by that stat, not the weapon kind's | S | ✅ 2026-12-06 |
| CONT-210 | SRD 5.2.1's Agonizing Blast can be picked again for a different cantrip, and a pick is limited to cantrips the character knows | S | ✅ 2026-12-06 |
| CONT-211 | SRD 5.1's Superior Hunter's Defense (Hunter, level 15) has mechanics; it repeats Uncanny Dodge's text and is beyond the level 5 the mechanics reach | S | ✅ 2026-12-06 |
| CONT-185 | A spell's school or class the entry's own pack lacks is named by another installed pack | M | ✅ 2026-12-05 |
| CONT-147 | The "book switched off" e2e test in library.spec.ts waits for the setting to be saved before it checks the list | XS | ✅ 2026-12-05 |
| CONT-132 | The Prefer-edition e2e waits for the setting to be saved before it opens the library | XS | ✅ 2026-12-04 |

- **CONT-222** — split from CONT-208: the Cleric's Improved Blessed Strikes gives, when a Cleric cantrip damages a creature, Temporary Hit Points equal to twice the Wisdom modifier to a creature within 60 feet; the Druid's Improved Elemental Fury adds 300 feet to the range of a Druid cantrip with a range of 10 feet or more. Neither has a path in the engine: no effect gives hit points on a cast, and a spell card reads its range from the spell alone. Build the path (a cantrip-range bonus the cast panel reads; a temporary-hit-points offer after a cantrip hit), then the two effects on the options of Blessed Strikes and Elemental Fury. Both apply only with the Potent Spellcasting pick.
- **CONT-232** — found by CONT-200: the path `init.cannotBeSurprised` was in `Computed` with a breakdown, but no screen showed it (§11 of CONT-200). The row adds one line under the header's stats row, only for a character that has it; a long press opens the breakdown.
- **CONT-185** — the owner's yes (2026-12-05) to the question CONT-101 §9 left open: when a spell's own pack lacks its school or class, the name comes from the other installed packs, the own pack first. A key found nowhere still reads `Missing: <key>`. No schema change.
- **CONT-128** — found by CONT-115: `main.tsx` calls `syncEntityIndex` with every installed pack, so the `entityIndex` rows of a book switched off on Sources are kept, and a switch changing later does not resync them. Pass the packs in use and resync when a switch changes. Nothing reads the rows yet.
- **CONT-63..67** — found by CONT-05 (§11 there). It made the fields; no engine code reads them yet,
  and a field the engine ignores gives a quiet wrong number, so each row is wave 2 and comes before
  the mechanics row that writes data in its field (CONT-22 to 33, 37, 38).

---
## After launch — frozen rows, not cancelled

Rows the owner has frozen until the app is launched. No phase gate waits for them.

| ID | Hat | Size | Status |
|---|---|---|---|
| CONT-184 | The About screen's support links are set to the owner's URLs | XS | 🔲 after launch |
| CONT-193 | SRD 5.1's OGL 1.0a notice and Section 15, if the owner gets the publisher's OGL file | S | 🔲 after launch |

- **CONT-184** — split off CONT-139, found by CONT-114: `apps/web/src/config/support.ts` holds `patreon` and `tips`, both unset because the owner has no Patreon yet (her answer, 2026-12-05: the links can be added after launch). The row sets the URLs she gives (a stop for her) and changes nothing else: CONT-139 built the "Coming soon" line and CONT-114 the link, and `cont-139-support-coming-soon.test.tsx` already proves a set URL opens in a new tab.
- **CONT-193** — found by CONT-61 (ADR 024): the publisher's SRD 5.1 document has no OGL text and no Section 15. If the owner gets the OGL file of SRD 5.1 from the publisher, the row adds both texts, read from it, to the pack's license metadata and the Sources screen. Moved here from phase 3 on the owner's answer (2026-12-06, "Move it after launch"), as CONT-139 moved CONT-184: it no longer holds phase 3 open. The row is moved, not cancelled.

---

## Phase RU — The Russian phase (ADR 000)

Gate: ADR 000 item 3 and the line phase 3 moved here. The interface has Russian locale files, the
glossary check passes, every SRD text has a Russian overlay (a draft translation, SRD 5.1 and SRD
5.2.1, CC-BY-4.0), and the typo search "огнен" finds Fireball by its Russian name (SPEC §12 stage
3, as ADR 000 and OPS-35 change it). RU-71 is the phase's last row: its §11 carries the proof, in
the chat: a screenshot of the main screen in Russian at 360x800, "огнен" finds Fireball, the
interface has no English left on the screens built so far, and every overlay passes its check.

**Cut on 2026-12-08 by OPS-43**, when phase 3 was closed and phase 4 (`WIZ`) was running in another
chat. The phase runs in parallel with phase 4. The rows come from ADR 000, ADR 003, ADR 004, ADR
024, SPEC §9, §5.7 (the locale overlay) and Appendix B (the starting glossary). This cut is a first
guess, as the sizes are: a row the work shows is wrong is re-cut, and its §11 says so.

**What was measured for the cut** (a script over `packages/content/built` and `apps/web/src/locales/en`,
2026-12-08):
- Interface: 55 English locale files, 1510 keys. No Russian file, no language setting, no `ru`
  in `supportedLngs` yet (`i18n/index.ts` has `en` only; `settings.ts` has no language).
- Built packs: `srd-2014` has 2058 entities, `srd-2024` has 2076. **No entity has `name.ru`**, so
  today no Russian name is searchable. No code reads a locale overlay yet.
- Entities per type, SRD 5.1 / SRD 5.2.1: spell 319 / 339, monster 334 / 341, feature 446 / 352,
  magic item 362 / 308, other item 237 / 196, class 12 / 12, subclass 12 / 12, species 9 / 9,
  lineage 4 / 24, background 1 / 4, feat 1 / 17, rule 146 / 275, rule topic 17 / 16, and the small
  types (ability, skill, condition, damage type, language, weapon property, school, tool kind, size,
  creature type, rarity, area shape; 2024 adds weapon mastery and feat category) 158 / 171.
- English text to translate: 1,268,805 characters in SRD 5.1 and 992,464 in SRD 5.2.1 (names,
  texts and nested texts of every entity; 930,803 and 720,055 of them are the entities' own `text`).
  **A row's size follows its English characters: S up to about 50,000, M up to about 100,000**.
  The groups below are measured, not guessed: spells by level, features by the class that grants
  them, magic items by rarity, monsters by challenge rating, rules by topic.
- The engine's search already finds a Russian name: a probe over one entity named
  `{ en: 'Fireball', ru: 'Огненный шар' }` gave one hit for each of "огнен", "Огненный",
  "огненый шар" (a slip), "шар огненный" and "fireb". So the search needs data, not code. A
  Russian-only slip the probe misses is a row's finding, never an engine edit in this phase.
- Four things the cut had to work around, each in the row that meets it:
  - `entityKeySchema` is camelCase, so an overlay cannot key a nested text (a monster's
    `traits[].text`, a spell's `components.m`, a feature's `grants[].label`). RU-58.
  - The overlay has no field for "draft" (SPEC §9 `translation: 'machine'`) and carries only the core's
    `schemaVersion` (found by ENG-39). RU-58.
  - 24 lines in `apps/web/src` read `.en` of a name or a title (22 of them `name.en ?? name.ru`), so a Russian name would not show. RU-15 (and RU-69
    for the wizard's).
  - A Russian text is a changed copy of a CC-BY text, and ADR 024 says no other attribution regarding
    Wizards goes into a pack. RU-57.

**Running rows next to phase 4.** Phase 4 (`WIZ`) is built by another director. The rules of the cut:
- A row of this phase touches only: `apps/web/src/locales/ru`, the language setting, the lazy
  overlay loader and the places that show a name or a text, the glossary, the Russian names and
  overlay files in `packages/content`, the build step that writes them, and their tests. It
  **never edits a wizard screen (`apps/web/src/pages/create/`), the engine, or a rule**.
- A phase 4 row adds English keys freely and owes no Russian key. The key test of RU-05 must not fail
  a phase 4 commit: until RU-70, "an English key with no Russian one" is only reported (the app falls
  back to English); a Russian key with no English one, or a placeholder that differs, fails at
  once. RU-70 makes the first one fail too.
- The wizard's own strings are **not** translated now. RU-69 is filed for them and is not run in this
  phase's waves. RU-70 sweeps only the keys that exist when it runs.
- The fifth-edition schema slot is phase 4's. **RU-58 is the only NEEDS-SCHEMA row.** It edits
  `packages/schema/src/pack.ts` and the published JSON Schema, it sits in its own lane (S), and it
  starts only when no `WIZ` row that edits `packages/schema`, `packages/system-5e/src/system.ts`,
  the pack JSON Schema or `FIFTH_EDITION_SCHEMA_VERSION` is 🚧 in this file. It reads
  `FIFTH_EDITION_SCHEMA_VERSION`; it does not change it. The language setting (RU-04) is a row of
  the `settings` table keyed by its name (SHEET-07), so it needs no schema edit.
- **RU-57 is the only row with a licence question** ("STOP-OWNER: licence"): the wording of the line
  that says a Russian text is a translation is the owner's (ADR 024).
- Russian text is written from the glossary (SPEC Appendix B and RU-01, RU-03). ttg.club is a
  reference for Russian terms only: no text from it, from dnd5e.wikidot.com, dnd2024.wikidot.com or any
  book is copied. An overlay is a translation of the SRD text in the pack; a row that finds it needs
  another source of Russian text stops with "STOP-OWNER: licence" and does not cut around it.

**Lanes.** The rows of a lane marked "in order" run one after another; a lane marked "free" holds
rows that each own their files, so they need no order. Different lanes run at the same time.

| Lane | Rows | Order | Files the lane owns (no other lane edits them) |
|---|---|---|---|
| G, glossary | RU-01, 02, 03 | in order | `packages/content/glossary.ru.json`, `packages/content/src/glossary/`, `packages/content/test/ru-glossary*.test.ts` |
| I, interface setup | RU-04, 05, 06, 07 | in order | `apps/web/src/i18n/` (the new `namespaces.ru.ts`, the dice and plural helpers), `apps/web/src/settings/`, `apps/web/src/pages/SettingsPage.tsx`, `apps/web/src/main.tsx`, `apps/web/src/shared/dice.ts`, `DicePanel.tsx`, `RollDialog.tsx`, and the 55 files RU-05 creates in `apps/web/src/locales/ru/` (empty `{}`) |
| U, interface files | RU-08 to 13 | free | each row fills its own `locales/ru/<ns>.json` files, named in its note, and no other file |
| N, names | RU-14, then RU-16 to 23 | RU-14 first, then free | `packages/content/src/build/names.ts` (RU-14); one `packages/content/names/ru/<pack>/<type>.json` per row and the built file of that same name (no two rows write one file) |
| A, app screens | RU-15, 25, 26, 57, 59 | in order | `apps/web/src/library/`, `quickRules/`, `sheet/names.ts`, `pages/CharactersPage.tsx`, `pages/QuickRulesPage.tsx`, `pages/AboutPage.tsx`, `pages/SourcesPage.tsx`, `content/descriptions.ts`, `content/packs.ts`, `shared/Description.tsx` |
| O, overlays | RU-24, then RU-27 to 56, then RU-60 to 68 | RU-24 first, then free | `packages/content/src/overlay/` (RU-24, RU-59 after it); one `packages/content/overlays/ru/<pack>/<group>.json` per row and its one built file `packages/content/built/ru/<pack>/<group>.json` |
| S, schema | RU-58 | alone | `packages/schema/src/pack.ts`, the published `schema/5e/` JSON Schema, the overlay migration and its test |

Two shared-file rules, written into RU-14 and RU-24 so a wave never meets one file: **a built
Russian file is one per source file**, never one merged file that every row rewrites, and **no
manifest lists them** (the loader finds them with `import.meta.glob`). `built/srd-2014.json` and
`built/srd-2024.json` are not rewritten by any row of this phase unless RU-14 shows it must be, and
then only RU-14 does it. Every chat still edits `BACKLOG.md`, `docs/tickets/RU_TICKET.md` and the
archive, so the second chat to push rebases, keeps both sides, and runs the
gate again (`CLAUDE.md`, the steps).

**Waves.** A wave starts when the one before it is closed. RU-69 is in no wave.

| Wave | Rows | Starts when |
|---|---|---|
| 1 | RU-01, 04, 14, 24 | Phase 3 is closed (it is) |
| 2 | RU-02, 03, 05, 15, 25 | Wave 1 is closed |
| 3 | RU-06, 07, 08 to 13, 16 to 23, 26 | Wave 2 is closed |
| 4 | RU-27 to 43 (SRD 5.1 overlays), RU-57 | Wave 3 is closed |
| 5 | RU-44 to 56 (SRD 5.2.1 overlays) | Wave 4 is closed |
| 6 | RU-58 (NEEDS-SCHEMA) | Wave 5 is closed, and no `WIZ` row that edits the schemas is 🚧 |
| 7 | RU-59, 60, 61, 62 to 68 (the monsters and the nested texts) | Wave 6 is closed |
| 8 | RU-70 (the sweep) | Wave 7 is closed |
| 9 | RU-71 (the gate) | Wave 8 is closed |

**Depends on** (a row not named waits for nothing but its wave): RU-02 and 03: RU-01. RU-05: RU-04.
RU-06, 07: RU-05. RU-08 to 13: RU-05, 03. RU-15: RU-04, 14. RU-16 to 23: RU-01, 03, 14. RU-25: RU-04, 24.
RU-26: RU-05, 25. RU-27 to 56: RU-02, 03, 24. RU-57: RU-26. RU-58: RU-24. RU-59: RU-25, 26, 58.
RU-60 to 68: RU-02, 03, 24, 58. RU-69: RU-05 and phase 4 closed. RU-70: RU-05 to 13, 15, 26, 57, 59.
**RU-71: every row from RU-01 to RU-68 and RU-70** (not RU-69).

| ID | Hat | Size | Status |
|---|---|---|---|
| RU-01 | The glossary file exists, with its schema, seeded from the starting terms | S | ✅ 2026-12-08 |
| RU-02 | A check reports a glossary term translated two ways | M | ✅ 2026-12-08 |
| RU-03 | The glossary holds the rules terms the SRD texts use most | S | ✅ 2026-12-08 |
| RU-04 | The person picks the language in Settings | S | ✅ 2026-12-08 |
| RU-05 | The interface reads Russian files with an English fallback | M | ✅ 2026-12-08 |
| RU-06 | A shown number takes its Russian plural, unit label or decimal comma | S | ✅ 2026-12-08 |
| RU-07 | A roll shows the die as к in Russian | S | ✅ 2026-12-08 |
| RU-08 | The app's shell screens read in Russian | S | ✅ 2026-12-29 |
| RU-09 | The sheet's core panels read in Russian | M | ✅ 2026-12-08 |
| RU-10 | The dice, rest, turn, cast panels read in Russian | M | ✅ 2026-12-08 |
| RU-11 | The sheet's lists read in Russian | M | ✅ 2026-12-08 |
| RU-12 | The library's main topics read in Russian | M | ✅ 2026-12-08 |
| RU-13 | The library's other topics read in Russian | M | ✅ 2026-12-29 |
| RU-14 | The build merges Russian names into the entities by id | S | ✅ 2026-12-08 |
| RU-15 | Names show in the chosen language outside the wizard | S | ✅ 2026-12-08 |
| RU-16 | Spells have Russian names in both SRDs: "огнен" finds Fireball | M | ✅ 2026-12-08 |
| RU-17 | Monsters have Russian names in both SRDs | M | ✅ 2026-12-08 |
| RU-18 | Mundane items have Russian names in both SRDs | S | ✅ 2026-12-29 |
| RU-19 | Magic items have Russian names in both SRDs | M | ✅ 2026-12-08 |
| RU-20 | Classes, species, backgrounds, feats have Russian names in both SRDs | S | ✅ 2026-12-29 |
| RU-21 | Features have Russian names in both SRDs | M | ✅ 2026-12-29 |
| RU-22 | The small rule types have Russian names in both SRDs | S | ✅ 2026-12-29 |
| RU-23 | Rules have Russian names in both SRDs, topics included | M | ✅ 2026-12-29 |
| RU-24 | Overlay source files are built into Russian overlay files, checked | M | ✅ 2026-12-08 |
| RU-25 | An opened entry reads its Russian overlay, loaded on demand | M | ✅ 2026-12-08 |
| RU-26 | An entry has a show-original switch, an untranslated one an EN badge | S | ✅ 2026-12-29 |
| RU-27 | SRD 5.1 spells of levels 0 to 2 have a Russian overlay | M | ✅ 2026-12-29 |
| RU-28 | SRD 5.1 spells of levels 3 to 4 have a Russian overlay | M | ✅ 2026-12-29 |
| RU-29 | SRD 5.1 spells of levels 5 to 6 have a Russian overlay | M | ✅ 2026-12-29 |
| RU-30 | SRD 5.1 spells of levels 7 to 9 have a Russian overlay | M | ✅ 2026-12-29 |
| RU-31 | SRD 5.1 features of the Barbarian to the Fighter have a Russian overlay | S | ✅ 2026-12-29 |
| RU-32 | SRD 5.1 features of the Monk to the Wizard have a Russian overlay | S | ✅ 2026-12-29 |
| RU-33 | SRD 5.1 features no class grants have a Russian overlay | M | ✅ 2026-12-29 |
| RU-34 | SRD 5.1 classes, species, background, feat have a Russian overlay | S | 🔲 |
| RU-35 | SRD 5.1 mundane items have a Russian overlay | S | ✅ 2026-12-29 |
| RU-36 | SRD 5.1 magic items of common, uncommon, artifact or varies rarity have a Russian overlay | M | 🔲 |
| RU-37 | SRD 5.1 rare magic items have a Russian overlay | M | ✅ 2026-12-29 |
| RU-38 | SRD 5.1 very rare magic items have a Russian overlay | M | 🔲 |
| RU-39 | SRD 5.1 legendary magic items have a Russian overlay | S | ✅ 2026-12-29 |
| RU-40 | SRD 5.1 rules of abilities, actions, combat, movement have a Russian overlay | M | 🔲 |
| RU-41 | SRD 5.1 rules of damage, hit points, conditions, spellcasting have a Russian overlay | M | 🔲 |
| RU-42 | SRD 5.1 rules of environment, equipment, appendix, origins have a Russian overlay | M | ✅ 2026-12-29 |
| RU-43 | SRD 5.1 small rule types have a Russian overlay | S | 🔲 |
| RU-44 | SRD 5.2.1 spells of levels 0 to 2 have a Russian overlay | M | 🔲 |
| RU-45 | SRD 5.2.1 spells of levels 3 to 5 have a Russian overlay | M | 🔲 |
| RU-46 | SRD 5.2.1 spells of levels 6 to 9 have a Russian overlay | M | 🔲 |
| RU-47 | SRD 5.2.1 features the classes grant have a Russian overlay | M | 🔲 |
| RU-48 | SRD 5.2.1 features no class grants have a Russian overlay | M | 🔲 |
| RU-49 | SRD 5.2.1 classes, species, backgrounds, feats have a Russian overlay | S | 🔲 |
| RU-50 | SRD 5.2.1 mundane items have a Russian overlay | S | ✅ 2026-12-29 |
| RU-51 | SRD 5.2.1 magic items of common, uncommon, artifact or varies rarity have a Russian overlay | M | 🔲 |
| RU-52 | SRD 5.2.1 rare magic items have a Russian overlay | M | 🔲 |
| RU-53 | SRD 5.2.1 very rare or legendary magic items have a Russian overlay | M | 🔲 |
| RU-54 | SRD 5.2.1 rules of abilities, actions, combat, movement have a Russian overlay | M | ✅ 2026-12-29 |
| RU-55 | SRD 5.2.1 rules of damage, hit points, glossary, spells, the rest have a Russian overlay | M | 🔲 |
| RU-56 | SRD 5.2.1 small rule types have a Russian overlay | S | ✅ 2026-12-29 |
| RU-57 | The About screen says a Russian text is a translation of the SRD | S | 🔲 |
| RU-58 | The overlay's stored shape names its status, its module version, its nested texts | M | 🔲 |
| RU-59 | A built overlay carries its draft status, which the entry window shows | S | 🔲 |
| RU-60 | SRD 5.1 nested short texts have a Russian overlay | S | 🔲 |
| RU-61 | SRD 5.2.1 nested short texts have a Russian overlay | S | 🔲 |
| RU-62 | SRD 5.1 monsters of challenge rating below 1 have a Russian overlay | M | 🔲 |
| RU-63 | SRD 5.1 monsters of challenge rating 1 to 4 have a Russian overlay | M | 🔲 |
| RU-64 | SRD 5.1 monsters of challenge rating 5 to 10 have a Russian overlay | M | 🔲 |
| RU-65 | SRD 5.1 monsters of challenge rating 11 or more have a Russian overlay | M | 🔲 |
| RU-66 | SRD 5.2.1 monsters of challenge rating 2 or less have a Russian overlay | M | 🔲 |
| RU-67 | SRD 5.2.1 monsters of challenge rating 3 to 7 have a Russian overlay | M | 🔲 |
| RU-68 | SRD 5.2.1 monsters of challenge rating 8 or more have a Russian overlay | M | 🔲 |
| RU-69 | The wizard's screens read in Russian | M | 🔲 filed — do not run before phase 4 closes |
| RU-70 | Every interface key that exists has a Russian text | S | 🔲 |
| RU-71 | The Russian phase's gate is shown | S | 🔲 |
| RU-72 | The navigation e2e waits for the back arrow's box before measuring it | XS | 🔲 |
| RU-73 | A library list row's summary reads its Russian overlay | S | 🔲 |
| RU-74 | The glossary check finds a term's singular and plural variants | S | 🔲 |
| RU-75 | A breakdown name composed from path words reads in Russian word order | S | 🔲 |
| RU-76 | The two sheet e2e tests that failed once in a full run wait for their own state | XS | 🔲 |
| RU-77 | A library list row and its formula values show the die as к in Russian | S | 🔲 |
| RU-78 | The magic spell scrolls of SRD 5.1 name a spell level with the glossary term | XS | 🔲 |
| RU-79 | The app joins the built Russian names to the entries | S | 🔲 |
| RU-80 | The rule window and the sheet's descriptions show the EN badge and the show-original switch | S | 🔲 |
| RU-81 | The entry window's properties box keeps its height under a long text | XS | 🔲 |
| RU-82 | The glossary lists the case forms a translation needs | XS | 🔲 |
| RU-83 | The typos in the SRD 5.1 spell texts of levels 5 and 6 are checked against the source | XS | 🔲 |
| RU-84 | The typos in the SRD 5.1 spell texts of levels 0 to 2 are checked against the SRD | S | 🔲 |
| RU-85 | The typos in the SRD 5.1 feature texts no class grants are checked against the SRD | XS | 🔲 |
| RU-86 | The slips in the SRD 5.1 spell texts of levels 7 to 9 are checked against the source | XS | 🔲 |
| RU-87 | The slips in the SRD 5.1 rare magic item texts are checked against the source | XS | 🔲 |
| RU-88 | The Russian name of the Ring of Thunder Resistance uses the glossary's word for Thunder | XS | 🔲 |
| RU-89 | The slips in the SRD 5.1 rule texts of equipment and traps are checked against the source | XS | 🔲 |
| RU-90 | The slips in the SRD 5.1 feature texts of the Barbarian to the Fighter are checked against the source | XS | 🔲 |
| RU-91 | The slips in the SRD 5.1 feature texts of the Monk to the Wizard are checked against the source | XS | 🔲 |
| RU-92 | The slips in the SRD 5.1 legendary magic item texts are checked against the source | XS | 🔲 |
| RU-93 | The Russian names of the four elemental command rings use one case form | XS | 🔲 |
| RU-94 | The slips in the SRD 5.2.1 rule texts of abilities, actions, combat, movement are checked against the source | S | 🔲 |
| RU-95 | The Russian names of the SRD 5.2.1 rules write the die with к | XS | 🔲 |
| RU-96 | The changelog's format block closes before the entries | XS | 🔲 |
| RU-97 | The slips in the SRD 5.2.1 mundane item texts are checked against the source | XS | 🔲 |
| RU-98 | The slips in the SRD 5.1 spell texts of levels 3 to 4 are checked against the source | XS | 🔲 |
| RU-99 | The Russian name of Use an Object uses the glossary's word for Object | XS | 🔲 |
| RU-100 | The SRD 5.2.1 condition texts have no import slips | XS | 🔲 |

- **RU-74** — found by RU-03: the check matches one English term plus `s`/`es`, so "Hit Point" (49 uses in SRD 5.2.1)
  and "Hit Die" (29 uses) are not found by the entries "Hit Points" and "Hit Dice". An entry for each
  would give one Russian spelling to two English terms, which `glossaryConflicts` reports. The row lets an
  entry list English variants, and the check and the conflict check read them. Edits `src/glossary/` only.
- **RU-75** — found by RU-09: `pathName` in `apps/web/src/sheet/breakdown.ts` joins the words of a path in
  the order `pathParts` gives them, so the Russian reads "Сила модификатор" where "Модификатор Силы" is
  right. The row measures every composed name in Russian (`word.*` keys, `pathParts`), then fixes the
  join or gives the words a Russian order through the locale. It does not edit the engine.
- **RU-76** — found by RU-09: in two full `pnpm e2e` runs on this row (no app code changed, Russian files
  only), `sheet.spec.ts` "SHEET-59 the change history lists the last changes…" failed once and "SHEET-71 the
  undo toast shows above an open panel…" failed once (`Set Exhaustion to level 2` not found in the dialog
  within 30 s); both passed alone at once. The row finds the race and waits for the state, never retries.
- **RU-77** — found by RU-07: the library topics print a formula value as stored (`1d8` of a weapon, a monster's hit point formula, a spell's scaling), so Russian shows `d`. The row passes those values through RU-07's `shownDice` (`apps/web/src/i18n/dice.ts`). Edits `apps/web/src/library/` only.
- **RU-78** — found by RU-18: nine names in `names/ru/srd-2014/item.magic.json` say "(1 круг)" to "(9 круг)", and the glossary gives Level = "Уровень", which RU-18 uses for SRD 5.2.1's "Spell Scroll, Level 1". The row changes the nine names to "уровень", or changes the glossary if "круг" is the term wanted, and rebuilds.
- **RU-79** — found by RU-26: nothing in `apps/web/src` calls `loadRussianNames` or `withRussianNames` (`@grimoire/content/ru-names`, RU-14), so with Russian chosen an entry, a list row and the search still show and find only the English names; the changelog lines of RU-16 to 23 are not true in the app yet. RU-14 §11 gave the call to RU-15, which did not make it. The row joins each pack's names when the language is `ru` (`apps/web/src/content/packs.ts`) and proves "огнен" finds Fireball in Chromium. RU-71 needs it.
- **RU-80** — found by RU-26: that row covers the entry window. A rule opens in `quickRules/RuleWindow.tsx`, and the sheet's rows and the cast panel draw `shared/Description.tsx`; neither shows the badge or the switch (SPEC §9). `translationOf` (`content/descriptions.ts`) and `library/EnBadge.tsx` are ready.
- **RU-81** — found by RU-26: in `library/windows/EntryWindow.tsx` the box with the type line and the properties has `overflow-hidden` in a scrolling flex column, so a long text shrinks it to nothing. Measured at 360x800 in English, before RU-26: Bless and Cure Wounds of SRD 5.1 show 0 of 179 and 0 of 208 px. `shrink-0` is the likely fix.
- **RU-82** — found by RU-29: `glossary.ru.json` lists no «спасброске» or «спасброскам» (Saving Throw), no «Большую» (Large, and the same accusative of the other sizes) and no «магическими предметами» (Magic Item), so a right sentence fails RU-02's check. Found by RU-35: nor «проверкам характеристики» (Ability Check, dative plural). The row adds the missing forms.
- **RU-83** — found by RU-29: the pack's English has "ores or trolls" and "the effect a hallow spell" (Hallow), "o f" and "level of location" (Hold Monster), "a humanoids body" (Magic Jar), "a d 100" (Reincarnate), "want it to. and then" (Contingency). The row reads each against SRD 5.1; a slip the import made is fixed in the import, one the SRD itself prints stays.
- **RU-84** — found by RU-27: the English spell texts of `srd-2014` read "1dl0" for 1d10 (`moonbeam`), "starting form a
  point" (`entangle`), "faint order of skunk" (`druidcraft`), "the spells ends" (`animal-friendship`), "If can move"
  (`floating-disk`), "3nd level" (`animal-messenger`). The row checks each against the SRD 5.1 text and fixes those the
  import made; one that the SRD itself holds is the owner's decision.
- **RU-85** — found by RU-33: the English feature texts of `srd-2014` read "on saving throw against" (`brave`), "form the wizard spell list" (`high-elf-cantrip`), "instead. you cannot" (`relentless-endurance`). The row checks each against the SRD 5.1 text and fixes those the import made; one that the SRD itself holds is the owner's decision.
- **RU-86** — found by RU-30: the pack's English has "10d 10" (Symbol), and Earthquake's "Fissures." and "Structures." lack the marks other sub-headings have. The row reads each against SRD 5.1; a slip the import made is fixed in the import, one the SRD itself prints stays.
- **RU-87** — found by RU-37: the pack's English of the rare magic items has "16-20 You cast gust of wind." inside the 11-15 row (Wand of Wonder), "Wondous item" (Bracers of Defense), "Wondrous Items" (Belt of Dwarvenkind), a paragraph broken mid-sentence (Helm of Teleportation, Instant Fortress), "Tree Form." with no heading marks (Staff of the Woodlands), "No Attack or other Effect can." (Bead of Force). The row reads each against SRD 5.1; a slip the import made is fixed in the import, one the SRD itself prints stays. The Russian text of a fixed entry is fixed with it.
- **RU-88** — found by RU-37: `names/ru/srd-2014/item.magic.json` names the Ring of Thunder Resistance «Кольцо сопротивления: грому», while the glossary gives Thunder Damage «урон звуком», which the texts use. The row changes the name in both rulebooks where it occurs, and rebuilds.
- **RU-89** — found by RU-42: the English rule texts of `srd-2014` read "The old piece is the standard unit" (`equipment`), and `sample-traps` has a paragraph break inside "a DC 10 Strength check" and "a +8 bonus", a line break in "11 (2d10)", and "taking an 22". The row reads each against SRD 5.1; a slip the import made is fixed in the import (the Russian overlay follows), one the SRD itself prints stays.
- **RU-90** — found by RU-31: the pack's English of `druid-lands-stride` reads "such those created by" (no "as"), and `primal-path` names the Path of the Totem Warrior, which the pack has no subclass for. The row reads both against SRD 5.1; a slip the import made is fixed in the import, one the SRD itself prints stays. The Russian text of a fixed entry is fixed with it.
- **RU-91** — found by RU-32: the pack's English reads "the range of your auras increase" (`aura-improvements`), "level.." (`flexible-casting-converting-spell-slot`), "two- handed" (`martial-arts`), "6th- level" (`mystic-arcanum-*`), "such those created" (`ranger-lands-stride`) and lacks a final period (`rogue-expertise-*`). The row reads each against SRD 5.1; a slip the import made is fixed in the import, one the SRD itself prints stays. The Russian text of a fixed entry is fixed with it.
- **RU-94** — found by RU-54: the English rule texts of `srd-2024` have a sentence split between two entries (`rhythm-of-play` ends "whether the", `exceptions-supersede-general-rules` ends "adventurers are talking to a noble …"), the Heroic Inspiration sidebar inside a sentence of `advantage-disadvantage` ("The HEroic inspiration", "GM can also decide"), the Skills table inside a sentence of `skill-proficiencies`, "11/2 times your height" for 1½ (`high-jump`), a stray "Action Summary" (`actions`), broken lines in `equipment-proficiencies` and `difficult-terrain-rules-glossary`, a sentence about using an action that seems to belong elsewhere (`playing-on-a-grid`) and "the“Tools”" (`adventuring-equipment`). The row reads each against SRD 5.2.1; a slip the import made is fixed in the import, one the SRD itself prints stays. The Russian text of a fixed entry is fixed with it.
- **RU-95** — found by RU-54: `names/ru/srd-2024/rule.json` writes «d20» (`d20-tests`, `d20-test`, `roll-two-d20s`), while the Russian texts and the dice of the app write «к20» (RU-07). The row changes the names, and rebuilds.
- **RU-92** — found by RU-39: the pack's English of the legendary magic items has "which last for" (Plate Armor of Etherealness), "saving throw is 19" with no "DC" (Spell Scroll 9th), "Once well of many worlds" (Well of Many Worlds), "death-a" and "**The Fates.**" with two asterisks (Deck of Many Things), "from the Valhalla" (Iron Horn of Valhalla), "apparatus of the Crab" (Apparatus of the Crab). The row reads each against SRD 5.1; a slip the import made is fixed in the import, one the SRD itself prints stays. The Russian text of a fixed entry is fixed with it.
- **RU-93** — found by RU-39: `names/ru/srd-2014/item.magic.json` names the four elemental command rings «Кольцо повелевания воздушных элементалей» (and земляных, огненных, водных), while the general ring is «Кольцо повелевания элементалями». The row changes the names in both rulebooks where they occur, the four headings in the overlay of `ring-of-elemental-command`, and rebuilds.
- **RU-96** — found by RU-54: in `docs/CHANGELOG.md` the code fence that opens the format example closes about 210 lines later, so the newest entries show as code and the example line stands under them. The row moves the closing fence to follow the example line.
- **RU-97** — found by RU-50: the pack's English of the SRD 5.2.1 items has "11/2 pints" (Glass Bottle), "10-footsquare" (Ball bearings), "15- foot" (Lamp), "Lamp (5 SP)" at the end of the Ladder, and no final period (Lamp, Lance, Oil). The row reads each against SRD 5.2.1; a slip the import made is fixed in the import, one the SRD itself prints stays. The Russian text of a fixed entry is fixed with it.
- **RU-98** — found by RU-28: the pack's English has "choose one the following" (Conjure Minor Elementals), "5th level of higher" (Blight), "bright light bright light", "flame are around you a heat shield or cold" and "points of fire damage or cold" (Fire Shield), "10 feet o f that side" and a doubled last sentence (Wall of Fire), "range and you can see, the ability" (Water Breathing), a list mark before "Each beast is also considered fey" (Conjure Animals). The row reads each against SRD 5.1; a slip the import made is fixed in the import, one the SRD itself prints stays. The Russian text of a fixed entry is fixed with it.
- **RU-99** — found by RU-28: `names/ru/srd-2014/rule.json` names the rule Use an Object «Использование предмета», while the glossary writes Object as «объект», which the check requires in a text. The row makes one term of the two.
- **RU-100** — found by RU-56: in `srd-2024`, `condition/petrified` repeats its last three paragraphs (Saving Throws Affected, Resist Damage, Poison Immunity), and `condition/unconscious` has a paragraph “**When this condition ends, you remain Prone.” with no closing marks. The row reads both against SRD 5.2.1, fixes the import, and fixes the Russian text in `overlays/ru/srd-2024/small.json` with it.
- Every names row keeps "ttg.club is a reference for Russian terms only": a name is a term; no sentence is copied.
- **RU-27 to 56** — one overlay file each, named in its row: SRD 5.1 spells by level (RU-27 levels 0 to 2, 76.5k
  characters; RU-28 levels 3 to 4, 60.8k; RU-29 levels 5 to 6, 77.1k; RU-30 levels 7 to 9, 67.7k);
  SRD 5.1 features by the class that grants them (RU-31 Barbarian, Bard, Cleric, Druid, Fighter, 46.7k; RU-32
  Monk, Paladin, Ranger, Rogue, Sorcerer, Warlock, Wizard, 49.3k; RU-33 the 185 features no class grants, 52.1k);
  RU-34 the 12 classes, 12 subclasses, 9 species, 4 lineages, 1 background and 1 feat, 21.8k; RU-35 237
  mundane items, 33.5k; RU-36 to 39 magic items by rarity (common, uncommon, artifact and varies 65.4k; rare 80.7k;
  very rare 67.4k; legendary 44.9k); RU-40 to 42 rules by topic (abilitiesAndSkills, action,
  otherActions, reaction, combat, move 64k; damageAndAttack, hitPointsDeathAndRest, conditionsAndDiseases,
  spells 56k; environment, equipment, appendix, origins 74.4k); RU-43 the small types' texts, 20.3k. SRD 5.2.1:
  RU-44 spells levels 0 to 2, 75.2k; RU-45 levels 3 to 5, 91.7k; RU-46 levels 6 to 9, 81.5k; RU-47 the features the 12
  classes grant, 76.1k; RU-48 the 178 features no class grants, 51.6k; RU-49 classes, subclasses, species, lineages,
  backgrounds, feats, 16.6k; RU-50 196 mundane items, 23.7k; RU-51 to 53 magic items (common, uncommon, artifact
  and varies 56k; rare 56.8k; very rare and legendary 89.4k); RU-54 rules (abilitiesAndSkills, action,
  bonusAction, reaction, otherActions, combat, move) 56.9k; RU-55 rules (damageAndAttack, hitPointsDeathAndRest,
  glossary, spells, conditionsAndDiseases, origins, environment) 64.6k; RU-56 the small types, 14k. The group
  of a feature is read from the classes' and subclasses' grants (`grants[].fixed`), so the row lists the
  ids it covers. **Each of these rows writes only top-level `text` fields** and leaves a name to RU-14 to 23
  and a nested text to RU-60 and 61. Each ends with the coverage line of RU-24 and RU-02's check clean.
  The text is a translation of the SRD text in the pack, written from the glossary, marked a draft for the
  owner to read; nothing is copied from another source.
- **RU-57** — CC-BY-4.0 asks that a changed copy says it was changed. ADR 024 says the packs carry the
  attribution as the publisher prints it and no other attribution regarding Wizards. The row adds one line to
  the About screen and the Sources screen ("The Russian texts are a translation of the SRD") without touching
  a pack's attribution, **after the owner approves the wording and where it stands**. STOP-OWNER: licence.
- **RU-58** — NEEDS-SCHEMA: the overlay's stored shape (`localeOverlaySchema`,
  `LOCALE_OVERLAY_SCHEMA_VERSION` 1 to 2, with its migration `v1 → v2` and a test, SPEC §5.8) gains: a
  `translation` status (`machine`, `reviewed`, SPEC §9); the module's schema version of the pack it was
  written for (found by ENG-39: a module that renames a text field leaves a stored overlay with the old
  name); and a form for a nested text's key (a path as `traits.0.text`; the camelCase key rule stays for
  the field names). The published JSON Schema is written again. It does not change the pack's stored shape
  or `FIFTH_EDITION_SCHEMA_VERSION`. Runs alone, last of the rows that change a shape.
- **RU-59** — the build stamps `translation: 'machine'` and the pack's module version on each built overlay;
  the entry window says "Draft translation" where the overlay says `machine`. Strings in English and Russian.
- **RU-60, 61** — the nested short texts (SRD 5.1: 184 spell material components, 16 feature grant
  labels, the magic items' attunement lines, the tool kinds' use names; SRD 5.2.1: 189 material components, 35 grant
  labels, 57 tool use names and the same lines) keyed with RU-58's nested form. Their groups are measured in
  the row from the built packs (a script that lists every `{ en }` text that is not a top-level `text` or `name`).
- **RU-62 to 68** — monsters, whose texts are all nested (`traits[].text`, `actions[].text`,
  `legendaryActions[]`, `alignment`, `languages`): SRD 5.1 by challenge rating, below 1 (113 monsters, 55.1k),
  1 to 4 (105, 90.4k), 5 to 10 (67, 68.9k), 11 or more (49, 95.7k); SRD 5.2.1 by challenge rating, 2 or less
  (177, 72.6k), 3 to 7 (91, 70.2k), 8 or more (73, 95.7k). They wait for RU-58.
- **RU-69** — filed now, **do not run before phase 4 closes**. It translates every key the wizard adds (the `create`
  namespace, 75 keys today, and the namespaces phase 4 adds), uses RU-07's die function in the roll calculator and
  RU-15's name helper in `pages/create/`, and makes RU-70's check pass for them. It is not in a wave of this
  phase. The phase gate does not wait for it; the phase 4 gate and the first release do.
- **RU-70** — the last-but-one row: a sweep of the interface keys that exist when it runs (the English files
  grow while phase 4 runs). It lists every English key with no Russian one, translates them from the glossary,
  makes RU-05's key test fail on the missing direction too, and leaves a short list of the keys that belong to RU-69.
- **RU-71** — the phase's last row, alone. Its §11 carries the proof: a screenshot of the main screen in Russian
  at 360x800 (shown in the chat, not committed), "огнен" finds Fireball (the measured hits), the interface has no
  English left on the screens built so far, and every overlay passes its check (the coverage line of RU-24 and RU-02
  clean). It also lists the rows still 🔲 and why (RU-69).

---

## Phases 4–7 — cut when the phase before closes

| Phase | SPEC stage | Area | What it delivers |
|---|---|---|---|
| 4 | 4 | `WIZ` | The creation wizard, the level-up wizard, house rules |
| 5 | 5 | `HB` | The homebrew editor, the effect builder, before/after preview, several personal packs, `.gmpack` import and export with the import checks (ADR 003) |
| 6 | 6 | `PDF` | Own template (6a), filling an uploaded sheet (6b) |
| 7 | 7 | `POL` | Accessibility, performance, onboarding, optional Android |
| RU | — | `RU` | Russian locale, glossary check, Russian names and overlays for SRD texts (ADR 000); cut on 2026-12-08 (OPS-43), runs next to phase 4: see its section above |
| SYS | — | `SYS` | More game systems: other D&D editions, Pathfinder, later others (ADR 004); placed when phase 2 closes |

- **Levels 6 to 20** — found by ENG-60, ENG-64, ENG-13 and ENG-55, placed by OPS-35: SPEC §12 stage
  3's gate ends at level 5, so no phase 3 row writes these mechanics, and they have no row yet; the
  owner places them when phase 3 closes. What phase 1 found for them: Blessed Healer (both SRDs,
  level 6) heals the caster 2 + the level when a spell heals another creature, and Supreme Healing
  (both, level 17) uses each healing die's highest number (ENG-60); the Champion's Heroic Warrior
  (level 10) gives Heroic Inspiration at the start of a turn in combat, no action tracks turns, so
  the person gains it with `gainInspiration`, and its mechanics decide whether that stays the
  person's (ENG-64); 2014's Remarkable Athlete is half the proficiency bonus, rounded up, and
  `skills.<key>.prof` 0.5 rounds down (ENG-13); Elemental Affinity (a damage type), Empowered
  Evocation (a school) and 2024 Potent Spellcasting (a class's cantrips) limit a spell damage bonus
  (ENG-55).
- **Phase 4** — found by SHEET-60 (ADR 019): choosing the spells of a class list (cantrips
  known, spells prepared) has no screen. Phase 3's library (CONT-43) gives the lists; phase 4's
  wizard asks for the choices.
- **Phase 5** — found by ENG-39: a locale overlay keys its texts by field name, but carries only
  the core's `schemaVersion`. When a module renames a text field, a stored overlay keeps the old
  name and its text is no longer shown. The row that stores imported overlays gives them the
  module's version, or ties each to its pack's.
- **Phase 5** — found by ENG-38: a pack refuses unknown fields, so a pack file cannot name the
  published schema in a `$schema` field (`schema/5e/pack.schema.json`); an editor finds the schema
  only through its own setting. The row that writes the import checks decides: the pack takes an
  optional `$schema` (an optional field needs no migration), or the import removes it.
- **Phase 5** — found by ENG-12: a stat distribution's pattern is picked by its count of items,
  so of two patterns with one length (`[[2, 1], [1, 1]]`) the second is never used. The import
  checks or the editor warn.
- **Phase 5** — found by ENG-07: a pack's formulas are only text to the schema, which cannot
  import the engine, so a formula past ENG-07's limits, or one that does not parse, loads and
  warns only when it is evaluated. The import checks (ADR 003 item A6) parse each formula with
  `parseFormula`. Found by ENG-08: a roll formula with `parseRoll`, since `parseFormula` refuses
  dice.
- **Phase 5** — found by ENG-18: `compute()` warns of a formula loop only when its reads happen,
  so a loop on a branch a formula does not take today (`@level > 3 ? @a : 0`) gives no warning
  until it is taken. The effect builder's live preview (SPEC §8.3) shows the warning for the chosen
  character; the import checks can look for one in ENG-07's `paths`.
- **Phase 5** — found by ENG-18: `missingPath` names the path whose computing read the missing
  one, not the effect or grant whose formula did, so a typo in an effect's formula points at its
  target's own step. `valueAt` in `derived.ts` knows that part (`by`); the warning can carry it
  before the effect builder shows it.
- **Phase 5** — found by ENG-34: an `advantage` or `disadvantage` on a `roll.*` target that no
  d20 test reads (a typo such as `roll.skil.athletics`, or `roll.save.san` on a character without
  `san`) warns nowhere, as an `append` on a list no step reads (ENG-14). The targets each test
  reads are `ROLL_TARGETS` (`rolls.ts`); the effect builder and the import checks compare a target
  with them.
- **Phases 2–5** — added by OPS-22: each screen is built from its mockup in
  `docs/design/mockups/` and its row in BRIEF Part 5; a design change made during a phase is
  made in the mockup and the canvas too.
- **ADR 009, by phase** — added by OPS-09. Phase 2: rows (SHEET-30, 38, 46, 48, 52, 53, 55, 56,
  57). Phase 3: rows (CONT-18, 19, 57, 58). Phase 5: custom stats, the person's packs next to the books, custom entries with effects. The
  dice phase (with ADR 005 item 11): the honest animated roll, custom roll modifiers. The table
  link's phase: the campaign copy, the DM's changes, approval of important changes.
- **Phase 4** — found by ENG-33: SPEC §8.4's point-buy budget is the point-buy method's (ADR 010
  item 12), not a house rule: `houseRulesSchema` has no field for it. A method is a key in
  `systemData.abilities.method`, with its rolls as ENG-26 roll records.
- **Phase 4** — found by ENG-13: a feat's `replaces` (ENG-33) leaves out the grant it names
  (`ruledGrants` in `module.ts`); one naming a grant the character does not reach is unused with
  no warning. The level-up wizard writes `replaces` only for a grant it shows, or the module
  gains a warning: since ENG-35 a module has warnings about the whole character
  (`SystemModule.ruleWarnings`, warned `characterRule`).
- **Phase 4** — found by ENG-35 (ENG-35 §8): SRD 5.1 says "If a character would gain the same
  proficiency from two different sources, he or she can choose a different proficiency of the
  same kind (skill or tool) instead"; SRD 5.2.1 has no such text. An edition difference the
  creation wizard offers; its value joins `rulesets/` (ENG-19).
- **Phase 4** — found by ENG-58: `levelUp` (`level-up.ts`) at 0 hit points raises them and keeps
  the death saves: golden A at 0 with 1 success and 2 failures, a 2014 cleric level at `avg`,
  gives 9 hit points and death saves `{ success: 1, failure: 2 }` (measured, ENG-58 §11). Hit
  points regained from 0 reset them in both SRDs. The level-up wizard offers no level-up at 0 hit
  points, or `levelUp` writes `deathSavesReset` (`actions.ts`) as healing does.
- **Phase 4** — found by ENG-56: where the starting languages come from is the person's pick
  when the species' side and the background both give some (ADR 005 item 3.4; no `both`, ADR
  014 item 1): `systemData.languageSource`, its rules base's by default. The creation wizard
  offers it then; `leftOutLanguageSide` (`languages.ts`) says when, as ENG-35's `leftOutSide`
  does for the ability bonus conflict window.
- **Phase 4** — found by ENG-19: a subclass chosen below its class's `subclassLevel` (2014: 1, 2
  or 3 by class; 2024: 3) gives no warning, and its spellcasting counts. The level-up wizard
  offers the subclass at that level, or the module gains a warning.
- **Phase 4** — found by ENG-45: SRD 5.1's variant encumbrance says "When you use this variant,
  ignore the Strength column of the Armor table" (`5e-SRD-Rules.json`). That is the house rule
  `encumbrance: 'variant'`, which no code reads; ENG-45's `speed.armorReduction` (`combat.ts`)
  reads no house rule. The row that makes the encumbrance house rule work gives it 0 under the
  variant.
- **ADR 010, by phase** — added by OPS-10. Phase 2: rows (SHEET-38, 40, 46, 47, 49). Phase 3: rows (CONT-18, 19, 43 to 52, 57). Phase 4: steps
  that open and close, ability score methods, level-up by XP or milestone. Phase 5: adding
  packs from "Books in use". DM tools: encounter templates. The table link's phase: the DM's
  level-up control, changes reviewed together.
- **ADR 012** — added by OPS-14. Phase 3: rows (CONT-18, 19).
- **ADR 013, by phase** — added by OPS-15 to OPS-19. Phase 2: rows (SHEET-11, 12, 30, 31, 40,
  58). Phase 3: rows (CONT-19, 42, 44, 45, 53 to 58). Phase 4: the turning arrow on creation steps, the roll calculator, optional feats, the ability
  bonus conflict window. The dice phase: the roll that looks like a real throw. The table link's
  phase: level-up approval in a campaign, the DM's edit before approving, the approvals tab, the
  DM's setting for the conflict window. The DM tools' phase: actors with types. A second system:
  the system preview.
- **ADR 015** — added by OPS-26. Phase 2: rows (SHEET-01 to SHEET-06, SHEET-56). The theme
  editor's phase: the skin schema, import, export. The dice phase: dice skins and their effects.
  The purchases phase: frames, backgrounds, seasons.
- **ADR 014** — added by OPS-20. Phase 3: rows (CONT-02, 15, 56).
- **ADR 011, by phase** — added by OPS-12. Phase 2: SHEET-31. Phase 3: rows (CONT-07 to 15, 19, 42). Phase 5:
  the person's packs.

Phases L1–L6 (Foundry, game master tools, assistant, accounts, shared room) are in SPEC §12 and
get rows only when the owner opens them. ADR 003 adds two more of that kind: the Fantasy Grounds
exporter, and the community place for sharing packs (its gate is a lawyer's check). ADR 005
reshapes three of them: L3 gains roll tables, generators and a fuller tool list; L4 is the
person's own AI key, free; L5's campaign sync becomes the table link. It adds three more: payments
(one payment, no subscription; its gate is a lawyer's check), dice skins, and the theme editor.

---

## Order

**Phase 0 → phase 1 → phase 2 → phase 3 → phase 4 → phase 5 → phase 6 → phase 7.** Inside a
phase, rows go in the order of its table unless a row's "Depends on" allows otherwise.
The waves of phase 2 and phase 3 (their sections) say which of their rows can run in parallel chats.

Three things can change this order, and all are the owner's decision (SPEC §14):
- if she plays in Foundry now, L1 can move ahead of phase 6;
- the Russian phase was placed when phase 3 closed: it runs next to phase 4, as its own section says (OPS-43);
- the more-systems phase is placed when phase 2 closes (ADR 004).

---

## OPS — around the code (never closes)

| ID | Hat | Size | Status |
|---|---|---|---|
| OPS-01 | ADR 003 and ADR 004 record the library packs and the game systems | XS | ✅ 2026-09-28 |
| OPS-02 | ADR 005 records the product decisions of 2026-09-29 | XS | ✅ 2026-09-30 |
| OPS-03 | The design brief for the screens exists | S | ✅ 2026-09-30 |
| OPS-04 | ADR 006 removes the stops that protect nothing | XS | ✅ 2026-09-30 |
| OPS-05 | Phase 1 is re-cut to follow ADRs 003–005 | XS | ✅ 2026-09-30 |
| OPS-06 | ADR 007 limits stops to the owner's decisions | XS | ✅ 2026-09-30 |
| OPS-07 | The design brief records the owner's choices of 2026-09-30 | XS | ✅ 2026-09-30 |
| OPS-08 | ADR 008 records the navigation the owner chose | XS | ✅ 2026-09-30 |
| OPS-09 | ADR 009 records the owner's sheet, dice, rulebook and campaign requirements | XS | ✅ 2026-09-30 |
| OPS-10 | ADR 010 records the owner's library, dice, creation, level and spell requirements | XS | ✅ 2026-09-30 |
| OPS-11 | `CLAUDE.md` says every detail the owner gives is recorded in the same chat | XS | ✅ 2026-09-30 |
| OPS-12 | ADR 011 records full descriptions on the sheet | XS | ✅ 2026-09-30 |
| OPS-13 | No personal name for the owner appears in the repository | XS | ✅ 2026-09-30 |
| OPS-14 | ADR 012 records the library's look on the phone | XS | ✅ 2026-09-30 |
| OPS-15 | ADR 013 records the owner's requests of 2026-10-01 | XS | ✅ 2026-10-01 |
| OPS-16 | ADR 013 records the spell description's layout | XS | ✅ 2026-10-01 |
| OPS-17 | ADR 013 records what Quick rules holds | XS | ✅ 2026-10-01 |
| OPS-18 | ADR 013 records Level up in the sheet's "⋯" menu | XS | ✅ 2026-10-01 |
| OPS-19 | ADR 013 takes the owner's three corrections to the mockups | XS | ✅ 2026-10-01 |
| OPS-20 | ADR 014 records what the design decisions change in the engine | S | ✅ 2026-10-01 |
| OPS-21 | The design brief records the current design, kept open | XS | ✅ 2026-10-01 |
| OPS-22 | The current mockups are kept in the repository | S | ✅ 2026-10-01 |
| OPS-23 | The design reference lists its tokens and its undrawn parts | XS | ✅ 2026-10-01 |
| OPS-24 | The whole design canvas is kept in the repository | XS | ✅ 2026-10-01 |
| OPS-25 | Every ticket that builds a screen names its mockup boards | XS | ✅ 2026-10-01 |
| OPS-26 | ADR 015 makes every look a skin's data | XS | ✅ 2026-10-01 |
| OPS-27 | Closed tickets leave the files a new chat reads | XS | ✅ 2026-10-01 |
| OPS-28 | The quality gate gives one verdict for one commit, whatever the load | S | ✅ 2026-10-29 |
| OPS-29 | Phase 2 is cut into rows that run in waves | S | ✅ 2026-10-22 |
| OPS-30 | `RUNNING.md` names the container's current Chromium path | XS | ✅ 2026-10-29 |
| OPS-31 | The chat with the owner is in English | XS | ✅ 2026-10-28 |
| OPS-32 | The changelog's format example names no real ticket | XS | ✅ 2026-10-29 |
| OPS-33 | The rows found in wave 7 join the waves, and a prompt runs several rows in one chat | XS | ✅ 2026-11-04 |
| OPS-34 | The rows found in wave 7's last batch join wave 8 | XS | ✅ 2026-11-04 |
| OPS-35 | Phase 3 is cut into rows that run in waves | S | ✅ 2026-11-08 |
| OPS-36 | A prompt runs a pack of rows through sub-chats in stages | XS | ✅ 2026-12-03 |
| OPS-37 | Lint is green on main after the phase 3 rows | XS | ✅ 2026-12-04 |
| OPS-38 | Duplicate ticket ids in the backlog get distinct ids | XS | ✅ 2026-12-04 |
| OPS-39 | A prompt runs the rest of phase 3 through sub-chats in lanes | XS | ✅ 2026-12-04 |
| OPS-40 | ADR 025 records two source decisions of phase 3, and three missing rows are filed | XS | ✅ 2026-12-06 |
| OPS-41 | The owner's two answers on starting equipment and the OGL notice are written into their files | XS | ✅ 2026-12-06 |
| OPS-42 | Three found-not-fixed gaps of phase 3 are filed as rows | XS | ✅ 2026-12-07 |
| OPS-43 | The Russian phase is cut into rows | S | ✅ 2026-12-08 |
| OPS-44 | The app is named HaldRune and served from haldrune.com | S | ✅ 2026-12-29 |
| OPS-45 | The copy-paste prompts in `PROMPTS.md` name the project HaldRune | XS | 🔲 |
| OPS-46 | The deploy check fails when the published app is blank | XS | ✅ 2026-12-29 |
