# OPS — Around the code

**Why this theme:** Some work changes no feature: CI, deploy, tooling and the project's documents.
It still needs an id, so that every commit starts with one and `git log --grep` finds it.
**SPEC:** none by default; each ticket names what it touches.
**Order and status:** [`BACKLOG.md`](../../tickets/BACKLOG.md) — never repeated here.
**Theme is closed when:** never. `OPS` stays open (see [`README.md`](../../tickets/README.md)).
**Read before starting:** `CLAUDE.md`, `docs/tickets/README.md`.
**This file:** the theme's closed tickets, moved here as each one closed. Open tickets are in
[`docs/tickets/OPS_TICKET.md`](../../tickets/OPS_TICKET.md).

---

### OPS-01 The library-packs and game-systems decisions · XS

**Hat:** ADR 003 and ADR 004 record the library packs and the game systems
**Where:** `docs/adr/003-library-packs.md`, `docs/adr/004-game-systems.md` — new; `CLAUDE.md`,
`docs/tickets/BACKLOG.md`, `docs/tickets/README.md` — changed
**Depends on:** Nothing

**What it should look like when done:**
1. ADR 003 says what the owner's note "GrimoireMancer — Library / Compendium Architecture"
   (2026-09-28) changes in the SPEC (packs), and how the owner stays clear of content rights.
2. ADR 004 says how the app grows past fifth edition: a game-free core, and one module per system.
3. `CLAUDE.md`: the opening line and the hard invariants on data, rulesets and licensing follow
   the two ADRs.
4. `BACKLOG.md`: phase 1 is marked for a re-cut before ENG-01; phase 5 grows; the `SYS` phase and
   the later Fantasy Grounds and community phases are listed; `README.md` has the `SYS` area.
5. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts before and after (lint files, test count).

**What came out of it:** The owner accepted both decisions on 2026-09-28, and asked that sharing
personal libraries never puts the rights risk on her as the owner (ADR 003, Part B). Checked
before writing: `packages/schema/src/index.ts` and `packages/engine/src/index.ts` export nothing
yet, so ADR 003's schema items and ADR 004's split cost no migration. The ADRs say plainly that
they are not legal advice; a lawyer's check is the gate of the future community-place phase. Not
done here, on purpose: the phase 1 re-cut (shown to the owner first) and any license check of another
system's content (each system's own ticket). Found, not fixed: nothing. Nothing for the
changelog; a person sees no change.

### OPS-02 The product decisions of 2026-09-29 · XS

**Hat:** ADR 005 records the product decisions of 2026-09-29
**Where:** `docs/adr/005-modes-free-version-table-link.md` — new; `CLAUDE.md`,
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-01

**What it should look like when done:**
1. ADR 005 records the owner's seven answers of 2026-09-29: 3 free characters; 1 free campaign with
   the table link; no limit on homebrew or packs; AI with the person's own key, free and off by
   default; the ITS colour values reused in our own code; campaign sync by the table link
   (peer-to-peer); partial mixing of the two editions, with golden F.
2. It also records what the discussion settled around them: the two modes, the free and paid
   table, no D&D Beyond link, dice skins, roll tables and generators, the DM tools, images, PDF
   extras, the fonts. It lists what it changes in the SPEC, what does not change, what is still
   open, and its sources.
3. `CLAUDE.md`: the external-requests invariant names the features a person turns on.
4. `BACKLOG.md`: the phase 1 re-cut note carries ADR 005's three phase 1 items; the later-phase
   paragraph names what ADR 005 reshapes and adds; OPS-03 is listed.
5. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** The gate is green: lint checked 52 files; typecheck passed in every
package; 6 test files, 18 tests passed, 0 failed, 577 ms. Measured for the ADR, not remembered:
the ITS colours from its `theme.css` (main branch), its license (GPL-2.0) from its `LICENSE`, and
each font's license (`OFL`) and Cyrillic support from Google Fonts' metadata and CSS API. Some
sources were blocked from the work environment (dndbeyond.com, dmheroes.com, the app stores,
supabase.com, cloudflare.com, shieldmaiden.app); the ADR marks those facts as coming from search
results, and names no server price. Differs from the chat: the fonts ship inside the app, because
SPEC §11 forbids loading them from a font server (found in SETUP-04's rake check). Found, not
fixed: nothing. Nothing for the changelog; a person sees no change.

### OPS-03 The design brief for the screens

**Hat:** The design brief for the screens exists
**Depends on:** OPS-02
**Size:** S
**Screen:** No — a document for designing screens; the app does not change
**SPEC:** §7 (screens and UX), §9 (every visible string is a key); ADR 005 items 1, 2, 3, 5, 7, 8, 9

---

#### 1. Where the code lives

**Main file:** `docs/design/BRIEF.md` — new.
- `CLAUDE.md` — one row in the doc map.

#### 2. What is missing now

- `ls docs` gives `CHANGELOG.md RUNNING.md SPEC.md adr archive tickets`: there is no `design`
  folder.
- The screens are described in SPEC §7, in Russian, with no style. The style is in ADR 005 item 7.
  The modes, the DM tools and the free and paid marks are in ADR 005 items 1, 2 and 9. Nothing
  gathers them in one place that a design tool can read.

#### 3. What it should look like when done

1. `docs/design/BRIEF.md` exists, in English, in six parts.
2. **Part 1, the app:** what it is, in five lines; the two modes; the bottom bar: Characters ·
   Library · Dice · Table (DM mode only) · Settings.
3. **Part 2, the rules every screen follows:** tap a number to roll it; long-press to see where it
   comes from; play mode locks the sheet; touch targets of at least 44 px; main actions in the
   lower half; one pattern, list → card → edit; phone first at 360×800, two columns on a tablet;
   dark by default; no "D&D" name, logo or official look (SPEC §3.4), only "5E compatible".
4. **Part 3, the style block:** the colours of ADR 005 item 7 for dark and light, Inter for text,
   the four heading-font candidates. It is ready to paste, and says that ADR 005 wins if the two
   ever differ.
5. **Part 4, the screens**, one section each: its purpose, what is on it, the main actions, its
   states (empty and full), and a free or paid mark where ADR 005 item 2 sets one. Sixteen
   screens:
   - Player: first start (the mode choice); the characters list; character creation; the
     character sheet (the header and six tabs); the roll dialog and the breakdown; damage,
     healing and rests; the library and an entry's card; my packs and the homebrew editor; dice;
     settings with the theme editor.
   - DM: campaigns and one campaign's page; the initiative tracker; the bestiary and a monster's
     card; the encounter builder; the generators.
   - Both: a player's view of a campaign (roll requests, gifts, the turn order).
6. **The sample numbers are golden B's** (SPEC §6.7), so the sheet shows real, hand-computed
   values: STR 17 (+3), DEX 13 (+1), CON 15 (+2), INT 8 (−1), WIS 12 (+1), CHA 10 (+0); hit
   points 12; AC 17; initiative +3; speed 30 ft.
7. **Part 5, the prompts:** one per screen, ready to paste into a design tool, plus a font sampler
   prompt that shows the four heading fonts side by side.
8. **Part 6, "What the owner chose":** an empty table, one row per screen plus the heading font.
   Results are written in as text: the choice, a link if there is one, notes. Mockup images are
   not committed, like screenshots.
9. `CLAUDE.md`'s doc map has one row: screen designs → `docs/design/BRIEF.md`.
10. The brief names no AI product and holds no rules text (`CLAUDE.md`).
11. The quality gate stays green.

#### 4. How to do it

1. Gather from SPEC §7.1–§7.5, §8.3 and §10, and from ADR 005 items 1, 2, 3, 5, 7, 8 and 9.
2. Write parts 1–4. Each screen section is short, 5–10 lines.
3. Write part 5. Each prompt is: "use the style block" + that screen's section + "phone
   360×800, dark and light".
4. Write the part 6 table.
5. Add the doc-map row.
6. The gate, §11, ✅, the commit, the push.

Decided here (ADR 002):
- **The style block repeats ADR 005's values.** "One fact, one place" says to point, not repeat.
  A design tool needs one block to paste, so the brief carries a copy, marked "ADR 005 wins".
  Reversing it: delete the block and paste from the ADR.
- **English**, like every document (`CLAUDE.md`). A design tool reads English.
- **Results as text, no images in the repository**, like screenshots.
- **Sixteen screens, not every dialog.** Smaller dialogs (conditions, spell slots, level-up) are
  designed in the phase that builds them.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- None new. The quality gate is run to show nothing else changed.
- Control numbers from: SPEC §6.7 golden B, copied as they stand.

#### 8. Checked against the source

Nothing to check: the brief states no rule. Its sample numbers are golden B's (SPEC §6.7), copied
unchanged. The term pair Race (2014) / Species (2024) comes from SPEC §6.3.

#### 9. Not in this ticket

- Design tokens in code: phase 2 (ADR 005 item 7).
- Russian screen text: the Russian phase (ADR 000).
- Building the theme editor, dice skins, the table link or payments: their later phases
  (ADR 005).
- Choosing the heading font: the owner, in the design step; written into part 6 afterwards.

#### 10. Rake check

- **No "D&D" or official look:** part 2 says so; the sample names are SRD names.
- **No rules text without an open license:** the brief quotes no rules; golden B's names (Savage
  Attacker, Alert, Graze, Second Wind) are SRD 5.2.1 names.
- **Nothing invisible:** the file is scanned for zero-width characters, byte-order marks and
  non-breaking spaces before the commit.
- **No tool attribution:** the brief says "a design tool" and names no AI product.
- **No user-facing string literal in a component:** not code; the brief says every label becomes
  an i18n key.

#### 11. What came out of it

`docs/design/BRIEF.md` exists: 371 lines, 16 screen prompts (P1–P16), 2 extra prompts (a heading
font sampler, an app map), and an empty "What the owner chose" table with 17 rows. `CLAUDE.md`'s doc
map has one new row. The gate is green: lint checked 52 files; typecheck passed; 6 test files,
18 tests passed, 0 failed, 783 ms. No invisible characters; no AI product named.

Differs from §3:
- **Five parts, not six.** The app summary, the rules and the style form one "base block", so
  the design tool gets them in one paste. Each screen's section is its prompt, so nothing is
  written twice. The parts: the base block, the screens, extra prompts, notes, the choices.
- **Added: where each colour may be used.** Contrast was measured with the WCAG formula:
  dark heading 3.31:1 and dark accent-bright 3.71:1 on bg (large text and icons only); dark
  accent 2.08:1 on bg (never text); light accent-2 2.95:1 on bg (never text); text-on-accent on
  light accent-dark 3.49:1 (large text only). Body text passes: 10.02:1 dark, 11.93:1 light.
- **Added: text-on-accent `#e5ebee`**, ITS's `--text-dl` (shared by both themes), because
  buttons need a text colour and ADR 005's table has none.

Found, not fixed: the contrast limits above bind the phase 2 ticket that turns the colours into
design tokens; they are written in the brief, and ADR 005 is not changed. Nothing for the
changelog; a person sees no change.

### OPS-04 Fewer stops · XS

**Hat:** ADR 006 removes the stops that protect nothing
**Where:** `docs/adr/006-fewer-stops.md` — new; `CLAUDE.md`, `PROMPTS.md`,
`docs/tickets/README.md`, `docs/adr/002-technical-choices.md`, `docs/tickets/BACKLOG.md` — changed
**Depends on:** Nothing

**What it should look like when done:**
1. ADR 006 records the owner's approval (2026-09-30) of two rules: a document-only ticket has no
   checkpoint; her answers to a list of questions are recorded at once. It lists what still stops.
2. `CLAUDE.md` ("The checkpoint"), `docs/tickets/README.md` (lifecycle step 4), ADR 002 ("What
   does not change") and `PROMPTS.md` (prompt 2) name the exception and point to ADR 006.
3. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** The owner approved both rules on 2026-09-30, "if nothing will crush final
goal". The ADR says why nothing does: a document-only ticket changes no code and no computed
number, and each change is one revertible commit. Kept on purpose: the checkpoint for code tickets
of size S and M, any ticket that changes an engine number, and a document that makes a new
decision for the owner (the phase 1 re-cut is the named example). The gate is green: lint checked 52
files; typecheck passed; 6 test files, 18 tests passed, 0 failed, 798 ms. Found, not fixed:
nothing. Nothing for the changelog; a person sees no change.

### OPS-05 The phase 1 re-cut · XS

**Hat:** Phase 1 is re-cut to follow ADRs 003–005
**Where:** `docs/tickets/BACKLOG.md` — the phase 1 section, the Order section, the OPS table;
`docs/tickets/README.md` — the `ENG` area line
**Depends on:** OPS-01, OPS-02

**What it should look like when done:**
1. Phase 1's table is in work order: the game-free core first, then the fifth-edition module
   (ADR 004 item 1). One area, `ENG`, covers both, so no new area code is needed.
2. One row makes the fifth-edition module its own package, which CI stops the core from
   importing (ADR 004 item 2).
3. One row builds the made-up test system, and the core's compute rows are tested on it
   (ADR 004 item 4).
4. The schema rows carry ADR 003's pack items from the start: `system`, the source details, no
   `meta.foundry`, no field that says where a pack came from. One row checks dependencies,
   dependency loops and a newer `schemaVersion` when packs load.
5. ADR 005's three phase 1 items each have a row: golden F, the ability-bonus source as a
   choice, the roll result's shape. Golden F's row shows its values to the owner before its test is
   written. This ticket writes no golden value.
6. Every row is XS, S or M, with a hat of one phrase without "and". No id is reused: an old row
   keeps its id when its meaning stays; a split-off part gets a new id; a row that goes gets ❌
   with the reason.
7. The gate line names golden F, the made-up test system and the core-import check.
8. The owner approved the rows in the chat before they were written (ADR 004, ADR 006 item 3).
9. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** The owner approved the rows on 2026-09-30, before they were written. Phase 1
now has 37 rows (was 23): 14 new (ENG-24 to ENG-37), none cancelled; 4 XS, 21 S, 12 M; no hat
holds "and" (counted by a script over `BACKLOG.md`). Old rows kept as they were: ENG-01, ENG-18,
ENG-22. Old rows with the same scope and only the hat reworded to drop "and": ENG-07, ENG-09,
ENG-10, ENG-13, ENG-14, ENG-15, ENG-19. Narrowed, with the split-off parts under new ids: ENG-03,
ENG-05, ENG-06, ENG-08, ENG-16, ENG-20, ENG-21. Checked in the code before cutting:
`packages/schema/src/index.ts` and `packages/engine/src/index.ts` hold only `export {};`, and Zod
is not installed, so the split costs no migration. Decided here (ADR 002): one area, `ENG`, for the
core and the module; the Order section reads "the order of its table"; ENG-31 picks the module's
package name and `system` id; the 90 % coverage bar covers the fifth-edition module too. The
made-up test system's expected values are test data, not goldens (ENG-27 note). No golden value
was written or changed. The gate is green: lint checked 52 files; typecheck passed in all 5
packages; 6 test files, 18 tests passed, 0 failed, 683 ms. Found, not fixed: nothing. Nothing for
the changelog; a person sees no change.

### OPS-06 Stop only for the owner's decisions · XS

**Hat:** ADR 007 limits stops to the owner's decisions
**Where:** `docs/adr/007-stop-only-for-the-owners-decisions.md` — new; `CLAUDE.md`, `PROMPTS.md`,
`docs/tickets/README.md`, `docs/adr/002-technical-choices.md`, `docs/adr/006-fewer-stops.md`,
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-04

**What it should look like when done:**
1. ADR 007 records the owner's rule of 2026-09-30: the chat stops only for a decision on ADR 002's
   "Still the owner's" list; no stop by ticket size; git and the push to `main` are never asked; a
   report ends with what was done and what comes next.
2. `CLAUDE.md` (the steps, "Stops", "Working with the owner"), `docs/tickets/README.md` (lifecycle
   step 4), ADR 002, ADR 006 and `PROMPTS.md` (prompts 2 and 6) follow it.
3. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** The owner set the rule on 2026-09-30, after the OPS-05 chat stopped or ended
with a question four times when only one was hers (the phase 1 rows). Still stops: everything on
ADR 002's list, which includes golden F's values (ENG-37) and golden A's dwarf check (ENG-09). No
longer stops: S and M tickets by size, engine tickets that match approved goldens, cutting a phase
into rows unless a row adds or drops a feature. The gate is green: lint checked 52 files;
typecheck passed in all 5 packages; 6 test files, 18 tests passed, 0 failed, 778 ms. Found, not
fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-07 the owner's design choices of 2026-09-30 · XS

**Hat:** The design brief records the owner's choices of 2026-09-30
**Where:** `docs/design/BRIEF.md` — Part 2 (the P4 prompt) and Part 5; `docs/tickets/BACKLOG.md`
**Depends on:** OPS-03

**What it should look like when done:**
1. Part 5, row P4: V3 "Thumb". The name and the stats row sit at the top. Hit points, "Damage",
   "Heal" and the tabs sit at the bottom, near the thumb.
2. The P4 prompt in Part 2 describes V3, so a new design made from it matches the choice.
3. Part 5 gains three rows. Base colours: not chosen; the base theme stays plain and calm, and
   paid skins add personality; Lavender and Cream are rejected. Overall design: not chosen; the
   app gets a first page instead of opening on a character sheet. Future skins: the six retro
   looks.
4. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** The owner chose from mockups on a design canvas. The mockups stay out of the
repository (BRIEF Part 4); Part 5 links the canvas. V3 shows the modifier large and the score
small, the reverse of the old P4 prompt; the new prompt follows V3. ADR 005 item 7 still names
the ITS colours: it changes by a new ADR once the owner picks the base colours. The gate is green:
lint checked 66 files; typecheck passed in all 5 packages; 10 test files, 59 tests passed,
0 failed, 1.26 s. The first commit left this ticket text out; a second commit with the same id
adds it. Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-08 The navigation the owner chose · XS

**Hat:** ADR 008 records the navigation the owner chose
**Where:** `docs/adr/008-navigation-start-page-no-bottom-bar.md` — new; `docs/design/BRIEF.md`,
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-07

**What it should look like when done:**
1. ADR 008 records the owner's decisions of 2026-09-30: no bottom bar; a start page with the game
   system and Player or Game master; a player page with My characters, the rulebook chapters
   with a source per chapter, Dice and My packs, and no create button; My characters with "+" in
   the corner and Actions on a swipe or "⋯"; recorded creation steps; a sheet whose features are
   used and tracked on it, and an edit mode; the reference app's ideas and parts, never its look.
2. ADR 008 lists what it changes in SPEC §7.1 and ADR 005 item 1, and what stays open.
3. BRIEF Part 1 describes the new navigation. P1 becomes the start page, P17 is the player page,
   and P2, P3, P4 and X2 no longer mention a bottom bar. Part 5 records the overall design.
4. `BACKLOG.md` notes for phase 2 that the SETUP-04 bottom bar is replaced.
5. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** The owner rejected the bottom bar and every home page built around it,
then described the flow and sent screenshots of a reference app. The screenshots stay out of the
repository, and the ADR does not name the app. The mockups are on the design canvas, page "Our
design v1". The SETUP-04 shell still shows the bottom bar; phase 2 replaces it, and `BACKLOG.md`
says so. The gate is green: lint checked 66 files; typecheck passed in all 5 packages; 10 test
files, 59 tests passed, 0 failed, 1.35 s. Found, not fixed: SPEC §7.1 still describes
the bottom bar; the SPEC is read, not edited, and ADR 008 overrides it. Nothing for the
changelog; a person sees no change.

---

### OPS-09 Sheet, dice, rulebook and campaign requirements · XS

**Hat:** ADR 009 records the owner's sheet, dice, rulebook and campaign requirements
**Where:** `docs/adr/009-sheet-dice-rulebooks-dm-control.md` — new; `docs/design/BRIEF.md`,
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-08

**What it should look like when done:**
1. ADR 009 holds every requirement the owner gave on 2026-09-30 after the ADR 008 mockups: the dice
   panel on the sheet; features by source; the About tab; the spellcasting line; Inspiration as
   eight-pointed stars, 3 by default, set by the DM; portrait and token frame; custom items,
   companions, sections and stats (her Vitality example); the honest, realistic dice animation;
   custom roll modifiers; several rulebooks and packs at once with the source on every entry;
   the campaign copy with DM changes and DM approval of important changes.
2. Each item names the phase that builds it; `BACKLOG.md` lists them by phase.
3. BRIEF's base block, P4 and P17 follow ADR 009; Part 5 points to it.
4. What stays open is listed in ADR 009.
5. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** the gate is green: lint checked 66 files; typecheck passed in all 5
packages; 10 test files, 59 tests passed, 0 failed, 1.34 s. Vitality's example numbers are
Iren's own modifiers (STR +3, DEX +1, CON +2; BRIEF Part 1), so 8 + 3 + 1 + 2 = 14 and
(14 − 10) / 2 = modifier +2. Found, not fixed: SRD's inspiration rule is not checked yet; ADR 009
item 5 marks it `[ПРОВЕРИТЬ]` for the ticket that builds Inspiration. Nothing for the changelog;
a person sees no change.

---

### OPS-10 Library, dice, creation, level and spell requirements · XS

**Hat:** ADR 010 records the owner's library, dice, creation, level and spell requirements
**Where:** `docs/adr/010-library-dice-creation-levels-turn-tab.md` — new; `docs/design/BRIEF.md`,
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-09

**What it should look like when done:**
1. ADR 010 holds every requirement the owner gave on 2026-09-30 after the ADR 009 mockups: "⋯" on
   Books in use to add packs; All sources; the one-page library with topics and full entries;
   custom dice and any count of dice; the Damage and Heal number pad; level-up by XP or
   milestone, with the DM's control in a campaign; the Turn tab; the spell slot grid; casting
   without a slot and granted spells marked "1/LR"; creation steps that open and close; ability
   score methods as data, with her three examples; changes reviewed together by the DM.
2. Each item names its phase; `BACKLOG.md` lists them by phase.
3. BRIEF P3, P4, P6, P7, P9, P11 and P17 follow ADR 010; Part 5 points to it.
4. What stays open is listed in ADR 010.
5. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** the gate is green: lint checked 66 files; typecheck passed in all 5
packages; 10 test files, 59 tests passed, 0 failed, 1.72 s. The "Turn" tab's name was chosen so
it does not clash with the "Actions" list behind "⋯". Found, not fixed: nothing. Nothing for the
changelog; a person sees no change.

---

### OPS-11 Every detail is recorded · XS

**Hat:** `CLAUDE.md` says every detail the owner gives is recorded in the same chat
**Where:** `CLAUDE.md` — "Working with the owner"; `docs/tickets/BACKLOG.md`
**Depends on:** OPS-10

**What it should look like when done:**
1. "Working with the owner" has a bullet: every requirement, design choice or technical detail
   the owner gives in the chat is written, in the same chat, into the file that owns it (an ADR for
   a decision, `docs/design/BRIEF.md` for a screen); the report names the file and the commit.
2. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** The owner asked on 2026-09-30 that technical details she adds later be
recorded too, so nothing is forgotten; ADRs 009 and 010 were the first records of this kind. The
gate is green: lint checked 66 files; typecheck passed in all 5 packages; 59 tests passed,
0 failed. Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-12 Full descriptions on the sheet · XS

**Hat:** ADR 011 records full descriptions on the sheet
**Where:** `docs/adr/011-descriptions-on-the-sheet.md` — new; `docs/design/BRIEF.md`,
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-11

**What it should look like when done:**
1. ADR 011 records the owner's requirement of 2026-09-30: every ability, skill, feature, feat, spell
   and item opens and closes its description in place; tapping one shows "See full
   description", the exact text of its source, with the source named; only openly licensed text
   or the person's own packs are shown.
2. BRIEF P4 and `BACKLOG.md` follow it.
3. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** the first record made under OPS-11's rule. The owner then placed it: for a
spell, the summary and "See full description" sit in the cast panel, above "Cast"; the separate
spell card mockup was removed, and a second commit with this id records that. The gate is green: lint
checked 66 files; typecheck passed in all 5 packages; 59 tests passed, 0 failed, 1.50 s. Found,
not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-13 No personal name · XS

**Hat:** No personal name for the owner appears in the repository
**Where:** every document that named the owner; `CLAUDE.md` — "What does not go in this
project"; `docs/adr/007-…` — renamed
**Depends on:** OPS-12

**What it should look like when done:**
1. No file in the repository names the owner. Each mention says "the owner" instead.
2. ADR 007's file is `007-stop-only-for-the-owners-decisions.md`, and every link points to it.
3. `CLAUDE.md` has a rule: no personal name for the owner in any file, commit message, mockup or
   chat reply, and none taken from an account, email or repository address.
4. No code changes. The quality gate stays green.

**Tests:** none new; `git grep -i` for the old name finds only the GitHub account in the public
link's address. Control numbers: the gate's counts.

**What came out of it:** the owner asked on 2026-09-30 that the name never be used; it was not
their name. The owner's name appeared in 20 files; all now read "the owner". The GitHub account
name stays only inside the link `https://alinault.github.io/MythWeld/` and the repository's
path, because those are addresses: changing them means renaming the account or the repository,
which only the owner can do on GitHub. Found, not fixed: six earlier commit messages and one
commit's author field still hold the name; removing them rewrites the history of `main`, which
waits for the owner's answer. Nothing for the changelog; a person sees no change.

---

### OPS-14 The library's look on the phone · XS

**Hat:** ADR 012 records the library's look on the phone
**Where:** `docs/adr/012-library-look-on-the-phone.md` — new; `docs/design/BRIEF.md`,
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-13

**What it should look like when done:**
1. ADR 012 records the owner's choice of 2026-09-30: an entry opens in a floating window over
   the list; the list page's controls, groups, cards and markers; the window's parts, "Damage
   dice" by level included.
2. It states that nothing is copied from the two references: no text, images or styling.
3. BRIEF P7 and `BACKLOG.md` follow it.
4. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** the references were a tabletop app's floating spell window and a
website's spell page, which the owner likes for its overall layout; the ADR names neither. The
website's comments section is not taken: the app has no server for it. The gate is green:
lint checked 66 files; typecheck passed in all 5 packages; 59 tests passed, 0 failed, 1.75 s.
Found, not fixed:
nothing. Nothing for the changelog; a person sees no change.

---

### OPS-15 The owner's requests of 2026-10-01 · XS

**Hat:** ADR 013 records the owner's requests of 2026-10-01
**Where:** `docs/adr/013-temp-hp-creation-dm-tools-home-tabs.md` — new; `docs/design/BRIEF.md`,
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-14

**What it should look like when done:**
1. ADR 013 records each request: temporary hit points, the level on the token, level-up
   approval, spells per ruleset, filled triangles, the roll calculator, optional feats, the
   ability bonus conflict, the DM's rights, edits, approvals tab and actors, the system preview,
   the Player and DM squares, and the home page's six sections.
2. It lists what is still open, the six level options and the screenshots still to come
   included.
3. BRIEF P1, P3, P4, P6, P7, P9, P11, P17 and Part 5, and `BACKLOG.md`, follow it.
4. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** the reference for the roll calculator was three screenshots of a
website's ability score calculator; the ADR takes the order of its parts, not its text or look.
BRIEF P3 item 6 said "pick one"; the owner's rule is either or both outside a campaign, and the
DM's call inside one. The level-up screenshot the owner named did not arrive; ADR 013 lists it
as open. The gate is green:
lint checked 66 files; typecheck passed in all 5 packages; 59 tests passed, 0 failed, 1.57 s.
Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-16 The spell description's layout · XS

**Hat:** ADR 013 records the spell description's layout
**Where:** `docs/adr/013-temp-hp-creation-dm-tools-home-tabs.md`, `docs/design/BRIEF.md`,
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-15

**What it should look like when done:**
1. ADR 013 item 6 records the spell's description, top to bottom, with a small top part (type
   line, source, casting time, range, duration, components), so the text starts high.
2. The items after it are renumbered, with their cross-references; "A better layout for the
   spell's description" leaves "Still open".
3. BRIEF P7 and `BACKLOG.md` follow it.
4. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** the reference was four screenshots of a website's spell page, two
spells, the top and the bottom of each. The owner's change to it: the top part is smaller. The
website's link, bookmark and close buttons map to share, bookmark (ADR 013 item 17) and close;
ADR 012's homebrew copy and edit move into a "⋯" menu, so the title row keeps its room.
The gate is green: lint checked 66 files; typecheck passed in all 5 packages; 59 tests passed,
0 failed, 1.59 s.
Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-17 What Quick rules holds · XS

**Hat:** ADR 013 records what Quick rules holds
**Where:** `docs/adr/013-temp-hp-creation-dm-tools-home-tabs.md`, `docs/design/BRIEF.md`,
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-16

**What it should look like when done:**
1. ADR 013 item 18 records Quick rules: every SRD rule, English first; search; topic cards; a
   topic and a rule each open in a floating window.
2. It records that a word whose entry or rule exists is a link in every text of the app, and a
   word with no target stays plain text.
3. "What Quick rules holds" leaves "Still open". BRIEF P17 and `BACKLOG.md` follow it.
4. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** the reference was ten screenshots of a website's DM screen reference:
its topic list, the Action and Reaction topics, and four rules opened over a topic. The
owner's changes to it: all the rules, and English first. The topic names in item 18 are
examples from the reference, written in English; the final list is set from the SRD text when
phase 3 builds it. The website's comments section is not taken: the app has no server for it.
The gate is green: lint checked 66 files; typecheck passed in all 5 packages; 59 tests passed,
0 failed, 1.49 s.
Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-18 Level up in the sheet's "⋯" menu · XS

**Hat:** ADR 013 records Level up in the sheet's "⋯" menu
**Where:** `docs/adr/013-temp-hp-creation-dm-tools-home-tabs.md`, `docs/design/BRIEF.md`,
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-17

**What it should look like when done:**
1. ADR 013 item 2 records the owner's choice: the class line next to the name ("Fighter 1")
   is the level; no separate level plate; Level up is the first entry of the sheet's "⋯" menu;
   a level change in the DM's review shows as "Fighter 1 → 2".
2. The six level plates leave "Still open"; BRIEF Part 5 marks them rejected.
3. BRIEF P4 lists the sheet's "⋯" menu, top to bottom; P11 follows item 2.
4. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** the owner pointed out that "Fighter 1" already states the level, and
asked what else the "⋯" menu holds. Its entries are a layout choice (ADR 002): every entry is a
feature that already exists elsewhere (ADR 008 item 4's Actions, the rules options of ADR 013
item 9 and BRIEF P3, the core's undo of ADR 004). Rest and Edit stay header buttons, so no entry
appears twice. A multiclass character's line ("Fighter 3 / Wizard 2") is drawn when phase 2
builds the header. The gate is green: lint checked 66 files; typecheck passed in all 5
packages; 59 tests passed, 0 failed, 1.60 s.
Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-19 Three corrections to the mockups · XS

**Hat:** ADR 013 takes the owner's three corrections to the mockups
**Where:** `docs/adr/013-temp-hp-creation-dm-tools-home-tabs.md`, `docs/design/BRIEF.md`,
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-18

**What it should look like when done:**
1. ADR 013 item 6: no "Damage dice" list in a spell's window; on the sheet, a spell's dice
   follow the character's level by themselves after a level-up.
2. ADR 013 item 7: a chevron in a circle, an outline icon in the text colour, down when closed
   and up when open, turning with a short animation; the same control everywhere something
   opens and closes. It replaces the filled triangles.
3. ADR 013 item 18: everything behind an open rule window is dimmed, the topic window included.
4. BRIEF P3, P7, P17 and `BACKLOG.md` follow it. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** the owner marked the corrections on a picture of four mockups and sent
two pictures of a chevron in a circle as an example of the shape, not to be copied. "🔻 and 🔺"
in OPS-15 was read as the exact look; the owner meant the shape of an arrow tip. The owner
asked whether such arrows are images; the answer given: they are icons, vector drawings in
code, which is what lets them take the theme's colours and turn. The gate is green: lint
checked 66 files; typecheck passed in all 5 packages; 59 tests passed, 0 failed, 1.63 s.
Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-20 What the design decisions change in the engine · S

**Hat:** ADR 014 records what the design decisions change in the engine
**Where:** `docs/adr/014-what-the-design-changes-in-the-engine.md` — new;
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-19

**What it should look like when done:**
1. ADR 014 reads ADRs 008–013 against SPEC §5.1–§5.8, §6.4, §6.5, ADR 005 item 3 and the
   phase 1 rows, and lists each place the design reaches the schemas, the character document,
   the actions or the dice, with the rows it changes.
2. A conflict between an older ADR and the owner's newer decision is named, with which one wins.
3. The notes of each changed row in `BACKLOG.md` point at the ADR's item; the rows, their order
   and their sizes stay.
4. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** the owner asked on 2026-10-01 what the design decisions change in the
plan and in the code, as a priority. One conflict: ADR 005 item 3.4 said "never both" for ability
increases from a 2014 race and a 2024 background; ADR 013 item 10 allows both, with a warning;
the newer decision is the owner's and wins (ADR 014 item 1). One gap the design exposed: SPEC
§5.1 makes a `key` unique among a character's active packs, which a character mixing both SRDs
could never satisfy, since the same entry has the same key in each; keys are now unique within a
ruleset (item 2). Six things the design needs are added to the character document's tickets
now rather than as migrations later (item 8). Every change becomes one log entry shape that serves
undo, the change history, the DM's grouped review, the DM's edit and a waiting level-up
(item 10). Phase 1 keeps its rows; 13 row notes now point at ADR 014. The gate is green: lint
checked 66 files; typecheck passed in all 5 packages; 59 tests passed, 0 failed, 1.82 s.
Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-21 The current design, kept open · XS

**Hat:** The design brief records the current design, kept open
**Where:** `docs/design/BRIEF.md`, `docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-20

**What it should look like when done:**
1. BRIEF says it is open: the first round ended on 2026-10-01; later phases bring more rounds.
2. Part 5 names, for every screen drawn, the current design and its boards on page
   "Our design v3"; the screens not drawn yet say so.
3. One row lists what is still open in the design.
4. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** the owner closed the first design round on 2026-10-01 ("looks amazing
for now") and asked that the design file stay open for later rounds. 10 of the 17 screens now
have a current design on the canvas (P1–P7, P9, P11 in part, P17); P8, P10, P12–P16 are not
drawn. P5 is drawn but was never reviewed on its own, and the row says so. The gate is green:
lint checked 66 files; typecheck passed in all 5 packages; 59 tests passed, 0 failed, 1.61 s.
Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-22 The current mockups in the repository · S

**Hat:** The current mockups are kept in the repository
**Where:** `docs/design/mockups/` — new (41 boards, `canvas.json`, `README.md`, `generator/`,
`.gitignore`); `docs/design/BRIEF.md`, `CLAUDE.md`, `biome.json`, `docs/tickets/BACKLOG.md` —
changed
**Depends on:** OPS-21

**What it should look like when done:**
1. The current design's boards (page "Our design v3") and the six future-skin ideas are in
   `docs/design/mockups/`, as HTML text, with the canvas index for those two pages.
2. The scripts that generate them are in `generator/`, and rebuild every board byte for byte
   from the repository, with no path from this machine.
3. `README.md` says what each board shows, how to read a file, and how to change one.
4. `CLAUDE.md`'s doc map, BRIEF Part 4 and the phase notes point at the folder.
5. The quality gate stays green; the folder is outside lint, being generated files.

**Tests:** none new. Control numbers: a rebuild in an empty copy (`gen9`, `gen11`, `gen12`,
`gen14` in that order) compared with `cmp` against the committed files; the gate's counts.

**What came out of it:** the owner asked on 2026-10-01 that the design be kept where every chat
can see and build from it, so the progress is not lost. Until now the mockups lived only on the
design canvas, and their generators only in a working folder that is deleted when a chat ends.
BRIEF Part 4 kept mockup images out of the repository; the mockups are text, and the rule now
says so: images and screenshots still stay out. Checked before committing: no personal name (each
token of the commit authors' names and emails compared with the files: one hit, the icon name
"users"), no tool name, no "D&D", no hidden character. The generators had four paths of the
working folder and the renderer two of this machine; they now use the repository's own paths and
the system's temporary folder, and `CHROMIUM_PATH` is optional. The rebuild gave 41 of 41 files
identical. Earlier canvas pages (v1, v2, the palettes, the reference redraws) stay on the canvas
only; they are rejected or replaced rounds. The folder is 1.1 MB. The gate is green: lint
checked 66 files; typecheck passed in all 5 packages; 59 tests passed, 0 failed, 1.56 s.
Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-23 The design reference, checked for gaps · XS

**Hat:** The design reference lists its tokens and its undrawn parts
**Where:** `docs/design/mockups/README.md`, `docs/design/BRIEF.md`, `docs/tickets/BACKLOG.md` —
changed
**Depends on:** OPS-22

**What it should look like when done:**
1. The mockups' README lists the placeholder tokens the boards use: colours with their measured
   contrast, fonts, sizes, corners, the phone frame.
2. BRIEF Part 5's "Still open" row names every requirement written in an ADR but not drawn yet,
   and the dark theme.
3. No code changes. The quality gate stays green.

**Tests:** none new. Control numbers: the colours printed from `generator/gen5.py` and
`generator/gen13.py`, contrast from `generator/gen2.py`; font sizes and corner radii counted
across the 35 `V3-*` boards with `grep`; each ADR 008–013 requirement searched for in the boards;
the gate's counts.

**What came out of it:** the owner asked whether the app's design is fully referenced. Every
request from the chats has a written home (ADRs 008–014, BRIEF), and the current boards are in
the repository (OPS-22). Two gaps were found and closed in writing: the boards' colours, fonts
and sizes were only inside the generator scripts, and nothing listed which written requirements
have no board. Eight of them have none (the real-looking throw, own roll modifiers with "Send to
DM", the campaign copy, encounter templates, the Bookmarks page, and the Change history, Rules
options and Export screens), and the dark theme is not drawn. The reference screenshots the
owner sent stay out of the repository: screenshots are never committed, and two of the
references hold text without an open license; ADRs 008, 012 and 013 say in words what was taken
from each. The gate, run again after rebasing onto ENG-24 and ENG-05, is green: lint checked
70 files; typecheck passed in all 5 packages; 82 tests passed, 0 failed, 1.68 s.
Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-24 The whole design canvas in the repository · XS

**Hat:** The whole design canvas is kept in the repository
**Where:** `docs/design/mockups/` — 82 boards added, `canvas.json` and `README.md` changed;
`docs/design/BRIEF.md`, `docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-23

**What it should look like when done:**
1. Every board of the design canvas, all nine pages, is in `docs/design/mockups/`, and
   `canvas.json` indexes all of them.
2. The README names each page, its files and what it is, and says how to rebuild the canvas
   from the folder if the canvas is lost.
3. No code changes. The quality gate stays green.

**Tests:** none new. Control numbers: 123 boards in `canvas.json`, 123 `*.dc.html` files, no
board without its file, no link between boards pointing at a missing file; the files per page
counted against the canvas index; a rebuild of the `V3-*` boards with the full index gave the
same files and the same index; the gate's counts.

**What came out of it:** the owner asked whether other chats can see the canvas and what was
done in this one. They cannot see this chat; they see the repository, and the canvas only through
its link, on the owner's account. OPS-22 kept the current page and the skins (41 boards); the
other seven pages (82 boards, 1.6 MB) were only on the canvas. Checked before adding them, as in
OPS-22: no personal name, no tool name, no trademark, no hidden character, and no text longer
than a sentence that is not ours. The folder is now 2.6 MB. The earlier pages were not rebuilt
from their scripts; the README says so. The gate is green: lint checked 70 files; typecheck
passed in all 5 packages; 82 tests passed, 0 failed, 1.71 s.
Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-25 Screens are built from their mockups · XS

**Hat:** Every ticket that builds a screen names its mockup boards
**Where:** `docs/tickets/TEMPLATE.md`, `PROMPTS.md`, `docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-24

**What it should look like when done:**
1. The ticket template's full form asks a screen ticket for its boards in `docs/design/mockups/`
   and its row in BRIEF Part 5; the short form gains a "Screen" line.
2. Prompt 2 builds a screen from its boards and shows the screenshots next to them; prompt 6
   makes each row that builds a screen name its boards.
3. No code changes. The quality gate stays green.

**Tests:** none new; the quality gate is run to show nothing else changed. Control numbers: the
gate's counts.

**What came out of it:** the owner asked how the design can stay available to the project all
the time. Three things already hold it: the repository keeps every board (OPS-22, OPS-24), and
`CLAUDE.md`, which every chat reads first, points at the folder. What was missing is a step that
makes a chat open the design: a ticket could be expanded and built without looking at it. Now the
template, the two prompts that start a ticket or a phase, and the phase notes (OPS-22) all send
it there. The canvas page itself stays on the owner's account; pinning it in the sidebar keeps it
one tap away for the owner. The gate is green: lint checked 74 files; typecheck passed in all 5
packages; 111 tests passed, 0 failed, 2.02 s.
Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-26 Every look is a skin's data · XS

**Hat:** ADR 015 makes every look a skin's data
**Where:** `docs/adr/015-skins-everything-that-changes-the-look-is-data.md` — new; `CLAUDE.md`,
`docs/design/BRIEF.md`, `docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-25

**What it should look like when done:**
1. ADR 015 records what the owner's skins can change: colours and fonts, part styles, motion,
   backgrounds, token frames, dice and their effects, seasons, and an animated portrait.
2. It records how the app is built for them: no look in a component, a skin as data with a
   schema, slots, a fixed menu of part styles, animation presets, motion that respects the
   person and the battery, fonts shipped with the app, ownership set by the app.
3. `CLAUDE.md` gains the hard invariant; the phase notes and BRIEF Part 5 point at the ADR.
4. No code changes. The quality gate stays green.

**Tests:** none new. Control numbers: `apps/web/src/index.css` and `apps/web/src/config/app.ts`
read for colours outside the tokens; the gate's counts.

**What came out of it:** the owner asked on 2026-10-01 whether it is too late to prepare the code
for sellable skins with animations, animated frames and backgrounds, animated portraits, 3D dice
effects and seasonal themes. It is not: no real screen exists yet; phase 2 builds the first. The
shell (SETUP-04) already keeps its colours as tokens in `index.css`; the one colour outside them,
`APP_BACKGROUND_COLOR` in `config/app.ts`, is the web-app manifest's background, which can only be
a fixed value. The mockups load their fonts from a font service; that is allowed on the canvas
only, and ADR 015 item 10 keeps it out of the app. Left open for the owner: whether a seasonal
skin switches on by itself. The gate is green: lint checked 74 files; typecheck passed in all 5
packages; 111 tests passed, 0 failed, 1.95 s.
Found, not fixed: nothing. Nothing for the changelog; a person sees no change.

---

### OPS-27 Closed tickets leave the working files · XS

**Hat:** Closed tickets leave the files a new chat reads
**Where:** `docs/tickets/ENG_TICKET.md`, `docs/tickets/OPS_TICKET.md` — closed tickets moved to
`docs/archive/tickets/`; `docs/tickets/README.md`, `CLAUDE.md`, `PROMPTS.md`,
`docs/tickets/BACKLOG.md` — changed
**Depends on:** OPS-26
**Screen:** No

**What it should look like when done:**
1. The open ticket files hold only their theme header and open tickets. Every closed ENG and OPS
   ticket is in `docs/archive/tickets/<AREA>_TICKET.md`, word for word.
2. `docs/tickets/README.md` lifecycle: a ticket moves to the archive when it closes, not when its
   theme closes. `CLAUDE.md`'s steps and `PROMPTS.md` prompts 2 and 4 name that step.
3. `BACKLOG.md` keeps notes for open rows only.
4. Out-of-date text is gone: `PROMPTS.md` prompt 1 (it stopped to show §3 and §4, which ADR 007
   removed), `CLAUDE.md`'s "`RUNNING.md` does not exist before SETUP-09", `BACKLOG.md`'s "cut
   before the first line of code".
5. No code changes. The quality gate stays green.

**Tests:** none new. Control numbers: `wc -c` before and after; the gate's counts.

**What came out of it:** the owner asked on 2026-10-01 to find what costs a new chat too many
tokens or conflicts, and to clean it without touching the goal or the routine. Measured with
`wc -c`, in bytes: `docs/tickets/ENG_TICKET.md` 85,834 → 988; `docs/tickets/OPS_TICKET.md`
50,639 → 635; `docs/tickets/BACKLOG.md` 23,003 → 20,384 (with the OPS-27 row). The moved
tickets are unchanged; their notes in `BACKLOG.md` were checked against the tickets first (the
owner's ENG-02 and SETUP-05 decisions are in ENG-02 §4 and SETUP-04 §4). Prompt numbers 2–7 stay,
because ADR 006 and ADR 007 cite them.
Found, not fixed: `docs/design/BRIEF.md` still holds screen text that later ADRs replaced (for
example ADR 013 replaces "pick one" in P3), so a screen ticket reads BRIEF and the ADRs together.
It is left until phase 2 opens, when the first screen ticket reads them.
Nothing for the changelog; a person sees no change.

---

### OPS-29 The phase 2 cut, in waves · S

**Hat:** Phase 2 is cut into rows that run in waves
**Where:** `docs/tickets/BACKLOG.md` — the phase 2 section (new), the later phases' table and
notes, the ENG-64 and OPS-28 notes, the Order section; `docs/tickets/SHEET_TICKET.md`,
`docs/archive/tickets/SHEET_TICKET.md` — new, the theme header only
**Depends on:** ENG-69, which made ENG-64 phase 1's last open row

**What it should look like when done:**
1. Phase 2 has rows of size XS, S or M, each with a hat of one phrase without "and", in work
   order, under the gate of SPEC §12 stage 2 as ADR 000 changes it. Its last row carries the
   gate's proof.
2. Every line of SPEC §12 stage 2's list, and every item ADRs 008, 009, 010, 011, 013 and 015
   place in phase 2, has a row. No row adds or drops a feature (ADR 007 item 4).
3. Every phase 1 note that named phase 2 is the note of the row that takes it, and is gone from
   the later phases' notes; a note that also names a later phase keeps that part there.
4. A wave table says which rows can run in parallel chats: in one wave, no two rows own one file,
   and at most one row may change a stored shape.
5. The SHEET theme files exist with the header only, so two first rows of wave 1 never both
   create them.
6. No code changes. The quality gate stays green.

**Tests:** none new. Control numbers: a script over `BACKLOG.md` counts the rows, the hats that
hold "and", the sizes, each row's place in the waves and each row's note; the gate's counts.

**What came out of it:** the owner asked on 2026-10-22, while ENG-69 ran, for the next tickets she
can start at the same time once it lands. ENG-69 landed as `c6e3395`. Phase 1's only open row is
then ENG-64, whose work is done, with the gate green, on its own branch and not on `main`; the
rows after it were not cut. Phase 2 now has 60 rows, SHEET-01 to SHEET-60: 7 XS, 38 S, 15 M. No
hat holds "and"; each row has a note; each row sits in exactly one of nine waves (counted by a
script). Every phase 2 item of SPEC §12 stage 2 and of ADRs 008–015 has a row. Placed in a later
phase, with the reason in the row's note: Link for the DM and Transfer (the table link), Level up
and Rules options in "⋯" (phase 4), score methods and the roll calculator (phase 4), a companion
with a sheet of its own (ADR 014 item 9). 23 notes moved from the later phases' notes to the
rows; the ADR 009, 010, 011, 013 and 015 notes now name the rows for their phase 2 part.
Decided here (ADR 002, ADR 007 item 4):
- the area `SHEET` also holds the rules rows the screens need, since they are phase 2 work;
- the row numbers follow the work order;
- one Dexie version holds all of phase 2's tables (SHEET-07), departing from SETUP-06 so that
  parallel rows never claim one version number;
- SHEET-11 and SHEET-30 create empty files for the pieces later rows fill, so the rows of a wave
  own different files;
- SHEET-08 gives names to the keys ENG-32 found, before the wave 6 tabs show them;
- the start page shows on every start until the owner decides (ADR 008 "Still open", ADR 007
  item 7).

Two rows may change a stored shape, SHEET-53 (alignment) and SHEET-57 (custom sections), and
they sit in different waves. OPS-28 belongs to no phase; its note now says it can run at once.
`pnpm test` ran four times on this documents-only change. Two runs passed; in two, ENG-52's
seeded-formula test passed its 5,000 ms limit (5,096 ms, 5,117 ms), and nothing else failed;
alone it took 2,157 ms. The gate's last run is green: lint checked 201 files; typecheck passed in
all 6 packages; 63 test files, 871 tests passed, 0 failed, 19.48 s; the speed pass, 2 passed,
3.88 s.
Found, not fixed: ENG-64's work waits on the branch `claude/eng-64-efz2ya`. It lands on `main`
with phase 1's gate run in its §11, as its note says. ENG-52's test fails by the machine's load,
as ENG-23's speed pass does: OPS-28's hat is widened to the whole gate, and its note holds the
measurements.
Nothing for the changelog; a person sees no change.

---

### OPS-31 The chat with the owner is in English · XS

**Hat:** The chat with the owner is in English
**Where:** `CLAUDE.md` — "Working with the owner" gets one bullet
**Depends on:** Nothing
**Screen:** No

**What it should look like when done:**
1. The owner asked in the chat after SHEET-17: speak only English while working on this project.
2. `CLAUDE.md`, "Working with the owner", first bullet: "The chat is in English, as everything in
   this project is."
3. Nothing else changes: `docs/SPEC.md` stays in Russian, and the Language section's three
   exceptions stay.

**Tests:** none; a document change. The quality gate runs as for any commit.
**What came out of it:** Done as item 2 says. Gate measured on this commit is in the chat report.
Nothing for the changelog; a person sees no change.

---

### OPS-30 `RUNNING.md` names the container's current Chromium path · XS

**Hat:** `RUNNING.md` names the container's current Chromium path
**Where:** `docs/RUNNING.md` — "Playwright's browser"
**Depends on:** Nothing
**Screen:** No

Found by SHEET-02 (SHEET-02 §11). Measured on 2026-10-29: `docs/RUNNING.md` gave
`/opt/pw-browsers/chromium-1194/chrome-linux/chrome`; `ls /opt/pw-browsers/chromium-1194` says
"No such file or directory". `/opt/pw-browsers/` holds `chromium`, `chromium-1243`,
`chromium_headless_shell-1243` and `ffmpeg-1011`; `chromium` is a symbolic link to
`/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` (Google Chrome for Testing 153.0.8010.12).

**What it should look like when done:**
1. `docs/RUNNING.md` gives `PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium pnpm e2e`, a path
   with no version in it, and says it is a link to the build the container has now.
2. `pnpm e2e` passes with that path.
3. Nothing else changes: `apps/web/playwright.config.ts` still reads the variable, and the closed
   tickets in `docs/archive/` keep the old path they measured with.

**Tests:** none new; a document change. `pnpm e2e` is run with the new path as proof.
**What came out of it:** `PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium pnpm e2e` in
`apps/web`: 18 passed, 0 failed, 18.8 s. The link is the container's, not the repository's; if
a later container drops it, the path to give is `ls -l /opt/pw-browsers/`'s current `chromium-*`
build. Nothing for the changelog; a person sees no change.

---

### OPS-28 The quality gate gives one verdict for one commit, whatever the load

**Hat:** The quality gate gives one verdict for one commit, whatever the load
**Depends on:** Nothing
**Size:** S
**Screen:** No
**SPEC:** §6.6 (the 10 ms budget the speed pass checks)

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/test/speed/compute.speed.ts` — changes: the verdict reads the
fastest run.
- `vitest.config.ts` — changes: both projects get a 60 s time limit per test and per hook.
- `docs/RUNNING.md` — changes: the speed pass's printed line, and the time limit.

#### 2. What is missing now

Two checks in `pnpm test` read the wall clock, so another process on the machine can fail them
with no code changed. Measured on `2da9707` in the cloud container (4 CPUs, Node 22.22.0). "Busy"
means that many `node` processes each spinning one CPU in a loop.

- ENG-23's speed pass fails when the median of 500 `compute()` runs × 4 is over 10 ms. Its line,
  quiet, 4 runs: 6.80, 6.39, 6.56, 7.30 ms; 4 busy, 4 runs: 6.89, 9.37, 7.20, 9.66 ms. ENG-66
  §11 measured 6.53 to 11.20 ms over 8 runs, 2 above 10.
- The same 500 runs, printed by a probe file (deleted after), 5 runs each: quiet, median × 4
  6.28 to 7.47 ms, fastest × 4 5.54 to 5.82 ms; 4 busy, median 6.43 to 10.71, fastest 5.55 to
  6.23; 8 busy, median 10.75 to 23.61, fastest 5.66 to 6.19.
- ENG-52's seeded-formula test (`packages/engine/test/average.test.ts`) runs under Vitest's
  default limit of 5,000 ms per test. Unit pass with coverage, quiet: 3,066 ms and 2,932 ms, the
  slowest test of 1,011. With 4 busy: 5,885 ms, failed; `1010 passed, 1 failed`.

#### 3. What it should look like when done

1. The speed pass fails when the fastest of its 500 runs × 4 is over 10 ms. Its line reads
   `compute(), level 20: fastest … ms × 4 = … ms (budget 10 ms); of 500, median … ms, slowest …
   ms`.
2. The speed pass still fails on a slower `compute()`: with 1.2 ms of busy waiting added to each
   run, it fails.
3. Every test and hook in both projects may take 60,000 ms before Vitest stops it.
4. `pnpm test` passes on an unchanged commit, quiet, with 4 busy and with 8 busy processes.
5. `docs/RUNNING.md` describes the new line and the time limit.

#### 4. How to do it

1. Speed pass: sort the 500 times as now; the verdict takes `times[0]`; the line also prints the
   median and the slowest, for a reader. Why the fastest: another process only adds time to a
   run, never takes it away, so the fastest run is the code's own cost and the load moves it
   least (§2: 5.54 to 6.23 ms over every load, against 6.28 to 23.61 for the median). A slower
   `compute()` makes every run slower, the fastest too, so the check still catches it. SPEC §6.6
   names the budget and the ×4, not the statistic, so this is a technical choice (ADR 002).
2. `vitest.config.ts`: one `limits` object, `testTimeout` and `hookTimeout` 60,000 ms, spread
   into both projects; an inline project does not take the root's `test` options. The limit's
   only job is to stop a test that hangs; 60 s is 20 times the slowest test, quiet.
3. `docs/RUNNING.md`: the new line, and one bullet on the limit.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/system-5e/test/speed/compute.speed.ts` — the check itself, renamed `its fastest
  compute() × 4 is at most 10 ms`; still inside ENG-23's `describe`, whose subject it is.
- The gate run quiet, with 4 busy and with 8 busy processes, twice each (§11).
- Control numbers: measured in §2; the budget from SPEC §6.6.

#### 8. Checked against the source

Nothing to check: no rules fact. SPEC §6.6 gives "10 ms", "level 20 with multiclassing" and "CPU
slowed ×4"; it names no statistic.

#### 9. Not in this ticket

- A faster `compute()`: none is needed, the fastest × 4 is about 5.7 ms.
- `docs/RUNNING.md`'s Chromium path: OPS-30.

#### 10. Rake check

- Measure, never estimate: every number in §2 and §11 is a run's output.
- The golden tests are the truth: no expected value changes; only a time limit and the timing
  statistic change.
- `packages/engine` stays pure: no source file changes.

#### 11. What came out of it

Done as §3 says, measured on `2da9707` with the change:
- Speed pass, fastest × 4: quiet 5.75 and 5.69 ms; 4 busy 5.65 and 5.64 ms; 8 busy 5.69 and
  5.80 ms. The median × 4 in the same runs: 6.64, 6.72; 6.84, 6.36; 8.20, 10.96 ms; the last
  would have failed the old check.
- ENG-52's test: quiet 2,880 and 2,980 ms; 4 busy 5,875 and 4,726 ms; 8 busy 8,081 and
  8,789 ms. Every unit run: 1,011 passed, 0 failed. The busy processes ran 120 s each, started
  before each pair of runs, so the second run of a pair was busy only for its first part.
- With 1.2 ms of busy waiting added to each run (not committed): `fastest 2.63 ms × 4 = 10.52 ms`,
  `1 failed | 1 passed`.
- `pnpm e2e`, not part of this ticket's gate, run to see the whole gate under load: quiet
  `18 passed (45.4s)`; with 8 busy, `18 passed (23.4s)`.
- No new `describe`: the change is to ENG-23's check and to the runner's settings; the code
  comment `OPS-28` is in both files.
- Rebased onto `13c1f2d` (SHEET-21, SHEET-61 and OPS-30 pushed meanwhile; OPS-30's ticket and
  row are kept beside this one). The gate there: lint checked 233 files; typecheck passed in all
  6 packages; unit 76 files, 1,030 tests passed, 0 failed, 17.02 s, lines 99.89 %; speed 2
  passed, 2.77 s, `fastest 1.62 ms × 4 = 6.50 ms`, up from about 5.7 ms with the two SHEET rows'
  engine code.
Found, not fixed: nothing.
Nothing for the changelog; a person sees no change.

### OPS-32 The changelog's format example names no real ticket · XS

**Hat:** The changelog's format example names no real ticket
**Where:** `docs/CHANGELOG.md` — the "Format" block
**Depends on:** Nothing
**Screen:** No

Found by SHEET-04 (SHEET-04 §11). Measured on `d4bee2f`: `docs/CHANGELOG.md` line 9 reads
`- 2026-MM-DD · SHEET-04 · Long-press on any number shows where it came from.`. SHEET-04 is the
part styles; the long press is SHEET-33. `grep -rn "SHEET-04"` finds the example beside the real
ticket.

**What it should look like when done:**
1. The format example reads `- 2026-MM-DD · AREA-NN · What a person can now see, in one
   sentence.`: the date, the id and the sentence are all placeholders, as `TEMPLATE.md`'s
   `<AREA-NN>` is.
2. `grep -rn "Long-press on any number"` outside `docs/archive/` finds nothing.
3. Nothing else changes: every real changelog line stays as it is, and the closed tickets in
   `docs/archive/` keep the old example they quoted.

**Tests:** none; a document change. The quality gate runs as for any commit.
**What came out of it:** Done as item 1 says. `grep -rn "Long-press on any number"` outside
`docs/archive/` and `node_modules`: no match. Gate measured on this commit is in the chat report.
Found, not fixed: nothing.
Nothing for the changelog; a person sees no change.

---

---

### OPS-33 The rows found in wave 7 join the waves, and a prompt runs several rows in one chat · XS

**Hat:** The waves hold every open row, and a prompt builds several rows in one chat
**Where:** `docs/tickets/BACKLOG.md` — the wave table of phase 2; `PROMPTS.md` — prompt 8
**Depends on:** SHEET-45, 47 and 49 closed
**Screen:** No

Found by SHEET-45, 47 and 49 (their §11): rows SHEET-72, 74, 75 and 76 were added with no wave, and
`BACKLOG.md` ended wave 8 at SHEET-35, 59, 69, 70. The owner's prompt for the last batch, five rows
in one chat, is in no file.

**What it should look like when done:**
1. Wave 8 holds SHEET-35, 59, 69, 70, 72, 75 and 76. SHEET-74 is wave 9, after wave 8: it reuses the
   field SHEET-69 makes for typed faces. SHEET-60 is wave 10. The rule on stored shapes names
   SHEET-76 too, since it changes the packs' shape.
2. `PROMPTS.md` has prompt 8, "Several rows in one chat", with the owner's rules for the run, and a
   line for it in the table at the end.
3. Nothing else changes: no row's hat, size or note.

**Tests:** none; `pnpm lint && pnpm typecheck && pnpm test` stay green.
**What came out of it:** Quality gate, 2026-11-04: `pnpm lint` 422 files, no fixes; `pnpm typecheck` clean; `pnpm test` 130 files, 1501 passed, 0 failed, 30.1 s, then speed 2 passed (no code touched; e2e not run). Nothing found. No changelog line (nothing a person can see).

---

### OPS-34 The rows found in wave 7's last batch join wave 8 · XS

**Hat:** Wave 8 holds the rows the last batch found
**Where:** `docs/tickets/BACKLOG.md` — the wave table of phase 2
**Depends on:** SHEET-51, 34, 58, 29, 52 and 57 closed
**Screen:** No

Found by those six tickets (their §11): rows SHEET-77 to SHEET-82 were added with no wave.

**What it should look like when done:**
1. Wave 8 holds SHEET-35, 59, 69, 70, 72, 75, 76, 77, 78, 79, 80, 81 and 82. None of the six new rows changes a stored shape, so the rule of one such row for a wave still holds (SHEET-76 is the wave's).
2. Nothing else changes: no row's hat, size or note, and no other wave.

**Tests:** none; `pnpm lint && pnpm typecheck && pnpm test` stay green.
**What came out of it:** Quality gate, 2026-11-04: `pnpm lint` 443 files, no fixes; `pnpm typecheck` clean; `pnpm test` 140 files, 1583 passed, 0 failed, 36.0 s, then speed 2 passed (no code touched; e2e not run). Nothing found. No changelog line (nothing a person can see).

---

### OPS-35 Phase 3 is cut into rows that run in waves

**Hat:** Phase 3 is cut into rows that run in waves
**Depends on:** Nothing (the cut is documents only; the rows wait for phase 2's gate)
**Size:** S
**Screen:** No
**SPEC:** §12 stage 3; §3, §6.8, §7.3, §9; ADR 003, 009, 010, 011, 012, 013, 014, 019

---

#### 1. Where the code lives

**Main file:** `docs/tickets/BACKLOG.md` — a phase 3 section (new), the later phases' table and notes,
the Order section, the OPS table. `docs/tickets/CONT_TICKET.md` and
`docs/archive/tickets/CONT_TICKET.md` — new, the theme header only, so two first rows of wave 1
never both create them. No code changes.

#### 2. What is missing now

Measured on `main` at `2cb9c48`:
- Phase 3 is one line in the later phases' table: "SRD 2014 and 2024 import, mechanics for levels
  1–5, the library, search, attribution". No row, no size, no wave.
- 17 notes name phase 3 (16 found by phase 1's tickets, 1 by SHEET-60) and six ADR notes list phase 3
  work by topic. None names a row.
- `packages/content` holds the two mini-packs of SHEET-08 and no import script.

#### 3. What it should look like when done

1. Phase 3 has rows of size XS, S or M, each with a hat of one phrase without "and", in work order,
   under the gate of SPEC §12 stage 3 as ADR 000 changes it. Its last row carries the gate's proof.
2. Every line of SPEC §12 stage 3's list, and every item ADRs 003, 009 to 014 place in phase 3, has a
   row. No row adds or drops a feature (ADR 007 item 4); a move to another phase is named in §11.
3. Every phase 3 note of phase 1 is the note of the row that takes it, and is gone from the later
   phases' notes. A note that also names a later phase keeps that part there.
4. A wave table says which rows can run in parallel chats: in one wave no two rows own one file, and
   at most one row edits the schemas and at most one claims a database version.
5. The CONT theme files exist with the header only.
6. No code changes. The quality gate stays green.

#### 4. How to do it

1. Read SPEC §3, §6.8, §7.3, §9 and §12 stage 3, ADR 003, 009 to 014 and 019, the 17 notes, the
   mockup boards of BRIEF P7 and P17, and `packages/content` as it is.
2. Split by file: one importer file per type, one mechanics file per entity, one list and one
   window file per topic. The files that every row would edit are made first (CONT-02, 03, 04, 05)
   so the later rows own different files.
3. Write the section and the notes with one script, then check it with a second one over the file.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

None new. Control numbers: a script over `BACKLOG.md` counts the rows, the hats that hold "and", the
sizes, each row's place in the waves and each row's note; the gate's counts.

#### 8. Checked against the source

- ADR 010 item 3 lists a Monsters topic in phase 3, and the schemas have no monster type (no
  `monster` in `packages/schema/src` or `packages/system-5e/src`, measured). So CONT-06, 20 and 52.
- SPEC §12 stage 3's gate line "поиск по «огнен» и по «fireb» находит одно и то же заклинание"
  needs a Russian name for Fireball. ADR 000 moves the Russian overlays to the Russian phase.

#### 9. Not in this ticket

- Any phase 3 code. Nothing starts before phase 2's gate is proved (SHEET-85, 86, 87, 60).
- The cut of phases 4 to 7: each is cut when the phase before closes.

#### 10. Rake check

- Hard invariants are not touched: no code, no content, no string.
- Owner's decisions: none is made for her. The four moves of §11 follow ADR 000, ADR 003 and
  ADR 010; each is named there so she can reverse it.

#### 11. What came out of it

The owner asked on 2026-11-08, while SHEET-85, 86 and 87 waited, for rows she can run in parallel
without breaking the process. Phase 3 now has 62 rows, CONT-01 to CONT-62: 2 XS, 32 S, 28 M (counted
by a script). No hat holds "and". Every row has a note and sits in exactly one of five waves: 5, 14,
40, 2 and 1 rows. Every phase 3 item of SPEC §12 stage 3 and of ADRs 003, 009 to 014 has a row. 16
notes moved from the later phases' notes into rows; six ADR notes now name rows.

Decided here (ADR 002, ADR 007 items 4 and 7; the easiest to undo is taken):
- **Monsters** are in phase 3 because ADR 010 item 3 says so: a type (CONT-06), an import (CONT-20)
  and a list (CONT-52).
- **The library's Export button** waits for phase 5's `.gmpack` export (ADR 003 item A5); CONT-18
  draws the page without it.
- **The gate's "огнен" line** moves to the Russian phase with the Russian names; phase 3 proves the
  typo search with "fireb".
- **Mechanics for levels 6 to 20** have no row: SPEC §12 stage 3's gate ends at level 5. The five
  facts phase 1 found for them wait in one note, "Levels 6 to 20", for the owner to place.
- **All schema widening** is one wave 1 row (CONT-05), so the importers of wave 2 never edit the
  schemas or the published JSON Schema.
- **The mini-packs are replaced late**, in wave 4 (CONT-61), so the goldens and `pnpm e2e` stay
  green while the mechanics rows write their files.
- **The SHEET-60 note** about picking the spells of a class list is now phase 4's alone; phase 3's
  Spells topic (CONT-43) shows the lists.

Quality gate, 2026-11-08: `pnpm lint` 454 files, no fixes; `pnpm typecheck` clean; `pnpm test` 144 files,
1655 passed, 0 failed, 33.0 s, then speed 2 passed, 2.7 s (no code touched; e2e not run). Found, not
fixed: nothing. Nothing for the changelog;
a person sees no change.

---

### OPS-36 A prompt runs a pack of rows through sub-chats in stages · XS

**Hat:** A prompt directs a pack of rows through sub-chats, stage by stage
**Where:** `PROMPTS.md` — prompt 9 and its line in the closing table
**Depends on:** OPS-35, OPS-33
**Screen:** No

The owner asked for a prompt for a new chat that takes the next pack of rows, starts the rows that can
run together in sub-chats, and holds back the rows that need them. Prompt 8 builds rows one after
another in one chat; no prompt starts several chats.

**What it should look like when done:**
1. Prompt 9 holds the pack of phase 3 that is left (46 rows: wave 2's CONT-19 and CONT-65, and wave 3)
   in five stages, each row of a later stage naming the rows it needs.
2. It says how a stage runs: one sub-chat for each row, at most 6 at once, a gate run on `main` when
   a stage closes, a repair sub-chat when it is red, and that the director builds nothing.
3. It gives the text each sub-chat gets, the stops that are likely to be the owner's, and the report.
4. Nothing else changes: no row's hat, size, note or wave.

**How the stages were cut (from the notes in BACKLOG.md, not from memory):**
- Stage 1 is what is left of wave 2; wave 3 starts when wave 2 is closed.
- A row waits for the rows whose files or results it uses: CONT-20 for CONT-68's `keyOf` in the frame;
  CONT-69 after CONT-68 and CONT-70, which edit the importer files and the schema it may touch;
  CONT-36 after CONT-37; CONT-39 and CONT-49 after CONT-70's item fields; CONT-44 after CONT-43;
  CONT-54 after CONT-53; CONT-58 after CONT-57; CONT-42 after CONT-41, CONT-19 and CONT-54; CONT-55
  after CONT-19 and CONT-54; CONT-56 after CONT-55; CONT-52 after CONT-20; CONT-21 after the importers.
- A wave holds one schema row (CONT-70), so no other row of the pack may edit the schemas.

**Tests:** none; `pnpm lint && pnpm typecheck && pnpm test` stay green.
**What came out of it:** Quality gate, 2026-12-03: `pnpm lint` 556 files, no fixes; `pnpm typecheck` clean; `pnpm test` 173 files, 2097 passed, 0 failed, 32.0 s (no code touched; e2e not run). Found, not fixed: nothing. No changelog line (nothing a person can see).

---

### OPS-37 Lint is green on main after the phase 3 rows · XS

**Hat:** Lint is green on main after the phase 3 rows
**Where:** `apps/web/test/phase3-frames.test.tsx` (the `cases` array), `apps/web/test/library-conditions.test.ts` (the `listed[0]` read)
**Depends on:** Nothing
**Screen:** No

Measured on `main` at 47d404a: `pnpm lint` failed with two findings. Rows removed by different CONT chats
left a multi-line `cases` array that the formatter wants on one line (format error), and
`listed[0]!.entity` uses a non-null assertion (`lint/style/noNonNullAssertion`).

**What it should look like when done:**
1. `pnpm lint` reports no finding.
2. `cases` in `phase3-frames.test.tsx` is one line, with the same single row.
3. `library-conditions.test.ts` reads `listed[0]?.entity`, throws a clear error when it is missing, and
   then checks the same values as before.
4. No behaviour change and no expected value change.

**Tests:** the two test files above, unchanged expectations; control numbers: the counts measured before the change (2522 tests, 140 e2e).
**What came out of it:** Quality gate, 2026-12-04, on a clean `main`: `pnpm lint` 820 files, no findings; `pnpm typecheck` clean; `pnpm test` 205 files, 2522 passed, 0 failed, 43.0 s; `pnpm e2e` 140 passed, 0 failed, 2.0 min. Same counts as before the change. Found, not fixed: nothing. No changelog line (nothing a person can see).

---

### OPS-40 ADR 025 records two source decisions of phase 3, and three missing rows are filed · XS

**Hat:** ADR 025 records two source decisions of phase 3, and three missing rows are filed
**Where:** `docs/adr/025-two-source-decisions-of-phase-3.md` — new; `docs/tickets/BACKLOG.md` — changed
**Depends on:** Nothing
**Screen:** No

The owner delegated two source questions to the director on 2026-12-06 ("decide optimally"): CONT-164's
Great Weapon Fighting (the row said a 1, the SRD text says a 1 or 2) and CONT-183's invocation options
(only in the pinned PDF, so its page range grew). Three things found by closed rows had no row.

**What it should look like when done:**
1. ADR 025 records both decisions, with commits `496d487` and `cc6d7a8`. ADR 024 was taken, so the number is 025.
2. `BACKLOG.md` has CONT-209 (Heavy reads the swapped stat, found by CONT-162), CONT-210 (Agonizing Blast repeatable and limited to known cantrips, found by CONT-160) and CONT-211 (SRD 5.1's Superior Hunter's Defense, found by CONT-152), with their found-by notes.
3. Nothing else changes: no code, no schema, no existing row.

**Tests:** none; only documents changed.
**What came out of it:** Documents only, 2026-12-06: no code touched, so the gate was not run; `git diff --stat` lists only files under `docs/`. Found, not fixed: nothing. No changelog line (nothing a person can see).

---

### OPS-39 A prompt runs the rest of phase 3 through sub-chats in lanes · XS

**Hat:** A prompt directs the rest of phase 3 through sub-chats, lane by lane
**Where:** `PROMPTS.md` — prompt 10 and its line in the closing table
**Depends on:** OPS-36
**Screen:** No

Prompt 9's run closed waves 2 and 3 but CONT-38, which waits for CONT-123 and CONT-124 (ADR 021). The
sub-chats found 50 more rows (CONT-76 to 127). `BACKLOG.md`'s wave table puts them in no wave, and
many of them edit the same engine files, so stages of rows that run together would collide.

**What it should look like when done:**
1. Prompt 10 lists every open phase 3 row (57: CONT-38, 60 to 62, 71 and 76 to 127) in nine lanes, the
   rows of a lane in order, and the order across lanes where a row needs another's result.
2. It ends with CONT-60, 61, 117 and 62 one after another, and holds CONT-62 until the owner has
   decided what to do with any row still open (a phase closes only when every row is ✅ or ❌).
3. It tells the director to check the lanes against each row's note before starting, and gives two
   words a sub-chat may end with (`NEEDS-SCHEMA`, `NEEDS-ORDER`) for a row that meets a collision.
4. Nothing else changes: no row's hat, size, note or wave.

**Decided here (ADR 002):** CONT-71, wave 4's schema row, starts early as the first row of lane S,
because it only needs wave 3's importers closed, and they are. The lanes are a first cut from the
notes, as the waves of OPS-35 were; the director's check is what makes them safe.

**Tests:** none; `pnpm lint && pnpm typecheck && pnpm test` stay green.
**What came out of it:** Quality gate, 2026-12-04: `pnpm lint` 905 files, no fixes; `pnpm typecheck` clean; `pnpm test` 218 files, 2680 passed, 0 failed, 44.4 s (no code touched; e2e not run). Found, not fixed: nothing. No changelog line (nothing a person can see).

---

### OPS-38 Duplicate ticket ids in the backlog get distinct ids · XS

**Hat:** Duplicate ticket ids in the backlog get distinct ids
**Where:** `docs/tickets/BACKLOG.md`, `docs/archive/tickets/CONT_TICKET.md`, `docs/archive/tickets/OPS_TICKET.md`
**Depends on:** Nothing
**Screen:** No

Chats that filed rows at the same time picked the same id. Measured with grep over `docs/`, `apps/` and
`packages/`, and with `git log -S` for which row came first:
- CONT-128: the `entityIndex` resync (found by CONT-115, 17:38) and the senses and carrying capacity on the sheet (found by CONT-103, 17:41).
- CONT-132: the Prefer-edition e2e wait (found by CONT-81, 18:17) and Shillelagh (found by CONT-38, 18:28).
- OPS-37: Lint is green on main (05:45) and the lanes prompt (17:22).

**What it should look like when done:**
1. The earlier row keeps the id: CONT-128 is the `entityIndex` resync, CONT-132 is the Prefer-edition e2e wait, OPS-37 is "Lint is green on main".
2. The later row gets the next free id: senses row CONT-128 → CONT-141, Shillelagh CONT-132 → CONT-142, lanes prompt OPS-37 → OPS-39 (OPS-38 is this ticket).
3. Every citation of a later row follows it: its table row and note in `BACKLOG.md`, and the closed tickets' §11 lines that cite it. No id is used by two rows.
4. No code, no row's meaning and no commit message changes.

**Tests:** none; `pnpm lint && pnpm typecheck && pnpm test` stay green.
**What came out of it:** Quality gate, 2026-12-04: `pnpm lint` 959 files, no fixes; `pnpm typecheck` clean; `pnpm test` 232 files, 2805 passed, 0 failed, 63.3 s

---

### OPS-41 The owner's two answers on starting equipment and the OGL notice are written into their files · XS

**Hat:** Two owner answers are written into the files that own them
**Where:** `docs/design/BRIEF.md` (Part 5), `docs/tickets/BACKLOG.md`
**Depends on:** Nothing
**Screen:** No

The owner answered two questions on 2026-12-06 ("Keep both", "Move it after launch").

**What it should look like when done:**
1. BRIEF Part 5 has a row "P3 Character creation, starting equipment": the SRD choices and the manual gear step both stay. CONT-191's note says so and that it removes or merges neither.
2. CONT-193 is out of the phase 3 table and is in "After launch", with its text, its id and the owner's answer; status `🔲 after launch`, not cancelled.
3. Nothing else changes.

**Tests:** none; the gate runs once to show nothing broke.
**What came out of it:** Documents only, 2026-12-06. No SPEC change, so no ADR: the starting-equipment answer is a screen decision and lives in BRIEF Part 5 only; CONT-191's note points there. Gate: lint clean, typecheck clean, 319 test files and 3570 tests passed, 0 failed (153.6 s), speed project 2 passed. No e2e (no `apps/web` change). Found, not fixed: nothing. Nothing for the changelog.

---

### OPS-42 Three found-not-fixed gaps of phase 3 are filed as rows · XS

**Hat:** Three found-not-fixed gaps of phase 3 are filed as rows
**Where:** `docs/tickets/BACKLOG.md`
**Depends on:** Nothing
**Screen:** No

Three closed rows left a gap in their "Not in this ticket" text. A search of `BACKLOG.md` and `docs/archive/` for the ammunition's magical mark, Evasion, Stand Against the Tide, temporary hit points and Produce Flame found no row that covers any of them.

**What it should look like when done:**
1. `BACKLOG.md` has CONT-226 (found by CONT-213), CONT-227 (found by CONT-211) and CONT-228 (found by CONT-222), each `🔲`, size S, with a found-by note under the table.
2. Nothing else changes: no code, no schema, no existing row.

**Tests:** none; only documents changed.
**What came out of it:** Documents only, 2026-12-07: `git diff --stat` lists only files under `docs/`, so the gate was not run. CONT-211's text puts Evasion and Stand Against the Tide in SRD 5.1's Hunter pick, so CONT-227 says SRD 5.1 for both. Found, not fixed: nothing. No changelog line (nothing a person can see).

---

### OPS-43 The Russian phase is cut into rows · S

**Hat:** The Russian phase is cut into rows
**Where:** `docs/tickets/BACKLOG.md`, `docs/tickets/README.md`
**Depends on:** Nothing
**Screen:** No

Phase 3 is closed and phase 4 runs in another chat. ADR 000 puts the Russian locale files, the glossary check and the Russian overlays in their own phase, and phase 3 moved the "огнен" search line there.

**What it should look like when done:**
1. `BACKLOG.md` has a phase RU section with its gate, lanes, waves and the rows RU-01 to RU-71, each `🔲`.
2. Rows touch only the Russian files, the language setting, the loader, the glossary, the names and overlay files and their build step. RU-58 is the only NEEDS-SCHEMA row; RU-57 is the only licence question; RU-69 (the wizard's keys) is filed and not in a wave.
3. The "Phases 4–7" table row, the Order line and the README area row say the phase runs next to phase 4.

**Tests:** none; only documents changed.
**What came out of it:** Documents only, 2026-12-08. Counts were measured over `packages/content/built` and `apps/web/src/locales/en` (they are in the section). The engine's search already finds a Russian name: a probe with `{ en: 'Fireball', ru: 'Огненный шар' }` found it by "огнен". Gate: `pnpm lint` 1405 files, no fixes, 10 warnings that were there before; `pnpm typecheck` clean; `pnpm test` 353 files, 3814 passed, 0 failed, 172 s, plus a separate run of 1 file, 2 tests; the whole gate 3 min 29 s.

### OPS-44 The app is named HaldRune and served from haldrune.com

**Hat:** The app is named HaldRune and served from haldrune.com
**Depends on:** Nothing
**Size:** S
**Screen:** No (the start page's heading and the page title change through `APP_NAME`; no layout changes)
**SPEC:** none; ADR 026 records the owner's decision

---

#### 1. Where the code lives

**Main file:** `apps/web/src/config/app.ts` — changes (`APP_NAME`, `APP_SHORT_NAME`, `APP_BASE_PATH`).
- `apps/web/index.html` — a description meta line.
- `apps/web/public/CNAME` — new, the text `haldrune.com`.
- `.github/workflows/ci.yml` — the deploy check.
- `docs/RUNNING.md`, `CLAUDE.md`, `README.md`, `docs/adr/001-platform.md` — the name and the address.
- `docs/adr/026-the-apps-name-is-haldrune.md` — new, brought from the owner's draft.

#### 2. What is missing now

Measured on 2026-12-29 after `git pull --rebase`:
- `APP_NAME = 'GrimoireMancer'`, `APP_SHORT_NAME = 'GM'`, `APP_BASE_PATH = '/MythWeld/'`.
- `apps/web/src/locales/en` holds no string with the app name; the name reaches the screen only
  through `APP_NAME` (start page heading, page title, manifest). There is no install prompt and no
  name on the About screen.
- No `CNAME` file in what the build publishes.
- The draft ADR 026 exists only on `origin/claude/ecstatic-carson-epl3p5` (commit `d010312`).

#### 3. What it should look like when done

1. `APP_NAME` and `APP_SHORT_NAME` are `HaldRune`, `APP_BASE_PATH` is `/`.
2. The built manifest has `"start_url":"/"` and `"scope":"/"`; `apps/web/dist/CNAME` holds `haldrune.com`.
3. The e2e tests, which read the constants, pass with the new values.
4. The CI deploy check reads the address the deploy step reports and fails if `start_url` is not `/`.
5. ADR 026 is on `main` and lists what changes and what does not.

#### 4. How to do it

Edit the constants; add `CNAME` to `public/`; edit the workflow comments and the check; update the
docs; bring ADR 026; run the gate.

#### 5. Stored data

Nothing stored changes. The IndexedDB name `grimoire` stays (§11, question 1).

#### 6. What a person will see

Not a screen. The start page heading and the browser tab read "HaldRune"; the home-screen label
reads "HaldRune".

#### 7. Tests

- `apps/web/e2e/pwa.spec.ts`, `navigation.spec.ts`, `smoke.spec.ts` — read the constants and assert
  the manifest, the heading and the title. No literal name is in them.
- Control numbers from: the constants themselves.

#### 8. Checked against the source

Nothing to check in the SRD. The GitHub Pages DNS addresses in `docs/RUNNING.md` could not be read
from here (docs.github.com is not reachable from the container); the owner checks them there.

#### 9. Not in this ticket

- The IndexedDB name, export identifiers, ids, `@grimoire/*`, the repository name: unchanged (ADR 026).
- Russian locale files, `packages/content`, `apps/web/src/pages/create/`: other chats own them.
- A new icon or logo: not asked.

#### 10. Rake check

- No look in a component: the name comes from one constant (ADR 015).
- No user-facing literal in a component: none added.
- No "D&D" or publisher logo: the description says "5E compatible" only.
- Stored shapes: untouched, so no migration.
- No external request added: the CI check runs on GitHub's runner, not in the app.

#### 11. What came out of it

Measured on 2026-12-29, after `git pull --rebase` onto `cb1bad7`:
- Gate: lint 0 errors (11 warnings, as before), typecheck clean, `4086 passed, 0 failed` unit (371+ files,
  about 150 s), `186 passed, 0 failed, 3.8 min` e2e. No known flake failed, so none was rerun.
- The built manifest has `"short_name":"HaldRune"`, `"start_url":"/"`, `"scope":"/"`; `apps/web/dist/CNAME`
  holds `haldrune.com`.
- Differences from §3: none. §2 differed from the brief: the old visible name was `GrimoireMancer`, not
  "Grimoire", and the app has no About-screen name, no install prompt and no English i18n string with
  the name, so only `APP_NAME` had to change. No test asserted a written-in name; all read the constants.
- The draft ADR 026 was found (`d010312` on `origin/claude/ecstatic-carson-epl3p5`) and brought to
  `main` as ADR 026 under the same number, with the spelling HaldRune and the domain decision added.
  The draft's two BACKLOG rows (its OPS-43 and OPS-44) were not taken: OPS-43 was already used on `main`
  for the Russian phase, and this ticket is the rename row.
- Short name: `HaldRune`, the full name. Android shows about 12 characters under an icon; the name has 8.
  Cutting it ("Hald") would not read as the product.
- Russian files: none shows the old name (searched `apps/web/src/locales/ru` and
  `packages/content/glossary.ru.json` for `GrimoireMancer`, `Grimoire`, `MythWeld`), so no RU row is filed.
- CI: the public-site check already read `steps.deployment.outputs.page_url`; it now prints that address
  and fails if the manifest's `start_url` is not `/`. During the DNS setup Pages reports the github.io
  address; the check still passes there (page, manifest, `sw.js` and the deep link answer), though the app
  itself does not load there, because its files are built for the root. `docs/RUNNING.md` says so.

**What the owner must do outside the repository, in order** (I cannot do it and never ask for a password or a token):
1. DNS of `haldrune.com` (in Cloudflare): four `A` records for `@` pointing at GitHub Pages' addresses
   `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`, and a `CNAME` record for
   `www` pointing at `alinault.github.io`. Set each record to "DNS only" (grey cloud) until HTTPS is issued.
   Not verified here: docs.github.com is not reachable from the container, so she checks the four addresses
   on GitHub's "Managing a custom domain for your GitHub Pages site" page.
2. Repository Settings, Pages, Custom domain: `haldrune.com`, Save, wait for the DNS check to pass.
3. Tick "Enforce HTTPS" when it is offered.
4. Push to `main` once more (or re-run the CI workflow) if the first deploy ran before step 2.

**Questions for the owner** (stored identifiers that hold the old name; left as they are):
1. The IndexedDB database is named `grimoire` (`DB_NAME` in `apps/web/src/db/db.ts`, read by 5 e2e files and
   `storage.test.ts`). If kept: nothing changes for anyone, the name is not shown to a person. If renamed:
   every character already saved under `grimoire` is invisible to the new database unless a migration copies
   it first, so a rename needs its own ticket with that migration.
   (The class `GrimoireDb` and the temp-folder names `grimoire-source-`, `grimoire-profile-` are code only,
   not stored data; left, since the scope `@grimoire/*` stays.)
2. The character export and import: no format identifier or file name in the code holds the old name
   (searched `apps/web/src` and `packages/schema/src`), so there is nothing to ask.

**Found, not fixed:**
- `PROMPTS.md` starts its prompts with "Grimoire project." (11 places). They are the owner's copy-paste
  texts; not in this hat. Filed as OPS-45.
- The `docs/design/BRIEF.md` and `docs/design/mockups/` were searched: no old name found; mockups stay as history.
- The old public link is in `docs/CHANGELOG.md` (SETUP-08 line) as history; left.

**Changelog:** one line, added.

### OPS-46 The deploy check fails when the published app is blank · XS

**Hat:** The deploy check fails when the published app is blank
**Where:** `.github/workflows/ci.yml`, `apps/web/site-check/`, `apps/web/playwright.site.config.ts`
**Depends on:** OPS-44
**Screen:** No

**What it should look like when done:**
1. After `deploy`, a headless Chromium opens `./` and `./dice` at the address the deploy step reports.
2. It fails if no level 1 heading is drawn, a request fails or answers 400 or more (the page's own
   status is left out: Pages answers `/dice` with `404.html`), or a script throws.
3. `docs/RUNNING.md`, ADR 026 and the workflow comment no longer say the `CNAME` file sets the domain.

**Tests:** `apps/web/site-check/site.spec.ts` — the check itself, run by the workflow. Control: the
build served at its own path passes, the same build served under another path fails.
**What came out of it:** Measured on 2026-12-29, build of `f11fd6b`, served locally:
- At `/`: 2 passed, 2.6 s. Under `/MythWeld/`: both failed, listing the 404 of the script and the
  style sheet. With the script replaced by one that throws: both failed, `script error: boom`.
- Before this ticket, the old step exited 0 on the copy under `/MythWeld/`, where `#root` was empty.
- The rule about `CNAME` is in `github/docs`, "Troubleshooting custom domains and GitHub Pages":
  with a custom GitHub Actions workflow "any CNAME file is ignored and is not required". The file
  is left in place.
- The browser runs in its own job, `open-site`, with read permission only, so the installed
  packages never run with the deploy's permissions.
- Until the domain is set in the Pages settings, `open-site` fails on every push.
- No changelog line (nothing a person can see). Found, not fixed: nothing.
