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
| CONT-61 | The built-in packs are the full SRDs | M | 🔲 |
| CONT-62 | The phase 3 gate is shown on the built packs | M | 🔲 |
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
| CONT-117 | The golden characters' Versatile pick uses the real import's part name | XS | 🔲 |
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
| CONT-129 | A starting-equipment item keeps the note the SRD prints after it | S | 🔲 |
| CONT-130 | The library names the class a prerequisite's level belongs to | S | ✅ 2026-12-04 |
| CONT-131 | A speed path holds a jump distance and an encumbered speed (Boots of Striding and Springing) | S | 🔲 |
| CONT-142 | A weapon attack can use another stat and another damage die (Shillelagh) | M | ✅ 2026-12-05 |
| CONT-139 | The About screen's Support section says "Coming soon" while no support link is set (the links moved to CONT-184, after launch) | XS | ✅ 2026-12-05 |
| CONT-140 | The Sources e2e test waits for the switch's saved value before it leaves the page | XS | ✅ 2026-12-04 |
| CONT-143 | The Prefer 2014 e2e test waits for the saved setting before it checks the library list | XS | ✅ 2026-12-05 |
| CONT-144 | The roll dialog shows a situational bonus and adds it when the person switches it on (Stonecunning, Artificer's Lore, Dueling) | S | ✅ 2026-12-04 |
| CONT-145 | The sheet shows what a condition does to attacks against the character, and a save or check that fails on its own | S | ✅ 2026-12-05 |
| CONT-146 | Prone's attack rule has a switch for the attacker's distance | S | ✅ 2026-12-05 |
| CONT-148 | The Rest panel asks for the Song of Rest roll and shows it | S | ✅ 2026-12-05 |
| CONT-149 | A short rest takes the Song of Rest roll of a friendly Bard who is not on the sheet | S | 🔲 |
| CONT-150 | A feature rerolls low damage dice and spends a reaction to cut a hit (SRD 5.1's Great Weapon Fighting and Protection) | M | ✅ 2026-12-05 |
| CONT-151 | A roll dialog's switch for a hit's added dice is shown only when the character can use it, names the damage type, and spends the slot | M | ✅ 2026-12-05 |
| CONT-152 | A hit's effect has a path: Cunning Strike's save and condition, Uncanny Dodge's halving, Steady Aim's Speed 0 | M | 🔲 |
| CONT-153 | SRD 5.2.1's Druidic Warrior is two Druid cantrips the Ranger learns instead of a fighting style feat | S | 🔲 |
| CONT-154 | A feature's "instead of" alternative is one choice, not two pending choices | S | 🔲 |
| CONT-155 | A feature's use heals: Second Wind rolls 1d10 plus the Fighter level and the hit points come back | M | 🔲 |
| CONT-156 | A feature lets the character move without provoking: Tactical Shift and Remarkable Athlete's half-Speed move | S | 🔲 |
| CONT-157 | A choice of "another" proficiency leaves out what the character already has, without dropping its own pick (Primal Knowledge's skill) | S | 🔲 |
| CONT-158 | The cast panel rolls a spell's damage options, its later damage and an option's growth, and the Library card lists them | M | 🔲 |
| CONT-159 | Elemental Affinity adds Charisma to damage of the character's chosen type (SRD 5.1's draconic ancestry, SRD 5.2.1's own choice) | M | 🔲 |
| CONT-160 | A damage bonus follows a chosen cantrip or option: SRD 5.2.1's Agonizing Blast, Blessed Strikes and Elemental Fury | M | 🔲 |
| CONT-161 | SRD 5.2.1's Two-Weapon Fighting feat adds the ability modifier to the off-hand attack's damage | XS | 🔲 |
| CONT-162 | A spell can make a weapon magical and change a weapon roll's stat in its mode and its Rage bonus (Shillelagh's rest) | S | 🔲 |
| CONT-163 | The cast panel's hint for a spell a feature gives tells what that feature spends: nothing, a use, or a use and a Pact slot | XS | 🔲 |
| CONT-164 | SRD 5.2.1's Great Weapon Fighting feat treats a 1 on a two-handed or versatile melee weapon's damage die as a 3 | S | 🔲 |
| CONT-165 | A roll record keeps the faces a reroll replaced, and a switch is offered only for a weapon with the property it names | M | 🔲 |
| CONT-166 | Magic Initiate's two cantrips come from one list, and a second take names a different list | S | 🔲 |
| CONT-167 | A feat's choice can be a skill or a tool proficiency (SRD 5.2.1's Skilled) | S | 🔲 |
| CONT-170 | A staff's charge cost can grow with the level a spell is cast at (Cure Wounds, the upcast Fireball) | S | 🔲 |
| CONT-171 | The sheet rolls a staff's dawn recovery, shows its roll, and rolls the d20 when the last charge goes | M | 🔲 |
| CONT-172 | The Druid's Primal Order (SRD 5.2.1) is a choice between two bundles | S | 🔲 |
| CONT-173 | A pick that a long rest made swappable has a button to swap it, and a High Elf can start with Prestidigitation | S | 🔲 |
| CONT-174 | The Druid's Nature's Ward and the Monk's Purity of Body (SRD 5.1) give their immunities: disease as a note, poison as a damage and a condition immunity | S | 🔲 |
| CONT-175 | A pick of an `entity` grant can be swapped after a long rest (SRD 5.2.1's Circle of the Land Spells picks a land again at each long rest) | S | 🔲 |
| CONT-176 | The Circle of the Land's lands give their spells of Druid levels 7 and 9, and Natural Recovery reads the prepared circle spells | S | 🔲 |
| CONT-177 | A raised hit point maximum can be ended by hand, and the sheet says it is raised | S | 🔲 |
| CONT-178 | The Ioun Stones of Awareness and Mastery have effects in both rulesets | S | 🔲 |
| CONT-179 | The kinds of SRD 5.2.1's Potion of Giant Strength and Potion of Resistance are items, and a drunk potion's effect lasts its hour | M | 🔲 |
| CONT-180 | A Pact slot can pay a hit's added dice (Divine Smite of a Paladin who is also a Warlock) | S | 🔲 |
| CONT-181 | The damage result lists the dice of a hit by damage type | S | 🔲 |
| CONT-182 | The other magic weapons and armors that name a base item take the base the person picks | S | 🔲 |
| CONT-183 | SRD 5.2.1's Eldritch Invocations are entities, and the Warlock's pick lists them | M | 🔲 |
| CONT-186 | A reaction takes a number off the damage the character takes (Deflect Missiles, Deflect Attacks, Slow Fall) | S | 🔲 |
| CONT-187 | Preserve Life's pool of hit points is divided among the creatures it heals | S | 🔲 |
| CONT-188 | Colossus Slayer adds 1d8 to a hit on a creature below its hit point maximum, once a turn | S | 🔲 |
| CONT-189 | The 33 mechanized features no test names get a test of their own | M | 🔲 |
| CONT-185 | A spell's school or class the entry's own pack lacks is named by another installed pack | M | ✅ 2026-12-05 |
| CONT-147 | The "book switched off" e2e test in library.spec.ts waits for the setting to be saved before it checks the list | XS | ✅ 2026-12-05 |
| CONT-132 | The Prefer-edition e2e waits for the setting to be saved before it opens the library | XS | ✅ 2026-12-04 |

- **CONT-162** — found by CONT-142: Shillelagh (SRD 5.1) also makes the weapon magical, and (SRD 5.2.1) lets its damage be Force. While it is on, the weapon's roll mode and Rage's bonus still read Strength. The row adds the paths those need.
- **CONT-163** — found by CONT-87: the cast panel's switch hint for a granted spell reads "to spend one use of the feature that gives this spell" (`cast.json`, `noSlotHintGrant`). It is wrong for an at-will spell (spends nothing) and incomplete for a Pact one (a use and a Pact slot). The row tells the panel the grant's `cast` and words the hint for each.
- **CONT-149** — found by CONT-79: Song of Rest helps every friendly creature that hears the Bard, but the extra roll is offered only to a character whose own sheet holds the feature. A character with no Bard of their own gets `noBonusDie`. The row decides how a sheet records the party Bard's die (a per-rest field, or a feature on the sheet) and lets the rest take it. How the table link carries it is for the owner to say if it needs one.
- **CONT-166** — found by CONT-107: Magic Initiate (SRD 5.2.1) takes its two cantrips from one list
  and its level 1 spell from the same list; a choice reads the class its earlier pick names (CONT-107)
  but the second cantrip does not read the first, so a Cleric cantrip and a Wizard cantrip are both
  accepted. The feat also says a repeated take must name a different list, which nothing checks. The
  row decides where the list is chosen once.
- **CONT-167** — found by CONT-107: Skilled (SRD 5.2.1) gives "proficiency in any combination of three skills or tools"; its grant is one category, `skill`,
  so tools cannot be picked. The row decides how a choice spans two categories.
- **CONT-170** — found by CONT-119: the Staff of Healing's Cure Wounds costs "1 charge per spell level, up to 4th", and the Staff of Power's Fireball and Lightning Bolt are "the 5th-level version" that may go higher for one more charge each. The staffs' grants hold one cost for each spell (Cure Wounds 1, Fireball and Lightning Bolt 5), and the cast has no level to scale it by. The row decides how a cost follows the level cast.
- **CONT-171** — found by CONT-119: a staff's recovery is a roll ("1d6 + 4" at dawn). The engine has `regainByRoll` (the person enters the total) and shows the roll's average; no button on the sheet rolls it or takes a typed total, the Features tab and the spell list show the average instead of "1d6 + 4" (`recoveryOf` gives `roll`), and nothing asks for the d20 that destroys a staff when its last charge goes (1 on the d20, or a 1 on the Staff of Power's, 20 for 1d8 + 2 charges).
- **CONT-172** — found by CONT-77: SRD 5.2.1's Primal Order (Druid level 1) lists two bundles the way Divine Order does: Magician (one more Druid cantrip, and Wisdom's modifier, minimum 1, to Arcana and Nature checks) and Warden (martial weapons, training with medium armor). CONT-77's importer makes an entity per bundle from a list of features (`BUNDLES` in `import/classes.ts`); this row adds the Druid's entry and the two mechanics files.
- **CONT-173** — found by CONT-104: a long rest marks a pick that a grant's `swap` lets change (`state.swapReady`), and `swapChoice` reopens it, but no screen starts the swap or says a pick can be swapped. SRD 5.2.1's High Elf also knows Prestidigitation to begin with; the grant is now a choice with no default.
- **CONT-177** — found by CONT-76: `endMaxRaise` takes a spell's raised maximum away before a long
  rest does, and the cast panel's "Raise maximum" stores it, but no screen has a button for the
  first, and the hit point header does not say the maximum is raised. The row adds the button with
  the raised amount on it, and an e2e test that raises the maximum from the cast panel.
- **CONT-131** — found by CONT-120: the Boots of Striding and Springing also let the wearer jump three times as far (2014) or 30 feet for 10 feet of movement (2024), and their speed is not reduced by an encumbered load. No path computes a jump, and the app counts no carried weight against a speed. The row adds the paths the Boots, the Jump spell and Longstrider-like rules can write to.
- **CONT-178** — found by CONT-122: the Ioun Stone of Awareness (advantage on Initiative rolls and Wisdom (Perception) checks) and of Mastery (the Proficiency Bonus rises by 1) have no effect, in SRD 5.1 or SRD 5.2.1. Awareness has the `roll.init` and `roll.skill.perception` paths; Mastery needs a path for the Proficiency Bonus, which the row looks for before it writes.
- **CONT-179** — found by CONT-122: SRD 5.2.1's Potion of Giant Strength (a table of six giants) and Potion of Resistance (a table of ten damage types) are one entity each, and no potion of either ruleset has mechanics, because its effect lasts one hour and no path says an item's effect ends. The row makes an item of each kind, as CONT-122 did for the belts, and decides how a drunk potion's effect ends (a duration, a rest).
- **CONT-180** — found by CONT-151: a hit's chip that names a slot level lists only the ordinary slots (`spendsSlot` is a level 1 to 9), so a Paladin who is also a Warlock cannot pay Divine Smite with a Pact slot. The row decides how an effect names a Pact slot and edits CONT-151's files.
- **CONT-181** — found by CONT-151: a damage roll with added radiant dice is one formula and one total, so the result and the roll log do not say how much of it is radiant. The row decides whether the dice are rolled and listed by type, and edits CONT-151's files.
- **CONT-186** — found by CONT-60: Deflect Missiles (SRD 5.1) and Deflect Attacks (SRD 5.2.1) take 1d10 plus Dexterity plus the Monk level off the damage of a hit; Slow Fall takes five times the Monk level off fall damage, in both. The four features carry only a use label (`activation: reaction`), and no path says "damage taken is reduced by". The row decides how a reaction's reduction is shown and rolled, next to CONT-152's Uncanny Dodge. When it closes it takes the four ids out of `LABEL_ONLY` in `packages/content/test/cont-60-check.test.ts`.
- **CONT-187** — found by CONT-60: Preserve Life (SRD 5.1's Channel Divinity option, SRD 5.2.1's Life Domain feature) restores up to five times the Cleric level in hit points, divided among creatures within 30 feet, none above half its maximum. The two features carry only a use label. CONT-155 heals the character who uses a feature, not a pool shared out. When it closes it takes the two ids out of `LABEL_ONLY` in the check.
- **CONT-188** — found by CONT-60: Colossus Slayer (SRD 5.1's Hunter) adds 1d8 damage to a weapon hit on a creature below its hit point maximum, once per turn. It carries only a use label. CONT-151 built the hit's chips for Sneak Attack and Divine Smite; this row gives Colossus Slayer the same kind of chip and the condition. When it closes it takes the id out of `LABEL_ONLY` in the check.
- **CONT-189** — found by CONT-60: no test names these 33 mechanized features by id, slug, family or name: SRD 5.1's four Song of Rest dice, the two Flexible Casting options and nine Eldritch Invocations; SRD 5.2.1's five Draconic Breath Weapons, five Draconic Resistances, five Giant Ancestry options and three Fiendish Legacy resistances. The row writes a test for each, with the values read from the SRD text. When it closes it empties `UNTESTED` in `packages/content/test/cont-60-check.test.ts`.
- **CONT-185** — the owner's yes (2026-12-05) to the question CONT-101 §9 left open: when a spell's own pack lacks its school or class, the name comes from the other installed packs, the own pack first. A key found nowhere still reads `Missing: <key>`. No schema change.
- **CONT-183** — found by CONT-88: SRD 5.2.1's Warlock table has the column `eldritchInvocations` (1 at level 1, 3 at level 2, measured), but its import has no invocation entities (the feature is one text, with the list inside). The row writes each invocation as a `feature` with the tag `eldritch-invocation` and gives `srd-2024:feature/warlock-eldritch-invocations` the same choice by that tag and column.
- **CONT-182** — found by CONT-121: `magic.base` and the row's `base` are built and used by Weapon +N, Armor +N, Flame Tongue, Frost Brand, Vorpal Sword and the 2024 Elven Chain, Dwarven Plate, Oathbow and Hammer of Thunderbolts. The magic items that name a base in the same way stay manual: Dancing Sword, Defender, Dragon Slayer, Giant Slayer, Holy Avenger, Luck Blade, Nine Lives Stealer, the Swords of Life Stealing, Sharpness and Wounding, Berserker Axe, Vicious Weapon, Weapon of Warning, Adamantine and Mithral Armor, Armor of Resistance, Armor of Vulnerability, Demon Armor, Plate Armor of Etherealness, Armor of Invulnerability, the "varies" rows of Weapon and Armor, and Shield +N and Ammunition +N. Each needs a file; no schema change. The rows whose number needs an effect (Holy Avenger, Dragon Slayer) say which part is left.
- **CONT-128** — found by CONT-115: `main.tsx` calls `syncEntityIndex` with every installed pack, so the `entityIndex` rows of a book switched off on Sources are kept, and a switch changing later does not resync them. Pass the packs in use and resync when a switch changes. Nothing reads the rows yet.
- **CONT-61** — replaces the mini-pack of SHEET-08 in `BUILT_IN_PACKS`. The goldens and `pnpm e2e`
  stay green; the ids the sheet uses do not change; the build's size, the first frame and the
  offline start (SETUP-07) are measured.
- **CONT-62** — its §11 carries the proof of SPEC §12 stage 3 as ADR 000 and OPS-35 change it, and
  each screen's screenshot at 360×800 in the chat.
- **CONT-63..67** — found by CONT-05 (§11 there). It made the fields; no engine code reads them yet,
  and a field the engine ignores gives a quiet wrong number, so each row is wave 2 and comes before
  the mechanics row that writes data in its field (CONT-22 to 33, 37, 38).
  - **CONT-174** — found by CONT-96: SRD 5.1's Nature's Ward (Druid 10: immune to poison and disease, and not charmed or frightened by elementals or fey) and Purity of Body (Monk 10: immune to disease and poison) have no mechanics file. Disease is a note on `defenses.conditionImmune` as in Divine Health; poison is `defenses.immune.poison` and `defenses.conditionImmune.poisoned`, as the Periapt of Proof against Poison has them (CONT-39).
  - **CONT-175** — found by CONT-83: `swap` (CONT-104) exists on a `spell` grant only, and the Circle of
    the Land Spells' land is an `entity` grant. Its pick can be changed at any time now, though the
    SRD lets the person pick again only on finishing a Long Rest. The row adds `swap` to the `entity`
    grant (a schema edit, so a module version and a migration step) and gives the land its `swap: long`.
  - **CONT-176** — found by CONT-83: each land file has the spells of Druid levels 3 and 5 only (phase
    3 mechanics reach level 5). The SRD's tables go on to levels 7 (Blight, Freedom of Movement, Ice
    Storm, Polymorph) and 9 (Cone of Cold, Insect Plague, Tree Stride, Wall of Stone); and Natural
    Recovery (level 6) casts one of the prepared circle spells without a slot. The row adds both.
  - **CONT-117** — found by CONT-36: golden B stores the human's feat pick under
    `srd-2024:feature/versatile#feat`, the mini-pack's part name; the real import names it
    `#origin-feat`, so golden B on the built entities has that one choice pending. CONT-61 swaps
    the packs; the row renames the key in the golden characters' choices (a key, never an expected
    value) and checks golden B computes with no pending choice on the full pack.
  - **CONT-129** — found by CONT-71: SRD 5.2.1 prints a note after an item of a starting package
    ("Book (prayers)", "Parchment (10 sheets)" in the Acolyte's package). The source's `note` has no
    field in a `startingEquipment` option's item, so the slot holds the plain item and only the
    class's or background's words keep the note. The row adds an optional `note` to an option's item
    (a version step and the published JSON Schema, as CONT-71 did) and fills it from the source.
  - **CONT-152** — found by CONT-110: Sneak Attack's dice and Cunning Strike's die cost are dice on a hit (CONT-110). What the rest of those features do has no path: Cunning Strike's saving throw (DC 8 + Dexterity modifier + proficiency bonus) and its condition (Poisoned, Prone) or move, Uncanny Dodge's halving of a hit taken, Steady Aim's Speed 0 and its "you did not move" condition. Sneak Attack's chip is also shown for a melee weapon without Finesse, because the dialog's dice target is the weapon kind, not its properties. The row decides each and edits CONT-110's files.
  - **CONT-153** — found by CONT-95: SRD 5.2.1's Druidic Warrior (the Ranger's Fighting Style alternative, level 2)
    is two Druid cantrips cast with Wisdom, the same shape as Blessed Warrior. CONT-95 added the filter
    (`classList`, `level`); the row writes the grant in `ranger-fighting-style.json`.
  - **CONT-154** — found by CONT-95: Blessed Warrior is "instead of" the Fighting Style feat, and the
    Paladin file gives two grants, so a Paladin of level 2 has both choices pending and may fill both.
    The row decides how a feature says "one of these two grants" (also Druidic Warrior).
  - **CONT-155** — found by CONT-97: Second Wind (both SRDs) heals 1d10 plus the Fighter level. A
    switch in the roll dialog cannot do it: nothing is rolled against a test. The row decides where
    the heal rolls (the Features tab's use button, beside the spent use) and how the effect names
    it, and writes both Second Wind files.
  - **CONT-156** — found by CONT-97: SRD 5.2.1's Tactical Shift and the Champion's Remarkable
    Athlete let the character move up to half the Speed without provoking opportunity attacks. No
    sheet number is that move. The row decides where the sheet says it and writes the files.
  - **CONT-157** — found by CONT-98: SRD 5.2.1's Primal Knowledge gives "another skill" from the
    Barbarian's list, so a skill the character already has should not be offered. The filter
    `proficient: false` does that, but the pick makes the character proficient, so the pick then
    drops out of the options and warns `notAnOption`. The row decides how a choice that grants
    what it filters is read (the options before its own pick) and applies it to the file. CONT-90
    added the filter `expertise: false`, which has the same trouble (a pick of Deft Explorer's
    Expertise then has it), so the row also adds `"expertise": false` to
    `srd-2024/feature/ranger-deft-explorer.json`.
  - **CONT-158** — found by CONT-78: a spell may now say `damageOptions` (one of several, picked by
    the caster, at random, or each in turn: Fire Shield, Arcane Hand, Prismatic Spray and Wall,
    SRD 5.2.1's Conjure Elemental) and `laterDamage` (Acid Arrow, Weird, Tsunami, Wall of Ice,
    Storm of Vengeance), each with a growth per slot level. `spellDice` and the cast panel read
    only `damage` and `scaling`, so Prismatic Spray rolls nothing (it rolled acid alone) and Fire
    Shield rolls fire only. The row makes `spellDice` return the option picked and each growth
    joined, lets the cast name the option, rolls the later damage as its own roll with its when,
    and lists all of it on the Library card.
  - **CONT-159** — found by CONT-86: Elemental Affinity (Sorcerer, level 6 in SRD 5.1, a Draconic
    Sorcery feature in SRD 5.2.1) adds Charisma to one damage roll of a spell whose type is the
    character's. CONT-86 added `damage.spell.type.<type>.bonus`, but the type is not data yet: SRD
    5.1's feature points at the draconic ancestry (a Sorcerer's trait, `draconic-ancestry-<color>`,
    which none of the Sorcerer's files reads), SRD 5.2.1's asks for a choice of five types, and
    neither pack has an entity for it. The row gives the type a place in the pack, and writes the
    two files.
  - **CONT-160** — found by CONT-86: SRD 5.2.1's Agonizing Blast adds Charisma to one chosen
    Warlock cantrip, and its Blessed Strikes (Cleric) and Elemental Fury (Druid) add Wisdom to
    all of a class's cantrips by one of two options. The pack has the invocations only as one
    `Eldritch Invocations` feature (the options are in the PDF, not in the fetched source), and no
    entity for the options. CONT-86's `damage.spell.id.<spell>.bonus` and
    `damage.spell.cantrip.<class>.bonus` hold the numbers; the row gives the pick a place in the
    pack and writes the files.
  - **CONT-161** — found by CONT-91: the feat `two-weapon-fighting` of SRD 5.2.1 stays manual. CONT-91's
    effect `damage.weapon.stat.<stat>.bonus` with `max(@abilities.<stat>.mod, 0)` fits it; the row reads the
    feat's text from the pack, writes the file and its test.

---
## After launch — frozen rows, not cancelled

Rows the owner has frozen until the app is launched. No phase gate waits for them.

| ID | Hat | Size | Status |
|---|---|---|---|
| CONT-184 | The About screen's support links are set to the owner's URLs | XS | 🔲 after launch |

- **CONT-184** — split off CONT-139, found by CONT-114: `apps/web/src/config/support.ts` holds `patreon` and `tips`, both unset because the owner has no Patreon yet (her answer, 2026-12-05: the links can be added after launch). The row sets the URLs she gives (a stop for her) and changes nothing else: CONT-139 built the "Coming soon" line and CONT-114 the link, and `cont-139-support-coming-soon.test.tsx` already proves a set URL opens in a new tab.

---

## Phases 4–7 — cut when the phase before closes

| Phase | SPEC stage | Area | What it delivers |
|---|---|---|---|
| 4 | 4 | `WIZ` | The creation wizard, the level-up wizard, house rules |
| 5 | 5 | `HB` | The homebrew editor, the effect builder, before/after preview, several personal packs, `.gmpack` import and export with the import checks (ADR 003) |
| 6 | 6 | `PDF` | Own template (6a), filling an uploaded sheet (6b) |
| 7 | 7 | `POL` | Accessibility, performance, onboarding, optional Android |
| RU | — | `RU` | Russian locale, glossary check, Russian overlays for SRD texts (ADR 000); placed when phase 3 closes (its section above) |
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
- the Russian phase is placed when phase 3 closes (its section above);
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
