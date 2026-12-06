# CONT — The SRDs and the library

**Why this theme:** Phase 3 puts the two open rulebooks, SRD 5.1 (the 2014 rules) and SRD 5.2.1 (the
2024 rules), into the app as built-in packs, and a library to read them in. The import turns the
5e-database files into packs the schemas check. Hand-written mechanics give the features of levels
1 to 5 their effects. The library, search, Quick rules, Bookmarks, Sources and the attribution
screen show it all.
**SPEC:** stage 3, sections §3, §5.7, §6.8, §7.3, §9 (search); ADR 003, ADR 009, ADR 010,
ADR 011, ADR 012, ADR 013, ADR 014
**Order and status:** [`BACKLOG.md`](../../tickets/BACKLOG.md) — never repeated here.
**Theme is closed when:** every CONT row is ✅ or ❌, and the phase 3 gate named in `BACKLOG.md`
(SPEC §12 stage 3, as ADR 000 and OPS-35 change it) is proved.
**Read before starting:** `CLAUDE.md`, `docs/tickets/README.md`, the SPEC sections and ADRs the
row's note names; for a screen, its boards in `docs/design/mockups/` and that folder's README.
**This file:** the theme's closed tickets, moved here as each one closed. Open tickets are in
[`docs/tickets/CONT_TICKET.md`](../../tickets/CONT_TICKET.md).

---

### CONT-01 One command fetches the import source at a pinned commit

**Hat:** One command puts the import source's files, at one pinned commit, on the machine
**Depends on:** Nothing (phase 2 is closed)
**Size:** S
**Screen:** No
**SPEC:** §3.2 (the source table); ADR 003; ADR 007

---

#### 1. Where the code lives

**Main file:** `packages/content/src/source/fetch-source.ts` — new. `pin.ts` (the repository, the
commit, the folders) and `fetch-source-cli.ts` (the command) beside it. Also: `package.json` and
`packages/content/package.json` (the `fetch-source` script), `packages/content/tsconfig.json`
(Node types for `src/source`), `.gitignore`, `docs/RUNNING.md`.

#### 2. What is missing now

- Measured 2026-11-11: `packages/content/src` holds `index.ts` and two pack files. Nothing fetches
  5e-database; ENG-02 and ENG-32 read it by hand at `e6edf9a`.
- Later rows (CONT-04, wave 2) read the files and need the same commit every time.

#### 3. What it should look like when done

1. `pnpm fetch-source` fetches 5e-bits/5e-srd-api at commit
   `e6edf9a51fad4b59a7e9561fad6c15232caed214` and writes `packages/content/.source/5e-database/`.
2. The folder holds `2014/` and `2024/` with only the files of `src/<year>/en`, the data package's
   `LICENSE.md`, and `SOURCE.json` (repository, commit, and path, size and SHA-256 of each file).
3. Nothing is taken from `src/*/ru`, ttg.club or wikidot.
4. The folder is git-ignored; no raw copy of the source is committed.
5. A second run with every file as fetched fetches nothing and says "already there".
6. A changed, missing or extra file is named by `verifySource` and put right by a new fetch.
7. A folder with other files and no `SOURCE.json` is refused and not touched.
8. A commit the remote does not give, or a commit with no data files for a ruleset, fails and
   leaves the folder as it was.
9. `docs/RUNNING.md` has the command.

#### 4. How to do it

1. `pin.ts` holds the repository, the commit and the folder of each ruleset.
2. `fetchSource` runs `git init` in a temporary folder, then
   `git fetch --depth 1 --filter=blob:none <repo> <commit>`, checks that `FETCH_HEAD` is the commit,
   sets a sparse checkout of the two `en` folders and the license, and checks the commit out. The
   files come in one batch, not one request each.
3. It copies those files into a staging folder, builds the manifest from them, and only then
   replaces the target, so a failed fetch leaves the old folder.
4. Where the files live is decided here (ADR 002): `packages/content/.source/5e-database/`, ignored
   by git. Reason in §8.
5. The command is a Node script: Node 22 (`.nvmrc`) runs `.ts` files that use only erasable
   syntax, so there is no new tool. Root `pnpm fetch-source` calls it.

#### 5. Stored data

Nothing stored changes. No `CharacterDoc`, `ContentPack` or Dexie table is touched.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/fetch-source.test.ts` — 10 tests, against a git repository the test builds
  in a temporary folder (made-up files, no rules text), so the gate needs no network: both English
  folders and the license are copied with a manifest; `ru` and files beside the data are not;
  "already there" with the remote hidden; changed, missing and extra files are named and put right;
  a folder with no manifest is refused; a missing commit and a commit with no data files fail and
  leave the folder; the pin's shape; the folder is git-ignored.
- Control numbers from: the made-up fixture's own text (sizes and SHA-256 are computed from the
  literals in the test); the pin is ENG-02's.

#### 8. Checked against the source

- 5e-bits/5e-srd-api at `e6edf9a`, `LICENSE.md` and `packages/5e-database/LICENSE.md`: the MIT
  license of 2018-2020, covering "the Software". Neither says anything about the SRD text in the
  data files.
- `packages/5e-database/README.md`, "License": "This project is licensed under the terms of the MIT
  license. The underlying material is released using the Open Gaming License Version 1.0a". So the
  source's own legal text names the OGL for the material, not the CC-BY-4.0 the SRD PDFs carry.
- SPEC §3.2 says "code MIT, content SRD". The SRD's CC-BY-4.0 is in the SRD PDFs (SHEET-09 §8).
- CLAUDE.md: raw copies are committed only if the source's own legal text allows it. That text is
  an MIT license for code and an OGL line for the material, and the two do not agree with the
  CC-BY-4.0 the packs carry, so the raw copies are not committed. That choice needs no stop: the
  data is fetched, and the packs the importers write (ADR 003) are what the repository carries.
- The commit exists and is reachable from the cloud container (checked 2026-11-11).

#### 9. Not in this ticket

- Reading the files and mapping them to our ids: CONT-04.
- Running the fetch in CI before an importer's test: CONT-04 decides when the first importer needs
  it.
- Moving the pin to a newer commit: a ticket with its own measurement.

#### 10. Rake check

- **Licensing.** No raw copy of the source is committed; `src/*/ru` is not fetched; the license
  file travels with the files.
- **No external requests.** The app does not call it; the command is run by hand and touches no
  app code.
- **Measure, never estimate.** The counts in §11 are the command's own.
- **Nothing invisible, no names.** Checked by the gate's lint and by a search of the new files.

#### 11. What came out of it

**Measured:** first run 3.0 s, second run 0.8 s ("already there"). 50 files: 24 for 2014, 25 for
2024, `LICENSE.md`; 7,205,835 bytes; `.source` is 7.0 MB on disk.

**Where the files live, and why:** `packages/content/.source/5e-database/`, git-ignored. The only
legal text that comes with the files is an MIT license for the code and a README line that puts the
material under the OGL 1.0a (§8). Neither is the CC-BY-4.0 the packs carry, so the raw copies are
not committed (CLAUDE.md). The cost is that a test that
reads them needs `pnpm fetch-source` first. CONT-04 and the first importer decide where CI runs it.

**Difference from the row:** none. The row says "one command"; it is `pnpm fetch-source`.

**Gate, 2026-11-11:** `pnpm lint` 459 files, no fixes; `pnpm typecheck` clean; `pnpm test` 146
files, 1678 passed, 0 failed, 26.8 s (10 new, from 1668), then speed 2 passed; coverage statements
99.01 % (4142/4183), lines 99.78 % (3629/3637). `pnpm e2e` not run: `apps/web` is not touched.

**Found, not fixed:** the source's README puts the underlying material under the OGL 1.0a, and
SRD 5.2.1 (2024) is CC-BY-4.0 only. The packs' license metadata is not changed by this row (it
comes from the SRD PDFs, ADR 003). If the owner wants the source's own wording to count, that is
hers to decide before CONT-61 puts the built packs in the public build. Written here and in the
report; no row.
**Answered (2026-12-06):** the owner delegated the choice to the safe option; the answer is
[ADR 024](../../adr/024-the-built-packs-carry-the-srd-licenses-as-the-publisher-prints-them.md), cited by CONT-61 §11.

**Changelog:** Nothing for the changelog.

---

### CONT-02 Phase 3's device tables arrive in one database version · XS

**Hat:** The database gets the tables phase 3 stores into, in one version
**Where:** `apps/web/src/db/db.ts` — version 3, `BookmarkRow`, `EntityIndexRow`; `apps/web/test/storage.test.ts` and `apps/web/e2e/storage.spec.ts` — the tables and the upgrade; `characters.spec.ts` and `sheet.spec.ts` — the version they pin
**Depends on:** CONT-01 (wave 1 order only; no code depends on it)
**Screen:** No

**What it should look like when done:**
1. The database is at Dexie version 3 (IndexedDB version 30) with eight tables: SHEET-07's six as version 2 made them, and two new ones.
2. `bookmarks`: primary key `id` (the id of the entry or rule it marks, so one bookmark per entry), index `addedAt` (an ISO time, for the Bookmarks page's order). Bookmarks stay on the device, outside any character (ADR 014 item 13).
3. `entityIndex`: primary key `id` (the entity's id), indexes `packId` (a pack's rows go together when the packs in use change) and `type` (a search narrowed to one kind of entry).
4. No other table is claimed. Every setting phase 3 stores ("prefer 2014", books in use) fits the existing `settings` and `packs` tables, which take new fields and need no version.
5. A version 2 database with rows opens at version 3 with every row kept and both new tables empty; a database that never existed opens straight at version 3.
6. No auto-increment key; `schemaVersion` of a character or a pack does not change.

**Tests:** `apps/web/test/storage.test.ts` — the eight tables with their keys and indexes; the upgrade test (a version 2 database written out in the test, with one row in each of its six tables, opened by `GrimoireDb`: rows equal, both new tables empty); a fresh database at version 3; the new indexes read back. `apps/web/e2e/storage.spec.ts` — Chromium opens at IndexedDB version 30 with the eight tables; a version 1 and a version 2 database (with a character) upgrade to it and keep the row. Control numbers: the keys and indexes of items 2 and 3 above; the version numbers are Dexie's (3 is IndexedDB's 30).
**What came out of it:**
Quality gate, 2026-11-11: `pnpm lint` 459 files, no fixes; `pnpm typecheck` clean; `pnpm test` 146 files, 1681 passed, 0 failed, 26.5 s (3 new, from 1678), then speed 2 passed; coverage statements 99.01 % (4142/4183), lines 99.78 % (3629/3637); `pnpm e2e` 105 passed, 0 failed, 1.7 min (1 new, from 104).

Design choices (ADR 002): `bookmarks` is keyed by the id of what it marks, so one entry has one bookmark and a second tap finds the first; it has an `addedAt` index for the page's order. `entityIndex` is keyed by the entity's id, with `packId` and `type` indexes: a pack's rows go together when the packs in use change (CONT-41), and a search can narrow to one type. Both are fixed now because an index, like a key, can only be added by a version. The search words themselves are not indexed in Dexie; MiniSearch holds them (SPEC §4, search row), and CONT-41 decides what the row carries beyond these three fields.

Measured: no other table is needed. "Prefer 2014" (CONT-58) is a setting and "in use" (CONT-57) is a field of a pack's row, in tables that exist.

Found in the same change, inside the hat: `characters.spec.ts` and `sheet.spec.ts` waited for IndexedDB version 20, so the first full e2e run of this row passed only 38 of 105 until they read 30. Both are changed. Nothing else pins the version.

Found, not fixed: nothing.

Changelog: Nothing for the changelog (no screen reads the tables yet).

---

### CONT-03 Every phase 3 screen has its own empty file

**Hat:** Every phase 3 screen has a route, an empty page file and its own text namespace
**Depends on:** CONT-02 (wave 1 order only)
**Size:** S
**Screen:** No — the pages are empty frames (a title and a back arrow, as SHEET-11 made them); the boards are drawn into them by the rows in §11. The player page's tiles change from "Coming later" to links.
**SPEC:** §7.3, §9; ADR 010 items 2 and 3, ADR 012, ADR 013 items 17 and 18

---

#### 1. Where the code lives

**Main file:** `apps/web/src/shell/routes.ts` — changes: six paths, the library's topics.
- `apps/web/src/App.tsx` — six routes. `apps/web/src/pages/` — `LibraryPage`, `QuickRulesPage`, `BookmarksPage`, `SourcesPage`, `AboutPage`: new.
- `apps/web/src/pages/PlayerPage.tsx` — four tiles get their `to`.
- `apps/web/src/library/topics/` (11), `library/windows/` (3), `quickRules/` (2), `shared/BookmarkButton.tsx` — new, empty.
- `apps/web/src/locales/en/` and `i18n/namespaces.ts` — 22 new namespaces.

#### 2. What is missing now

Measured on `763d6cd`: `paths` has 7 entries, all phase 2. `/library`, `/quick-rules`, `/bookmarks`, `/sources` and `/about` open the start page (the `*` route). The player page's Sources, Library, Quick rules and Bookmarks tiles show "Coming later" and link nowhere (`player.test.tsx`, `navigation.spec.ts` pin it). `apps/web/src` has no `library/` or `quickRules/` folder.

#### 3. What it should look like when done

1. These paths open a page of their own, with the title and a back arrow, and nothing else: `/library`, `/library/<topic>`, `/quick-rules`, `/bookmarks`, `/sources`, `/about`. Back goes to `/player`, except About, which goes to `/settings` (BRIEF: About is a Settings item).
2. The library is one page. The topic is the last segment of its path: `libraryTopics` lists 11 (spells, classes, species, backgrounds, feats, armor, weapons, items, magic-items, conditions, monsters), and `libraryPath(topic)` builds the path. Encounter templates come with the DM tools (ADR 010 item 3).
3. The player page's six tiles all link: Sources `/sources`, Library `/library`, Quick rules `/quick-rules`, Bookmarks `/bookmarks`. None says "Coming later".
4. Each page has its namespace with one key, `title`: `library` "Library", `quickRules` "Quick rules", `bookmarks` "Bookmarks", `sources` "Sources", `aboutApp` "About" (`about` is the sheet's About tab).
5. 17 empty files exist: 11 topic lists, 3 library windows, 2 Quick rules windows, the bookmark button. Each holds a comment naming the row that fills it and `export {}`; each has its own empty namespace, so no two rows of a wave edit one locale file.
6. The page is 360 px wide; nothing else changes.

#### 4. How to do it

1. `routes.ts`: the paths, `libraryTopics`, `libraryPath`.
2. Pages as SHEET-11 made them: `<Page title back />` and nothing under it. `LibraryPage` serves both library routes and ignores the topic until CONT-18.
3. The empty files carry no shape. A topic's "markers" (CONT-18) and a window's props are the filling row's to decide, so a file exports nothing yet.
4. A namespace for each page and each empty file, as SHEET-30 did, each `{}` except the pages' `title`.
5. The player tiles' `to`. Tests follow.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

At 360×800: the player page's four tiles open pages that show a title and a back arrow, and nothing below. Keys: `library.title`, `quickRules.title`, `bookmarks.title`, `sources.title`, `aboutApp.title`. No empty, loading or error state exists yet; the rows in §11 add them.

#### 7. Tests

- `apps/web/test/phase3-frames.test.tsx` — 9: each page renders its title, its back target and no other element; the library at each of the 11 topics; the 17 files exist, each with a namespace of its own that `en` holds.
- `apps/web/test/navigation.test.tsx` — the 13 paths, the 11 topics in order, `libraryPath`, the 55 namespace files, the five titles. `apps/web/test/player.test.tsx` — six links, no "Coming later".
- `apps/web/e2e/navigation.spec.ts` — the six paths open with title and back arrow in Chromium; each of the four tiles opens its page, shows nothing under the header, is 360 px wide, and back returns to `/player`.
- Control numbers from: the row's list of screens, ADR 010 item 3 (the topic names), BRIEF P10 (About inside Settings).

#### 8. Checked against the source

Nothing to check: no rules fact is used. ADR 010 item 3 names Armor, Backgrounds, Classes, Encounter templates, Feats, Items, Monsters, Species, Spells and Weapons; the rows CONT-50 and CONT-51 add Magic items and Conditions.

#### 9. Not in this ticket

- What any page or window shows, and the topic picker: the rows in §11.
- A Settings row that opens About: CONT-59.
- A redirect or a message for an unknown topic (`/library/xyz`): CONT-18.
- The Russian locale: its own phase (ADR 000).

#### 10. Rake check

- **No look in a component, no visible literal:** the pages use `Page` and a namespace key; no colour, size or string is written in them.
- **Ids are stable, missing is not broken:** an unknown path still opens the start page; `/library/xyz` opens the library.
- **Nothing stored changes**, no rules, no content, no external request.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 504 files, no fixes; `pnpm typecheck` clean; `pnpm test` 147 files, 1691 passed, 0 failed, 27.7 s (10 new, from 1681), then speed 2 passed; coverage statements 99.01 % (4142/4183), lines 99.78 % (3629/3637); `pnpm e2e` 106 passed, 0 failed, 1.8 min (1 new, from 105).

**Which row fills which file** (each text in the namespace named, in `apps/web/src/locales/en/`):

| File in `apps/web/src/` | Row | Namespace |
|---|---|---|
| `pages/LibraryPage.tsx` | CONT-18 | `library` |
| `library/windows/EntryWindow.tsx` | CONT-19 | `libEntry` |
| `library/topics/spells.ts` | CONT-43 | `libSpells` |
| `library/windows/SpellCasters.tsx` | CONT-44 | `libSpellCasters` |
| `library/topics/classes.ts`, `library/windows/ClassWindow.tsx` | CONT-45 | `libClasses`, `libClass` |
| `library/topics/species.ts` | CONT-46 | `libSpecies` |
| `library/topics/backgrounds.ts` | CONT-47 | `libBackgrounds` |
| `library/topics/feats.ts` | CONT-48 | `libFeats` |
| `library/topics/armor.ts`, `weapons.ts`, `items.ts` | CONT-49 | `libArmor`, `libWeapons`, `libItems` |
| `library/topics/magicItems.ts` | CONT-50 | `libMagicItems` |
| `library/topics/conditions.ts` | CONT-51 | `libConditions` |
| `library/topics/monsters.ts` | CONT-52 | `libMonsters` |
| `pages/QuickRulesPage.tsx` | CONT-53 | `quickRules` |
| `quickRules/TopicWindow.tsx`, `RuleWindow.tsx` | CONT-54 | `rulesTopic`, `rulesRule` |
| `shared/BookmarkButton.tsx` | CONT-55 | `bookmarkButton` |
| `pages/BookmarksPage.tsx` | CONT-56 | `bookmarks` |
| `pages/SourcesPage.tsx` | CONT-57 | `sources` |
| `pages/AboutPage.tsx` | CONT-59 | `aboutApp` |

**Decisions (ADR 002):** the topic is a path segment of one library page, not a page of its own, because ADR 010 item 3 says "one library page" with the topic picked on top. The empty files export nothing, because their shape (a topic's markers, a window's props) belongs to CONT-18 and CONT-19. Each empty file got its own namespace, 17 beyond the row's five, because the wave-3 rows CONT-43 to 52 would all have added keys to one `library.json`, and CONT-53 with CONT-54 and CONT-55 with CONT-56 would have shared `quickRules.json` and `bookmarks.json`. `CONT-58` ("prefer 2014") has no file of its own: it fills a switch in `library`, `sources` and `settings`, and runs after the rows that own those.

**Difference from the row:** the row names five namespaces; there are 22. Nothing else.

**Screenshots:** the player page, dark and light, 360×800, with the four tiles now links (`player-dark.png`, `player-light.png`, from the SHEET-12 e2e test), sent in the chat as files. The new pages are empty frames and have none of their own.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-04 The import frame maps both SRDs' entries to our ids

**Hat:** The import frame names, reads and checks the entries every importer makes
**Depends on:** CONT-01 (the fetched files)
**Size:** S
**Screen:** No
**SPEC:** §3.2 (the two text shapes), §5.1 (ids), §5.7 (the pack); ENG-02 §11

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/frame.ts` — new: the slug mapping, the text reader, the importer shape, `runImport`.
- `packages/content/src/import/source.ts` — new: reads a fetched file (Node only).
- `packages/content/src/import/registry.ts` — new: every importer, by file.
- `packages/content/src/import/{spells,classes,species,backgrounds,feats,equipment,magicItems,smallTypes,rules,monsters}.ts` — new, empty.
- `vitest.config.ts`, `vitest.fetch-source.ts` — the unit tests put the fetched source in place first. `docs/RUNNING.md`.

#### 2. What is missing now

Measured on `6695af0`: `packages/content/src` has `index.ts` and two hand-written pack files; no `import/`. Nothing turns a source entry into an entity input. The source at `e6edf9a` (fetched by CONT-01): 4,428 entries in 49 files; 11 indexes are not slugs (ENG-02 §11); `desc` is a list of paragraphs in most SRD 5.1 entries and one string in 206 of them; SRD 5.2.1 uses `description`, and its magic items still use `desc`; `Levels` has no `name`; one SRD 5.1 spell (Scrying) has an empty paragraph.

#### 3. What it should look like when done

1. `slugOf(index)` leaves 4,417 indexes as they are and maps the 11: `dragon-ancestor-<color>---<damage>-damage` → `dragon-ancestor-<color>-<damage>-damage` (10) and `stone-of-good-luck-(luckstone)` → `stone-of-good-luck-luckstone`. It throws for an index it cannot map to a slug.
2. `entityIdOf(pack, type, index)` gives `<pack>:<type>/<slug>`.
3. `textOf(entry)` reads `desc` as a list or a string and `description` as a string, joins paragraphs with a blank line, drops empty paragraphs, and gives `undefined` for no words.
4. `runImport` runs each importer for one ruleset, checks every entity it returns with the fifth-edition entity schema, and returns the entities that pass and a list of problems: a schema refusal (each issue with its path), an id of another pack, a type the importer does not name, an id made twice.
5. Ten importer files exist, each empty (no types, no files, makes nothing), and a registry lists them.
6. Run over the registry, both rulesets give no entity and no problem.
7. Over the 4,428 entries: every slug maps; none repeats in its file; the text of each entry that has any reads as text.

#### 4. How to do it

1. `frame.ts` is pure; it reads no file. `source.ts` reads a file by its short name (`Spells` is `5e-SRD-Spells.json`) and says to run `pnpm fetch-source` when it is missing.
2. An `Importer` names its entity `types` and, for each ruleset, its source `files`. `runImport` reads those files and calls `run`. A row fills one file and never edits the registry or the frame.
3. Importer files are cut by the row that fills them, not by entity type. The row says "one for each type", but CONT-12 and CONT-13 both make `item`, and CONT-08 makes two types; a file per type would put two wave 2 rows in one file, which the wave rule forbids. Ten files: seven rows of wave 2, CONT-14 (all the small types), CONT-15 (rules) and CONT-20 (monsters, wave 3; the `monster` type is CONT-06's).
4. The frame stops at entities. The pack's own fields (id, title, license) are CONT-61's.
5. The source is not committed (CONT-01), so the unit pass of Vitest fetches it before the tests run when it is not there (a global setup), and fetches nothing when it is.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-frame.test.ts` — 22: the 11 slugs by name; a slug left as it is; refusals; the id; the text in each shape, both fields, empty paragraphs; `runImport` with made-up importers (damage types, no rules text) for a pass, a schema refusal with its path, another pack, an undeclared type, a repeated id, the files read per ruleset; the registry's ten names and shape; the registry over the real source for each ruleset; the real source's counts and text.
- Control numbers from: ENG-02 §11 (4,428 indexes, 4,417 slugs, 11 mapped), SPEC §3.2, and §8 below (206).

#### 8. Checked against the source

Measured 2026-11-11 on the files CONT-01 fetched (5e-bits/5e-srd-api at `e6edf9a`), read by a script outside the repository:
- 4,428 entries; 11 indexes do not fit the slug pattern, the 11 of ENG-02 §11; after the mapping none repeats in its file.
- Text in SRD 5.1: `desc` as a list of strings, and, for 206 entries, as one string (134 rules, 45 monsters, 9 alignments, 8 schools of magic, 6 languages, 4 subraces). SRD 5.2.1: `description`, except that its 262 magic items keep `desc`. No entry has both. SPEC §3.2 names only `desc: string[]` and `description: string`; the frame reads the third shape as well.
- One empty paragraph in one list: SRD 5.1 `scrying`.
- 290 `Levels` entries have `index` and no `name`; no other entry lacks a name.
- No rules fact beyond the source's shape is used.

#### 9. Not in this ticket

- What any importer makes: CONT-07 to CONT-15 and CONT-20.
- The pack's header (title, license, attribution) and the build that writes the packs: CONT-61.
- The count of each type against the source: CONT-21.
- The `monster` type: CONT-06.

#### 10. Rake check

- **Licensing:** the frame and its tests carry no rules text; the made-up entities are named "Made up".
- **Ids are stable:** the 11 are mapped once, here, by a rule; an index it cannot map is refused.
- **Missing is not broken:** an entry with no text or no name is read, not refused; the importer decides.
- **The engine stays pure:** the frame is in `packages/content`; only `source.ts` reads a file.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 519 files, no fixes; `pnpm typecheck` clean; `pnpm test` 148 files, 1713 passed, 0 failed, 27.4 s (22 new, from 1691), then speed 2 passed; coverage statements 99.01 % (4142/4183), lines 99.78 % (3629/3637). `pnpm e2e` not run: `apps/web` is not touched. With `packages/content/.source` removed, `pnpm vitest run packages/content/test/import-frame.test.ts` fetched it and passed (3.6 s).

**Measured, not in the row:** the three text shapes of §8; the empty paragraph; 290 `Levels` entries with no `name`. The frame reads the first two and leaves a missing `name` to the importer.

**Difference from the row:** ten importer files cut by row, not one per type (§4 item 3).

**Found, not fixed:** 2024's magic items keep `desc`, so a row that reads "2014 `desc`, 2024 `description`" from SPEC §3.2 alone would lose their text; `textOf` reads both for every file, and CONT-13's §8 should check the text of each ruleset's magic items against it.

**Changelog:** Nothing for the changelog.

---

### CONT-05 The fifth-edition schemas hold the SRD values found so far

**Hat:** The fifth-edition schemas gain optional fields for the SRD values phase 1 found they could not hold
**Depends on:** CONT-04 (wave 1 order only)
**Size:** M
**Screen:** No
**SPEC:** §3.2, §5.3, §5.5; ADR 004; ENG-32, ENG-50, ENG-53, ENG-16, ENG-33, ENG-10 (their §8 and §11)

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/entity-types.ts` — changes: item category, weapon base, spell duration, scaling, upgrades, healing.
- `packages/system-5e/src/system.ts` — `HEALING_KINDS`, the `spell` grant's `abilityFrom`.
- `packages/system-5e/src/pack.ts` — one more check the JSON Schema cannot say.
- `packages/schema/src/grant.ts` (a choice filter's `proficient`), `prerequisite.ts` (a `featureNamed` kind) — the core, because both are game-free and shared by every system.
- `packages/engine/src/prerequisites.ts` — reads the new kind.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.

#### 2. What is missing now

Measured on `8efafd7`: no field holds any of §3's values; a pack that wrote one would be refused (`strictObject`). The row's note lists them; ENG-32 §11, ENG-50 §11, ENG-53 §11, ENG-16 §11, ENG-33 §11 and ENG-10 §11 measured each.

#### 3. What it should look like when done

Each line is a field, optional (no migration), with its source value, in both the Zod schema and the published JSON Schema, which agree on every case of `cont-05.test.ts`:
1. `ItemDef.category` takes `transport`: 2014 `mounts-and-vehicles`, 40 entries (9 mounts and animals, 25 tack, harness and drawn vehicles, 6 waterborne vehicles).
2. A spell's `duration.kind` takes `untilDispelledOrTriggered`: SRD 5.2.1 Glyph of Warding and Symbol (2 spells).
3. A `spell` grant takes `abilityFrom`, two or more stats (not with `ability`): 2024 `elven-lineage`, `gnomish-lineage`, `magic-initiate`, Intelligence, Wisdom or Charisma.
4. `scaling.every` (2 or more, `slot` only): SRD 5.1 Flame Blade (2: 3d6, 4: 4d6, 6: 5d6, 8: 6d6) and Spiritual Weapon, "for every two slot levels". `scaling.damageTypes` and `scaling.pickOne`: SRD 5.1 Flame Strike, fire or radiant at the caster's choice (SRD 5.2.1 grows both).
5. A cantrip's `upgrades`, by character level, each step with one of `beams`, `die`, `range` (feet), `extraDamage`; a level once; cantrips only: Eldritch Blast 2, 3, 4 beams at 5, 11, 17; Shillelagh d10, d12, 2d6; Spare the Dying 30, 60, 120 feet from 15; True Strike Radiant 1d6, 2d6, 3d6 and nothing before 5 (all SRD 5.2.1).
6. `healing.kind` takes `maxHp`: Aid (both SRDs, 5 per slot level from 2nd: 5 … 40), Heroes' Feast (both). `healing.hitDice`: Arcane Vigor, 2. A spell's `healingEachTurn`: Heroism (temporary hit points equal to the modifier), Regenerate (1 hit point, beside its 4d8 + 15).
7. A weapon's `baseKey`: a "Longsword, +1" is a `longsword` (dnd5e `type.baseItem`).
8. A choice filter's `proficient`: SRD 5.2.1 paladin, ranger and rogue mastery. "Melee weapons" (the barbarian) is a `tag`, which the filter already had.
9. A prerequisite kind `featureNamed`: 5e-database 2024 `prerequisites.feature_named`, "Fighting Style" (archery, defense, great-weapon-fighting, two-weapon-fighting) and "Spellcasting" (boon-of-spell-recall). The engine checks it.
10. Held already, shown by a test and no change: a species with `size: ['medium', 'small']` (the 2024 human); `feat.repeatable` (Ability Score Improvement, Magic Initiate, Skilled); a class with four `entity` grants of one feat at levels 4, 8, 12, 16.

#### 4. How to do it

1. Each field is added where its value lives: the spell, the grant, the weapon, the filter, the prerequisite.
2. A check a JSON Schema can say (`every` only with `slot`, `pickOne` with two or more types, a step with something in it, `upgrades` only on a cantrip, `ability` not with `abilityFrom`) is also written in `.meta()`, as ENG-38 does, so the published file refuses what Zod refuses (`anyOf` and `not`, since the linter refuses a key named `then`). A level once in `upgrades` cannot be said, so it joins the published description's list.
3. The engine gets only what the build needs: the new prerequisite kind is checked and described, since its `switch` is exhaustive. Nothing else in `engine` or the sheet reads a new field (§9).
4. The published file is regenerated with `pnpm vitest run apps/web/test/pack-schema.test.ts --update`.
5. Core or module: `proficient` and `featureNamed` are game-free (a flag on a filter, a name), so they sit in the core as `tag` and `entity` do; the rest name fifth-edition values and sit in the module.

#### 5. Stored data

A stored shape widens and nothing narrows: every new field is optional, and `HEALING_KINDS`, the item category list and the duration kinds only gain a value. A pack of version 10 stays valid, so `FIFTH_EDITION_SCHEMA_VERSION` and `PACK_SCHEMA_VERSION` do not change and no migration is added (SPEC §5.8: ENG-06's frame needs a step only where an old file would be refused). A character is not touched.

#### 6. What a person will see

Not a screen. The published JSON Schema (`schema/5e/pack.schema.json`) accepts the new fields; the cast panel shows a `maxHp` healing as plain healing until CONT-65.

#### 7. Tests

- `packages/system-5e/test/cont-05.test.ts` — 20: one describe for each of §3's lines 1 to 10, each source value written into a made-up entity and judged by both schemas, which must agree; a wrong form each (a step of 1, a pick of one type, a step with nothing, a cantrip field on a level 2 spell, a key not in camelCase).
- `packages/engine/test/prerequisites.test.ts` — 1 new: `featureNamed` is met by a name the character has and unmet, with a warning and its text, otherwise.
- `packages/schema/test/mechanics.test.ts` and `packages/system-5e/test/entity-types.test.ts`, `pack-json-schema.test.ts` — three pinned counts and types move with the schemas (prerequisite kinds 5 to 6; the healing type; the checks list 4 to 5).
- Control numbers from: §8, the source values, never a run's output.

#### 8. Checked against the source

Sources: 5e-bits/5e-srd-api at `e6edf9a`, `packages/5e-database/src/{2014,2024}/en/`, read on 2026-11-11 from the files CONT-01 fetched; foundryvtt/dnd5e at `7bfb3f1` (CC-BY-4.0), cited as ENG-50 §8, ENG-53 §8 and ENG-16 §11 read it on 2026-10-02 and 2026-10-03, and not read again here.
- **Equipment.** 2014 `5e-SRD-Equipment.json`: 40 entries with `equipment_category` `mounts-and-vehicles`, each with a `vehicle_category`: "Tack, Harness, and Drawn Vehicles" 25, "Mounts and Other Animals" 9, "Waterborne Vehicles" 6; none has a `gear_category`. 2024 equipment has no such category.
- **Duration.** 2024 `5e-SRD-Spells.json`: `glyph-of-warding` and `symbol` have "Until dispelled or triggered"; SRD 5.1 has 12 "Until dispelled" spells and none "or triggered"; SRD 5.2.1 has 12 "Until dispelled" besides those two.
- **Scaling.** 2014 Flame Blade: `damage_at_slot_level` 2: 3d6, 4: 4d6, 6: 5d6, 8: 6d6; higher level "1d6 for every two slot levels above 2nd". Spiritual Weapon: 1d8 + MOD at 2 and 3, 2d8 + MOD at 4 and 5 …, "1d8 for every two slot levels above the 2nd". 2014 Flame Strike: two damages (fire, radiant), `4d6 OR 5d6` from slot 6, "the fire damage or the radiant damage (your choice) increases by 1d6 for each slot level above 5th"; 2024: "The Fire damage and the Radiant damage increase by 1d6 for each spell slot level above 5".
- **Cantrip upgrades**, 2024 `description`: Eldritch Blast "two beams at level 5, three beams at level 11, and four beams at level 17"; Shillelagh "levels 5 (d10), 11 (d12), and 17 (2d6)"; Spare the Dying "The range doubles when you reach levels 5 (30 feet), 11 (60 feet), and 17 (120 feet)", range 15 feet; True Strike "extra Radiant damage when you reach levels 5 (1d6), 11 (2d6), and 17 (3d6)".
- **Healing.** 2014 Aid `heal_at_slot_level` 2: 5 … 9: 40; 2024 Aid "Hit Point maximum and current Hit Points increase by 5 for the duration"; 2024 Heroes' Feast "Hit Point maximum also increases by 2d10"; 2014 Heroes' Feast has the same (text); 2014 Regenerate `heal_at_slot_level` 7: "4d8 + 15", "1 hit point at the start of each of its turns"; Heroism, both: temporary hit points "equal to your spellcasting ability modifier at the start of each of its turns". Arcane Vigor (SRD 5.2.1) is not in 5e-database; its "one or two unexpended Hit Dice" is from ENG-53 §8 (dnd5e `spells24`).
- **Feats.** 2024 `5e-SRD-Feats.json`: `archery`, `defense`, `great-weapon-fighting`, `two-weapon-fighting` have `prerequisites.feature_named` "Fighting Style"; `boon-of-spell-recall` has "Spellcasting" with `minimum_level` 19.
- **Species.** 2024 `human`: `size` "Medium" (one value); `tiefling`: `size_options` choose 1 of Small, Medium. The human's "Medium or Small" is ENG-10 §11's reading of the SRD text, as dnd5e quotes it; not re-read here.
- **Mastery, magic weapon, repeatable feats:** as ENG-16 §11 and ENG-33 §11 state them; not re-read here.
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- Reading any new field outside the prerequisite: CONT-63 (the stat pick), CONT-64 (`proficient`), CONT-65 (growth and healing), CONT-66 (a feat taken twice), CONT-67 (`baseKey`). Until each, a field is data the engine ignores.
- Writing the SRD's spells, items and feats into the fields: CONT-07, CONT-12, CONT-11 and the mechanics rows.
- A SPEC §5.3 edit: the fields are written in the schemas and here; SPEC is the owner's document (a change to it is an ADR).

#### 10. Rake check

- **Everything is data, the core names no game:** `proficient` and `featureNamed` name no stat, skill or edition; the core gained two optional things.
- **Missing is not broken:** an unread field is ignored, never an error; a prerequisite is a warning, never a block.
- **A stored shape change needs a migration:** every field is optional and each list only gains a value, so no old pack or character is refused (§5).
- **Formulas never run code:** `die`, `formula` and `extraDamage.formula` are formulas checked as text by the same schema as the existing ones.
- **No rules text:** the entities are made up; the numbers are the source's.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 520 files, no fixes; `pnpm typecheck` clean; `pnpm test` 149 files, 1734 passed, 0 failed, 27.0 s (21 new, from 1713: 20 in `cont-05.test.ts` and 1 in `prerequisites.test.ts`; three existing tests only changed a pinned count or type), then speed 2 passed; coverage statements 99.02 % (4154/4195), lines 99.78 % (3640/3648); `pnpm e2e` 106 passed, 0 failed, 1.7 min (the published schema file is in `apps/web`).

**Published JSON Schema:** regenerated; 467 lines added and 259 removed, most of them `$defs` numbers that shifted. `text.length` stays under ENG-38's 100,000 limit.

**Difference from the row:** three of the row's items needed no field. The 2024 human's Medium or Small is a species `size` list, which the schema already held (the tiefling's is one); the feat taken twice is `repeatable`, already there, and its per-take choices are the engine's; a class that gives Ability Score Improvement at four levels is four grants of one feat, already allowed. §3 item 10 tests each. "Melee weapons" is a tag, so only "with which you have proficiency" needed a field.

**Found, not fixed:** the engine reads none of the new fields yet, and an unread field gives a quiet wrong number. New rows CONT-63 to CONT-67 in `BACKLOG.md`, wave 2, each before the mechanics row that writes data in its field. The cast panel shows a `maxHp` healing as plain healing; CONT-65 owns it. The spell grant with `abilityFrom` names no casting stat until CONT-63.

**Changelog:** one line, as ENG-53's was: the published JSON Schema is a public file.

---

### CONT-06 Monsters have an entity type

**Hat:** The fifth-edition module has a `monster` entity type that holds both SRDs' stat blocks
**Depends on:** CONT-05 (the only schema row of wave 2; it ran first)
**Size:** S
**Screen:** No
**SPEC:** §3.1 (monsters in both SRDs), §5.3, §5.8; ADR 004; ADR 010 item 3

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/entity-types.ts` — changes: `monsterDefSchema`, in the union.
- `packages/system-5e/src/system.ts` — `FIFTH_EDITION_SCHEMA_VERSION` 10 to 11. `character.ts` and `pack.ts` — one no-op step each.
- `packages/content/src/packs/srd-2014.ts`, `srd-2024.ts` and the golden fixtures' `systemSchemaVersion` — 11.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.

#### 2. What is missing now

Measured on `2149c0b`: no `monster` in `packages/schema/src` or `packages/system-5e/src`; a pack with a monster is refused (`strictObject`, unknown type). The source at `e6edf9a` has 334 monsters in SRD 5.1 and 341 in SRD 5.2.1.

#### 3. What it should look like when done

1. `fifthEditionEntitySchema` has a `monster` option; `FifthEditionEntity['type']` names it; the published JSON Schema has one more strict option.
2. A monster holds: `size` (a list, since 30 SRD 5.2.1 monsters are "Medium or small"), `creatureType`, `subtype`, `alignment`, `armorClass` (one or more of value, kind, note), `hitPoints` (`average`, `formula`), `speed` in feet with `hover`, `scores` by stat key (at least one), `saves` and `skills` (the monster's own bonus), `vulnerabilities`, `resistances` and `immunities` (text, since the SRDs write sentences), `conditionImmunities` (keys), `senses` in feet with `passivePerception`, `languages`, `challengeRating` (0, 0.125, 0.25, 0.5 or a whole number), `proficiencyBonus`, `xp`, `xpInLair`, `traits`, `actions`, `bonusActions`, `reactions`, `legendaryActions`, `forms` (ids).
3. An ability of a monster is a name and words with, where the SRDs give them, `attackBonus`, `damage` (formula and damage type), `save` (stat and DC) and `usage` (a number of times a day and in its lair, a recharge die, or a rest).
4. Every one of the 675 stat blocks, mapped by the test's own mapping, passes the schema.
5. A monster missing its creature type, scores, armor class, hit points or challenge rating is refused.
6. Version 10 characters and packs open as they are and then at version 11, through a no-op step; one saved by version 12 is refused.

#### 4. How to do it

1. A number a table reads is a number; what the SRDs write as a sentence (damage resistances such as "bludgeoning from nonmagical weapons", languages, alignment) is text, as it stays a sentence in the source. Stat keys are open keys (D3), so a custom stat is a score like Strength.
2. Abilities are cut as the source cuts them, by their list, in the five lists the SRDs use.
3. Adding a type changes the stored shape of a pack and of a character's own entities, so the module version goes up, as SHEET-08 did for seven simple types: a pack saved by this version must not open in an older app that would refuse its type. Each chain gets a step that returns the file as it is, and its test (SHEET-76's shape).
4. Where an SRD gives the field in the shape a test needs, the made-up entity and the mapping use it; the mapping stays in the test, since CONT-20 writes the importer.

#### 5. Stored data

`FIFTH_EDITION_SCHEMA_VERSION` 10 to 11 (the module's number, carried by a pack and a character). A pack of version 10 has no monster, and a character's own entities have none either, so each step returns the file as it is: `FIFTH_EDITION_PACK_MIGRATIONS[9]` and `FIFTH_EDITION_CHARACTER_MIGRATIONS[9]`, each with its test. `schemaVersion` of the core does not change. The built-in packs and the golden files name version 11; no expected value of a golden test changed.

#### 6. What a person will see

Not a screen. The published JSON Schema accepts a `monster`.

#### 7. Tests

- `packages/content/test/monster-schema.test.ts` — 3: all 334 and all 341 stat blocks of the fetched source, mapped to the schema's shape, pass; five missing fields and an empty `scores` are each refused.
- `packages/system-5e/test/character.test.ts` — 2: version 10 opens as it is then at 11, for a character and a pack, the step returns an equal copy and does not change what it is given. Seven pinned numbers and types moved (version, number of steps, number of types).
- `packages/system-5e/test/entities.ts` — a made-up monster (no rules text) joins `everyEntity`, so the round trip, the JSON Schema agreement and Ajv acceptance cover it.
- Control numbers from: §8.

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, `5e-SRD-Monsters.json`, measured 2026-11-11:
- 334 monsters (2014) and 341 (2024). Common keys: `size`, `type`, `alignment`, `armor_class`, `hit_points`, `hit_points_roll`, `speed`, the six scores, `proficiencies` (each `{proficiency, value}`: 321 saves and 393 skills in 2014, 279 and 447 in 2024), the four damage lists (strings), `condition_immunities` (objects with an `index`), `senses`, `languages`, `challenge_rating`, `proficiency_bonus`, `xp`.
- Sizes: Tiny, Small, Medium, Large, Huge, Gargantuan; 2024 also "Medium or small" (30). Types include "swarm of Tiny beasts" (2014: 10; 2024: 6) and "swarm of tiny undead" (1).
- Speeds are strings ("40 ft.") under walk, fly, swim, climb, burrow, plus `hover` as a boolean (7 and 17). Challenge ratings 0, 0.125, 0.25, 0.5, 1 to 30.
- 2014 `armor_class` entries carry `type` (natural 180, dex 119, armor 37, spell 4, condition 1); 2024's carry only `value` and sometimes `armor`.
- 2014 `languages` is empty for 134 monsters; 2024 for none.
- Abilities: `special_abilities`, `actions`, `legendary_actions`, `reactions` and, in 2024 only, `bonus_actions`. Their `usage` is "per day" (times, and in 2024 `times_in_lair`), "recharge on roll" (`dice`, `min_value`) or "recharge after rest" (`rest_types`); `dc` has `dc_type`, `dc_value`, `success_type` (2024: two without a value); a damage part has `damage_dice` and `damage_type`; 16 2014 damage parts are a `choose` with no dice (the mapping leaves them to the text).
- Six SRD 5.1 monsters list Blinded twice in `condition_immunities` (flying-sword, ochre-jelly, rug-of-smothering, shambling-mound, shrieker, violet-fungus).
- `forms`: 18 monsters in each ruleset have it, 36 entries each, each an `index`.
- No `[ПРОВЕРИТЬ]` is involved; no rules fact beyond the shape.

#### 9. Not in this ticket

- The importer (CONT-20) and the Monsters topic (CONT-52); a stat block's screen.
- Structured attack, multiattack and spellcasting: the words are held; CONT-20 decides what else it keeps.
- The encounter tools: the DM phase (SPEC L3).

#### 10. Rake check

- **A stored-shape change needs a migration:** version 11, a step in each chain, a test for each (§5).
- **Everything is data:** scores, saves, skills and senses are keyed by open keys; no stat is named in code.
- **Stored units are feet:** speeds and senses are feet; the mapping converts "40 ft." only in the test.
- **No rules text:** the made-up monster says "A made-up attack"; the test reads the source's numbers and words only in memory.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 521 files, no fixes; `pnpm typecheck` clean; `pnpm test` 150 files, 1739 passed, 0 failed, 27.0 s (5 new, from 1734), then speed 2 passed; coverage statements 99.02 % (4162/4203), lines 99.78 % (3648/3656); `pnpm e2e` 106 passed, 0 failed, 1.7 min (the published schema file and the built-in packs are in `apps/web`).

**First run found two things:** six SRD 5.1 monsters list Blinded twice, which a `uniqueList` refuses, so the mapping (and CONT-20) removes the repeat; and `pnpm typecheck` found two pinned types (`version 10`, the type list) that Vitest does not check.

**Published JSON Schema:** regenerated, 105,077 bytes. ENG-38's test limit of 100,000 bytes was a technical choice (its own words); it is now 150,000, because the monster type is the first to cross it.

**Difference from the row:** none. The row said the type lives in the fifth-edition module (ADR 004); it does.

**Found, not fixed:** nothing outside the hat. For CONT-20: the 16 `choose` damage parts, the repeated Blinded, the 134 empty 2014 `languages`, and `size` as a list.

**Changelog:** one line (the published JSON Schema is a public file).

---

### CONT-14 The small rule types are imported from both SRDs

**Hat:** The small rule types of both SRDs become entities
**Depends on:** CONT-04 (the frame), CONT-05 (wave 1 order only)
**Size:** S
**Screen:** No
**SPEC:** §3 (both SRDs), §5.1 (ids), §5.3 (the simple types), §5.7 (the pack); ADR 003, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/smallTypes.ts` — changes: from the empty importer to the real one.
- `packages/content/test/import-small-types.test.ts` — new.

#### 2. What is missing now

Measured on `77b6707`: `smallTypes` has no types, no files and makes nothing. The source at `e6edf9a` has the small files (SRD 5.1 / SRD 5.2.1): ability scores 6 / 6, skills 18 / 18, conditions 15 / 15, damage types 13 / 13, languages 16 / 19, magic schools 8 / 8, weapon properties 11 / 10, weapon mastery properties 0 / 8, proficiencies 117 / 74. Seven types that other entities name by key have no file: `size`, `creatureType`, `spellSchool` (has one), `itemRarity`, `areaShape`, `featCategory`, `toolKind`.

#### 3. What it should look like when done

1. The importer makes `ability`, `skill`, `condition`, `damageType`, `language`, `weaponProperty`, `weaponMastery` (2024 only), `spellSchool`, `toolKind`, `size`, `creatureType`, `itemRarity`, `areaShape` and `featCategory` (2024 only). Run through the frame over the real source, it gives 0 problems in both rulesets.
2. Counts, SRD 5.1 / SRD 5.2.1: ability 6 / 6, skill 18 / 18, condition 15 / 15, damageType 13 / 13, language 16 / 19, weaponProperty 11 / 10, weaponMastery 0 / 8, spellSchool 8 / 8, toolKind 37 / 37, size 6 / 6, creatureType 14 / 14, itemRarity 7 / 7, areaShape 5 / 6, featCategory 0 / 4. Total 156 / 171.
3. An entity made from a file has the id `<pack>:<type>/<slug>` of its entry and the key in camelCase (`deep-speech` is `deepSpeech`).
4. A stat is named by its `full_name`, has the source's short form as `abbr` and the file's order. A skill names its stat's key. Only Perception is `passive`.
5. A tool kind is made for each proficiency of a tool group, named by the item it is a proficiency of.
6. Every value the source uses for a size, a creature type, a rarity, a school, an area shape and a feat category has an entity (the test reads each set from the source).
7. Each small entity the hand-written packs hold has, in the import, the same id, key and name.

#### 4. How to do it

1. A file's entries become entities with the frame's `baseOf` and a `key`. A stat's name and `abbr` swap the source's two fields.
2. A type with no file is a table in the importer, one row of slug and name, from the values measured in the source (§8). Names are the source's spelling.
3. `keyOf` is written here and exported, since the frame is not edited in wave 2.
4. Tool kinds read `Proficiencies` (the proficiencies of tools and vehicles) and take the id and name of `reference`, so a tool item (CONT-12) and its kind share a key.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-small-types.test.ts` — 33: `keyOf`; for each ruleset, 0 problems, the count of each type, the id and key of each entity, the ids of each file's entities against its entries, the stats' names and order, the skills' stats and the one passive skill, unique keys; the sizes, creature types, rarities and schools against what the source uses; the area shapes (SRD 5.1's `area_of_effect.type`, SRD 5.2.1's spell texts); the feat kinds; 37 tool kinds in each ruleset and the golden characters' tool keys; the hand-written packs' small entities against the import. No rules text is written in the test.
- Control numbers from: §8, measured by a script outside the repository.

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, measured 2026-11-11:
- **Files:** the counts in §2. 2024 `Languages` has `common-sign-language`, `druidic` and `thieves-cant`, which 2014 does not. 2014 `Weapon-Properties` has `monk` and `special`; 2024 has `range` and no `special`.
- **Sizes:** both rulesets' monsters use Tiny, Small, Medium, Large, Huge, Gargantuan; 2024 also has "Medium or small" (30), which is two of them.
- **Creature types:** 14 in each ruleset (aberration, beast, celestial, construct, dragon, elemental, fey, fiend, giant, humanoid, monstrosity, ooze, plant, undead), and the swarm types ("swarm of Tiny beasts" 10 in 2014 and 6 in 2024, "swarm of tiny undead" 1) are a beast or an undead. 2024 species: `type` "Humanoid" for 9.
- **Rarities:** 2014: Common, Uncommon, Rare, Very Rare, Legendary, Artifact, Varies. 2024 has the same and writes "Rarity Varies", and 9 items whose rarity is one of 6 other strings ("Uncommon (+1), Rare (+2), or Very Rare (+3)" on 4 of them); CONT-13 reads each into one key.
- **Area shapes:** 2014 `area_of_effect.type` on 88 spells: cube 26, sphere 39, line 8, cone 6, cylinder 9. 2024 spells have no such field; their texts name Sphere, Cube, Emanation, Cone, Cylinder and Line.
- **Feat kinds:** 2024 `Feats.type`: origin 4, general 2, fighting-style 4, epic-boon 7; 2014's one feat has none.
- **Tool proficiencies:** types "Artisan's Tools", "Gaming Sets", "Musical Instruments", "Other", "Vehicles" (2014: 19, 2, 10, 4, 2) and "Artisan's Tools", "Tools", "Musical Instruments", "Other" (2024: 18, 8, 10, 1), 37 each. 2024's `tool-dice` is a proficiency of `dice`; the key is the `reference`'s. Two 2014 entries are vehicles (`land-vehicles`, `waterborne-vehicles`) and are kept as kinds.
- **Passive:** 5e-database has no passive flag; Perception is the one passive skill as the hand-written packs have it (ENG-09, SPEC §8).
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- Conditions' levels and effects (`maxLevel`, exhaustion): mechanics, CONT-16 and the rows after it.
- Alignments (9 and 10) and poisons (14, SRD 5.2.1): no entity type takes them; CONT-69.
- A language's kind (standard or exotic, rare) and its speakers: the source's `type`, `typical_speakers` and `note` are not read, since no field holds them.
- Which rarity a composite string means: CONT-13.

#### 10. Rake check

- **Everything is data:** the six stats and 18 skills come from the source's files, never from the code; a skill's stat is read from the entry.
- **Ids are stable:** an id is the source's slug, as the hand-written packs have it; the test compares them.
- **No rules text:** the test asserts ids, keys and counts; the tables hold names only.
- **Names:** the entities hold no trademarked name.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 522 files, no fixes; `pnpm typecheck` clean; `pnpm test` 151 files, 1772 passed, 0 failed, 36.6 s (33 new, from 1739), then speed 2 passed; coverage statements 99.02 % (4162/4203), lines 99.78 % (3648/3656). No `pnpm e2e`: `apps/web` is not touched.

**Keys the later rows name, which this ticket makes** (the id is `<pack>:<type>/<slug>`, the key is the slug in camelCase):
- `size`: tiny, small, medium, large, huge, gargantuan.
- `creatureType`: aberration, beast, celestial, construct, dragon, elemental, fey, fiend, giant, humanoid, monstrosity, ooze, plant, undead.
- `spellSchool`: abjuration, conjuration, divination, enchantment, evocation, illusion, necromancy, transmutation.
- `itemRarity`: common, uncommon, rare, veryRare (slug `very-rare`), legendary, artifact, varies.
- `areaShape`: cone, cube, cylinder, line, sphere; and `emanation` in SRD 5.2.1.
- `featCategory` (SRD 5.2.1): origin, general, fightingStyle (slug `fighting-style`), epicBoon (slug `epic-boon`).
- `toolKind`: the camelCase of the equipment item's index: `smithsTools`, `brewersSupplies`, `diceSet` (2014) and `dice`, `playingCards`, `threeDragonAnte` (2024), and `landVehicles`, `waterborneVehicles` (2014). A tool item (CONT-12) uses the same key.
- `keyOf(slug)` is exported from `smallTypes.ts`.

**Difference from the row:** the row says "proficiencies". There is no proficiency entity type: a proficiency names a skill, stat, language, tool kind, armor group or weapon key, so only tool kinds needed entities. The other kinds name entities that already exist.

**Found, not fixed:** `keyOf` is not in the frame (CONT-68, XS). Alignments and poisons have no importer (CONT-69, S). A language's standard or exotic kind, and its speakers, are in the source and in no field.

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-09 Species are imported with their subraces

**Hat:** SRD 5.1's races and subraces and SRD 5.2.1's species and subspecies become entities, with their traits
**Depends on:** CONT-14 (the keys of sizes and creature types, `keyOf`), CONT-05
**Size:** S
**Screen:** No
**SPEC:** §3 (both SRDs), §5.1, §5.3, §5.5 (grants), §6.8 (what the source gives and what it does not); ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/species.ts` — changes: from the empty importer to the real one.
- `packages/content/test/import-species.test.ts` — new.

#### 2. What is missing now

Measured on `9380ebf`: `species` has no types, no files and makes nothing. The source at `e6edf9a` has 9 races, 4 subraces and 38 traits (SRD 5.1) and 9 species, 24 subspecies and 67 traits (SRD 5.2.1), and `Proficiencies` (117 and 74 entries).

#### 3. What it should look like when done

1. The importer makes `species`, `lineage` and `feature`. Run through the frame over the real source it gives 0 problems in both rulesets, and counts of 9, 4 and 38 (SRD 5.1) and 9, 24 and 67 (SRD 5.2.1). Each id is the source's slug.
2. A species has its `size` (a list), `speed` in feet (`walk`), and, in SRD 5.2.1, `creatureType`. SRD 5.2.1's human is `['medium', 'small']`, and its tiefling `['small', 'medium']`, from its `size_options`. Every other one is its one size.
3. A species and a lineage hold grants for what the source structures: `ability-scores` (fixed increases), `ability-score-choice` (the half-elf: two of five stats by 1), `languages` (the fixed ones and a pick from a list), `traits` (an `entity` grant of its trait ids, in the source's order), and `subrace` (SRD 5.1) or `lineage` (SRD 5.2.1): one pick from its lineages.
4. The high elf's Extra Language: its `languages` grant is on the lineage (a pick from 14), and the `extra-language` trait has no grant.
5. A trait is a `feature` with its words, and grants for its proficiencies (`weapons`, `skills`, `tools`: fixed and a pick from a list) and, for the dragonborn's Draconic Ancestry (SRD 5.1), `subtraits`: one of its ten traits.
6. SRD 5.2.1's Draconic Ancestry, which names the dragonborn and is in no species' or subspecies' trait list, is added to the dragonborn's traits. No trait of either ruleset is left that nothing gives.
7. The hand-written packs' species, lineages and traits are imported under the same ids, and a species or lineage has the same size, speed, creature type and grants as the pack's (the dwarf, the hill dwarf, the 2024 human).

#### 4. How to do it

1. A race's `ability_bonuses`, `languages`, `language_options` and `traits`, and a subrace's, become grants as §3 says. A `Proficiencies` entry maps to the category and key of what it is a proficiency of (`reference`): a skill's, a weapon's (by item, so `light-hammers` is `lightHammer`), a tool's.
2. SRD 5.1's races have no text of their own: the four fields (`age`, `alignment`, `size_description`, `language_desc`) become the species' text, each under the label the SRD prints it with (`**Age.** …`).
3. What the source gives as structure is imported; what it gives as an effect, a resource or a spell is not (SPEC §6.8): CONT-34 and CONT-35.
4. SRD 5.2.1 has no language on any species (the row's note), so its species have no `languages` grant.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-species.test.ts` — 29: for each ruleset, 0 problems, the counts, one entity for each entry under its slug, every entity grant naming an imported entity and every trait and lineage named by one, the words of every trait; SRD 5.1: sizes and speeds, the race text, the fixed stat increases of the races and subraces, the half-elf's choice, the languages of each race, the high elf's language on the lineage, the traits and the subrace choice, the proficiencies of seven traits, the ten dragonborn ancestries; SRD 5.2.1: creature type, sizes and speeds, the human and the tiefling, no stat or language grant, the lineages offered, Draconic Ancestry, the skill choices of two traits; the hand-written packs' ids and grants.
- Control numbers from: §8, measured by a script outside the repository.

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, measured 2026-11-11:
- **Counts:** SRD 5.1 `Races` 9, `Subraces` 4, `Traits` 38; SRD 5.2.1 `Species` 9, `Subspecies` 24, `Traits` 67. SRD 5.1: 2 races are Small (halfling, gnome), 7 are Medium. SRD 5.2.1: `size` is Medium for 6, Small for 2 (halfling, gnome), and absent for the tiefling, whose `size_options` lists Small and Medium. All 9 species have `type` "Humanoid"; SRD 5.1 races have none.
- **Speeds:** SRD 5.1: 25 for the dwarf, halfling and gnome, 30 for the rest. SRD 5.2.1: 35 for the goliath, 30 for the rest.
- **The human's size (the row's note, found by ENG-10 §11, not re-read here):** 5e-database gives the SRD 5.2.1 human `Medium`; the SRD's text is Medium or Small. The importer follows the note, for the human alone (`SIZE_BY_SPECIES`).
- **Stat increases (SRD 5.1):** `ability_bonuses` on all 9 races (the human: six of +1; the half-elf: Charisma +2) and all 4 subraces; the half-elf has `ability_bonus_options`: choose 2, five stats (all but Charisma), each +1. SRD 5.2.1 has none (SPEC §3.1: the stats come from the background).
- **Languages (SRD 5.1):** `languages` on all 9; `language_options` on the human (1 of 15) and the half-elf (1 of 14); the trait `extra-language` has `language_options` (1 of 14) and belongs to the high elf. SRD 5.2.1 species have none (the row's note).
- **Proficiencies:** 5 SRD 5.1 traits list `proficiencies` (`dwarven-combat-training`, `keen-senses`, `elf-weapon-training`, `tinker`, `menacing`); 2 have `proficiency_choices` (`tool-proficiency`: 1 of 3, `skill-versatility`: 2 of 18). SRD 5.2.1: `keen-senses` (1 of 3 skills) and `skillful` (1 of 18); the options name the skill itself, not its proficiency. Every proficiency's `reference` is the skill, the weapon or the tool.
- **Traits:** `draconic-ancestry` (SRD 5.1) has `trait_specific.subtrait_options`: 1 of 10 traits (`draconic-ancestry-<color>`). In SRD 5.2.1 the trait `draconic-ancestry` has `species: dragonborn` and is in none of the 33 `traits` lists. SRD 5.1 has no trait that nothing lists. `Traits` and `Features` share no index.
- **Not imported, as effects or spells:** SRD 5.1 `trait_specific` on 12 traits (the high elf's cantrip choice, ten ancestries' damage types and breath weapons); SRD 5.2.1 `spells` on 20 traits, `speed` on `wood-elf-speed-increase` (35), `damage_type` on the 10 dragonborn subspecies.
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- The races' and species' effects, resources and spells (Dwarven Toughness, Lucky, Breath Weapon, Infernal Legacy, Elven Lineage): CONT-34 and CONT-35.
- A species' words in SRD 5.2.1: the source has none for a species or a lineage.
- The Species topic and the words "Race" and "Species": CONT-46.

#### 10. Rake check

- **Everything is data:** no stat, skill or language is named in the code; a stat key is read from the entry's link.
- **Ids are stable:** every id is the source's slug, and the hand-written packs' ids are the same (§7).
- **No ruleset checks scattered:** the two sources' shapes are read in one place each (`speciesOf`, `lineagesOf`), by the file names; the human's size is a table keyed by species.
- **No rules text:** the test asserts ids, keys, counts and shapes.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 523 files, no fixes; `pnpm typecheck` clean; `pnpm test` 152 files, 1801 passed, 0 failed, 33.6 s (29 new, from 1772), then speed 2 passed; coverage statements 99.02 % (4162/4203), lines 99.78 % (3648/3656). No `pnpm e2e`: `apps/web` is not touched.

**First run found two things in my own test, none in the importer:** the human's language list has 15 options, not 14 (the half-elf's and the high elf's have 14), and the hand-written packs hold features of classes and backgrounds, which are other importers'. It also found Draconic Ancestry (SRD 5.2.1), in no trait list (§3 item 6).

**Difference from the row:** none. The row's note on the human's size and the high elf's language is followed.

**Found, not fixed:**
- `species.ts` keeps its own map from a `Proficiencies` entry to a grant's category and key, for the kinds a species' traits need. CONT-08 and CONT-10 need all kinds (armor, saving throws, the weapon groups). It is part of CONT-68, with `keyOf`.
- A trait's proficiency choice is the source's list of 18 skills, where the hand-written 2024 `skillful` uses the filter `{ type: 'skill' }`. The two differ until CONT-35 merges its mechanics, which should choose one.
- SRD 5.2.1's 10 dragonborn subspecies carry `damage_type`, which no field holds. The trait ids (`draconic-breath-weapon-acid`) say it, and CONT-35 writes the effect.

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-11 Feats are imported from both SRDs

**Hat:** The feats of both SRDs become `feat` entities with their category and prerequisites
**Depends on:** CONT-14 (the feat categories), CONT-05 (`featureNamed`, `repeatable`)
**Size:** S
**Screen:** No
**SPEC:** §3.1 (the feats of both SRDs), §5.1, §5.3, §5.5 (prerequisites); ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/feats.ts` — changes: from the empty importer to the real one.
- `packages/content/test/import-feats.test.ts` — new.

#### 2. What is missing now

Measured on `c94d33e`: `feats` has no types, no files and makes nothing. The source at `e6edf9a` has 1 feat in SRD 5.1 and 17 in SRD 5.2.1.

#### 3. What it should look like when done

1. The importer makes `feat`: 1 for SRD 5.1 (Grappler) and 17 for SRD 5.2.1 (4 origin, 2 general, 4 fighting style, 7 epic boons), 0 problems in both rulesets. Each id is the source's slug, each has its name and words.
2. SRD 5.2.1's `category` is the feat's `type` as a key (`fightingStyle`, `epicBoon`), and each names a `featCategory` entity CONT-14 made. SRD 5.1's Grappler has none.
3. `repeatable` is `true` on Ability Score Improvement, Magic Initiate and Skilled, and absent on the other fourteen.
4. Prerequisites: SRD 5.1's Grappler: `ability` Strength 13. SRD 5.2.1: `level` 4 on Ability Score Improvement and Grappler, `level` 19 on the 7 epic boons, `featureNamed` "Fighting Style" on the 4 fighting style feats and "Spellcasting" on Boon of Spell Recall. Grappler's "Strength or Dexterity 13+" is a `formula` prerequisite, `@abilities.str.score >= 13 || @abilities.dex.score >= 13`, with the source's words as its label.
5. The hand-written packs' feats (Alert, Savage Attacker, Defense) are imported with the same id, name and category.

#### 4. How to do it

1. The prerequisites are read in the source's two shapes: SRD 5.1's list of stat minimums, and SRD 5.2.1's object (`minimum_level`, `feature_named`) with `prerequisite_options`.
2. "One of several stats" is a formula joined by `||`, as the hand-written multiclass prerequisite of the 2024 fighter is; the label is the source's `desc`. Options of any other kind throw, so a shape this ticket did not meet is never read wrongly.
3. What a feat gives (its stat increase, its grants, its effects, `activation`) is not in the source: CONT-37.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-feats.test.ts` — 13: for each ruleset, 0 problems and one feat for each entry with its name and words; SRD 5.1's Grappler; SRD 5.2.1's counts by category, that each category exists, the three repeatable feats, the levels, the feature names, Grappler's formula; the hand-written packs' feats.
- Control numbers from: §8, measured by a script outside the repository.

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, measured 2026-11-11:
- **Counts:** SRD 5.1 `Feats` 1 (`grappler`); SRD 5.2.1 17, with `type`: origin 4, general 2, fighting-style 4, epic-boon 7.
- **Prerequisites:** SRD 5.1 `grappler`: `prerequisites` is a list of one: Strength, `minimum_score` 13. SRD 5.2.1 gives an object with two keys at most: `minimum_level` (4 on `ability-score-improvement` and `grappler`; 19 on the 7 boons) and `feature_named` ("Fighting Style" on 4; "Spellcasting" on `boon-of-spell-recall`, which has both). `grappler` also has `prerequisite_options`: `choose` 1 of two `score_prerequisite` options, Strength 13 and Dexterity 13, `desc` "Strength or Dexterity 13+". No other feat has it.
- **`repeatable`:** present on 3 SRD 5.2.1 feats, and a string, the rule's words ("You can take this feat more than once", with, for Magic Initiate, a different spell list each time). It is not a flag, so the importer reads its presence as `true`.
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- What a feat gives or changes (grants, effects, `activation`): CONT-37.
- That each take of a repeatable feat has its own choices, and Magic Initiate's different spell list: CONT-66.
- A feat the SRD text has and 5e-database does not: none; SPEC §3.1 counts 18 and the source has 18.

#### 10. Rake check

- **Prerequisites warn, never block:** the formula and `featureNamed` are checked by the engine as warnings.
- **Everything is data:** no stat is named in the code; the formula's keys are read from the options.
- **No ruleset checks scattered:** the two shapes are read by what the entry holds, not by the ruleset.
- **No rules text:** the test asserts ids, keys, counts and shapes; the label of a formula is the source's words and is asserted in one test, as the hand-written pack does.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 524 files, no fixes; `pnpm typecheck` clean; `pnpm test` 153 files, 1814 passed, 0 failed, 34.2 s (13 new, from 1801), then speed 2 passed; coverage statements 99.02 % (4162/4203), lines 99.78 % (3648/3656). No `pnpm e2e`: `apps/web` is not touched.

**First run found one thing:** `repeatable` is the rule's words, not `true` (§8). My first reading found none of the three.

**Difference from the row:** the row's count of 17 and its four categories are as measured. The row's "SPEC §3.1" lists no feat outside the 18.

**Found, not fixed:** nothing outside the hat. For CONT-66: Magic Initiate's "different spell list each time" is in the words only.

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-13 Magic items are imported from both SRDs

**Hat:** The magic items of both SRDs become `item` entities with a `magic` block
**Depends on:** CONT-14 (the rarity keys), CONT-05 (`magic.bonus` and the item fields)
**Size:** S
**Screen:** No
**SPEC:** §3.1 (magic items in both SRDs), §5.1, §5.3 (`ItemDef`), §6.8; ADR 003

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/magicItems.ts` — changes: from the empty importer to the real one.
- `packages/content/test/import-magic-items.test.ts` — new.

#### 2. What is missing now

Measured on `fd44abf`: `magicItems` has no types, no files and makes nothing. The source at `e6edf9a` has 362 magic items in SRD 5.1 and 262 in SRD 5.2.1.

#### 3. What it should look like when done

1. The importer makes `item`: 362 and 262, 0 problems in both rulesets. Each has its name, its words, the source's equipment category as a tag, and a `magic` block with a `rarity` key CONT-14 made.
2. Rarity: one rarity is its key; an item that comes in several (`Uncommon (+1), Rare (+2), or Very Rare (+3)`) or says it varies is `varies`. SRD 5.1: common 4, uncommon 94, rare 119, very rare 90, legendary 43, artifact 1, varies 11. SRD 5.2.1: 1, 74, 87, 54, 32, 1, 13.
3. Attunement: `true` when anyone may, or the words of who may. SRD 5.1: 146 and 29 (read from the first line of the words); SRD 5.2.1: 113 and 23 (`attunement` and `limited-to`). An item with no attunement has none.
4. Category: `consumable` for potions and scrolls (51; 20), `ammunition` (5; 5), `shield` (4; 8), and `gear` for the other 302 and 229. No item has a `weapon` or an `armor` block.
5. A variant ("Armor, +1") has `meta.variantOf`, the id of its parent: 123 and 19. It takes its kind from its parent's first line, and has `magic.bonus` 1, 2 or 3: 12 and 15, from its rarity ("Uncommon (+1)") or the end of its name.
6. SRD 5.2.1's magic `shield` has the slug `shield-magic`, since `shield` is the equipment's, which the hand-written pack names. No other id of either ruleset differs from the source's slug.

#### 4. How to do it

1. The magic item and the equipment of a ruleset share the type `item`, so the importer reads `Equipment` for its slugs, and a magic item whose slug an equipment item has takes `-magic`. The equipment keeps the source's slug. It is 1 item in SRD 5.2.1 and none in SRD 5.1.
2. A magic weapon or armor is `gear` with its category as a tag, because the schema asks a `weapon` block (a group, a kind) of the category `weapon` and an `armor` block of `armor`, and the source says only "any sword" or "light, medium, or heavy". CONT-39 gives a block, and so the category, to an item that needs one. A technical choice (ADR 002).
3. The first line of SRD 5.1's words is where it writes the kind, the rarity and "(requires attunement …)". SRD 5.2.1 has the flag and `limited-to`.
4. No `key` is set: an item's key is for a formula to read, and the mechanics rows add one.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-magic-items.test.ts` — 25: for each ruleset, 0 problems, one item for each entry, the slugs and the one `-magic`, words and a magic block and no weapon or armor block, the four categories' counts, the tags, each rarity's count and that each key exists, the variants and their parents, the bonuses, the two kinds of attunement; SRD 5.1's first lines (a ring, a bag, the Holy Avenger, the Ring of Shooting Stars), ammunition by its parent, a potion, a shield; SRD 5.2.1's flag and `limited-to`, the magic shield and its three variants, bonuses from rarity and name; the hand-written packs' items are not made here.
- Control numbers from: §8, measured by a script outside the repository.

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, measured 2026-11-11:
- **Counts and shape:** 362 and 262 entries; `equipment_category` (SRD 5.1: wondrous-items 177, weapon 30, armor 29, potion 40, ring 36, wand 16, staff 12, scroll 11, rod 6, ammunition 5; SRD 5.2.1: wondrous-items 133, weapons 36, armor 23, rings 22, potions 20, wands 16, staffs 12); `variant` true on 123 and 19, each listed by exactly one parent's `variants`; no parent is missing.
- **Rarity:** SRD 5.1 has 7 names (`Varies` on 11). SRD 5.2.1 has 12 strings, 6 of them composite or bracketed: `Rarity Varies` (7), `Uncommon (+1), Rare (+2), or Very Rare (+3)` (4), `Rare (+1), Very Rare (+2), or Legendary (+3)` (1), `Rare (Silver or Brass), Very Rare (Bronze), or Legendary (Iron)` (1), and `Uncommon (+1)`, `Rare (+2)`, `Very Rare (+3)` (one each, the variants).
- **Attunement:** SRD 5.1 has none as a field; 175 first lines say "(requires attunement …)": 146 plain and 29 with who or when ("by a spellcaster", "outdoors at night"). SRD 5.2.1 has `attunement` (136 true) and `limited-to` on 23, all with `attunement` true.
- **The id clash:** SRD 5.2.1 `Magic-Items` `shield` (the parent of Shield +1, +2, +3, category armor) and `Equipment` `shield` (the plain shield). SRD 5.1 has none.
- **A gap:** SRD 5.1 `hammer-of-thunderbolts`: its first line is "Weapon (maul), legendary", and its words say "While attuned to it". Imported as the source gives it, without attunement.
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- What an item does (effects, charges, spells, resources): CONT-39.
- A `weapon` or `armor` block, and so the category, for a magic weapon or armor: CONT-39. A magic weapon counting as the weapon it is a kind of: CONT-67.
- The plain weapons, armor and gear: CONT-12.
- An item's price and weight: the source has neither.

#### 10. Rake check

- **Ids are stable:** an id is the source's slug; the one that clashes takes a suffix and is written in §3 and in CONT-39's note, and the hand-written `shield` is untouched (the last test).
- **Missing is not broken:** an item without a block is still an item; no field is read that is not there.
- **Everything is data:** no stat or ability is named in the code.
- **No rules text:** the test asserts ids, keys, counts and shapes; the one phrase it reads ("a paladin") is who may attune, as a value of the field.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 525 files, no fixes; `pnpm typecheck` clean; `pnpm test` 154 files, 1839 passed, 0 failed, 35.3 s (25 new, from 1814), then speed 2 passed; coverage statements 99.02 % (4162/4203), lines 99.78 % (3648/3656). No `pnpm e2e`: `apps/web` is not touched.

**Difference from the row:** none. The row says "the import only".

**Found, not fixed** (all three are in CONT-39's note in `BACKLOG.md`):
- A magic weapon or armor is `gear` with a tag until CONT-39 gives it a block (§4.2).
- The id `srd-2024:item/shield-magic`.
- `hammer-of-thunderbolts` has no attunement in the source while its words speak of being attuned: to be checked against SRD 5.1's own text.

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-12 Equipment is imported from both SRDs

**Hat:** The armor, weapons, gear, tools, packs, mounts and vehicles of both SRDs become `item` entities
**Depends on:** CONT-14 (the keys of damage types, properties, masteries and tool kinds), CONT-05 (`transport`), CONT-13 (the one id it shares)
**Size:** M
**Screen:** No
**SPEC:** §3 (both SRDs), §5.1, §5.3 (`ItemDef`), §5.5 (an item grant); ADR 003, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/equipment.ts` — changes: from the empty importer to the real one.
- `packages/content/test/import-equipment.test.ts` — new.

#### 2. What is missing now

Measured on `9d0137f`: `equipment` has no types, no files and makes nothing. The source at `e6edf9a` has 237 equipment entries in SRD 5.1 and 182 in SRD 5.2.1.

#### 3. What it should look like when done

1. The importer makes `item`: 237 and 182, 0 problems in both rulesets, one for each entry under the entry's slug, with its name, a `key` (the slug in camelCase, unique) and its words where it has any.
2. Categories, SRD 5.1 / SRD 5.2.1: weapon 37 / 38, armor 12 / 12, shield 1 / 1, tool 35 / 37, pack 7 / 7, ammunition 4 / 5, focus 12 / 10, transport 40 / 0, gear 89 / 72.
3. A weapon has a `weapon` block: its group (simple or martial), its kind (melee or ranged), its damage as a formula and a damage type key, `versatile` (the two-handed die), `properties` as keys, `range` in feet, and in SRD 5.2.1 its `mastery`. Each is tagged `melee` or `ranged`, the tag the barbarian's "Melee weapons" choice reads (CONT-05 §3 item 8).
4. An armor has an `armor` block: 3 light, 5 medium, 4 heavy; `dexCap` null for light, 2 for medium, 0 for heavy; `strRequirement` for the 3 that have one; `stealthDisadvantage` for the 7.
5. A shield has no armor block and the effect SPEC §5.3 writes: `ac.bonus`, `add`, its armor class, `when` `@equipped`.
6. A pack's contents are an `item` grant `contents` with each item's id and quantity; every item named exists.
7. SRD 5.1's 40 mounts and vehicles are `transport`, tagged with the source's kind: 9, 25 and 6.
8. A price or a weight of 0 is left out (7 free items in SRD 5.1 have no price; 52 and 22 items have no weight).
9. The hand-written packs' items (chain mail, shield, warhammer in SRD 5.1; chain mail, greatsword and the others in SRD 5.2.1) are imported with the same key, name, category, price, weight, armor block and effects, and a weapon block that contains the pack's.

#### 4. How to do it

1. The category comes from the source's lists, first that fits: a pack, a weapon, a shield, an armor, a tool, a mount or vehicle, ammunition, a focus, else gear. A weapon is first, so SRD 5.2.1's quarterstaff, which is also a focus, is a weapon.
2. The source's lists are both read. SRD 5.2.1's entries and its `Equipment-Categories` file disagree on 6 items (§8): an item is in a category when either lists it, a pack is any entry with `contents`, and an armor whose own list names two groups takes the one the categories file gives. The categories file is also what SRD 5.1 and the AC of the armor agree with.
3. A tool is an item that a tool proficiency is of (`Proficiencies`' `reference`), so the four SRD 5.1 kits that are tools are tools, and each tool kind CONT-14 made has an item with its key.
4. A weapon's kind and group, and an armor's group, are read from the categories, not from a ruleset's own field, so the two SRDs go through one path.
5. What the schema cannot hold is left out and named in §11 (CONT-70).

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-equipment.test.ts` — 27: for each ruleset, 0 problems, one item for each entry under its slug and name, unique keys, each category's count, the blocks only where a category has them and a shield's effect, no price or weight of 0 and the number without either, the words, the weapons by group, kind, versatile and mastery with their tags, damage types, properties and masteries that exist, the armor groups and caps, the packs and what they name; SRD 5.1: the 40 transport items by kind, the four kits, a longsword, a longbow, a net, the free items; SRD 5.2.1: no transport, the packs and the disguise kit, a longsword with its mastery, the quarterstaff, the lance; the hand-written packs' items.
- The registry test of CONT-04 now runs `equipment` and `magicItems` together over the real source: 0 problems, so no id is made twice.
- Control numbers from: §8, measured by a script outside the repository.

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, measured 2026-11-11:
- **Counts:** SRD 5.1 237 entries: weapon 37 (simple 14, martial 23), armor 12 and shield 1, tools 31 (artisan's 17, gaming sets 2, musical instruments 10, other 2), `mounts-and-vehicles` 40, packs 7 (each with `contents`), adventuring gear 116 (standard 86, kits 7, packs 7, ammunition 4, holy symbols 3, arcane foci 5, druidic foci 4). SRD 5.2.1 182 entries: weapons 38 (simple 14, martial 24), armor 12 and shield 1, tools 36, packs 7 with `contents`, ammunition 5; it has no mount or vehicle.
- **Two lists:** each SRD 5.2.1 entry lists its `equipment_categories`, and `Equipment-Categories` lists its `equipment`. They differ for `hide-armor` (the entry: light armor; the file: medium), `disguise-kit` (the file: tools; the entry: adventuring gear), `forgery-kit` (the entry: tools; the file: other tools only), `explorers-pack` (the file: packs; the entry: gear only), `entertainers-pack` (the entry: gear), `longsword` (the entry: martial melee; the file: not), `spellbook` (the entry: gear). SRD 5.1's two lists agree. The importer follows §4.2. Hide Armor has AC 12 with Dexterity capped at 2, as the three other medium armors of the SRD 5.2.1 file have, where the three light ones have no cap.
- **Tool kits (SRD 5.1):** the disguise, forgery, herbalism and poisoner's kits are the `reference` of tool proficiencies and have `gear_category` "Kits", so the source files them under gear.
- **Weapons:** 36 of 37 SRD 5.1 weapons have `damage` (the net has none), all 38 in SRD 5.2.1; `two_handed_damage` on 6 and 7 (each has the `versatile` property); `range` `{ normal, long? }` in feet (5 for most melee weapons); `mastery` on 38 SRD 5.2.1 weapons (8 kinds); `properties` 11 kinds in SRD 5.1 and 9 in SRD 5.2.1 (as CONT-14 lists them).
- **Armor:** `armor_class` `{ base, dex_bonus, max_bonus? }`: `dex_bonus` false for the heavy armors and the shield, true for the others, `max_bonus` 2 for the 5 medium armors, absent for light ones (SRD 5.2.1's heavy armors carry `max_bonus` 0). `str_minimum` 13 (1) and 15 (2). `stealth_disadvantage` true on 7.
- **Costs and weights:** `cost` `{ quantity, unit }` in cp, sp or gp, 0 for 7 SRD 5.1 items (`alms-box`, `block-of-incense`, `censer`, `little-bag-of-sand`, `small-knife`, `string-10-feet`, `vestments`); no `weight` on 22 and weight 0 on 30 SRD 5.1 items, none and 0 on 1 and 21 SRD 5.2.1 items; 6 and 5 weights have fractions.
- **What the schema has no field for:** `throw_range` on 8 and 7 weapons; `quantity` on 4 and 5 bundles of ammunition; `speed` on 15 and `capacity` on 9 mounts and vehicles; SRD 5.2.1's tool `ability` (37), `craft` (20) and `utilize` (36), `storage` (5), `don_time` and `doff_time` (12 armors), `ammunition` (9).
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- The values of §8's last bullet: CONT-70.
- A weapon's, armor's or tool's effects other than the shield's: the mechanics rows.
- The magic items: CONT-13. The poisons of SRD 5.2.1 and the alignments: CONT-69.
- Reading `baseKey`, `proficient` or the `melee` tag in the engine: CONT-64, CONT-67; the filter reads the tag already.

#### 10. Rake check

- **Ids are stable:** an id is the source's slug, as the hand-written packs have it; the last test compares.
- **Everything is data:** the six stats and the damage types are never named in the code; a damage type, a property and a mastery are read from the entry and exist as CONT-14's entities (a test).
- **Stored units are feet and pounds:** a weapon's range is the source's feet, a weight its pounds; no conversion.
- **No ruleset checks scattered:** the two SRDs go through one path, by the categories each lists; the only edition-specific field read is none.
- **No rules text:** the test asserts ids, keys, counts and shapes.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 526 files, no fixes; `pnpm typecheck` clean; `pnpm test` 155 files, 1866 passed, 0 failed, 35.0 s (27 new, from 1839), then speed 2 passed; coverage statements 99.02 % (4162/4203), lines 99.78 % (3648/3656). No `pnpm e2e`: `apps/web` is not touched.

**First run found five things in the source, none in the code's first guess:**
1. A price of 0 on 7 SRD 5.1 items: the schema asks an amount above 0, so it is left out.
2. SRD 5.2.1's entries and its categories file disagree for 6 items (§8). My first rule (the entry's own list) made Hide Armor a light armor with a Dexterity cap of 2, and two packs and the disguise kit gear. Both lists now count, and §4.2 decides between two groups.
3. Four SRD 5.1 kits are tools by proficiency and gear by category: they are tools (§4.3).
4. A pack is an entry with `contents`, since two SRD 5.2.1 packs lack the pack category.
5. The `shield` of SRD 5.2.1 is the equipment's; CONT-13 gave the magic one `shield-magic`.

**Difference from the row:** the row says nothing of the two lists or the kits. Mounts and vehicles are `transport` as it says, and weapons are tagged `melee` or `ranged`.

**To check (the owner's, if it differs from the SRD):** SRD 5.2.1 `hide-armor` is imported as medium armor (the categories file, and the SRD 5.1 table), where the entry says light; the importer follows the file. If SRD 5.2.1's armor table says otherwise, the one place is `armorOf` in `equipment.ts`.

**Found, not fixed:** the values of §8's last bullet, which the item schema has no field for: CONT-70 (M, wave 3's schema row). Nothing else.

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-10 Backgrounds are imported from both SRDs

**Hat:** The backgrounds of both SRDs become `background` entities
**Depends on:** CONT-14 (the tool kinds, languages and skills it names), CONT-11 (the feats a 2024 background gives), CONT-12 (the items SRD 5.1's gives)
**Size:** S
**Screen:** No
**SPEC:** §3 (both SRDs), §5.1, §5.5 (grants), §6.3 (the ruleset difference); ADR 003, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/backgrounds.ts` — changes: from the empty importer to the real one.
- `packages/content/test/import-backgrounds.test.ts` — new.

#### 2. What is missing now

Measured on `d7f2648`: `backgrounds` has no types, no files and makes nothing. The source at `e6edf9a` has 1 background in SRD 5.1 (Acolyte) and 4 in SRD 5.2.1 (Acolyte, Criminal, Sage, Soldier).

#### 3. What it should look like when done

1. The importer makes `background`: 1 and 4, 0 problems in both rulesets, one for each entry under its slug and name, each with words. SRD 5.1's Acolyte also makes the `feature` entity `srd-2014:feature/shelter-of-the-faithful`, which its `feature` grant names (the hand-written pack holds the same id).
2. SRD 5.2.1: each background has an `abilityScore` grant `ability-scores` in `distribute` mode over its three stats with the patterns `[2, 1]` and `[1, 1, 1]`, an `entity` grant `feat` of its origin feat, a `skill` grant of two skills and a `tool` grant (a fixed tool, or for the Soldier one of four gaming sets).
3. SRD 5.2.1: each background has a `language` grant with Common fixed and two to choose among the nine other Standard Languages (§8). ENG-56 reads them as 2024's starting languages (`languageSource: 'background'`).
4. SRD 5.1: the Acolyte has a `skill` grant (insight, religion), a `language` grant of two to choose from `{ type: 'language' }`, an `entity` grant of its feature and `item` grants: Clothes, common and a Pouch fixed, one item to choose from the three holy symbols.
5. The words of a 2024 background are its five lines of SRD 5.2.1 page 83, in its order (§8). The words of SRD 5.1's Acolyte are its proficiencies, languages, equipment, feature name and the four tables of suggested characteristics (8, 6, 6 and 6 rows), each ideal ending in its alignment word.
6. Every id a grant names exists: feats, features, items, skills, languages. Each background the two hand-written packs hold (the 2014 Acolyte, the 2024 Soldier) is imported under the same id with every grant the pack holds, each equal.

#### 4. How to do it

1. A complete map from each entry of `Proficiencies` to a category and keys: a skill by its key, a stat by its key (`save`), an armor by group (`light`, `medium`, `heavy`; `all-armor` by the three; `shield`; another armor by its item key), a weapon by group (`simple`, `martial`) or item key, and every tool, game, instrument and vehicle by CONT-14's tool kind key. It is this file's own (`CONT-68` moves it into the frame); a kind it does not name throws.
2. SRD 5.1's equipment: fixed items become one `item` grant with quantities; a choice of one item from a category becomes a `choose` over the category's items, read from `Equipment-Categories`.
3. SRD 5.2.1's languages: Common fixed, and a choice of two of the nine Standard Languages besides Common, a list in the importer with its page (the source has no such field).
4. The words of a 2024 background come from its structured fields in the SRD's order; the equipment line is the source's own `desc`.
5. What no grant can hold is left out and named in §11.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-backgrounds.test.ts` — 22: for each ruleset, 0 problems (the whole registry runs), one background for each entry under its slug and name with words, every named entity exists; SRD 5.1: the one background and its feature, the five grants, the characteristic tables by row count and alignment word, the equipment line; SRD 5.2.1: the four ids, each one's stats, feat, skills and tool, the Soldier's gaming-set choice, the languages on all four with the nine keys existing, no item grant, the five labels in order and the equipment line equal to the source's; the two hand-written packs' backgrounds and the features they name.
- Control numbers from: §8, measured by a script outside the repository.

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, measured 2026-11-11, and SRD 5.2.1 (CC-BY-4.0):
- **Counts:** SRD 5.1 `Backgrounds` 1 entry (Acolyte: 2 skills, `language_options` choose 2 from all languages, 2 fixed items, 15 gp, one choice of a holy symbol, a `feature` of a name and 2 paragraphs, 8 personality traits, 6 ideals each with its alignments, 6 bonds, 6 flaws). SRD 5.2.1 `Backgrounds` 4 entries, each with `ability_scores` (3), `feat`, `proficiencies`, `equipment_options` (one `desc`); the Soldier also has `proficiency_choices`. The 2024 entries have no text and no language.
- **The words of SRD 5.2.1's backgrounds** are from the SRD 5.2.1 PDF, page 83 ("Background Descriptions": Acolyte, Criminal, Sage, Soldier), read from `https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf`, D&D Beyond's own SRD file (the SRD page `https://www.dndbeyond.com/srd` named in the pack's attribution answered 403 from the container). Each of the five lines of each background was compared with the PDF's text by a script outside the repository: 20 of 20 equal once the quotation marks and the "(see “Feats”)" cross-references are set aside.
- **One gap in the source:** the PDF prints the Sage's feat as "Magic Initiate (Wizard)" and the Acolyte's as "Magic Initiate (Cleric)". The source's `feat` has `note: "Cleric"` for the Acolyte and no note for the Sage. The importer takes the Sage's note from the PDF (a one-entry table, `FEAT_NOTE_2024`, with the page).
- **Languages:** "Your character knows at least three languages: Common plus two languages you roll or choose from the Standard Languages table" (SRD 5.2.1, page 20). The table: Common, Common Sign Language, Draconic, Dwarvish, Elvish, Giant, Gnomish, Goblin, Halfling, Orc. `Languages` in the source (19) has no standard or rare field, so the list is the importer's. SRD 5.1's Acolyte: "Two of your choice" (the source's `language_options`).
- **Ability scores:** "Increase one by 2 and another one by 1, or increase all three by 1" (SRD 5.2.1 page 83): the same patterns the hand-written Soldier has.
- **Proficiency kinds in the source:** SRD 5.1 has Armor 17, Weapons 39, Artisan's Tools 19, Gaming Sets 2, Musical Instruments 10, Other 4, Vehicles 2, Saving Throws 6, Skills 18; SRD 5.2.1 has Armor 5, Weapons 8, Skills 18, Artisan's Tools 18, Tools 8, Saving Throws 6, Musical Instruments 10, Other 1. The map names them all.
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- A starting package or 50 gp as a choice, and SRD 5.1's 15 gp: no grant holds them (CONT-71).
- The spell list a feat names for a background (Magic Initiate (Cleric), (Wizard)): CONT-36, CONT-37.
- Any effect of a background: CONT-36. The feat's own mechanics: CONT-37.
- The suggested characteristics as data a sheet can roll on: not planned; they are in the words.

#### 10. Rake check

- **Everything is data:** a stat, a skill, a tool kind, a language are read from the source and named by key; no list of the six stats or the 18 skills is in the code. The one list the importer owns is the Standard Languages table, which the source lacks.
- **No ruleset checks scattered:** the two rulesets' backgrounds are different shapes in the source, so two functions of one file; no check of the ruleset reaches another file.
- **Ids are stable:** a background's id is the source's slug; the feature's is the slug of its name, as the hand-written pack has it. A test compares.
- **No rules text in a test:** the tests assert ids, keys, counts, shapes and labels.
- **Licensing:** the words of the four backgrounds are SRD 5.2.1 (CC-BY-4.0); no other source was read.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 527 files, no fixes; `pnpm typecheck` clean; `pnpm test` 156 files, 1888 passed, 0 failed, 34.5 s (22 new, from 1866), then speed 2 passed; coverage statements 99.02 % (4162/4203), lines 99.78 % (3648/3656). No `pnpm e2e`: `apps/web` is not touched.

**Results:** SRD 5.1 imports 1 background and 1 feature; SRD 5.2.1 imports 4 backgrounds. Both rulesets run the whole registry with 0 problems.

**Differences from the row's note:**
- The row says the 2024 text comes from the PDF. The PDF's text for a background is exactly the five lines the source's structured fields hold, so the importer builds the lines from the fields and the PDF checks them (§8): there is no PDF text in the repository, and the import needs no network. The Sage's "(Wizard)" is the one thing the source lacks.
- The row asks for the languages "there, or changes that field". They are there, as dnd5e has them: Common fixed and two of nine, so `languageSource` stays `background`. The Soldier in the 2024 hand-written pack has no language grant; the test requires the pack's grants to be equal to the import's, not the reverse.

**Source disagreed with the SRD, resolved from the SRD, not a stop:** the Sage's feat note (§8). The row names the PDF as the source of the words, so the PDF decides; I name it here.

**Own, complete map, in this file:** `proficienciesOf` maps every kind of `Proficiencies` to a category and keys (§4.1). `species.ts` has an incomplete private one. Moving both into the frame is CONT-68 (its note now names this copy).

**Found, not fixed:**
- No grant holds a starting package or gold: SRD 5.1's `starting_gold` (15 gp) and SRD 5.2.1's "Choose A or B: (A) items; or (B) 50 GP". The 2024 backgrounds give no item grant, since a fixed grant would give the package to a person who takes the gold; the words keep the line. CONT-08's classes have the same gap. New row CONT-71.
- The spell list a background's feat names has no field: the Acolyte's feat is Magic Initiate (Cleric) and the Sage's Magic Initiate (Wizard), and the `feat` grant names only the feat. It is in the words. Added to the notes of CONT-36 and CONT-37.

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-07 Spells are imported from both SRDs

**Hat:** The spells of both SRDs become `spell` entities
**Depends on:** CONT-05 (the fields for growth, healing and duration), CONT-14 (the school, damage type and area shape keys)
**Size:** M
**Screen:** No
**SPEC:** §3 (both SRDs), §5.1, §5.3 (`SpellDef`); ADR 004, ADR 014 items 6 and 7

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/spells.ts` — changes: from the empty importer to the real one.
- `packages/content/test/import-spells.test.ts` — new.

#### 2. What is missing now

Measured on `4c59ec9`: `spells` has no types, no files and makes nothing. The source at `e6edf9a` has 319 spells in SRD 5.1 and 339 in SRD 5.2.1 (339 spell headings in the SRD 5.2.1 PDF too).

#### 3. What it should look like when done

1. The importer makes `spell`: 319 and 339, 0 problems in both rulesets, one for each entry under its slug, with its name, its words (with the higher-level words after them) and its fields.
2. The fields the source holds are read: level, school key, casting time (`1 action` and `Action` both are `{ value: 1, unit: 'action' }`; SRD 5.2.1's trigger words are the `note`), range in feet (a mile is 5280), components (a material's words, its price when they name one amount, `mConsumed`), duration, `concentration`, `ritual`, `classes`, `attack`.
3. SRD 5.1's `dc` is the `save`, its `area_of_effect` is `range.area`, its damage tables give the `damage` at the spell's own level, its `heal_at_slot_level` the `healing`. SRD 5.2.1 has none of these fields, so its `save` is the first "<stat> saving throw" of the words, its healing is read from the words of the 11 spells that heal, and it has no `area` (§8).
4. A slot `scaling` is read from the words of the higher level (the field, or after "Using a Higher-Level Spell Slot" in SRD 5.2.1's entries) when they name one die or number for each slot level (`every` for "every two"), and the spell has a damage or a healing to grow. A growth of two dice, or of a damage the spell does not list, gives none. A cantrip's `scaling` is the die that joins at levels 5, 11 and 17.
5. `upgrades` (CONT-05): Eldritch Blast's beams (both rulesets), Shillelagh's die, Spare the Dying's range and True Strike's extra damage (SRD 5.2.1).
6. `healingEachTurn`: Heroism and Regenerate. `healing.kind`: `maxHp` for Aid and Heroes' Feast, `tempHp` for False Life.
7. The two hand-written spells (SRD 5.1's Bless and Cure Wounds) are imported with every field the pack holds, each equal.

#### 4. How to do it

1. Each field is read where it lives; a form the importer cannot read (a casting time, a range, a duration, a material that does not match its component list) throws, so no spell is imported under a wrong value.
2. A roll is the source's, with `MOD` as `@mod`, and "4d6 OR 5d6" as its first roll. The damage is the roll at the lowest level of its table.
3. SRD 5.2.1's save and healing come from the words by patterns anchored on the SRD's own phrasing; the healing reads only the 11 spells SRD 5.1 gives a healing roll (ten of its tables, and Heroes' Feast), since a healing that is one choice of a list (Conjure Celestial) or a side effect is not the spell's healing.
4. What the source has no field for and the words do not say in one pattern is left out, and named in §11.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-spells.test.ts` — 39: for each ruleset, 0 problems, one spell for each entry under its slug and name with words, the school and classes exist, the damage types, shapes and `damageTypes` exist; the counts of levels, schools, casting units, range kinds, duration kinds, rituals, concentration, attacks, materials, V, S, class pairs, areas, saves by stat and damages against the source's own; a mile in feet; areas of SRD 5.1; the casting notes of SRD 5.2.1; the nine spells whose components are in the range's tail; durations; materials priced and consumed (and the two amounts that give no price); the saves; the damage; the two lists of slot scalings, the die of a growth, `every`, `damageTypes` and `pickOne`, the typo of Moonbeam, the garbled words of Shatter, the growth in the entry's words, the cases that give none, and SRD 5.1's growth against its own damage tables; the cantrips' growth and `upgrades`; the 11 healings of each ruleset by value and kind, `healingEachTurn`, and the healings left out; the hand-written pack.
- The registry test of CONT-04 runs `spells` with the others over the real source: 0 problems, so no id is made twice.
- Control numbers from: §8, measured by a script outside the repository from the source files, not from the importer's output.

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, measured 2026-11-11, and SRD 5.2.1 (CC-BY-4.0) PDF page and text:
- **Counts:** SRD 5.1 319 spells (cantrips 24, then 49, 54, 42, 31, 37, 31, 20, 16, 15); SRD 5.2.1 339 (27, 57, 57, 42, 34, 38, 31, 20, 17, 16). The SRD 5.2.1 PDF has 339 spell headings, equal to the source.
- **SRD 5.1's fields:** `dc` on 92, `area_of_effect` on 88 (sphere 39, cube 26, cylinder 9, line 8, cone 6), `damage` on 66, `heal_at_slot_level` on 10, `attack_type` on 16, `higher_level` on 90. SRD 5.2.1's entries have none of `dc`, `area_of_effect` and `heal_at_slot_level`; `damage` is one object on 89, `higher_level` a string on 103.
- **Two damages of SRD 5.1 name no type** (`sleep`, `prismatic-spray`: a roll alone), so they are left out.
- **SRD 5.2.1 puts the components of 9 spells in the range** ("Touch Component: V, S", `contagion`, `divine-smite`, `find-steed`, `guidance`, `power-word-heal`, `power-word-kill`, `resistance`, `searing-smite`, `sorcerous-burst`) and gives them an empty `components`. The source disagrees with itself; its other field, the range's tail, is the list, and what is left is the range. In SRD 5.2.1 casting times, a reaction or bonus action has its trigger after a comma (9 spells), and Plant Growth "Action (Overgrowth) or 8 hours (Enrichment)".
- **Areas of SRD 5.2.1:** none in the source; the words name an area phrase in 72 spells, some of them an object ("a 5-foot Cube") and not the spell's area, and not all spells with an area say it. An area read from words would be wrong for some, so it is left out (§11).
- **Saves:** SRD 5.1 has 92 `dc` and 25 spells whose words name a save with none; 117 in all (dex 34, wis 35, con 29, cha 13, str 4, int 2). SRD 5.2.1's words give 134 (dex 38, wis 40, con 31, cha 12, str 10, int 3). The two editions differ for real (Black Tentacles is Strength now, Poison Spray an attack, Sleep a Wisdom save). Where `dc` and the first mention of the words differ, `dc` wins: Hold Monster only (the words say no stat).
- **Growth:** SRD 5.1's `higher_level` and SRD 5.2.1's `higher_level` or its tail of the words. Of the entries that name a die, the importer reads those with exactly one die and one "for each slot level". The source's own damage tables agree for every SRD 5.1 case that has one (a test checks it). Moonbeam's words say "1dl0" (a letter l) while its table goes 2d10, 3d10: the importer reads 1d10. Shatter's words say "for each level of higher spell slot 2" and its table gains 1d8: read as 1d8.
- **Healing:** SRD 5.1's tables: aid 5 (hit point maximum), cure-wounds 1d8 + MOD, false-life 1d4 + 4 (temporary), heal 70, healing-word 1d4 + MOD, mass-cure-wounds 3d8 + MOD, mass-heal 700, mass-healing-word 1d4 + MOD, prayer-of-healing 2d8 + MOD, regenerate 4d8 + 15; Heroes' Feast's "hit point maximum also increases by 2d10" is in its words in both. SRD 5.2.1's words: cure-wounds 2d8 plus the modifier, healing-word and mass-healing-word 2d4 plus it, mass-cure-wounds 5d8 plus it, prayer-of-healing 2d8 (no modifier), false-life 2d4 + 4, heal 70, mass-heal 700, regenerate 4d8 + 15, aid 5. Heroism "gains Temporary Hit Points equal to your spellcasting ability modifier at the start of each of its turns" (both); Regenerate "regains 1 Hit Point at the start of each of its turns" (both).
- **Cantrip upgrades (CONT-05 §8, read again from the source):** Eldritch Blast "two beams at 5th level, three beams at 11th level, and four beams at 17th level" (SRD 5.1), the same at levels 5, 11, 17 (SRD 5.2.1); Shillelagh d10, d12, 2d6; Spare the Dying 30, 60, 120 feet; True Strike Radiant 1d6, 2d6, 3d6. A test checks the numbers are in the words.
- **Arcane Vigor** (CONT-05 §3 item 6, `healing.hitDice`) is not in the source and not in the SRD 5.2.1 PDF (the word "Vigor" is there only in Fiendish Vigor): `hitDice` is used by no SRD spell.
- **Source typos in the words kept as they are** (the words are the SRD's, the importer does not edit them): stray commas in SRD 5.2.1's materials ("which the, spell consumes"), and the like.
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- SRD 5.2.1's areas, and the damages the source lists no field for: CONT-72.
- Reading `abilityFrom`, `healing`, `scaling.every`, `damageTypes`, `pickOne`, `upgrades` and `healingEachTurn` in the engine's cast panel: CONT-63 and CONT-65.
- Which spells give features, their effects and their mechanics: CONT-38.
- The class spell lists as `spellList` of a class, and each class's spells by level: CONT-08.

#### 10. Rake check

- **Everything is data:** the six stats come from `Ability-Scores`, the damage types from `Damage-Types`; no list of either is in the code. The two lists the importer owns are the spells whose words are read for healing (§4.3) and the cantrip upgrades, each by the spell's index.
- **No ruleset checks scattered:** the two SRDs go through one path where their fields allow; the places they differ (a table or the words, the label of a higher-level paragraph, the upgrades) are named in the file.
- **Stored units are feet:** a mile is converted at import (`FEET_IN_A_MILE`), as SPEC §7.5 says.
- **Formulas never run code:** the formulas are the source's rolls with `@mod`; none is built from text the importer does not match.
- **No rules text in a test:** the tests assert ids, keys, counts, shapes and numbers.
- **Missing is not broken:** a growth the importer cannot read is left out; it does not stop the import.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 528 files, no fixes; `pnpm typecheck` clean; `pnpm test` 157 files, 1927 passed, 0 failed, 34.0 s (39 new, from 1888), then speed 2 passed; coverage statements 99.02 % (4162/4203), lines 99.78 % (3648/3656). No `pnpm e2e`: `apps/web` is not touched.

**Results:** SRD 5.1 imports 319 spells and SRD 5.2.1 339, 0 problems. Of them with a slot scaling: 38 and 45; with a cantrip scaling: 9 and 11; with a healing: 11 and 11; with a `save`: 117 and 134; with a damage: 64 and 89; with an area: 88 and 0; with a priced material: 47 and 55.

**Differences from the row's note:**
- "5e-database gives 2024 spells no table by slot": the growth is read from the words of the higher level, which both SRDs have, for both rulesets, so the editions go through one reader. SRD 5.1's own tables check it (a test).
- The row says healing and growth come "from the text or from dnd5e's data". The text is used; dnd5e's data is not read, since it is not in the pinned source (CONT-01) and an unpinned file would make the import differ from run to run.

**Source disagreed with itself, resolved from its other field, not a stop:** SRD 5.2.1's empty `components` of 9 spells (§8), Moonbeam's "1dl0" and Shatter's garbled words (§8).

**Found, not fixed:**
- SRD 5.2.1's spells have no `area` (0 of 339; the words name an area in 72), and about 19 spells of each SRD (by a pattern over the words) roll a damage in the words that no `damage` field lists (SRD 5.1's Sleep and Prismatic Spray have a roll and no type). A growth that joins such a damage is left out too: SRD 5.1's Arcane Hand, Color Spray, Glyph of Warding, Sleep, Spirit Guardians and Wall of Ice, and about as many of SRD 5.2.1's (Arcane Hand, Chromatic Orb, Conjure Elemental and Fey, Delayed Blast Fireball, Disintegrate, Dragon's Breath, Flame Blade, Glyph of Warding, Ice Knife, Spiritual Weapon, Wall of Ice, and others). New row CONT-72.
- A growth that is not dice (one more dart, a target, a longer duration, a bigger area) is not a field of the schema, 46 spells of SRD 5.1 and 47 of SRD 5.2.1: Magic Missile's darts, Bless's targets. Nothing to fix until the schema has a place for it; the words carry it.
- SRD 5.2.1's Flame Strike lists one damage (fire); its words give fire and radiant. The importer follows the source's list.
- A spell with more than one save takes the first (Prismatic Spray and Wall of Force have none that matters); a `save` of the first mention can be a rider's, not the spell's: the words carry the rest.
- CONT-05's Arcane Vigor is not an SRD spell (§8); `healing.hitDice` stays unused.
- The stray commas of SRD 5.2.1's material text (§8).

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-08 Classes are imported with their subclasses

**Hat:** The 12 classes and 12 subclasses of each SRD, with their level tables and features, become entities
**Depends on:** CONT-14 (the tool kind keys), CONT-12 (the items a class starts with), CONT-07 (the spells a subclass gives), CONT-11 (the feat category an Epic Boon is chosen from)
**Size:** M
**Screen:** No
**SPEC:** §3.1 (12 classes, one subclass each, in both SRDs), §5.3 (`ClassDef`, `SubclassDef`), §5.5; ADR 004; ENG-09 §4 and ENG-33 §4 (the conventions)

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/classes.ts` — changes: from the empty importer to the real one.
- `packages/content/test/import-classes.test.ts` — new.

#### 2. What is missing now

Measured on `ba19e1d`: `classes` has no types, no files and makes nothing. The source at `e6edf9a` has 12 classes, 12 subclasses, 407 features in SRD 5.1 and 232 in SRD 5.2.1, and one `Levels` entry for each class level (240 each) and each subclass level (50 and 47).

#### 3. What it should look like when done

1. The importer makes `class` 12 and 12, `subclass` 12 and 12, and a `feature` for each entry of `Features` (407 and 232), 0 problems in both rulesets, each under its slug and name.
2. A class has `key`, `hitDie`, `saves` (the stats of `saving_throws`; no grant), `subclassLevel` (the lowest level of its subclass's entries), `primaryAbilities` (SRD 5.2.1), `spellcasting` (the 8 casters), `multiclass` (prerequisites, and the proficiencies as `multiclass-…` grants), `levels` and its words.
3. Its features are `entity` grants, `features-<level>` at that `atLevel`, for each level that gives some; every feature a class or subclass level lists is named by one (317 in SRD 5.1, 232 in SRD 5.2.1).
4. An Ability Score Improvement (a feature of that name) is the grant `ability-scores-<level>`: `distribute` over the source's stats, `[[2], [1, 1]]` (ENG-09 §4, ENG-33 §4). SRD 5.1 has it at levels 4, 8, 12, 16 and 19 (the Fighter also 6 and 14, the Rogue 10); SRD 5.2.1 at 4, 8, 12 and 16 (the same two classes), with an Epic Boon at 19 as the grant `epic-boon`: one feat of the category `epicBoon`.
5. `levels` has 20 rows with the columns of `class_specific` in camelCase (a pair is two columns, a flag 1 or 0), for each class that has any: 12 in SRD 5.1, 11 in SRD 5.2.1 (the Wizard has none).
6. `spellcasting`: the stat; `progression` (`full`, `half` or `pact`, from the slots); `preparation` (`spellbook`, `known` where the levels have `spells_known`, else `prepared`); `preparedCount` (SRD 5.2.1's column; SRD 5.1's formula, read from the class's words); `cantripsKnown`, `spellsKnown` (columns of 20), `slotsTable` (20 rows of the slots of spell levels 1 to 9, trailing zeros dropped), `spellList`, `ritual`.
7. A class's proficiencies are grants: `armor` (a group, or `shield`), `weapons` (a group or an item's key), `tools` (a tool kind), `skills` (a choice from its list, or `{ type: 'skill' }` for any skill); the Monk's choice of a tool is one list of both kinds. SRD 5.1's fixed starting items are an item grant `equipment`.
8. A subclass has `key`, `classKey`, and its features as `features-<level>`. SRD 5.1's always-prepared spells (a domain's, an oath's) are `spell` grants `domain-spells-<level>`, those of the Land druid on the terrain feature, each needing it. A feature that offers sub-features has the grant `subfeatures` (14 in SRD 5.1).
9. The hand-written packs' classes (the 2014 cleric, wizard, paladin; the 2024 fighter, wizard, paladin) and subclasses (the 2014 Life; the 2024 Champion) are imported under the same ids with every grant they hold, each equal, and the same hit die, saves, subclass level, primary abilities, levels, multiclass and spellcasting fields.

#### 4. How to do it

1. The conventions of ENG-09 §4 and ENG-33 §4 hold: keys are the source's slugs in camelCase, a column is keyed by its `class_specific` name in camelCase, an improvement is a grant, saves are `saves` only, a slot row lists levels to the last with slots.
2. `Levels` is read for a class (its entries without `subclass`) and for a subclass (its entries with it). The features are the ones `Levels` lists: SRD 5.2.1's `Subclasses.features` and `Features` agree except for the Circle of the Land (§8), and `Levels` agrees with `Features`.
3. A proficiency map from each entry of `Proficiencies` to a category and keys, whole (CONT-10's copy; CONT-68 moves both).
4. Where the source has no field, a value is read from its words, in the two places the SRD says it in one pattern: the number of spells a class prepares (SRD 5.1), and the classes with ritual casting (SRD 5.1).
5. What no field of the schema holds is left out and named in §11.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-classes.test.ts` — 40: for each ruleset, 0 problems, the 12 classes and 12 subclasses under their slugs, names and keys, the hit dice and saves, no saves grant, every `Features` entry made and every feature `Levels` lists named by a grant, each level's grant against `Levels`; the subclass levels, the improvement levels of all 24 classes, the Epic Boon, the grant's shape, the columns of each class's table and the numbers of a row, the starting items; proficiencies of each kind, tool kinds, skill choices, the Monk's tool choice, multiclass prerequisites and grants, primary abilities, the repaired apostrophe; the 8 casters by progression and preparation, the slots against the source, the columns, the formulas, ritual casting; the subclasses' spell grants (the Life domain, the Devotion oath, the Land's terrains, the Fiend's none), the `subfeatures` choices; the hand-written packs.
- The registry test of CONT-04 runs `classes` with the others over the real source: 0 problems, so no id is made twice.
- Control numbers from: §8, measured by a script outside the repository from the source files.

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, measured 2026-11-11, and SRD 5.2.1 (CC-BY-4.0) PDF:
- **Counts:** 12 classes and 12 subclasses in both (SRD 5.1's: berserker, lore, life, land, champion, open-hand, devotion, hunter, thief, draconic, fiend, evocation; SRD 5.2.1's: Path of the Berserker, College of Lore, Life Domain, Circle of the Land, Champion, Warrior of the Open Hand, Oath of Devotion, Hunter, Thief, Draconic Sorcery, Fiend Patron, Evoker). `Features` 407 and 232; 317 and 232 of them are listed by a level (the other 90 of SRD 5.1 are sub-features to choose, and invocations). `Levels` 290 (240 and 50 of a subclass) and 287 (240 and 47).
- **Subclass level** (the lowest level of the subclass's entries): SRD 5.1 cleric, sorcerer, warlock 1; druid, wizard 2; the others 3. SRD 5.2.1: 3 for all. Equal to the hand-written packs' values.
- **Improvements** (the features named "Ability Score Improvement" in `Levels`): as §3 item 4; SRD 5.2.1 has the feature "Epic Boon" for each class at level 19.
- **Table columns** (`class_specific`): SRD 5.1 has 3 for the Barbarian, 5 the Bard, 2 the Cleric, 3 the Druid (two of them flags), 3 the Fighter, 3 the Monk (`martial_arts` a pair), 1 the Paladin, 2 the Ranger, 1 the Rogue (`sneak_attack` a pair), 3 the Sorcerer (`creating_spell_slots` a list), 5 the Warlock, 1 the Wizard; SRD 5.2.1 has 3, 1, 1, 1, 2, 3, 1, 1, 1, 1, 1 and none for the Wizard. `Levels` also has `subclass_specific` on 7 subclass entries (Lore's `additional_magical_secrets_max_lvl`, Devotion's `aura_range`).
- **Spellcasting:** 8 classes in both; `spellcasting.level` 1, and 2 for the SRD 5.1 Paladin and Ranger. A level's `spellcasting` has `spell_slots_level_1` to `9` in both, `cantrips_known` on 6 classes (SRD 5.1) and 8 (SRD 5.2.1), `spells_known` on bard, ranger, sorcerer and warlock (SRD 5.1), `prepared_spells` on all 8 (SRD 5.2.1). The Warlock's rows have slots at one spell level (pact magic).
- **Preparing** (SRD 5.1 `spellcasting.info`): "a number of cleric spells equal to your Wisdom modifier + your cleric level (minimum of one spell)", the same for the druid (Wisdom) and the wizard (Intelligence), "Charisma modifier + half your paladin level, rounded down (minimum of one spell)" for the paladin. The source says "spellbook" only of the Wizard.
- **Ritual casting:** SRD 5.1 has a "Ritual Casting" section for the bard, cleric, druid and wizard. SRD 5.2.1 says "To cast a spell as a Ritual, a spellcaster must have it prepared" (Rituals, the Spells chapter), and every class of it prepares: `ritual` is on for all 8.
- **Proficiencies:** SRD 5.1 `proficiencies` of a class are indexes of `Proficiencies` (armor, weapons by group or by kind, a tool, saving throws); `all-armor` has the reference `armor`. The Bard's skill choice lists all 18 skills (SRD 5.1 "Choose any three"); the Monk's tool choice is two nested lists (17 artisan's tools and 10 instruments). SRD 5.2.1's Rogue names `tool-thieves-tools`, whose reference is `thieves-tools`.
- **A fault of the source:** SRD 5.2.1's Monk "Choose one type of artisan’s tools or one musical instrument" has the three characters a wrong decoding makes of the apostrophe, in that one string of all the source files (measured over every file of both rulesets); the importer puts that right in the class's words.
- **The Fighter's primary ability** in SRD 5.2.1 is `ability_score_options` (choose one of Strength, Dexterity) where the others have `ability_scores`; both read as the list of stats.
- **Subclass spells** (SRD 5.1 `Subclasses.spells`): Life 9 spells, Devotion 10, Fiend 10, Land 56 (7 terrains of 8 each, as `Levels` lists) — each with a level prerequisite and, for the Land's, a feature prerequisite (the terrain). SRD 5.2.1 has none (its subclass spells are in the words).
- **The two lists of SRD 5.2.1's Circle of the Land** (`Subclasses.features` and `Features` with that subclass) differ; `Levels` agrees with `Features` for every subclass, so `Levels` decides.
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- The effects of a feature, its resources and its uses: CONT-22 to CONT-33 (the class mechanics rows, levels 1 to 5); a feature's prerequisites (21 invocations of SRD 5.1) and the choices of its `feature_specific` other than sub-features (expertise, favored enemies and terrain, invocations): those rows.
- A starting package or gold, and SRD 5.1's choices of starting equipment: CONT-71.
- The class's own spells by level for a screen: CONT-43 to CONT-45.

#### 10. Rake check

- **Everything is data:** the stats of an improvement come from `Ability-Scores`; the skills a choice offers from `Proficiencies`; no list of stats, skills or classes is in the code. The importer knows two names, "Ability Score Improvement" and "Epic Boon", which are the SRD's own.
- **No ruleset checks scattered:** one place says `ritual` differs (SRD 5.1's section, SRD 5.2.1's rule), with the SRD text; the rest follow the source's shapes (a column or a formula, `ability_scores` or options).
- **Ids are stable:** a feature's id is its index; the hand-written packs' ids are imported unchanged, and a test compares each grant.
- **Missing is not broken:** a feature `Levels` lists that `Features` lacks fails the import; a choice among features names only features that exist (a test).
- **No rules text in a test:** the tests assert ids, keys, counts, shapes and numbers.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 529 files, no fixes; `pnpm typecheck` clean; `pnpm test` 158 files, 1967 passed, 0 failed, 35.3 s (40 new, from 1927), then speed 2 passed; coverage statements 99.02 % (4162/4203), lines 99.78 % (3648/3656). No `pnpm e2e`: `apps/web` is not touched.

**Results:** SRD 5.1 imports 12 classes, 12 subclasses and 407 features; SRD 5.2.1 12, 12 and 232. 253 and 259 `features-<level>` grants (classes and subclasses), 63 and 51 improvement grants, 12 and 11 level tables, 8 casters each. 0 problems.

**Differences from the row's note:**
- The row says "a class's level table". The table is `levels` as ENG-09 and ENG-33 made it: all 20 rows with the camelCase `class_specific` columns. The proficiency bonus (`prof_bonus`) is not a column: the engine derives it from the level.
- The row's user note says a class's features are `entity` grants "each with its `atLevel`". An improvement is also a grant of its own (`ability-scores-<level>`), as the hand-written Fighter has it, and the 2024 Epic Boon is a choice of a feat of that category.

**Own, complete map, in this file:** `proficienciesOf` is a second copy of CONT-10's (and `species.ts` has an incomplete one). CONT-68's note names the three.

**Source disagreed with itself, resolved from its other field, not a stop:** SRD 5.2.1's Circle of the Land `features` against its `Features` (§8); the Fighter's `primary_ability` shape (§8).

**Found, not fixed:**
- SRD 5.1's Sorcerer `creating_spell_slots` (a list of the slot a sorcery-point cost makes) has no column: a table value is a number or text. The 7 `subclass_specific` entries (Lore's Magical Secrets level, Devotion's aura range) have no place: a subclass has no table.
- SRD 5.1's Fiend has an *expanded* spell list to choose from, not spells always prepared: no grant holds it, so the subclass has none (the 10 spells are in the source). SRD 5.2.1's subclass spells are in the words only.
- A feature's `prerequisites` (21 SRD 5.1 invocations: a level, a spell, a pact boon) have no field on a feature.
- The starting equipment's choices (SRD 5.1) and packages (SRD 5.2.1) are not grants (CONT-71): a class's words keep every line.
- 90 features of SRD 5.1 that no level lists are made as entities (the options of a choice, the invocations); the choices of the invocations (a count from the table) are not expressed.
All of these are in the notes of CONT-71 (the schema row) and of the mechanics rows that read them.

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-15 The rules chapters are imported as rules with topics

**Hat:** The rules of the SRDs become `rule` entities, each under a `ruleTopic`
**Depends on:** CONT-04 (the frame), CONT-14 (nothing it names; the conditions stay entities)
**Size:** M
**Screen:** No
**SPEC:** §3 (both SRDs), §5.1, §9 (Quick rules); ADR 013 item 18, ADR 014 item 13

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/rules.ts` — changes: from the empty importer to the real one.
- `packages/content/test/import-rules.test.ts` — new.

#### 2. What is missing now

Measured on `be9970c`: `rules` has no types, no files and makes nothing, and no `ruleTopic` entity exists. SRD 5.1's `Rules` has 137 entries. SRD 5.2.1 has no `Rules` file in 5e-database (§8).

#### 3. What it should look like when done

1. The importer makes `ruleTopic` for each topic of ADR 013 item 18 (15) and for the two chapters of SRD 5.1's rules that none of them holds (Equipment, Appendix): 17, in each ruleset, 0 problems, each with a `key` in camelCase and its name.
2. It makes `rule`: 137 in SRD 5.1, one for each entry of `Rules` under its slug, with its name and words (3 chapters have none), and a `topic` that is the key of a topic that exists.
3. A rule's topic is that of the nearest chapter, section or sub-section above it (itself included) that the importer names; a rule with none fails the import.
4. SRD 5.2.1 has the 17 topics and no rule (CONT-73).
5. No rule has an icon: the source has none.

#### 4. How to do it

1. The topics are ADR 013 item 18's list in its order, then Equipment and Appendix, named as SRD 5.1 names those two chapters. The ADR says "for example", so a topic more is within it.
2. Each chapter and section of SRD 5.1 is mapped to a topic in one table, `TOPIC_OF`, by its index, and its sub-sections follow it:
   - Combat: the order of combat, mounted and underwater combat → Combat; its Reactions → Reaction; Movement and Position → Move (Interacting with Objects Around You → Other actions); Actions in Combat → Action; Making an Attack and Cover → Damage and attack; Damage and Healing → Damage and attack (its rolls and resistances), with Hit Points, Healing, Dropping to 0 Hit Points, Knocking a Creature Out and Temporary Hit Points → Hit points, death and rest.
   - Using Ability Scores → Abilities and skills.
   - Adventuring: Time, The Environment, Traps → Environment; Movement → Move; Diseases and Madness → Conditions and diseases; Resting → Hit points, death and rest; Between Adventures → Other actions.
   - Spellcasting → Spells; Equipment → Equipment; Appendix → Appendix.
3. A table keyed by index fails the import for a rule the source adds, so none is left without a topic.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-rules.test.ts` — 15: for each ruleset, 0 problems, the 17 topics by key, name and id in order, each rule's topic exists; SRD 5.1: 137 rules under their slugs with names and words equal to the source's, the three without words, the count for each topic (summing to 137), the actions, moves and reactions, the split of Damage and Healing, the chapters under their own topics, each sub-section with its section's topic except the named ones, no icon; SRD 5.2.1: no `Rules` file in the source, 17 topics, no rule.
- The registry test of CONT-04 runs `rules` with the others over the real source: 0 problems.
- Control numbers from: §8, measured by a script outside the repository.

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, measured 2026-11-11:
- **SRD 5.1 `Rules`:** 137 entries in a tree: 6 chapters (Combat, Using Ability Scores, Adventuring, Spellcasting, Equipment, Appendix), 33 sections, 94 sub-sections and 4 of a further level (the pantheons), by `parent` and `children`; `desc` is one string; the entries of Combat, Adventuring and Appendix have no `desc`. Each entry holds only its own words, its children being entries of their own.
- **SRD 5.2.1 has no `Rules` file:** the 25 files of its folder are abilities, alignments, backgrounds, classes, conditions, damage types, equipment categories, equipment, feats, features, languages, levels, magic items, magic schools, monsters, poisons, proficiencies, skills, species, spells, subclasses, subspecies, traits, weapon mastery properties and weapon properties. Its rules are in the SRD 5.2.1 PDF (CC-BY-4.0): the chapter "Playing the Game", and the "Rules Glossary", which starts at page 176 of 364. In the PDF's text each glossary entry has a heading in one font (size 18, bold, `#88191f`) over paragraphs in another (size 15), which `pdftohtml -xml` reports, so its entries are readable as rules; reading them is CONT-73.
- **ADR 013 item 18's topics:** "Move, Action, Bonus action, Reaction, Combat, Other actions, Environment, Damage and attack, Hit points, death and rest, Abilities and skills, Origins, Conditions and diseases, Active class features, Spells, Multiclassing". SRD 5.1's `Rules` has none for Bonus action, Origins, Active class features and Multiclassing: they are in its class and character chapters, which are other entities.
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- SRD 5.2.1's rules: CONT-73.
- An icon for a rule or a topic, and the summary line of a rule window (ADR 013 item 18): CONT-53 and CONT-54, which build the screens, choose the icons from the design (`docs/design/BRIEF.md`).
- Links from a word to its rule: CONT-42.
- The conditions as rules: they are `condition` entities (CONT-14).

#### 10. Rake check

- **Everything is data:** the topics and their order are one list in the file; a rule's topic is from one table keyed by the source's index.
- **Missing is not broken:** a rule with no mapping fails the import loudly; a rule with no words has no text and is not an error.
- **Ids are stable:** a rule's id is the source's slug, a topic's the slug of its key.
- **Licensing:** the rules are SRD 5.1's (CC-BY-4.0, through 5e-database); no other source was read for this ticket.
- **No rules text in a test:** the tests assert ids, keys, counts and shapes; the words are compared with the source's own.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 530 files, no fixes; `pnpm typecheck` clean; `pnpm test` 159 files, 1982 passed, 0 failed, 37.4 s (15 new, from 1967), then speed 2 passed; coverage statements 99.02 % (4162/4203), lines 99.78 % (3648/3656). No `pnpm e2e`: `apps/web` is not touched.

**Results:** SRD 5.1 imports 17 topics and 137 rules; SRD 5.2.1 17 topics and no rule. By topic, SRD 5.1: Move 10, Action 11, Reaction 1, Combat 10, Other actions 4, Environment 11, Damage and attack 9, Hit points, death and rest 8, Abilities and skills 18, Conditions and diseases 6, Spells 18, Equipment 18, Appendix 13; none for Bonus action, Origins, Active class features and Multiclassing.

**The list of topics the importer makes** (the row asked for it; its key, then its name): `move` Move; `action` Action; `bonusAction` Bonus action; `reaction` Reaction; `combat` Combat; `otherActions` Other actions; `environment` Environment; `damageAndAttack` Damage and attack; `hitPointsDeathAndRest` Hit points, death and rest; `abilitiesAndSkills` Abilities and skills; `origins` Origins; `conditionsAndDiseases` Conditions and diseases; `activeClassFeatures` Active class features; `spells` Spells; `multiclassing` Multiclassing; and, added for SRD 5.1's chapters, `equipment` Equipment and `appendix` Appendix. The ids are `<pack>:ruleTopic/<key in kebab case>`.

**Differences from the row:**
- The row asks for both SRDs' chapters. SRD 5.2.1's are not in the pinned source (§8), and a second source is CONT-01's to add, not an importer's (the frame and the fetch are not this row's files): SRD 5.2.1 has its topics and no rule, and the whole of its rules is CONT-73.
- The three chapters of SRD 5.1 with no words (Combat, Adventuring, Appendix) are rules without `text`, so that all 137 entries are made and the counts agree with the source.

**Found, not fixed:**
- SRD 5.2.1's rules (above): CONT-73.
- 4 of the 15 topics have no SRD 5.1 rule (Bonus action, Origins, Active class features, Multiclassing). Their words are in other entities; the rows of the Quick rules screens (CONT-53, CONT-54) decide what a topic with no rule shows, and CONT-73 may fill the 2024 side of them.
- The sub-sections of SRD 5.1 are separate rules and a rule has no parent: the window of a rule cannot say "in Actions in Combat". A `parent` field is the schema's to add; the topic and the name carry it for now.

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-73 SRD 5.2.1's rules chapters are imported as rules with topics

**Hat:** The fetch takes the SRD 5.2.1 PDF as a source, and SRD 5.2.1's rules become `rule` entities
**Depends on:** CONT-15 (the importer, the topics), CONT-01 (the fetch)
**Size:** M
**Screen:** No
**SPEC:** §3.2 (sources), §5.1; ADR 003, ADR 013 item 18, ADR 014 item 13. The owner said yes to the PDF as a source on 2026-11-11 (CONT-15 §11 had asked).

---

#### 1. Where the code lives

**Main files:** `packages/content/src/source/pin.ts` (the PDF's address and hash), `fetch-source.ts` (downloads it, checks the hash, derives the rules), `srd-pdf.ts` (new: the pure reader of the PDF's text items), `srd-pdf-cli.ts` (new: reads the PDF with `pdfjs-dist`), `packages/content/src/import/rules.ts` (SRD 5.2.1's side).
- `packages/content/package.json` — dev dependency `pdfjs-dist` 4.10.38 (Apache-2.0).
- Tests: `srd-pdf.test.ts` (new), `fetch-source.test.ts`, `import-rules.test.ts`, `import-frame.test.ts`.
- `docs/RUNNING.md` — one sentence on what the fetch now takes.

#### 2. What is missing now

Measured on `48f25f5`: SRD 5.2.1 has 17 topics and no rule; its folder in the source has no `Rules` file (CONT-15 §8).

#### 3. What it should look like when done

1. `pnpm fetch-source` also downloads the SRD 5.2.1 PDF into `srd-5.2.1/`, refuses any bytes whose SHA-256 is not the pinned `8974902d…` (nothing is kept then), keeps the CC-BY-4.0 attribution beside it, and lists both in `SOURCE.json` with the PDF's address and hash. It fetches nothing again when data and PDF are as fetched.
2. The fetch derives `2024/5e-SRD-Rules.json` from the PDF, in the shape of SRD 5.1's file, and refuses to replace a 2024 `Rules` file the data already has. The file is not committed (it is in the folder git ignores).
3. The derived file has 267 entries: the 2 chapters ("Playing the Game", "Rules Glossary"), 110 sections of "Playing the Game" (9 at the first level, 40 at the second, 61 at the third) and the 155 terms of the glossary, each with its name, its words, its page, its parent and, for a term, its bracketed kind.
4. The importer makes a `rule` for each entry but the 2 chapters: 265, each with a `topic`. SRD 5.2.1's topics are the 15 of ADR 013 item 18 and `glossary` (Rules glossary).
5. A glossary term's topic is its kind (`[Action]` Action, `[Condition]` Conditions and diseases, `[Hazard]` Environment, `[Area of Effect]` Spells, `[Attitude]` Other actions), else the one a table names for it, else `glossary`. A section's topic is its own, or its section's.
6. SRD 5.1 is as CONT-15 made it, with its topics and 137 rules.

#### 4. How to do it

1. The PDF is the SRD 5.2.1 file on D&D Beyond's own media host, the one the SRD page links; the container cannot open `dndbeyond.com/srd` (403), the file answers. Its hash is the pin.
2. `pdfjs-dist` gives each piece of text with its position and height. `srd-pdf.ts` reads the pages of "Playing the Game" (5 to 18) and of the glossary (176 to 191), column by column (the second column starts at 300 of a 594 wide page), and drops the footer. A heading is a line by its size (26 the chapter, 18, 14 and 12 the three levels of "Playing the Game"; 12 a glossary term, whose body is 10). A paragraph starts at an indent of about 8, a gap over 13, a bullet or "1:". A word a hyphen broke at the line's end is joined. A table's cells are joined with " | ", words with a space. A sidebar's title, in small capitals (read as capitals and lowercase letters mixed), is a heading one level below the open one.
3. The derived file is in the 5e-database shape (`index`, `name`, `desc`, `parent`) with `kind`, `tag`, `depth` and `page`, so the importer reads it with `readSourceFile` and the frame is unchanged. An id is the slug of the name; a name that comes twice gets its tag or its parent's slug too (the glossary's Cover is `cover-rules-glossary`).
4. The fetch runs the reader as a child process, so `fetchSource` stays synchronous.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `srd-pdf.test.ts` — 6, on made-up pages: headings by size and parents, the two columns and the footer, paragraphs by indent and gap, a hyphen-broken word, a hanging list, a table's cells, a small-capital title, a name that comes twice.
- `fetch-source.test.ts` — 5 new, with a file URL and made-up bytes: the pin; the PDF beside the data, its attribution and the manifest; nothing fetched again, and a fetch again when another PDF is asked for; a wrong hash refused with nothing left; a 2024 `Rules` file already there is not replaced.
- `import-rules.test.ts` — 10 for SRD 5.2.1 (the older SRD 5.2.1 test is replaced): the manifest names the pinned PDF; 2 + 9 + 40 + 61 + 155 entries; a rule for each but the chapters with its name and words; the glossary whole, from Ability Check to Weapon Attack, in alphabetical order, with its kinds counted (12, 15, 6, 5, 3); the nine sections as the PDF's contents names them, and the ten under Damage and Healing; pages inside each part; each topic's count (summing to 265) and spot rules; a term defined twice; no soft hyphen, no non-breaking space, no hyphen at a line's end.
- `import-frame.test.ts` — its count of 5e-database's files leaves the derived one out.
- Control numbers from: §8, measured by a script outside the repository from the PDF.

#### 8. Checked against the source

SRD 5.2.1 PDF (CC-BY-4.0), 364 pages, SHA-256 `8974902d109d6e63672d7c490bde9ccf052410503d9cfa768237154fbc5e3d87`, 6,031,375 bytes, read on 2026-11-11:
- **Where the rules are:** "Playing the Game" is pages 5 to 18 (the contents lists its sections, Combat at 13, Damage and Healing at 16, Character Creation at 19); the "Rules Glossary" is pages 176 to 191 ("Gameplay Toolbox" starts at 192). Both are in two columns, the left at 63, the right at 313.
- **Fonts:** headings are 26, 18, 14 and 12 high in "Playing the Game" and 12 in the glossary, the words 10. The footer, the page number and "System Reference Document 5.2.1", is below 45.
- **The glossary:** 155 terms, alphabetical letter by letter ("Climbing" before "Climb Speed"), from "Ability Check" to "Weapon Attack"; 41 of them carry a bracketed kind: Action 12, Condition 15, Area of Effect 6, Hazard 5, Attitude 3.
- **The sections:** 9, 40 and 61 at the three levels, among them 6 sidebars set in small capitals (Exceptions Supersede General Rules, Marching Order, Playing on a Grid, Unseen Attackers and Targets, Resting, Knocking out a Creature).
- **Two parts name 15 terms alike** (Armor Class, Cover, Hit Points, Initiative, Reach, …): a section and a glossary term, with different words.
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- Icons, the summary line of a rule window: CONT-53, CONT-54. Links from a word to its rule: CONT-42.
- The rest of the PDF (classes, spells, equipment, monsters, the Gameplay Toolbox): other rows, or already imported from 5e-database.
- A better layout of the tables: §11.

#### 10. Rake check

- **Only openly licensed content:** SRD 5.2.1 is CC-BY-4.0; the PDF and the file derived from it stay in the folder git ignores, as the rest of the source does; the repository holds the reader and the pin. The attribution is kept beside the PDF.
- **Reproducible:** the PDF is taken by its hash, and the reader is code in the repository; a change of either fails `verifySource` or the tests.
- **Core names no game:** all of it is in `packages/content`; the engine and the schema are untouched.
- **No rules text in a test:** the made-up pages hold made-up words; the real file's test asserts ids, counts, names, order and shapes.
- **Nothing invisible:** a test refuses a non-breaking space, a soft hyphen, a zero-width space and a byte-order mark in any rule.

#### 11. What came out of it

**Gate, 2026-11-11:** `pnpm lint` 533 files, no fixes; `pnpm typecheck` clean; `pnpm test` 160 files, 2001 passed, 0 failed, 37.4 s (19 new, from 1982), then speed 2 passed; coverage statements 99.02 % (4162/4203), lines 99.78 % (3648/3656). No `pnpm e2e`: `apps/web` is not touched.

**Results:** SRD 5.2.1 imports 265 rules and 16 topics. By topic: Move 22, Action 14, Bonus action 2, Reaction 2, Combat 14, Other actions 14, Environment 25, Damage and attack 39, Hit points, death and rest 26, Abilities and skills 42, Conditions and diseases 15, Spells 15, Rules glossary 35; none for Origins, Active class features and Multiclassing. The derived file is 171,737 bytes; the fetch took 6.9 s with the download.

**Differences from the row:**
- The row offers the PDF as a pinned source "or a derived file with its page numbers committed". The PDF is pinned by its hash and the file derived at fetch, not committed: the source stays out of the repository as CONT-01 keeps it, and the page of each entry is a field of it.
- The topics of the two rulesets are not the same list: SRD 5.1 has Equipment and Appendix (its chapters), SRD 5.2.1 has Rules glossary (its 35 terms that no topic holds). CONT-15's test of 17 topics in each is now per ruleset.

**Own choices, reported:** the glossary's term-to-topic table (`TOPIC_OF_TERM` in `rules.ts`) is a judgement: ~100 terms by index, the rest `glossary`; the owner's screens (CONT-53, CONT-54) may move a term.

**Found, not fixed:**
- A table is read as lines of cells joined with " | " (11 entries have one), not as a table: the row of a table is one line and its heading another.
- A sidebar sits inside a column's text, and the words that follow it in the same column are read as the sidebar's (the Hit Points section ends mid-sentence, its words after the sidebar are under Resting). The six sidebars are small.
- The glossary's introduction ("Glossary Conventions", page 176) is not an entry and is left out. Italic ("See also") is plain text.
- A real hyphen at a line's end followed by a lowercase word is joined as a broken word ("fixed-" "length"); none was found in the 265 entries, and a test refuses a hyphen left at a line's end.
- Three topics (Origins, Active class features, Multiclassing) have no rule in either SRD's rules chapters (CONT-15 §11).

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-63 A spell grant takes its casting stat from the person's pick

**Hat:** A `spell` grant with `abilityFrom` casts with the stat the person picks
**Depends on:** CONT-05
**Size:** S
**Screen:** No
**SPEC:** §5.5 (grants), §6.1 step 8 (pending choices); ADR 004; ENG-32 §4, ENG-51

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/casting-pick.ts` — new: the pick, its pending choice, its warnings.
- `packages/system-5e/src/spellcasting.ts` — `grantCastingStat` takes the pick; the steps read it.
- `packages/system-5e/src/module.ts` — registers the pending choices and the warnings; `index.ts` exports the file.
- `packages/engine/src/compute.ts` — one optional hook, `pendingChoices`, which joins the gathered ones.
- `packages/system-5e/src/system.ts` — the field's comment.

#### 2. What is missing now

Measured on `0fa414a`: `grantCastingStat` returns `grant.ability` only, so a `spell` grant with `abilityFrom` names no stat; nothing asks the person for the stat. `gathered.pendingChoices` is made inside `gather()` from `choose` and distributions only, and the module cannot add to it.

#### 3. What it should look like when done

1. A `spell` grant with `abilityFrom` casts with the stat stored in `choices["<entityId>#<firstGrantId>-ability"]`; with no pick it names no stat (no `abilities.<stat>.spell.*` path).
2. All of one entity's spell grants that have an `abilityFrom` share the one pick, which the first of them names.
3. A pick not made is one pending choice (`part` = that key, `chosen` `[]`, `options` the stats); a pick made is not pending.
4. A stat the grant does not offer is used and warned (`castingStatNotOffered`); two stored picks use the first and warn (`castingStatTooMany`), as gathering treats an item not offered and a choice with too many.
5. A grant that names its own `ability` is not changed; a grant not reached (`atLevel`) asks for nothing.
6. The imported Magic Initiate, given the grants a mechanics row will merge, casts with the picked stat on golden B: INT DC 9, attack 1; WIS DC 11, attack 3; CHA DC 10, attack 2.

#### 4. How to do it

1. `castingPicksOf(choices, reachedGrants)` finds one pick for each entity, from its first reached grant with `abilityFrom`. A pure function over what gathering gave; no new state.
2. `grantCastingStat(grant, picked?)` returns `ability`, else the pick when the grant has `abilityFrom`, else none. The old one-argument calls still work.
3. The pick is read where the steps list the stats a grant names (`spellcastingSteps`).
4. The engine gets one optional hook, `System.pendingChoices(input)`, merged after the gathered pending choices. The core names no game: it knows only "a choice a rule of the system asks for". Fifth edition gives the asking grant stripped to `id`, `kind` and `abilityFrom`, so the choices panel (SHEET-36) asks for one stat and not the grant's own `choose` count. The panel needs no change: it lists a pending choice by its `part` and stores the pick under it.
5. The two warnings are `ruleWarnings` (`characterRule`), so they show where the others show.

#### 5. Stored data

Nothing stored changes. The pick is a new key in the existing `choices` record, `<entityId>#<grantId>-ability`, a valid `entityPartId` (a kebab slug after `#`). No schema field is added and no migration. A character that has no `abilityFrom` grant has no such key.

#### 6. What a person will see

Not a screen. When a pack has a grant with `abilityFrom`, the choices badge counts the stat pick and the choices panel lists it with its stats; no built-in pack has one until the mechanics rows (CONT-22 to 33, 37, 38).

#### 7. Tests

- `packages/system-5e/test/cont-63.test.ts` — 8: the function's four cases; no stat and one pending choice before the pick, two grants sharing it; CHA and INT picked with the DC breakdown; a grant with its own `ability` beside one with a pick; a grant at an unreached level; a stat not offered; two picks.
- `packages/content/test/engine-cont-63.test.ts` — 5: the real imported Magic Initiate (`repeatable`), with grants written by hand; no stat before the pick; INT, WIS and CHA on golden B. `packages/content/test/real.ts` is the helper the next three rows use: it runs every importer, opens the result as a pack and indexes it, with entities replaceable by id.
- Control numbers from: golden B's scores (SPEC §6.7; INT 8, WIS 12, CHA 10) and golden A's (CHA 12, INT 8) with the proficiency bonus +2 at level 1: DC = 8 + modifier + 2, attack = modifier + 2; worked by hand, not copied from a run.

#### 8. Checked against the source

- SRD 5.2.1 (the imported text of Magic Initiate, `srd-2024:feat/magic-initiate`): "Intelligence, Wisdom, or Charisma is your spellcasting ability for this feat's spells (choose when you select this feat)." One stat for all the feat's spells, hence one pick for the entity (item 2 of §3). The elven and gnomish lineages say the same of "this trait" (ENG-32 §8).
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- Writing `abilityFrom` into the SRD's lineages and Magic Initiate: the mechanics rows (CONT-22 to 33, 37, 38). The importers do not write it.
- A feat taken twice has a pick for each take: CONT-66 (the pick's part comes from the grant's, so it follows the take's).
- A screen for the pick beyond the choices panel's own list.

#### 10. Rake check

- **The core names no game:** the hook is "choices a system asks for". `abilityFrom` and `-ability` live in `system-5e`.
- **Missing is not broken / an unmade choice is pending:** no pick is a pending choice and no stat, never an error.
- **`compute()` is pure:** the pick is read from `choices`; nothing is stored by the engine.
- **Everything is data:** the stats offered are the grant's list, not the six abilities; a custom `san` works the same.
- **A stored-shape change needs a migration:** none (§5).

#### 11. What came out of it

**Gate, 2026-12-02:** `pnpm lint` 537 files, no fixes; `pnpm typecheck` clean; `pnpm test` 162 files, 2014 passed, 0 failed, 31.1 s (13 new, from 2001), then speed 2 passed; coverage statements 99.03 % (4191/4232), lines 99.78 % (3673/3681). No `pnpm e2e`: `apps/web` is not touched.

**Decision (ADR 002, technical):** one pick for each entity, not for each grant. Magic Initiate and the lineages give their spells in two or three grants (a cantrip grant, a level 1 spell grant; `atLevel` is for each grant), and the rule is "the spells you cast with this trait". A pick for each grant would ask the person three times, and let the answers differ.

**What the mechanics rows can rely on:** a grant that writes `abilityFrom` (the same list in each of the entity's spell grants) is asked for once, and its spells cast with the picked stat. They must not write `ability` beside it (the schema refuses). The pick's key is `<entityId>#<firstGrantId>-ability`, so a grant of the entity must not use an id that ends in `-ability` for another purpose.

**Found, not fixed:**
- The cast panel's `spellCastingStat` (SHEET-47) still names no stat for a spell a feature grants, so a granted spell's `@mod` is not read from the grant's stat or the pick (its own comment says so). It is a different path from `spellcastingSteps`. New row CONT-74.
- A later grant of the entity with an `abilityFrom` list that differs from the first's shares the first's pick; no SRD entity does this.

**Changelog:** nothing for the changelog; no built-in pack writes the field yet, so a person sees nothing.

---

### CONT-64 A choice's filter keeps what the character is proficient with

**Hat:** A choice filter's `proficient` keeps the entries the character is proficient with
**Depends on:** CONT-05
**Size:** S
**Screen:** No
**SPEC:** §5.5 (grants, `Choose`), §6.1 steps 1–2; ADR 004; ENG-11, ENG-16

---

#### 1. Where the code lives

**Main file:** `packages/engine/src/gather.ts` — changes: `matches` reads `proficient`; a pick's check waits for every proficiency.
- `packages/engine/src/compute.ts` — one optional hook, `proficientWith`, passed to `gather`.
- `packages/system-5e/src/proficient-with.ts` — new: what "proficient" means for a fifth-edition entry; `module.ts` registers it, `index.ts` exports it.
- `packages/schema/src/grant.ts` — the field's comment only.

#### 2. What is missing now

Measured on `26603f7`: `matches` reads `type`, `tag` and `category` only, so a filter `{ type: 'item', category: 'weapon', proficient: true }` offers all 38 weapons of SRD 5.2.1 to a wizard, who is proficient with 14.

#### 3. What it should look like when done

1. A filter with `proficient: true` offers the entries the character is proficient with; with `false`, the others. A system that gives no rule leaves the flag out of the match.
2. A weapon counts when a `weapon` proficiency names its group (`simple`, `martial`) or its own key, as `attacks.<key>.prof` reads (ENG-16). Any other entry is not one the character is proficient with.
3. This holds for a choice of ids (`entity` grants) and for a choice of keys (`proficiency` grants, such as the mastery choice).
4. A stored pick is checked against the filter after every proficiency is gathered, so a proficiency a grant gives later in the walk still counts; a pick not offered is used and warned `notAnOption`, as before.
5. On the real SRD 5.2.1 import with a mastery choice written by hand: the paladin is offered 38 weapons, the wizard 14, and a wizard trained with the longsword 15.

#### 4. How to do it

1. `ChooseFilter` gains `proficient`; `matches` takes the module's test as an argument and applies it when the filter names the flag.
2. `System.proficientWith(entity, given)` is the module's test; gathering passes it the proficiencies gathered by then.
3. `chosenFor` runs while the walk is still going. For a filter with `proficient` it queues the check and runs it after the walk (`later`); every other check runs where it did.
4. `isProficientWith` (fifth edition): a weapon item whose group or key is named by a `weapon` proficiency.

#### 5. Stored data

Nothing stored changes. `proficient` was added to the schemas by CONT-05.

#### 6. What a person will see

Not a screen. When a pack's mastery choice carries the flag, the choices panel lists only the weapons the character is proficient with; no built-in pack writes it until the mechanics rows.

#### 7. Tests

- `packages/engine/test/cont-64.test.ts` — 3: no rule given (flag left out); `true` and `false`, with the grant that makes a card proficient coming last; a wrong pick warned once every proficiency is gathered, a right one not.
- `packages/content/test/engine-cont-64.test.ts` — 5: the real paladin and wizard (their weapon grants), 38 for the paladin, 14 for the wizard, 15 with a weapon's own key, a pick not proficient warned and used. A mutation (the hook removed) fails three of the five.
- Control numbers from: the source file `5e-SRD-Equipment.json` of 2024, measured by a script: 38 weapons, 14 in `simple-weapons` and 24 in `martial-weapons`.

#### 8. Checked against the source

- SRD 5.2.1 classes' tables (the PDF text): Paladin "Simple and Martial weapons"; Wizard "Simple weapons". Weapon Mastery of the Paladin, Ranger and Rogue picks "weapons with which you have proficiency" (CONT-05 §8).
- 5e-database 2024 `5e-SRD-Equipment.json`: each weapon is in `weapons` and in `simple-weapons` or `martial-weapons`.
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- A weapon's `baseKey`, so a "Longsword, +1" is found by `longsword`: CONT-67.
- A proficiency of a tool or an armor behind the flag: none of the SRD's choices asks; the module gives `false` for them.
- Writing the mastery choices into the classes: the mechanics rows.

#### 10. Rake check

- **The core names no game:** it passes the entry and the gathered proficiencies to the module; "weapon", "group" and "simple" are in `system-5e`.
- **Missing is not broken:** a pick not offered is warned and used.
- **`compute()` is pure:** the queued checks only read; nothing outside `gather` is changed.
- **Everything is data:** the categories and groups are the pack's values, read from the entity.

#### 11. What came out of it

**Gate, 2026-12-02:** `pnpm lint` 540 files, no fixes; `pnpm typecheck` clean; `pnpm test` 164 files, 2022 passed, 0 failed, 30.5 s (8 new, from 2014), then speed 2 passed; coverage statements 99.01 % (4210/4252), lines 99.78 % (3686/3694). No `pnpm e2e`: `apps/web` is not touched.

**What the mechanics rows can rely on:** a `proficiency` grant of category `mastery` with `choose.from` = `{ type: 'item', category: 'weapon', proficient: true }` offers exactly the weapons the class's weapon grants name by group or by key. The filter needs `type`, `tag` or `category` as before ("Melee weapons" is `tag: 'melee'`; both can be combined).

**Found, not fixed:**
- SRD 5.2.1's Rogue (class table, "Weapon Proficiencies"): "Simple weapons and Martial weapons that have the Finesse or Light property". The import (5e-database `proficiencies` of the rogue) lists `longsword`, `rapier`, `scimitar`, `shortsword`, `whip`, `hand-crossbow`. The longsword has neither property in SRD 5.2.1's weapons table, so the source and the SRD text disagree. It is the owner's decision (source against SRD text); new row CONT-75. The test above does not depend on the rogue.
- An option of a pending `entity` choice for a filter with `proficient` can change when a later proficiency arrives; a pick made earlier stays used. That is the same as for any other option list.

**Changelog:** nothing for the changelog; no built-in pack writes the flag yet.

---

### CONT-65 A spell's growth and healing fields reach the cast panel's dice

**Hat:** The spell dice read the growth and healing fields CONT-05 added
**Depends on:** CONT-05 (the fields), CONT-74 (the cast panel's stat)
**Size:** M
**Screen:** Yes — the cast panel (SHEET-47); no new board: it gains lines and one row of chips in its "At this level" section
**SPEC:** §5.3, §6.1; ADR 014 items 6 and 7

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/spell-dice.ts` — changes: `spellDice` reads `scaling.every`, `scaling.damageTypes`, `scaling.pickOne`, `upgrades`, `healing.hitDice` and `healingEachTurn`.
- `apps/web/src/sheet/panels/CastPanel.tsx` and `apps/web/src/locales/en/cast.json` — the lines and the chips.
- `packages/system-5e/test/cont-65.test.ts` (new), `apps/web/test/cast.test.tsx`.
- `packages/system-5e/src/system.ts` — one comment names the new row.

#### 2. What is missing now

Measured on `3552849`: `spellDice` read only `scaling.kind` and `scaling.formula`. A Flame Blade at slot 4 gave 5d6 (one step for each slot level) where the SRD gives 4d6. Flame Strike grew its first damage only. A cantrip's `upgrades` and a spell's `healingEachTurn` were never read.

#### 3. What it should look like when done

1. `scaling.every`: a slot scaling joins once for every `every` slot levels above the spell's own, rounded down. Flame Blade (3d6, 1d6 every 2): slot 2 and 3 give 3d6, 4 and 5 give 4d6, 6 gives 5d6, 8 and 9 give 6d6.
2. `scaling.damageTypes`: only the damages of those types gain the scaling, and the healing does not. With `pickOne`, only the picked type (`SpellCast.pick`), the first listed one when none is picked or the pick is not listed. Flame Strike (4d6 fire, 4d6 radiant) at slot 7: fire 6d6, or radiant 6d6 when picked. Without `pickOne` (SRD 5.2.1) both grow.
3. `upgrades`: the steps whose `atLevel` the character's level has reached, in the order of their levels, each field from the last step that has it. `SpellDice` has `beams`, `die`, `range`; a step's `extraDamage` is one more damage after the spell's own. Eldritch Blast: 2, 3, 4 beams at 5, 11, 17, none before 5. True Strike: radiant 1d6, 2d6, 3d6.
4. `healing.hitDice` passes through; `healing.kind` `maxHp` passes through and takes no hit point bonus (`healing.spell.*` and `healing.slot.*` are for `hp`, as before). Aid (5 a slot level from 2nd): 5, 10, 15, 40 at slots 2, 3, 4, 9.
5. `healingEachTurn` is a second healing, with `@mod` written as the cast stat's modifier like every other formula: Heroism's modifier as temporary hit points, Regenerate's 1 hit point.
6. The cast panel draws, in "At this level": a chip for each type the caster picks from (the first pressed), "Beams: N", "Damage die: …", "Range: N feet", "Hit point maximum and hit points: …" for `maxHp`, "(and up to N unexpended Hit Dice, rolled)", and "Each turn, …" for the healing each turn.

#### 4. How to do it

1. `timesOf` divides the slot steps by `every`; `scaledTypes` picks the damages that gain the scaling; `upgradesOf` reads the character's `level` (`LEVEL_PATH`) from the computed values, and warns `missingPath` when it has none.
2. `SpellCast.pick` and `SpellDice.scaled` are new; every other new `SpellDice` field is omitted when it has no value.
3. The panel keeps the picked type in its own state and passes it to `spellDice`.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The cast panel (SHEET-47) at 360×800, for a spell that has the new fields. No built-in pack spell has them yet (the packs are the mini-packs until CONT-61), so a person sees it only on a spell of their own. States: with `pickOne`, a row of chips under the damage lines; with upgrades reached, one line each; with none reached, nothing new. English keys in `cast.json`: `pickHeading`, `beams`, `die`, `range`, `healingMax`, `healingHitDice`, `healingEachTurn`, `healingTempEachTurn`, `healingMaxEachTurn`.

#### 7. Tests

- `packages/system-5e/test/cont-65.test.ts` — 16: `every`, `damageTypes` and `pickOne` (both SRDs' Flame Strike), each upgrade field, the level order, no level, Aid, hit dice, Regenerate and Heroism.
- `apps/web/test/cast.test.tsx` — 2: the chips and the lines.
- Control numbers from: §8, worked out by hand, never from a run.

#### 8. Checked against the source

CONT-05 §8 (5e-database `e6edf9a`; SRD 5.2.1 words), not read again: Flame Blade 3d6, 4d6, 5d6, 6d6 at slots 2, 4, 6, 8; Flame Strike "the fire damage or the radiant damage (your choice)" in SRD 5.1, both in SRD 5.2.1; Eldritch Blast, Shillelagh, Spare the Dying and True Strike at levels 5, 11, 17; Aid 5 at slot 2 to 40 at slot 9; Regenerate 1 hit point each turn; Heroism's modifier as temporary hit points. No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- An action that raises the hit point maximum: CONT-76 (new). The panel shows the amount.
- Writing the SRD's spells into these fields: CONT-07 did it for the import; the hand-written mechanics rows own the rest.
- Replacing a damage die inside a damage formula: `die` is shown as its own line, since Shillelagh has no damage roll of its own in the import.

#### 10. Rake check

- **Everything is data:** no stat, type or spell is named in code; the types come from the spell's own fields.
- **Missing is not broken:** no level gives no upgrade and a warning; a pick not listed is the first; nothing throws.
- **No look in a component:** the chips use the same parts as the slot chips; every string is an i18next key.
- **A stored-shape change needs a migration:** none changes.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 557 files, no fixes; `pnpm typecheck` clean; `pnpm test` 174 files, 2115 passed, 0 failed, 36.2 s (18 new: 16 in `cont-65.test.ts`, 2 in `cast.test.tsx`); `pnpm e2e` 113 passed, 0 failed, 1.9 min.

**Difference from the row:** the row's `maxHp` action is not done. A raised maximum needs a stored amount and a way to end it, a stored-shape change and a migration, which is its own row: CONT-76. Everything else in the row is done.

**Found, not fixed:** CONT-76 above. `die` is shown as a line and not put into a damage formula, since the one spell that has it (Shillelagh) has no damage roll; a spell with both would need a rule for which die term is replaced. No screenshot is sent: no built-in spell has the fields yet.

**Changelog:** one line.

---

### CONT-66 A feat taken twice has choices of its own for each take

**Hat:** Each take of a repeatable entity reaches its grants with choices of its own
**Depends on:** CONT-05, CONT-63
**Size:** S
**Screen:** No
**SPEC:** §5.5 (grants), §6.1 steps 1–2; ADR 004; ENG-11, ENG-33

---

#### 1. Where the code lives

**Main file:** `packages/engine/src/gather.ts` — changes: the walk's grants step is a function of the take; a repeatable entity given again is taken again; `ReachedGrant.take`.
- `packages/system-5e/src/casting-pick.ts` — CONT-63's pick is one for each take.

#### 2. What is missing now

Measured on `13e3538`: `gather` visits each entity once, so a feat given at levels 4 and 8 has one set of grants and one choice key (`<feat id>#<grant id>`). The second take's picks cannot be stored: ENG-33 §11 and CONT-05 §11 name it.

#### 3. What it should look like when done

1. An entity with `repeatable: true` that is given again from a place it was not given from is taken again: its grants are reached again, each with the part `<entityId>#<grantId>-take-<n>` (n from 2), and `take: n` on the reached grant. The first take keeps `<entityId>#<grantId>`, so no stored choice moves.
2. Its entry in `entities` stays single, with both places in `from`; its effects apply once.
3. Each take is asked for, and stored, on its own: the first take's picks do not change when the second's do.
4. An entity that is not repeatable is gathered once, as before.
5. An entity does not take itself again from its own grant; entities that give each other stop at `MAX_TAKES` (50).
6. The real SRD 5.2.1 Ability Score Improvement, given by a fighter at levels 4 and 8: two pending choices, and +2 to one score and +1 to each of two others for the two takes. Magic Initiate taken twice casts with the stat picked for each take.

#### 4. How to do it

1. The walk's grant loop moves into `reach(entity, step, take)`, which returns the entities its grants give. The first reach calls it with take 1.
2. When an entity already had is reached from a new place and reads as repeatable (`repeatable === true`, a feat's own field, read structurally as `category` is), `reach` runs again with the next take, and the entities it gives are walked.
3. CONT-63's pick groups by entity and take, so each take of Magic Initiate has its own `…-take-2-ability` key.
4. A grant's part for a take is made in one function (`partOf`).

#### 5. Stored data

Nothing stored changes. A take after the first is a new key in `choices`, `<entityId>#<grantId>-take-<n>`, a valid `entityPartId`. A character that takes no feat twice has no such key.

#### 6. What a person will see

Not a screen. The choices panel lists each take as its own choice, under the feat's name; no built-in pack gives a feat twice until the mechanics rows.

#### 7. Tests

- `packages/engine/test/cont-66.test.ts` — 6: the parts and `take` of two takes; one entry with two places in `from`; each take's own picks and the first one unchanged; an entity not repeatable once; a self-giving one; two that give each other.
- `packages/content/test/engine-cont-66.test.ts` — 6: the real imported Ability Score Improvement at fighter 4 and 8 (one take, then two), asked for separately, +2 str and +1 dex and con, the first take's gain kept when the second's picks change; the real Magic Initiate taken twice, WIS and CHA, DC 12 and 11, attack 4 and 3 at level 8. A mutation (`repeatable` not read) fails 8 of the 12.
- Control numbers from: SRD 5.2.1's Ability Score Improvement (+2 to one score, or +1 to two) and golden B's scores (WIS 12 → +1, CHA 10 → +0) with the proficiency bonus +3 at level 8: DC = 8 + modifier + 3, attack = modifier + 3.

#### 8. Checked against the source

- SRD 5.2.1 (the imported text of the feat): "Increase one ability score of your choice by 2, or increase two ability scores of your choice by 1. This feat can't increase an ability score above 20." The imported feat has `repeatable: true` and a level 4 prerequisite (CONT-11).
- Magic Initiate, Skilled and Ability Score Improvement are the SRD 5.2.1's repeatable feats (CONT-05 §3 item 10, CONT-11).
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- Writing the class grants that give the feat at levels 4, 8, 12 and 16, and the feats' own grants: the mechanics rows. The importer's class already has `ability-scores-<level>` grants of its own, which are not this.
- The 20 cap on a score: it is the house rule `abilityMax`, as before.

#### 10. Rake check

- **The core names no game:** a take is "an entity given again". The one field read is `repeatable`, read structurally like `category`.
- **Ids are stable / stored choices do not move:** the first take's part is the old one.
- **Missing is not broken:** a take with no picks is a pending choice.
- **`compute()` is pure:** the walk only grows `grants`; a cap ends cycles.

#### 11. What came out of it

**Gate, 2026-12-02:** `pnpm lint` 542 files, no fixes; `pnpm typecheck` clean; `pnpm test` 166 files, 2034 passed, 0 failed, 30.0 s (12 new, from 2022), then speed 2 passed; coverage statements 99.01 % (4224/4266), lines 99.78 % (3699/3707). No `pnpm e2e`: `apps/web` is not touched. No golden value moved.

**Decision (ADR 002, technical):** a take is a new place the entity is given from, not a second entry. The entry, the effects and the prerequisite check stay single; only the grants (and so the choices) repeat. A repeatable feat with an effect would apply it once; none of the three has one.

**What the mechanics rows can rely on:** write a feat's grants once; each take gets them again with its own parts. The class grants `{ kind: 'entity', fixed: [feat], atLevel }` at levels 4, 8, 12 and 16, each a place. A stored choice for take 2 and later is under `<feat id>#<grant id>-take-<n>`; take numbers follow the order the walk meets the places (the class's grant order). A grant id on a repeatable feat must not itself end in `-take-<n>`.

**Found, not fixed:**
- Two takes from one place (the same feat twice in `systemData.feats`, or given twice by one grant) are one take; the cap on distinct places is the rule.
- A first reach through a dormant entity does not walk its grants, so a later reach is counted as take 2 and the first take's part stays unused. No repeatable feat is given by a dormant entity.

**Changelog:** nothing for the changelog; no built-in pack gives a feat twice yet.

---

### CONT-67 A magic weapon counts as the weapon it is a kind of

**Hat:** A weapon's `baseKey` is read where a proficiency, a mastery and a filter look a weapon up by key
**Depends on:** CONT-05, CONT-64
**Size:** S
**Screen:** No
**SPEC:** §5.3 (`ItemDef`), §6.1 step 5; ADR 004; ENG-16

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/attacks.ts` — changes: `weaponKeys`, read by `attacks.<key>.prof` and `attacks.<key>.mastery`.
- `packages/system-5e/src/proficient-with.ts` — CONT-64's filter test reads it too.
- `packages/system-5e/src/entity-types.ts` — the field's comment only.

#### 2. What is missing now

Measured on `35324be`: `attacks.<key>.prof` looks for a `weapon` proficiency by the weapon's group and its own `key`, and `.mastery` for a `mastery` proficiency by its own `key`. A "Longsword, +1" has a key of its own, so a proficiency or a mastery of the longsword does not find it.

#### 3. What it should look like when done

1. A weapon with `baseKey` is found by its own `key` and by its `baseKey`, each once; a `baseKey` equal to its key adds nothing.
2. `attacks.<key>.prof` is the highest proficiency found by the group, the key or the base; `attacks.<key>.mastery` is 1 when a `mastery` proficiency names the key or the base. Their breakdowns name the grant that gave it.
3. CONT-64's `proficient` filter counts a weapon proficient by its base, including a weapon that has a `baseKey` and no key.
4. On the real SRD 5.2.1 Weapon +1 given the longsword's block and `baseKey: 'longsword'`, held by a wizard trained in the longsword: `prof` 1 and `mastery` 1; without `baseKey`, or without the training, 0 and 0.

#### 4. How to do it

1. `weaponKeys(key, weapon)` gives `[key]` or `[key, baseKey]`.
2. The proficiency step and the mastery step look every one of them up with `sources`, as they looked up the key.
3. `isProficientWith` reads the item's key and its `baseKey`, each when present.

#### 5. Stored data

Nothing stored changes. `baseKey` was added by CONT-05.

#### 6. What a person will see

Not a screen. A magic weapon whose pack writes `baseKey` shows the proficiency and the mastery of the weapon it is a kind of; no built-in pack writes it until CONT-39.

#### 7. Tests

- `packages/content/test/engine-cont-67.test.ts` — 4: the real imported Weapon +1 (a variant, `magic.bonus` 1) with the real longsword's block and a `baseKey`; `prof` 1 and `mastery` 1 for a wizard trained in the longsword; 0 and 0 without the base and without the training; the filter's test true and false. A mutation (`baseKey` not read) fails the first of them.
- The golden characters are untouched; `weaponKeys` gives the key alone for every weapon without `baseKey`, so no golden number can move (the goldens' 2038-test run is green).
- Control numbers from: ENG-16's rule (`attacks.<key>.prof` is 0 without a source, 1 from a `weapon` proficiency) and the SRD's longsword (a martial weapon, so a wizard who has simple weapons only is not proficient by group).

#### 8. Checked against the source

- SRD 5.2.1 Weapon Mastery: a character uses the mastery property of a weapon they have chosen the kind of; a magic weapon is the weapon it is "any sword" and the like. dnd5e `type.baseItem` is the kind a magic weapon is (CONT-05 §8; ENG-16 §11).
- The SRD's magic items "Weapon, +1/+2/+3" are generic; they name no kind. The kind is written by the mechanics row (CONT-39).
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- Writing a weapon block and `baseKey` into the magic weapons: CONT-39.
- A magic weapon's own mastery: the item's `weapon.mastery` must be written beside `baseKey` (the mastery step exists only for a weapon that has the property).

#### 10. Rake check

- **Everything is data:** the keys are the pack's; nothing names a weapon.
- **Golden tests:** no golden weapon has `baseKey`, so none can change.
- **Missing is not broken:** a weapon with no base is read as before.

#### 11. What came out of it

**Gate, 2026-12-02:** `pnpm lint` 543 files, no fixes; `pnpm typecheck` clean; `pnpm test` 167 files, 2038 passed, 0 failed, 29.8 s (4 new, from 2034), then speed 2 passed; coverage statements 99.01 % (4229/4271), lines 99.78 % (3703/3711). No `pnpm e2e`: `apps/web` is not touched. No golden value moved.

**What the mechanics rows can rely on:** a magic weapon of kind X (CONT-39) writes `weapon: { group, kind, damage, mastery, …, baseKey: 'x' }` copied from the plain weapon, and a key of its own. Attack, proficiency, mastery and a `proficient` filter then treat it as the plain weapon. A magic weapon without a `weapon` block has no attack at all, as before.

**Found, not fixed:** nothing.

**Changelog:** nothing for the changelog; no built-in pack writes `baseKey` yet.

---

### CONT-16 The build merges hand-written mechanics into the imports by id

**Hat:** The build joins each hand-written mechanics file to the imported entity it names
**Depends on:** CONT-04 (the frame), CONT-07 to 15 (the importers)
**Size:** S
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.1 (ids), §3.2; ADR 002, ADR 003

---

#### 1. Where the code lives

**Main file:** `packages/content/src/build/merge.ts` — new: the pure merge.
- `packages/content/src/build/mechanics.ts` — new, Node only: reads `packages/content/mechanics/<pack>/<type>/<slug>.json`.
- `packages/content/src/build/build.ts` — new, Node only: `buildEntities(ruleset)`, the import then the merge.
- `packages/content/src/index.ts` is not touched: the built-in packs stay the mini-packs until CONT-61, and the app never imports the Node files.

#### 2. What is missing now

Measured on `fcfe142`: `packages/content/src` has `import/`, `source/` and `packs/`; nothing reads a mechanics file, there is no `mechanics/` folder, and no entity carries `meta.manual`.

#### 3. What it should look like when done

1. A mechanics file `<pack>/<type>/<slug>.json` names the entity `<pack>:<type>/<slug>`. Its fields join the imported entity's. The entity's `id`, `type`, `ruleset`, `source`, `name` and `text` are the import's: a file that names one is a problem.
2. A file whose id the import lacks is a problem (the build fails); so is a second file for one id.
3. Joining: a key the import lacks is added; objects join key by key; a list of items with an `id` (grants, effects) keeps the import's items and appends the file's in order; every other value must say what the import says. Anything else is a conflict and a problem, never a silent win.
4. Every entity with no file carries `meta.manual: true`, beside any note it has (`variantOf`). One with a file does not.
5. The merged entity passes the fifth-edition entity schema, or it is a problem naming the field.
6. A key that reaches a prototype (`__proto__`, `constructor`, `prototype`) is a problem; the inputs are never changed.
7. The reader refuses a file in the wrong place, one that is not `.json` (a `README.md` is left), a name that is no slug, a folder that is no type name, and text that is no JSON; it reads in sorted order. A pack with no folder has no mechanics.
8. `buildEntities('2014' | '2024')` runs the import, the reader and the merge, and gives `{ entities, mechanized, problems }`; any problem fails the build. With the repository's empty mechanics folder: 0 problems, 0 mechanized, every entity manual.

#### 4. How to do it

1. `merge.ts` joins by depth with its own small function over JSON values; results are built with `Object.fromEntries`, so a key is never assigned through a prototype.
2. A file's id is its place, so a file cannot name another entity; an `id` inside it must say the same.
3. The merged entity is parsed again by `fifthEditionEntitySchema`; that is the only check of the shape.
4. `build.ts` joins the three problem lists, each with its step (`import`, `mechanics`, `merge`).

#### 5. Stored data

Nothing stored changes. `meta.manual` was in the entity schema already.

#### 6. What a person will see

Not a screen. The built packs (CONT-61) carry what this builds.

#### 7. Tests

- `packages/content/test/build.test.ts` — 17: the merge (adds effects to the real SRD 5.2.1 Alert and changes nothing the import owns; marks the other entities manual and keeps `variantOf`; appends two grants after the real paladin's own; joins objects and accepts an equal value; leaves its inputs as they were; refuses an unknown id and a second file; refuses each owned field, a wrong id and a non-object; refuses three kinds of conflict; refuses `__proto__`; refuses a merged entity the schema refuses); the reader (names by place, sorted, `README.md` left; no folder; three kinds of wrong file); the build (the repository's empty folder for both rulesets; a made-up file for one ruleset only; a file the import lacks fails).
- Control numbers from: the importers' own entity counts (the build's entity ids equal `runImport`'s) and the real entities' fields (Alert is an origin feat, the paladin has a `weapons` grant). No real mechanics file exists, so none is tested; the files in the tests are made up.

#### 8. Checked against the source

- SPEC §6.8: files at `packages/content/mechanics/<pack>/<type>/<slug>.json`, merged by `EntityId`; an entity with no mechanics carries `meta.manual: true`; each mechanized entity gets a unit test (the rows that write the files).
- The row's note: a file whose id the import lacks fails the build. The SPEC does not say what a file holds or how it joins; the rules above are this row's technical choice (ADR 002).
- No `[ПРОВЕРИТЬ]` is involved. No mechanics are written here, so no SRD text is read.

#### 9. Not in this ticket

- Any real mechanics file: CONT-22 to 33, 34 to 38, 39 and the rows after them.
- Writing the built packs to disk, their size and the app's use of them: CONT-61.
- A `meta.manual` check that every feature of levels 1 to 5 is mechanized or marked: CONT-60.
- A command-line entry for the build: the first row that needs one (CONT-61).

#### 10. Rake check

- **Never run code from data:** the merge copies and compares JSON; there is no `eval`.
- **Ids are stable:** a file is named by the id and cannot change it.
- **Only open content:** the files hold effects and grants, never the SRD's words; the import owns `name` and `text`.
- **The core names no game:** the merge is in `packages/content`, the one place that names the fifth-edition schema.

#### 11. What came out of it

**Gate, 2026-12-02:** `pnpm lint` 547 files, no fixes; `pnpm typecheck` clean; `pnpm test` 168 files, 2055 passed, 0 failed, 32.9 s (17 new, from 2038), then speed 2 passed. No `pnpm e2e`: `apps/web` is not touched.

**What the mechanics rows can rely on (the rules of §3, as a writer meets them):**
- A file holds only what it adds: `{ "effects": [...] }`, `{ "grants": [...] }`, `{ "uses": ... }`, a `weapon` block for an item that has none. It is not told the entity's name or words.
- To add a grant or an effect, give it an id the import's list does not have. The importers' ids (`features-<level>`, `ability-scores-<level>`, `skills`, `weapons`, `tools`, `languages`, `armor`, `epic-boon`) are taken.
- A value the import already holds cannot be changed by a file, even in a list without ids (`tags`, `properties`). A row that needs it says so in its §11 and extends the merge.
- A file that sets `meta.manual: true` itself is kept; a file that does not leaves the entity unflagged.
- An entity the file cannot make valid fails the whole build, with the file's path.

**Found, not fixed:** nothing.

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-17 Search finds a name by prefix, case, accent or typo

**Hat:** The search finds an entity by any of its names, as a person types it
**Depends on:** CONT-04 (the frame)
**Size:** M
**Screen:** No
**SPEC:** §9 (search), §5.1 (`L10n` names and aliases); ADR 014 item 4, ADR 002

---

#### 1. Where the code lives

**Main file:** `packages/engine/src/search.ts` — new: pure code, no DOM, no network.
- `packages/engine/src/index.ts` — one export line.
- The library page that calls it is CONT-18; the entry window is CONT-19. Nothing in `apps/web` changes.

#### 2. What is missing now

Measured on `47241a9`: `packages/engine/src` has no search; no code compares a typed text with `name.en`, `name.ru` or `aliases`.

#### 3. What it should look like when done

1. `buildSearchIndex(entities)` takes anything with `id`, `name` and optional `aliases`, and normalizes each name and alias once, in each language it has.
2. `normalizeForSearch(text)`: lower case; Latin accents dropped; `ё` as `е`; `й` kept; an apostrophe dropped; any other mark or run of spaces one space.
3. `search(index, query, { limit })` gives `{ id, kind, distance, matched }` best first. A text matches by the first rule that holds: `exact` (the same text), `prefix` (starts with the query, or does so with its spaces left out: "firebolt" finds "Fire Bolt"), `words` (each query word starts a word of the text, any order), `typo` (the same with a slip in each query word).
4. Slips allowed for a query word: 0 for 1 to 3 letters, 1 for 4 to 8, 2 for 9 or more. A slip is an inserted, left out or changed letter, or two letters swapped. It is measured against the first letters of a text word (as many as typed, one fewer or one more), so "fierb" finds "Fireball".
5. Order: kind, then fewer slips, then the shorter text, then the text, then the id. An entity appears once, by its best text.
6. An empty query (or one of marks only) gives nothing; `limit: 0` gives nothing. The index and the entities are never changed.

#### 4. How to do it

1. One flat list of forms (an entity with a name and an alias in two languages has four). A search walks it once.
2. Slips use a Damerau-Levenshtein measure that gives up as soon as every cell of a row is over the allowance.
3. The 2-slip allowance starts at 9 letters, not 8: at 8, "fireball" would find "Fire Bolt".

#### 5. Stored data

Nothing stored. The index is built in memory.

#### 6. What a person will see

Not yet a screen. CONT-18 puts the search field on the library page.

#### 7. Tests

- `packages/engine/test/search.test.ts` — 11: normalization; start, case and spaces left out; accents and ё; either language and an alias in either; words in any order, with or without an apostrophe; five kinds of slip, in each word, in the Russian name; the three allowances; the order (same text, start, words, slip); determinism and no change to the input; empty query and `limit`; one hit for each entity. The entries are made up and each expected order is read by hand from the rules.
- `packages/content/test/engine-cont-17.test.ts` — 8 (4 for each ruleset): the real imported names. The expected lists come from a plain filter over the names in the test, never from the search.

#### 8. Checked against the source

- SPEC §9 and ADR 014 item 4 name the behaviours (case, ё = е, prefix, typo). The slip allowance, the ranking and the squashed prefix are this row's technical choice (ADR 002).
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- Searching `tags`, `text` or any field but names and aliases.
- The library page, its field and the entry window: CONT-18, CONT-19.
- The "огнен" gate line against real Russian names: the importers make no `name.ru` yet (OPS-35).
- Monsters: CONT-20.

#### 10. Rake check

- **Everything is data:** the search reads `L10n` and names no language; Russian works as any locale does.
- **Entity names stay bilingual:** both `name.en` and `name.ru` and the aliases are searched.
- **The engine is pure:** no import beyond `@grimoire/schema` types.
- **No external requests:** none.

#### 11. What came out of it

**Gate, 2026-12-02:** `pnpm lint` 550 files, no fixes; `pnpm typecheck` clean; `pnpm test` 170 files, 2074 passed, 0 failed, 32.1 s (19 new, from 2055), then speed 2 passed. No `pnpm e2e`: `apps/web` is not touched. No golden value moved.

**Measured on the real imports** (one run, this container): SRD 5.1 has 1713 forms, SRD 5.2.1 has 1612. Building the index takes 4.2 ms and 3.7 ms. One search takes 2.7 to 18.5 ms ("fireb": 22 hits, 18.5 ms and 8.2 ms; "firball": 4 hits; "longsw": 3 hits; "a": 309 and 249 hits). The first version took 60 to 135 ms; the early give-up in the slip measure is what brought it down.

**What the library page can rely on:**
- "fireb" gives Fireball first in both rulesets, then the other names that start so, then names with a word that starts so, then slips ("Fire Shield" is one of the slip hits). The page may cut the list with `limit`.
- `matched` says which text matched (shown text, locale, alias or not), so a result can show "Force Darts" when the alias was typed.

**Found, not fixed:**
- No monster, no alias and no Russian name is imported yet, so those paths are tested with made-up entries only. They come with CONT-20 and OPS-35.
- `tags` are not searched. CONT-18 decides whether a topic filter or a search needs them.

**Changelog:** nothing for the changelog; not a screen yet.

---

### CONT-74 The cast panel casts a granted spell with its grant's stat

**Hat:** The cast panel's stat for a spell reads the `spell` grant that gives it
**Depends on:** CONT-63 (the pick), SHEET-47 (the cast panel's stat)
**Size:** S
**Screen:** No (the panel already asks `spellCastingStat`; its answer changes)
**SPEC:** §6.8; ADR 002

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/sheet-cast.ts` — `spellCastingStat`.
- `apps/web` is not touched: `CastPanel.tsx` already passes the whole `Computed`, which carries the reached grants.

#### 2. What is missing now

Measured on `70ebffe`: `spellCastingStat` finds a stat only from the character's classes (the class whose list holds the spell, else the one casting class). For a spell a feat or lineage gives, it names the class's stat, or none for a character who casts nothing, whatever the grant says or the person picked.

#### 3. What it should look like when done

The stat of a spell is the first of these that holds:
1. the stat of the class or subclass whose list holds the spell (as before);
2. the stat of a reached `spell` grant that names the spell, in `fixed` or among the person's picks: the grant's `ability`, else the stat picked for the entity (`grantCastingStat`, CONT-63). A grant that offers stats and has none picked names none, and the spell then has none;
3. the stat of the one class that casts (as before).

A grant with no stat of its own (neither `ability` nor `abilityFrom`) falls through to the class, as ENG-51 §4 says its spells are the class's. A grant not yet reached names nothing.

#### 4. How to do it

1. Read `computed.grants` (already in `Computed`); the parameter type widens from `'entities'` to `'entities' | 'grants'`.
2. Use `castingPicksOf` and `pickedStatOf` from CONT-63, so the cast panel and `spellcastingSteps` read the same pick.
3. Decided under ADR 002: a class list comes first, so a spell that is both on a class list and granted is cast with the class's stat; the rule does not say, and this changes no number that exists today.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

A spell from a feat or lineage shows its dice with the stat the person picked (`@mod`), not 0 or the class's stat. This needs a mechanics row to write the grant; none exists yet.

#### 7. Tests

- `packages/system-5e/test/cont-74.test.ts` — 7, on golden A (cleric 1, WIS): picked CHA beats the one caster's WIS; none while the pick is unmade; a grant's own `ability`; a grant with no stat falls to the class; a class list wins over a grant; a spell chosen from a grant's list; an unreached grant. Four fail without the change; three guard what stays.
- `packages/content/test/engine-cont-74.test.ts` — 2: the real imported SRD 5.2.1 Magic Initiate on golden B (a fighter): `wis`, `int`, `cha` for the picked stat on both its spells; none while unpicked and none for a spell it does not give.

#### 8. Checked against the source

- SRD 5.2.1's elven lineage, gnomish lineage and Magic Initiate: the chosen stat is the spellcasting ability "for the spells you cast with this trait" (the same text CONT-63 read). No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- Writing the spell grants into the features: the mechanics rows.
- A stat for a granted spell cast through the character's own class slots.

#### 10. Rake check

- **Everything is data:** the stat comes from the grant and the pick; no stat name is in code.
- **Missing is not broken:** an unmade pick gives no stat; the roll reads 0 and warns, as before.
- **The engine is pure:** the change is in the module.

#### 11. What came out of it

**Gate, 2026-12-02:** `pnpm lint` 552 files, no fixes; `pnpm typecheck` clean; `pnpm test` 172 files, 2083 passed, 0 failed, 34.6 s (9 new, from 2074), then speed 2 passed; coverage statements 98.97 % (4332/4377), lines 99.78 % (3785/3793). No `pnpm e2e`: `apps/web` is not touched. No golden value moved.

**Found, not fixed:** nothing.

**Changelog:** nothing for the changelog; no feature carries a spell grant yet.

---

### CONT-75 The rogue's martial weapons follow SRD 5.2.1's text

**Hat:** The import gives the 2024 Rogue the weapons its text names
**Depends on:** CONT-08 (classes), CONT-12 (equipment), CONT-64 (found it)
**Size:** S
**Screen:** No
**SPEC:** §3, §6.8; ADR 002, ADR 020

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/classes.ts` — the 2024 Rogue's `weapons` grant.
- `packages/content/src/import/equipment.ts` — `martialWeaponKeysWith`, one exported helper.

#### 2. What is missing now

Measured on `2c906f0`: the 2024 Rogue's `weapons` grant is `simple`, `longsword`, `rapier`, `scimitar`, `shortsword`, `whip`, `handCrossbow`, as the source lists them. SRD 5.2.1's text says "Martial weapons that have the Finesse or Light property"; the longsword has neither.

#### 3. What it should look like when done

The 2024 Rogue's `weapons` grant is `simple` and the key of each martial weapon whose properties hold `finesse` or `light`, read from the same Equipment files as the weapon items, in the source's order. The owner's decision is ADR 020. SRD 5.1's Rogue and every other class are as before.

#### 4. How to do it

1. A table `MARTIAL_BY_PROPERTY` keyed by `<ruleset>:<class index>` names the properties; today it has one row, `2024:rogue`.
2. The 2024 importer of classes also reads `Equipment` and `Equipment-Categories`; weapons are read as `itemOf` reads them.
3. The grant keeps `simple` and takes the martial weapons from the rule; the source's named weapons are dropped.

#### 5. Stored data

Nothing stored changes. A saved Rogue is read at open time from the pack, so it gets the new list at once.

#### 6. What a person will see

Not a screen yet. A 2024 Rogue is no longer proficient with the longsword.

#### 7. Tests

- `packages/content/test/import-classes.test.ts` — 1 new, 1 changed. The changed one is the Rogue's expected list (`simple`, `rapier`, `scimitar`, `shortsword`, `whip`, `handCrossbow`; the longsword leaves). The new one compares the grant with a plain filter over the imported weapon items, checks the longsword is out, SRD 5.1's Rogue is unchanged, and the 2024 fighter is unchanged.
- Control values from: the imported items' own `weapon.group` and `properties`, and SRD 5.2.1's text, as the owner's decision.

#### 8. Checked against the source

- SRD 5.2.1, Rogue class table, "Weapon Proficiencies": "Simple weapons and Martial weapons that have the Finesse or Light property".
- 5e-database 2024 class entry: six named weapons. The disagreement was the owner's decision; she chose the text (ADR 020).

#### 9. Not in this ticket

- Any other class or species whose source and text might differ: not found, so not changed.
- Writing the mechanics rows for the Rogue.

#### 10. Rake check

- **Everything is data:** the weapons come from the items' properties; no weapon name is in the rule.
- **Only open content:** the rule is a property name, not SRD words.
- **No scattered ruleset checks:** one table row in the importer; nothing in the engine or the module.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 552 files, no fixes; `pnpm typecheck` clean; `pnpm test` 172 files, 2084 passed, 0 failed, 29.8 s (1 new, from 2083), then speed 2 passed. No `pnpm e2e`: `apps/web` is not touched. No golden value moved; no golden character is a Rogue.

**Found, not fixed:** nothing.

**Changelog:** nothing for the changelog; no screen shows it yet.

---

### CONT-18 The library page lists one topic under a search field

**Hat:** The library page lists a topic's entries under a search field
**Depends on:** CONT-03 (the frame), CONT-17 (search)
**Size:** M
**Screen:** Yes — board `V3-Library` (`docs/design/mockups/`), BRIEF P7
**SPEC:** §7.3, §9; ADR 009 item 12, ADR 010 item 3, ADR 012 items 2, 3 and 5

---

#### 1. Where the code lives

**Main file:** `apps/web/src/pages/LibraryPage.tsx` — the page.
- `apps/web/src/library/topic.ts` — new: what a topic is (`TopicDef`) and the default of each of the 11 topics.
- `apps/web/src/library/list.ts` — new, pure: narrowing, search, grouping and order.
- `apps/web/src/locales/en/library.json` — the page's texts.
- The 11 files in `library/topics/` stay empty: each later row fills its own (§11).

#### 2. What is missing now

Measured on `7eece25`: `LibraryPage` draws the header and nothing else; `/library` and `/library/<topic>` both show "Library". No code lists a pack's entries by topic; the topic files export nothing.

#### 3. What it should look like when done

1. **The page, top to bottom (ADR 012 item 2):** the topic's title; the topic picker (11 chips, the open one marked); a search field; the Filter and Sources buttons; Group and Sort choices; a legend when the topic has markers; the count; the list.
2. **The list (ADR 012 item 3):** grouped when the topic has a grouping, each group under its own heading. Each entry is a card: the kind's icon, the name, the source badge (ADR 009 item 12), a second line and markers when the topic gives them.
3. **The topic decides what is its own:** what it lists, its icon, second line, markers, groupings, sorts and filters. A topic file exports `topic`, a part of `TopicDef`; what it leaves out is the default, so every topic works before its row. The text of a topic is a key in its own namespace.
4. **Defaults:** spells, classes, species, backgrounds, feats, conditions and monsters list their entity type; armor lists armor and shields, weapons the weapons, items the other gear, magic items every item with a `magic` block. A topic whose packs hold nothing says so.
5. **The choices:** a search finds by CONT-17's rules and lists the best match first, as one list with no headings. Group and Sort are `none`/`source`/the topic's, and A–Z/`source`/the topic's; they are off while a search is typed. Filter: the edition (when two are present) and the topic's filters; an entry a filter has no value for is shown. Sources: each installed pack with its number of entries, turn off one or more. "Show everything" clears the narrowing; the Filter button says how many choices are on.
6. **Everything chosen is in the address** (`q`, `group`, `sort`, `edition`, `off`, `f.<id>`), so CONT-19's window closes onto the same list.
7. **`/library` and an unknown topic open the first topic** (`/library/spells`).
8. **The cards do not open yet** (CONT-19). **No Export button** yet: it waits for phase 5's `.gmpack` export (ADR 003 item A5).

#### 4. How to do it

1. `list.ts` takes the topic, the entries and the choices and gives sections; the page only draws them. Search runs after narrowing, over the entries left.
2. `topic.ts` finds a topic's file by `import.meta.glob('./topics/*.ts')`, so a row fills its file and edits nothing shared.
3. The page reads its choices from the address with `useSearchParams` and writes them with `replace`, so the back arrow does not step through every keystroke.
4. Parts, slots, tokens and i18n keys only; `Select`, the radios and the checkboxes are native controls.
5. The badge is the pack's edition for a built-in pack, "Pack" for any other (none exists yet).

#### 5. Stored data

Nothing stored changes. The choices live in the address, not in storage.

#### 6. What a person will see

At 360×800, dark and light: the page of §3. States: a topic with nothing in it ("Nothing in this topic yet."), a filter that leaves nothing ("Nothing matches the filter."), a search with no hits ("No results for “…”."). Keys: `library.*`.

#### 7. Tests

- `apps/web/test/library-list.test.ts` — 15: what each topic lists; the item split; order by name and source; grouping; edition and pack off; a topic's own groups, sorts and filters; the search ranking and its narrowing. The expected lists are read from the pack files' entities and put in order by hand. Three of them fail with the edition filter and the source order broken.
- `apps/web/test/phase3-frames.test.tsx` — the library cases now check the topic's title at all 11 topics; the others are as before.
- `apps/web/e2e/library.spec.ts` — 7, Chromium 360×800: the first topic opens with picker, search, Filter, Sources and two cards; an unknown topic; the picker and an empty topic; a search by a slip, no results, clear; Sources; Filter; Group, Sort and a search.
- `apps/web/e2e/navigation.spec.ts` — the library rows follow the topic title; `Back` is matched exactly now, because the picker has a chip named "Backgrounds".
- Control numbers from: the mini-pack files (SHEET-08) and `V3-Library`.

#### 8. Checked against the source

- ADR 012 items 2 and 3, `V3-Library`: the order of the parts, the card's parts, the legend.
- ADR 009 item 12: every entry shows its source.
- ADR 010 item 3: the topic picker on top of one page.
- No rules fact is used.

#### 9. Not in this ticket

- Opening an entry: CONT-19. The Export button: phase 5.
- Any topic's markers, groups, sorts, filters or second line: CONT-43 to CONT-52 (the shape is here).
- The real SRD entries: the app still carries the mini-packs until CONT-61.
- A page of the sources and its licenses: CONT-57; "prefer 2014": CONT-58.

#### 10. Rake check

- **No look in a component, no visible literal:** classes are tokens, shapes are parts, every text is an i18n key; lint passes.
- **Everything is data:** the topic is data; no spell field is read by the page.
- **Missing is not broken:** an empty topic and an empty search are states, not errors.
- **The engine is pure:** nothing changes there; the page only calls CONT-17's `search`.
- **No external request, nothing stored.**

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 556 files, no fixes; `pnpm typecheck` clean; `pnpm test` 173 files, 2097 passed, 0 failed, 30.7 s, then speed 2 passed; coverage statements 98.97 % (4332/4377), lines 99.78 % (3785/3793); `pnpm e2e` 113 passed, 0 failed, 1.5 min. Screenshots (`library-dark.png`, `library-light.png`, 360×800) were sent in the chat; they are not committed.

**How a topic row fills its file** (CONT-43 to 52): export `topic` from the file, a part of `TopicDef` in `library/topic.ts`. A grouping is `{ id, label, of(entity) → { key, heading, order } }`, so spells by level give `order = level`. A marker is `{ id, symbol, label }` with `markersOf(entity)` naming the ids a card carries. A filter's `of(entity)` gives `{ value, label }`, or nothing. The first grouping is the one the topic opens with. All texts are keys of the topic's own namespace, with values.

**Decisions (ADR 002):**
- The search is one ranked list with no headings, and Group and Sort are off while it is typed, because grouping would break the ranking.
- The choices are in the address, not in storage, so a window over the list (CONT-19) can close onto the same state, and nothing is saved on the device.
- `/library` opens the first topic, not a page of its own; its title is the topic's, as ADR 012 item 2 says.
- An entry a filter has no value for stays in the list.

**Differences from the row:** none. The Export button is left out, as the row says.

**Found, not fixed:**
- The Sources button here turns packs on and off for this list only; the sources page and "prefer 2014" are CONT-57 and CONT-58 and may want one shared choice.
- The cards are not links yet, so the page has no way into an entry until CONT-19.

**Changelog:** one line.

### CONT-19 An entry opens in a floating window over its list

**Hat:** An entry opens in a floating window over its list
**Depends on:** CONT-18 (the list), SHEET-39 (the roll dialog)
**Size:** M
**Screen:** Yes — board `V3-Entry` (`docs/design/mockups/`), BRIEF P7
**SPEC:** §7.3, §9; ADR 011 item 2, ADR 012 items 1 and 4, ADR 013 item 6

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/windows/EntryWindow.tsx` — the window (was an empty file from CONT-03).
- `apps/web/src/library/windows/FormulaRoll.tsx` — new: the roll dialog for a die in a text.
- `apps/web/src/library/dice-text.ts` — new, pure: cuts a text into plain pieces and dice.
- `apps/web/src/library/SourceBadge.tsx` — new: the badge the cards and the window share.
- `apps/web/src/library/topic.ts` — `TopicDef` gets `typeLine` and `properties`.
- `apps/web/src/pages/LibraryPage.tsx` — a card is a link; the page draws the window.
- `apps/web/src/locales/en/libEntry.json` — the window's texts.

#### 2. What is missing now

Measured on `3552849`: the cards of CONT-18 are not links, `EntryWindow.tsx` is `export {};`, and `libEntry.json` is `{}`. No code finds a die in a text.

#### 3. What it should look like when done

1. **A card opens its entry's window over the list.** The address gets `entry=<id>`, next to every choice of the list (`q`, `group`, `sort`, `edition`, `off`, `f.*`). A link with `entry` opens the window straight away.
2. **The window, top to bottom (ADR 012 item 4):** the name; the name in the other language under it, when the entry has one; the source badge; Share and Close (44 px or more); the small top part (type line, then the properties box); the text; "See full description"; the text's source named, with its attribution (ADR 011).
3. **The top part is the topic's.** `TopicDef.typeLine` and `TopicDef.properties` give it; a topic that gives neither shows no box. No "Damage dice" list.
4. **Dice in the text are buttons.** `1d10`, `2d6 + 3`, `d20`, `1к6`; only what the engine's `parseRoll` accepts. A tap opens the roll dialog with the formula; Roll shows the dice and the total; the roll goes to the roll log, as the dice page's rolls do. "I roll myself" asks for the faces.
5. **Text and summary.** With both, the summary shows first and the full text under "See full description" (open when the window opens). With only one of them, that one shows. With none, "Its source has no full text for this entry." (ADR 011 item 3).
6. **Closing returns to the same list.** Close, the dim, Escape and the back arrow close the window. A window a card opened closes by stepping back in history; one a link opened replaces the address. Focus returns to the card.
7. **An entry the library does not hold** (a stale link) shows "Not found" and a line saying so; Close works.
8. **Share** gives the window's address to the device's share sheet; with none, it copies it and says "Link copied."

#### 4. How to do it

1. The window is part of the list page, not a route: the list stays mounted under it, so its search, its choices and its place do not move.
2. The open entry is looked up among all the entries the topic lists, not only the ones the choices leave visible, so a link works under any filter.
3. The window takes its text through `descriptionOf` (SHEET-31), with the entry's own pack as the source, so the source line is the one the sheet's descriptions show.
4. The roll dialog is SHEET-39's shell and wording (`roll` keys) with `rollWith`, `panelDie`/`typedDie` and `logRoll` of the dice page; it has no character, no advantage and no situational effects.
5. Parts, slots, tokens and i18n keys only.

#### 5. Stored data

Nothing stored changes. A free roll goes to the existing roll log.

#### 6. What a person will see

At 360×800, dark and light: the window of `V3-Entry` over the list, starting 56 px from the top. States: with text; with no text; not found; the roll dialog before and after a roll; "Link copied." Keys: `libEntry.*`; "See full description" and its source line are the `description` keys of SHEET-31.

#### 7. Tests

- `apps/web/test/dice-text.test.ts` — 4: which pieces are dice (counts, flat part, `d`, `к`), what only looks like a die, the pieces join back to the text.
- `apps/web/test/entry-window.test.tsx` — 5: the header; the top part; no box without a topic's part; the text with its dice as buttons and the source named; no text and not found.
- `apps/web/e2e/library-entry.spec.ts` — 6, Chromium 360×800: open and Close with focus back; the search kept under the window and Escape; the back arrow and the dim; a link opens it; a stale link; Share and the copy.
- Control numbers from: the mini-pack files (SHEET-08) and `V3-Entry`. The texts in the tests are invented, never rules text.

#### 8. Checked against the source

- ADR 012 items 1 and 4, ADR 013 item 6, `V3-Entry`: the order of the parts, no "Damage dice", Share and Close in the header.
- ADR 011 items 2 and 3: "See full description" with the source named; a line when there is no text.
- No rules fact is used.

#### 9. Not in this ticket

- The type line and properties of each topic (a spell's range, casting time): CONT-43 to CONT-52 fill `typeLine` and `properties`. Until then the built-in packs have none, and no text (CONT-61), so the real app shows the "no full text" line.
- Tappable terms and conditions, and "classes per edition": CONT-44 and later.
- The bookmark button: CONT-55. The homebrew copy and edit in "⋯": phase 5.

#### 10. Rake check

- **No look in a component, no visible literal:** tokens, parts and i18n keys; lint passes.
- **The engine is pure:** nothing changes there; the window calls `parseRoll` and the dice page's helpers.
- **Missing is not broken:** an unknown entry and an entry with no text are states, not errors.
- **No external request:** Share is the person's own tap; nothing is sent by the app.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 563 files, no fixes; `pnpm typecheck` clean; `pnpm test` 176 files, 2124 passed, 0 failed, 38.9 s; coverage statements 98.98 % (4370/4415), lines 99.79 % (3815/3823); `pnpm e2e` 119 passed, 0 failed, 2.0 min. Screenshots of the window (`entry-dark.png`, `entry-light.png`, 360×800) were sent in the chat; they are not committed.

**Checked by hand, then reverted:** the built-in packs hold no text yet, so no committed test taps a die in the real app. One run with invented text added to a spell (file reverted, not committed) tapped `2d6+3`: the dialog read `2d6+3 (Bless)`, the total was 11 (within 5 to 15), Escape closed the dialog and then the window, and the dice page's history listed "Bless: 2d6+3". The e2e rows for this wait for CONT-61's real text.

**Decisions (ADR 002):**
- The window is part of the list page, with `entry` in the address, not a route: the list stays mounted, so closing returns to it exactly.
- A card pushes history and Close steps back, so Back and Close agree; a link that opened the window replaces the address.
- The roll dialog is a small new component, not SHEET-39's `RollDialog`, because that one reads a character from the sheet; it shares the wording and the dice helpers.
- A free roll is logged as "<entry name>: <formula>" with the roller "Player", as the dice page does.

**Differences from the row:** the tappable terms of ADR 013 item 6 and the classes per edition are left to CONT-44 and later (§9); the row asked only for dice.

**Found, not fixed:**
- The e2e "place in the list" check cannot show a scroll position yet: two cards do not scroll. It starts to mean something with the real SRD lists (CONT-61).
- `TopicDef.typeLine` and `properties` are unused by every topic until CONT-43 to CONT-52; the real app shows the window without its top part until then.

**Changelog:** one line.

---

### CONT-68 The key and proficiency helpers live in the import frame

**Hat:** Move the shared import helpers into the frame
**Depends on:** CONT-14, CONT-09, CONT-10, CONT-08
**Size:** S
**Screen:** No
**SPEC:** §3.2, §5.1 (the import's ids and keys)

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/frame.ts` — changes. It gains `keyOf`, `Proficiency`,
`proficienciesOf`, `plainName` and `PROFICIENCY_GRANT_ID_OF`. `smallTypes.ts`, `species.ts`,
`backgrounds.ts` and `classes.ts` lose their copies. `equipment.ts`, `magicItems.ts`, `feats.ts`
and `spells.ts` import `keyOf` from the frame. `test/import-frame.test.ts` gets the new test.

#### 2. What is missing now

- `keyOf` is defined in `smallTypes.ts` and eight importers import it from there.
- `species.ts` has `proficiencies()`, a private map of one key each, with no armor, saves or
  weapon groups; `backgrounds.ts` and `classes.ts` each hold a full copy named `proficienciesOf`,
  and each holds its own `GRANT_ID_OF` table.

#### 3. What it should look like when done

1. `keyOf`, `proficienciesOf` and the grant id table are defined once, in `frame.ts`.
2. No importer imports `keyOf` from `smallTypes.ts`.
3. The import's output does not change: the same entity count, problem count and content hash
   for both rulesets, before and after (§7).
4. `proficienciesOf` has its own test, with made-up entries.

#### 4. How to do it

Move the code as it is. `species.ts` reads `keys` (a list) where it read `key`. Measure the output
of the whole import before and after.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-frame.test.ts` — `keyOf` for three slugs, the category and keys
  of each kind of proficiency, and the two errors.
- Control values: the conventions of ENG-34 (weapon groups), ENG-44 (armor groups), ENG-46
  (shield); the "no change" check is the output measured before the move.

#### 8. Checked against the source

Nothing to check.

#### 9. Not in this ticket

- The mechanics that read these grants (CONT-22 to 33).

#### 10. Rake check

- Ids are stable: the entity ids and keys are unchanged, shown by the same content hash.
- A kind the map does not name still fails the import.

#### 11. What came out of it

**Measured:** the whole import, before and after the move:

| Ruleset | Entities | Problems | Hash (first 16) |
|---|---|---|---|
| 2014 | 1713 | 0 | cd59595874cf64b0 |
| 2024 | 1612 | 0 | 4b8fba9e481962ef |

Both runs gave the same lines. Gate: `lint`, `typecheck` green; `test` 2127 passed (unit) and
2 passed (speed), 0 failed, 29.2 s.

**Differs from §3:** nothing. `species.ts` now uses the whole map, so an armor, saving-throw or
weapon-group proficiency in a trait no longer fails the import; the source has none today, which
the unchanged hash shows.

**Found, not fixed:** nothing.

**Changelog:** nothing; no person can see the change.


---

### CONT-29 The Ranger's levels 1 to 5 have mechanics in both SRDs

**Hat:** The Ranger's features of levels 1 to 5 carry the effects and grants their words give
**Depends on:** CONT-16 (the merge), CONT-64 (the `proficient` filter), CONT-67 (a weapon's kind), ENG-16 (mastery), ENG-29 (resources), ENG-57 (a spell's own uses)
**Size:** M
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.4 (effect targets), §5.5 (grants); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/<pack>/feature/<slug>.json` — twelve new files: eight for SRD 5.1 and four for SRD 5.2.1 (§4).
- `packages/content/test/engine-cont-29.test.ts` — new: the real built Ranger, computed.

No engine code changes.

#### 2. What is missing now

Measured on `7e30e9d`: none of the twelve features below has a mechanics file, so each carries `meta.manual: true`. A Ranger of SRD 5.2.1 has no `resources.favoredEnemy.max` and no always-prepared Hunter's Mark; its Weapon Mastery, Deft Explorer and Fighting Style are not choices; a Ranger of SRD 5.1 with Archery has `attack.weapon.ranged.bonus` 0.

#### 3. What it should look like when done

**SRD 5.1**
1. `buildEntities('2014')` gives 0 problems, and the eight entities of §4 are mechanized.
2. **Favored Enemy (1 type):** a `language` choice of one; a situational advantage on a Survival check (to track the enemies) and on an Intelligence check (to recall information about them), and no advantage on another skill.
3. **Fighting Style, level 2, four options:** Archery adds 2 to `attack.weapon.ranged.bonus`: with DEX +2 and proficiency +2 a longbow hits at +6 (+4 without the style), and a melee attack is unchanged. Defense adds 1 to `ac.bonus` only while armor is worn: leather armor and DEX +2 give AC 13, and 14 with the style; unarmored it stays 12. Dueling's +2 damage is situational: `damage.weapon.melee.bonus` stays 0.
4. **Primeval Awareness** is an `action`; **Colossus Slayer** and **Horde Breaker** are `oncePerTurn`; **Giant Killer** is a `reaction`.
5. Two-Weapon Fighting, Extra Attack and Natural Explorer stay `meta.manual: true` (§9).

**SRD 5.2.1**
6. `buildEntities('2024')` gives 0 problems, and the four entities of §4 are mechanized.
7. **Favored Enemy:** Hunter's Mark is always prepared, cast through the uses of the resource `favoredEnemy`. Its maximum is the class table's column: 2 at levels 1 to 4 and 3 at level 5. All uses come back on a long rest, and on no other event.
8. **Weapon Mastery:** a `mastery` choice of two kinds of weapon the character is proficient with; a longbow picked uses its mastery (`attacks.longbow.mastery` 1), unpicked it does not (0).
9. **Deft Explorer (level 2):** an Expertise choice of one skill, offered only the skills the character is proficient with and not at level 1; the pick doubles the proficiency (Stealth at DEX +2 totals 6). Two languages are a choice.
10. **Fighting Style (level 2):** a choice of one of the four Fighting Style feats of the pack (Archery, Defense, Great Weapon Fighting, Two Weapon Fighting); none at level 1.
11. No warning in either edition; the quality gate is green.

#### 4. How to do it

Files, one per entity, named by the id's slug (CONT-16); each holds only `effects`, `grants` or `activation`.
- 2014: `favored-enemy-1-type` (two `advantage` effects with `situational`, one `language` grant), `ranger-fighting-style-archery`, `-defense`, `-dueling` (one effect each), `primeval-awareness`, `hunters-prey-colossus-slayer`, `-giant-killer`, `-horde-breaker` (`activation`).
- 2024: `ranger-favored-enemy` (a `spell` grant with `alwaysPrepared`, `ability` `wis` and its own `key` and `uses`), `ranger-weapon-mastery` (a `mastery` grant), `ranger-deft-explorer` (a level 2 `skill` grant and a `language` grant), `ranger-fighting-style` (an `entity` grant by filter).
The test builds both rulesets, opens a Ranger from a golden character with the Ranger's classes and a longbow (and leather armor where it matters), and computes levels 1 to 5.

Technical choices (ADR 002):
- **Favored Enemy's uses read the class table** (`@classes.ranger.table.favoredEnemies`), so the SRD's column is the only place the numbers live.
- **A situational effect is not applied to a number.** The Survival and Intelligence advantage is shown by the roll dialog (ENG-34), as the engine does for every situational effect.
- **Defense reads `@armor.worn`**, the step the armor calculation already makes, so no new path is needed.
- **Fighting Style in SRD 5.2.1 only offers the feat.** What each feat does is its own row (CONT-37), and the Druidic Warrior alternative is CONT-77's.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-29.test.ts` — 22: SRD 5.1 (the build and its eight mechanized features; the language choice and the two situational advantages; the four style options; Archery's bonus and the longbow's hit with and without it; Defense with and without armor and the other style; Dueling's situational damage; no warning; the four activations; the three manual features) and SRD 5.2.1 (the build and its four; Hunter's Mark always prepared with its key; the uses at levels 1 to 5; the recovery; the mastery choice and its effect on a longbow; Deft Explorer's absence at level 1, its offered skills, its doubling and its languages; the four feats).
- Mutations: with the SRD 5.1 Defense file and the SRD 5.2.1 Favored Enemy file removed, 6 of the 22 fail.
- Control numbers worked out by hand from the SRD text (§8) and the class table (proficiency +2 to level 4, +3 at level 5) with the test scores STR 10, DEX 14, CON 12, INT 10, WIS 16, CHA 10.

#### 8. Checked against the source

Read from the import of 5e-database `e6edf9a` (the pinned source) in `packages/content/.source`:
- SRD 5.1 Favored Enemy: "advantage on Wisdom (Survival) checks to track your favored enemies, as well as on Intelligence checks to recall information about them", and "you also learn one language of your choice that is spoken by your favored enemies".
- SRD 5.1 Fighting Style options of the Ranger: Archery "+2 bonus to attack rolls you make with ranged weapons"; Defense "While you are wearing armor, you gain a +1 bonus to AC"; Dueling "+2 bonus to damage rolls with that weapon" when wielding a melee weapon in one hand and no other weapons (the import has the four ids; the text is the source's).
- SRD 5.1 Primeval Awareness "use your action"; Colossus Slayer "only once per turn"; Giant Killer "use your reaction"; Horde Breaker "Once on each of your turns".
- SRD 5.2.1 Favored Enemy: "always have the Hunter's Mark spell prepared. You can cast it twice without expending a spell slot, and you regain all expended uses of this ability when you finish a Long Rest"; the count grows by the class table's Favored Enemy column (measured: 2, 2, 2, 2, 3 at levels 1 to 5).
- SRD 5.2.1 Weapon Mastery: "two kinds of weapons of your choice with which you have proficiency". Deft Explorer: "Choose one of your skill proficiencies with which you lack Expertise" and "two languages of your choice". Fighting Style: "a Fighting Style feat of your choice".
- The class table's proficiency bonus is +2 at levels 1 to 4 and +3 at level 5 in both editions (measured from the import).
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Extra Attack (level 5, both SRDs): no path for the number of attacks (found, CONT-89).
- SRD 5.2.1 Deft Explorer's "lack Expertise" half: the filter keeps every proficient skill (found, CONT-90).
- SRD 5.1 Two-Weapon Fighting's off-hand damage and Natural Explorer's doubled proficiency in the favored terrain: no path (found, CONT-91).
- The favored enemy's type and the favored terrain: a name a person writes, not an entity.
- SRD 5.2.1 Druidic Warrior (the alternative to a Fighting Style feat): a choice between a feat and a bundle (CONT-77).
- What the Fighting Style feats do (CONT-37), Hunter's Mark itself (CONT-38), Spellcasting and the class's spell picks (CONT-08), the Hunter's SRD 5.2.1 Hunter's Lore and Hunter's Prey (an option the person may change at each rest; no entity per option), and levels 6 to 20.
- The other classes: CONT-22 to 28, 30 to 33.

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed; the golden suites still pass.
- **Everything is data / the core names no game:** no engine code changed; the skill, stat and path names in the files are fifth-edition content.
- **Missing is not broken:** a Ranger without picks has pending choices, no error, no warning.
- **Only open content:** the files hold effects and grants, never the SRD's words; the test names in English are its own.
- **Manual overrides win / `compute()` is pure:** nothing in their path changed.
- **Stored units:** no distance or weight written.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 618 files, no fixes; `pnpm typecheck` clean; `pnpm test` 183 files, 2247 passed, 0 failed, 32.2 s (22 new, after the rebase over CONT-33), and the speed pass 2 passed, 2.0 s. No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** SRD 5.2.1's Fighting Style offers four feats, not the three I first wrote: Great Weapon Fighting is a Fighting Style feat in the import too (the expected list is the pack's category, read from the import). Nothing else.

**What the other mechanics rows can rely on:**
- A `spell` grant with `key` and `uses` is how a spell cast without a slot is written (Favored Enemy); its `max` can read a class table column (`@classes.<key>.table.<column>`).
- `@armor.worn` works as a `when` on `ac.bonus` (Defense).
- A `mastery` grant with `{ type: 'item', category: 'weapon', proficient: true }` is the weapon mastery choice of every 2024 class that has one (id `kinds`, as the attack tests name it).
- A Ranger feature with no file stays `meta.manual: true`: Natural Explorer, Spellcasting, Ranger Archetype, Ability Score Improvement, Two-Weapon Fighting, Extra Attack and Hunter's Prey (SRD 5.1); Spellcasting, Subclass, Ability Score Improvement, Extra Attack, Hunter's Lore and Hunter's Prey (SRD 5.2.1). CONT-60 marks them.

**Found, not fixed:** CONT-89 (Extra Attack has no path), CONT-90 (the filter cannot keep skills that lack Expertise), CONT-91 (Two-Weapon Fighting's damage and Natural Explorer's doubling have no path). Each is a row in `BACKLOG.md`.

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-24 The Cleric's levels 1 to 5 have mechanics in both SRDs

**Hat:** The Cleric's features of levels 1 to 5 get hand-written mechanics in both SRDs
**Depends on:** CONT-16 (the merge), ENG-60 (the healing bonus paths), CONT-08 (the imported class and features)
**Size:** M
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.3 (`UsesDef`), §5.4 (effects), §5.5 (grants); ADR 002, ADR 003

---

#### 1. Where the code lives

**Main files:** `packages/content/mechanics/srd-2014/feature/*.json` (5 new) and `packages/content/mechanics/srd-2024/feature/*.json` (4 new): the first real mechanics files.
- `packages/content/test/engine-cont-24.test.ts` — new.
- `packages/content/test/build.test.ts` — one test changed: it read the repository's mechanics folder and said it was empty; it now reads an empty folder of its own (`mechanicsDir`), because the repository's folder is no longer empty.

#### 2. What is missing now

Measured on `4e89430`: `packages/content/mechanics/` does not exist. The built entities of both rulesets are all `meta.manual: true`. Golden A (a Life cleric 1, SRD 5.1) has `healing.spell.bonus` 0 until a test writes Disciple of Life's effects by hand (ENG-60's test does). A cleric of either SRD has no Channel Divinity resource in the import.

#### 3. What it should look like when done

1. `buildEntities('2014')` and `buildEntities('2024')` give 0 problems, and `mechanized` is exactly the nine entities of §4.
2. SRD 5.1 Disciple of Life (level 1): `healing.spell.bonus` 2 and `healing.spell.bonusPerLevel` 1, each with its effect in the breakdown; the `slot` pair stays 0.
3. SRD 5.2.1 Disciple of Life (Life Domain, level 3): `healing.slot.bonus` 2 and `healing.slot.bonusPerLevel` 1; the `spell` pair stays 0; nothing at level 2 or without the subclass.
4. SRD 5.1 Bonus Proficiency gives `armor heavy` with the part `srd-2014:feature/bonus-proficiency#armor`.
5. Channel Divinity is a resource, key `channelDivinity`: SRD 5.1 max 1 at levels 2 to 5 (none at 1), all back on a short rest; SRD 5.2.1 max 2 at levels 2 to 5, one back on a short rest, all on a long rest. A short rest on 5.2.1 with 2 spent leaves 1 spent; on 5.1 with 1 spent leaves 0.
6. SRD 5.2.1 Life Domain Spells: Aid, Bless, Cure Wounds, Lesser Restoration always prepared from level 3, and Mass Healing Word, Revivify from level 5; none at level 2.
7. Turn Undead and Preserve Life (5.1) and Preserve Life (5.2.1) have `activation: action`.

#### 4. How to do it

Files, one per entity, named by the id's slug (CONT-16):
- 2014: `bonus-proficiency` (a `proficiency` grant, `armor`, `heavy`), `disciple-of-life` (two `add` effects), `channel-divinity-1-rest` (a `resource` grant, max `1`, recovery `short` all), `channel-divinity-turn-undead` and `channel-divinity-preserve-life` (`activation`).
- 2024: `cleric-channel-divinity` (a `resource` grant, max `2`, recovery `short` 1 and `long` all), `life-disciple-of-life` (two `add` effects on `healing.slot.*`), `life-domain-spells` (two `spell` grants with `alwaysPrepared`, at class levels 3 and 5), `life-preserve-life` (`activation`).
The test builds both rulesets with `buildEntities`, opens the pack as the app does, and runs golden A (a Life cleric) and golden B's person as a Life Domain cleric at levels 1 to 5.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built packs (CONT-61) carry these files.

#### 7. Tests

- `packages/content/test/engine-cont-24.test.ts` — 9: SRD 5.1 (the two healing pairs at levels 1 and 5 with their breakdown parts; heavy armor with its part; Channel Divinity max at levels 1 to 5 and a short rest; the actions; the exact list of mechanized features) and SRD 5.2.1 (the healing pair at 3 and 5, none at 2 or without the subclass; the always-prepared spells at 2, 3 and 5; Channel Divinity max at 1 to 5, a short and a long rest; the action and the exact list).
- `packages/content/test/build.test.ts` — the "no mechanics" test reads an empty folder.
- Control numbers from: SRD 5.1 and SRD 5.2.1 as §8 reads them (no value comes from a run).

#### 8. Checked against the source

Sources: 5e-bits/5e-srd-api at `e6edf9a` (`5e-SRD-Features.json`, `5e-SRD-Levels.json`, both rulesets), read 2026-12-03.
- **SRD 5.1 Disciple of Life:** "Whenever you use a spell of 1st level or higher to restore hit points to a creature, the creature regains additional hit points equal to 2 + the spell's level." Any cast, so `healing.spell.*` (ENG-60).
- **SRD 5.2.1 Disciple of Life:** "When a spell you cast with a spell slot restores Hit Points ... equal to 2 plus the spell slot's level." A slot cast, so `healing.slot.*`.
- **SRD 5.1 Bonus Proficiency (Life):** "you gain proficiency with heavy armor."
- **SRD 5.1 Channel Divinity:** "You must then finish a short or long rest to use your Channel Divinity again"; `channel_divinity_charges` is 1 at levels 2 to 5 (`5e-SRD-Levels.json`), 2 at level 6.
- **SRD 5.2.1 Channel Divinity:** "use this class's Channel Divinity twice. You regain one of its expended uses when you finish a Short Rest, and you regain all expended uses when you finish a Long Rest"; `channel_divinity_charges` is 2 at levels 2 to 5, 3 at level 6.
- **SRD 5.2.1 Life Domain Spells table:** level 3 Aid, Bless, Cure Wounds, Lesser Restoration; level 5 Mass Healing Word, Revivify. All six exist as imported spells.
- **SRD 5.1's domain spells** are in the imported subclass already (Bless, Cure Wounds; Lesser Restoration, Spiritual Weapon; Beacon of Hope, Revivify), so no file.
- **SRD 5.1 Preserve Life, Turn Undead and SRD 5.2.1 Preserve Life** each start "As an action" or "As a Magic action"; a Magic action is an action.
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- Divine Order (SRD 5.2.1, level 1): see §11, "Found, not fixed".
- Turn Undead's, Divine Spark's, Sear Undead's and Destroy Undead's numbers, Preserve Life's pool of 5 × level: no target holds them; they stay text with `meta.manual`.
- Levels 6 and up (Channel Divinity's second use at 6, Blessed Healer, Supreme Healing): the owner's "Levels 6 to 20" note in `BACKLOG.md`.
- The cleric's own spellcasting, saves, proficiencies and Ability Score Improvement grants: the import wrote them (`classes.ts`).
- The check that every feature of levels 1 to 5 is mechanized or marked: CONT-60.

#### 10. Rake check

- **Golden tests are the truth:** no golden value changes; the files hold SRD numbers only.
- **Everything is data:** the files are JSON; no stat or skill is named in code.
- **Manual overrides win / breakdown:** the effects are ordinary `add` effects, each shown in the breakdown with its part.
- **Missing is not broken:** a feature without a file stays `meta.manual`.
- **Only open content:** the files hold numbers and ids, no SRD sentence.
- **Ids are stable:** each file is named by the imported id; the import owns names and text.

#### 11. What came out of it

**Gate, 2026-12-03, on `4aa3a55` (CONT-68) plus this row:** `pnpm lint` 573 files, no fixes; `pnpm typecheck` 6 projects `Done`; `pnpm test` 177 files, 2136 passed, 0 failed, 32.9 s (9 new, in `engine-cont-24.test.ts`), then speed 2 passed; coverage statements 98.98 % (4370/4415), lines 99.79 % (3815/3823). No `pnpm e2e`: `apps/web` is not touched. No golden value moved. Both builds: 0 problems, 5 and 4 entities mechanized.

**Decisions (ADR 002, technical):**
- Channel Divinity is one resource per SRD with the key `channelDivinity`. Levels 6 and up will raise its maximum in their own rows; the maximum here is the SRD's number for levels 2 to 5, written as `1` and `2`.
- 2024's recovery is two entries, `short` 1 and `long` all. A long rest fires both events (`REST_EVENTS`), so it ends at 0 spent; the test checks this.
- The tests build with `buildEntities`, so they read the real files and the real import, not a hand-merged entity.

**Differences from the row:** none. The row says "Disciple of Life is two effects in each SRD"; the rest of §3 is the other features of levels 1 to 5 the SRDs let a number or a use be written for.

**Found, not fixed:**
- **Divine Order** (SRD 5.2.1 Cleric level 1) is a choice of two outcomes: Protector gives martial weapons and heavy armor training; Thaumaturge gives one more cantrip and a bonus to Arcana and Religion checks of Wisdom modifier, minimum 1. The import has no entity for either option, a mechanics file cannot add an entity (CONT-16), and no grant or effect depends on a choice. It stays text, `meta.manual`. New BACKLOG row CONT-77.
- The `ability-scores-<level>` grants of the imported class only add +2 or +1 +1; SRD 5.2.1 lets the person take a feat instead. CONT-66's note already gives this to the feats rows; it was not touched here.

**Changelog:** nothing for the changelog; the app uses the mini-packs until CONT-61.

---

### CONT-72 SRD 5.2.1's spell areas and the damages the source lists no field for are imported

**Hat:** The spell import reads the areas and damages that the source has no field for from the spells' own words
**Depends on:** CONT-07 (spells), CONT-05 (the scaling fields), CONT-65 (the cast panel reads them)
**Size:** M
**Screen:** No
**SPEC:** §3, §5.7, §6.8; ADR 002, ADR 003

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/spells.ts` — three tables: `AREAS_2024`, `DAMAGES`, `GROWTHS`, and the three lines that read them.
- `packages/content/test/import-spells-cont-72.test.ts` — new.
- `packages/content/test/import-spells.test.ts` — the counts and lists CONT-07 measured, moved by this row.

#### 2. What is missing now

Measured on `4e89430` from the fetched source:
- SRD 5.2.1 has `area_of_effect` on 0 of 339 spells; SRD 5.1 has it on 88. The 2024 words name an area (shape and size) in 72 or more.
- `damage` is missing or half empty in both SRDs: SRD 5.1's Glyph of Warding and Spirit Guardians list none, SRD 5.2.1's Flame Strike lists fire and not radiant, its Chromatic Orb and Disintegrate list none.
- A growth that joins an unlisted damage was left out: Spirit Guardians' and Glyph of Warding's 1d8, SRD 5.2.1's Chromatic Orb, Conjure Elemental, Disintegrate and Dragon's Breath.

#### 3. What it should look like when done

1. SRD 5.2.1: 74 spells have `range.area`; SRD 5.1 keeps its 88.
2. Every area's size and shape is in its spell's words (a test looks each one up).
3. Where SRD 5.1 has the spell, the two editions give the same area, but for five spells where the words win over the field (Sleep, Spike Growth, Sunburst, Sleet Storm, Flame Strike).
4. SRD 5.1 has 68 spells with `damage` (64 and 4: Contact Other Plane, Geas, Glyph of Warding, Spirit Guardians); SRD 5.2.1 has 98 (89 and 9).
5. Every damage this row adds is in its spell's words, roll and type: 10 added entries in SRD 5.1, 40 in SRD 5.2.1.
6. A damage the caster picks (Glyph of Warding, Chromatic Orb, Spirit Guardians, Sorcerous Burst) is one entry per type, and its growth is `pickOne` over all of them.
7. Wall of Ice grows by 2d6 in both editions.

#### 4. How to do it

1. Read the areas of SRD 5.2.1 from the words: every phrase "N-foot[-radius] Shape". Compare each with SRD 5.1's field for the same spell.
2. Read the damage rolls of every spell's words and compare them with `damage`; list each spell with a roll the field does not hold.
3. Put the area, the unlisted damages and the growths the words name in three tables by ruleset and spell index. The tables are data of the importer; the words are the truth, and a test checks each entry against them.
4. `rangeOf` takes the source's field and falls back to the table. `spellOf` appends the table's damages to the listed ones, takes a table growth before the words' one, and gives a `choice` spell's growth `damageTypes` and `pickOne`.

#### 5. Stored data

Nothing stored changes. The fields were made by CONT-05; this row only fills them. A built pack gets bigger by 74 areas and 30 damage entries.

#### 6. What a person will see

Not a screen. The cast panel (CONT-65) rolls the added damage and the Library's cards show the area once CONT-43 to CONT-52 show `range.area`.

#### 7. Tests

- `packages/content/test/import-spells-cont-72.test.ts` — 11: the area count; each area in its words; the editions agree but for five; examples; what is left out; each added damage in its words; which spells gain a damage; the other edition's data for Contact Other Plane, Geas and Magic Missile; the added damage and growth of Flame Strike, Ice Knife, Meteor Swarm, Disintegrate, Finger of Death, Wall of Thorns; the choices; what stays out.
- `packages/content/test/import-spells.test.ts` — the CONT-07 counts moved: area 2024 0 to 74, damage 64 to 68 and 89 to 98, the lists of slot growth and of `damageTypes`; Wall of Ice and Ice Knife now have a growth.
- Control numbers from: the fetched spells' words (§8). No rules text is written in a test.

#### 8. Checked against the source

- SRD 5.2.1's words, from the fetched `5e-SRD-Spells.json`: each area and each added damage, by spell. No second source was needed; the PDF was not opened, since the file holds the same words.
- The size of an area follows SRD 5.1's field: a sphere's or cylinder's radius, a cube's side, a cone's or line's length; an emanation's is its distance. SRD 5.1's field is not one rule for a cylinder (Flame Strike's 40 is its height, Moonbeam's 5 its radius); the radius is used in both.
- Contact Other Plane (6d6 psychic) and Geas (5d10 psychic): SRD 5.2.1's `damage` field lists them, and SRD 5.1's words give the same.
- Magic Missile: SRD 5.1's field is "3d4 + 3" (three darts of 1d4 + 1); SRD 5.2.1's words say three darts of 1d4 + 1 and list none.
- Wall of Ice: SRD 5.1's table for the listed 10d6 is 10d6, 12d6, 14d6, 16d6 at slots 6 to 9: 2d6 a level.

#### 9. Not in this ticket

- Damage in shapes the spell schema cannot hold (a random color, one per option, a repeat on a later turn, two growth dice): CONT-78.
- Showing the area on the Library's cards: CONT-43 to CONT-52.
- Areas for sizes that only cap an object or an image (Druidcraft, Minor Illusion, Fabricate), a sense's range (Detect Magic) or a side effect: not read, by the rule in `spells.ts`.

#### 10. Rake check

- **Everything is data / no rules text:** the tables hold keys, sizes and formulas, no sentences.
- **Missing is not broken:** a spell with no table entry imports as before.
- **Golden tests:** none touched. No expected value of a golden was changed.
- **Stored data:** unchanged; no migration.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` clean, no fixes; `pnpm typecheck` clean; `pnpm test` 178 files, 2147 passed, 0 failed (unit) and 2 passed (speed), lint + typecheck + test 59.4 s; `pnpm e2e` not run, `apps/web` is not touched. 11 new tests in `import-spells-cont-72.test.ts`; the CONT-07 counts and lists moved.

**Differences from the row:**
- The row said about 19 spells of each SRD roll an unlisted damage. By the words, 5 spells of SRD 5.1 and 15 of SRD 5.2.1 gain one (17 different spells); the rest of the 19 are the shapes in "Found, not fixed" and two that are no damage.
- Sleep and Color Spray roll hit points the spell can affect, not damage. They get none. The row named them with the damages; the source's roll with no type is a hit-point roll.
- No second source and no PDF read: the fetched file's words were enough.

**Decisions (ADR 002):**
- The tables are in `spells.ts`, by spell index, and a test reads each entry in its words, so a wrong entry fails a test.
- "The damage when the spell takes effect": a damage of a second turn, a side effect, one option of a list, a random color, a weapon hit's extra damage or a monster's attack is left out (listed in the comment of `DAMAGES`).
- `choice` damages: one entry per type and `pickOne` on the growth, as Flame Strike of SRD 5.1 already was.
- SRD 5.1 gets no new area: its field is the source's.
- Magic Missile's "3d4 + 3" for SRD 5.2.1 follows SRD 5.1's own field; there the growth is one more dart, not a die, so it has none.

**Found, not fixed:**
- Prismatic Spray and Prismatic Wall list `acid` 12d6 alone in SRD 5.2.1; the words say a color picked at random. Left as the source has it.
- The shapes of damage the schema cannot hold, with the spells (a new row, CONT-78).
- SRD 5.1 has areas that the 2024 words do not state as "N-foot Shape" (Black Tentacles was read from "20-foot square", but Call Lightning, Earthquake, Fire Storm, Control Water's neighbours, Detect Magic and others were not); about 20 spells of SRD 5.1's 88 have no 2024 area. Read where the words give a shape and a size; the rest wait for a source that states it.

**Changelog:** one line.

---

### CONT-23 The Bard's levels 1 to 5 have mechanics in both SRDs

**Hat:** The Bard's features of levels 1 to 5 carry the effects and grants their words give
**Depends on:** CONT-16 (the merge), CONT-64 (the `proficient` filter), ENG-13 (check bonuses), ENG-29 (resources)
**Size:** M
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.4 (effect targets), §5.5 (grants); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/<pack>/feature/<slug>.json` — ten new files, five for each pack (§3).
- `packages/system-5e/src/proficient-with.ts` — changes: a skill counts for the `proficient` filter.
- `packages/content/test/engine-cont-23.test.ts` — new: the real built Bard, computed.
- `packages/content/test/engine-cont-24.test.ts` — changes: its two exact lists of mechanized ids become "contain" checks, because the Bard's files are mechanized too.

#### 2. What is missing now

Measured on `4aa3a55`, before CONT-24's files: `packages/content/mechanics` does not exist; `buildEntities('2014')` and `('2024')` give 0 `mechanized` entities, so every Bard feature carries `meta.manual: true`. A Bard computed from the real import has no `resources.bardicInspiration.max`, a skill without proficiency has proficiency level 0, and Expertise is not a choice.

#### 3. What it should look like when done

1. **Bardic Inspiration** is the resource `bardicInspiration` with `max(1, @abilities.cha.mod)` uses, which come back on a long rest (SRD 5.1 `bardic-inspiration-d6`, SRD 5.2.1 `bard-bardic-inspiration`). At CHA 16 the maximum is 3; at CHA 8 and at CHA 10 it is 1.
2. **Font of Inspiration** (level 5, both SRDs) is a second grant of the same key whose uses come back on a short rest and on a long rest. A level 5 Bard recovers on `short` and `long`, a level 4 Bard on `long` only. The key is one resource (ENG-29).
3. **Jack of All Trades, SRD 5.2.1:** `max 0.5` on `skills.<key>.prof` for each of the 18 skills. A skill with proficiency or Expertise keeps its level (`max`), so nothing adds twice. At proficiency +3 an unskilled skill gets ⌊0.5 × 3⌋ = 1; at +2, also 1.
4. **Jack of All Trades, SRD 5.1:** the same 18 effects, and `add ⌊@prof / 2⌋` on `checks.<stat>.total` for the six stats, so an ability check with no skill and initiative get it too: Dexterity +2 gives a check total of 3 and an initiative of 3 at +3.
5. **Expertise** (SRD 5.1 `bard-expertise-1`, SRD 5.2.1 `bard-expertise`): a `skill` proficiency grant of level 2 choosing two skills the character is proficient with. Unmade, it offers the skills the character is proficient with and no others; a skill a College of Lore pick gave is offered once it is picked.
6. **College of Lore, Bonus Proficiencies** (SRD 5.1 `bonus-proficiencies`, SRD 5.2.1 `lore-bonus-proficiencies`): a `skill` proficiency grant choosing three of the 18 skills, from level 3.
7. `buildEntities` gives 0 problems for both rulesets and 5 mechanized entities in each.
8. Level 1 has no Jack of All Trades: an unskilled skill totals 0.
9. The quality gate is green.

#### 4. How to do it

1. Write the ten files; a file holds only `effects` or `grants`, with ids the import does not use (CONT-16 §11).
2. `isProficientWith`: an entity of type `skill` is proficient when a `skill` proficiency names its key at a level above 0.
3. `build.test.ts`: the case that expected an empty folder reads a made-up empty folder.
4. The test builds both rulesets, indexes the built entities, and computes a Lore Bard at levels 1, 4 and 5.

Technical choices (ADR 002):
- **The resource sits on the level 1 feature only.** The class grants `bardic-inspiration-d6` at level 1 and `-d8`, `-d10`, `-d12` later, each with the same text; the d6 feature stays gathered, so the one resource is there from level 1 and the later features need none. The die itself is the class table's `bardicInspirationDie` column.
- **Font of Inspiration is a second `resource` grant of the same key**, not a change to the first: ENG-29 folds two grants into one resource, and `recoveredOn` gives back the most either grant recovers.
- **Half proficiency is `max 0.5` on the skill's level**, so the existing `⌊level × prof⌋` rounds down (ENG-13 §8) and a skill never gets half and full.
- **A check with no skill gets its half on `checks.<stat>.total`, not on `checks.<stat>.bonus`**, because a skill's total reads `checks.<stat>.bonus` and would add the half twice. `init.total` reads `checks.dex.total`, so initiative follows.
- **One effect for each skill and each stat**, as the effect schema has no wildcard target (found, §11).
- **Level 9 Expertise is not written.** The same feature is granted again at level 9; levels 6 to 20 are a later row (BACKLOG, "Levels 6 to 20").

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-23.test.ts` — 37 (16 for each edition, then 5 for SRD 5.1's checks and 1 for SRD 5.2.1's): the build has no problem and 5 mechanized; skill totals of a Lore Bard 5 (Expertise 9, proficiency 3 / 6 / 5, unskilled 1 / 1 / 3 / 3 / 1); proficiency levels 0.5, 2, 1; no warning; level 1 and level 4; Expertise offered only proficient skills, then those a Lore pick gave; Lore offers 18 skills, from level 3; Bardic Inspiration's maximum at CHA 16, 8, 10, its recovery at levels 1, 4, 5, one resource with two sources; SRD 5.1's ability checks and initiative; SRD 5.2.1's left alone.
- Mutations: with `proficient-with.ts` reverted 6 fail; with the SRD 5.1 Jack of All Trades file removed 7 fail.
- Control numbers worked out by hand from the SRD text (§8) and the class table's proficiency bonus (+2 to level 4, +3 at 5 to 8) with the test scores STR 10, DEX 14, CON 12, INT 10, WIS 10, CHA 16.

#### 8. Checked against the source

Read from the import of 5e-database `e6edf9a` (the pinned source) in `packages/content/.source`, which the importers read:
- SRD 5.1 Bardic Inspiration: "a number of times equal to your Charisma modifier (a minimum of once). You regain any expended uses when you finish a long rest." Font of Inspiration: "you regain all of your expended uses of Bardic Inspiration when you finish a short or long rest."
- SRD 5.2.1 Bardic Inspiration: "a number of times equal to your Charisma modifier (minimum of once), and you regain all expended uses when you finish a Long Rest." Font of Inspiration: "regain all your expended uses of Bardic Inspiration when you finish a Short or Long Rest."
- SRD 5.1 Jack of All Trades: "half your proficiency bonus, rounded down, to any ability check you make that doesn't already include your proficiency bonus." So a check with no skill and initiative count (the second is dnd5e's reading; SRD 5.1 names no initiative).
- SRD 5.2.1 Jack of All Trades: "to any ability check you make that uses a skill proficiency you lack and that doesn't otherwise use your Proficiency Bonus." So only skills; a check with no skill is left alone. The two editions differ here, and the files say so.
- Expertise: SRD 5.1 "choose two of your skill proficiencies. Your proficiency bonus is doubled"; SRD 5.2.1 "Expertise in two of your skill proficiencies of your choice". College of Lore: "proficiency with three skills of your choice" (both).
- The class's `levels` table has `bardicInspirationDie` 6 to level 4 and 8 at level 5 in both editions (measured from the import).
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Song of Rest's extra healing (SRD 5.1), Cutting Words, the spell slot that gives a use back (SRD 5.2.1 Font of Inspiration): no engine path yet (CONT-79 to 81).
- Levels 6 to 20: Countercharm, Magical Secrets, Expertise at levels 9 and 10, Superior Inspiration.
- Spell choices, spellcasting and the ability score improvements: the class's own fields and grants (CONT-08).
- The other classes: CONT-22, 24 to 33.

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed; the golden suites still pass.
- **Everything is data / the core names no game:** the new engine code is one line in `system-5e`. The 18 skill keys and six stat keys in the files are fifth-edition content; §11 names the limit for a custom skill or stat.
- **Missing is not broken:** a Bard without picks has pending choices, no error, no warning.
- **Only open content:** the files hold effects and grants, never the SRD's words.
- **Manual overrides win / `compute()` is pure:** nothing in their path changed.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 574 files, no fixes; `pnpm typecheck` clean; `pnpm test` 179 files, 2184 passed, 0 failed, 36.7 s (37 new, after the rebase over CONT-72). No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none.

**What the other mechanics rows can rely on:**
- The first real mechanics files are in `packages/content/mechanics/srd-2014/feature/` and `srd-2024/feature/`. A file's slug is the entity's.
- Effect and grant ids are slugs: a skill key such as `sleightOfHand` is written `sleight-of-hand` in an id.
- A `proficient: true` filter now works for skills (`{ type: 'skill', proficient: true }`).
- `build.test.ts`'s "empty folder" case reads a made-up folder (CONT-24 did it first), and `engine-cont-24.test.ts` checks that its files are among the mechanized ids, not that they are all of them, so a row that adds a file edits neither.
- A Bard feature with no file stays `meta.manual: true`: Spellcasting, Bardic Inspiration d8, Song of Rest d6, College, Ability Score Improvement, Cutting Words (SRD 5.1); Spellcasting, Subclass, Ability Score Improvement, Cutting Words (SRD 5.2.1). CONT-60 marks them.

**Found, not fixed:**
- Song of Rest (SRD 5.1) adds extra healing to a short rest's Hit Dice: the rest has no hook for it.
- SRD 5.2.1 Font of Inspiration's spell slot for a use has no path.
- The effect schema has no wildcard target, so Jack of All Trades names each skill and stat; a homebrew skill or stat does not get it.

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-70 The item schema holds the equipment values the import left out

**Hat:** The item schema gets the equipment fields the import left out, and the import fills them
**Depends on:** CONT-12 (the equipment import), CONT-14 (the stat keys a tool names)
**Size:** M
**Screen:** No
**SPEC:** §3 (both SRDs), §5.3 (item), §5.7 (the published JSON Schema), §5.8 (migrations), §7.5 (feet and pounds); ADR 003, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/entity-types.ts` — changes: the item's schema.
- `packages/content/src/import/equipment.ts` — changes: reads the new fields.
- `packages/system-5e/src/{system,character,pack}.ts` — the module version and the two no-op steps.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated by `pack-schema.test.ts --update`.
- `packages/content/src/packs/srd-2024.ts` — Chain Mail gets its two times, since a test holds it equal to the import.

#### 2. What is missing now

Measured on `4e89430`, source at `e6edf9a`: the item schema has no field for `throw_range` (8 weapons in SRD 5.1, 7 in SRD 5.2.1), `quantity` (4 and 5 items), `speed` (15 items of SRD 5.1) and `capacity` (9), a tool's `ability` (37 in SRD 5.2.1), `craft` (20 tools) and `utilize` (36 tools, 57 checks), or `don_time` and `doff_time` (12 armors in SRD 5.2.1). The import drops all of them.

#### 3. What it should look like when done

1. A weapon holds `throwRange` (`normal`, `long`, feet; the long one no shorter than the normal one), beside `range`.
2. An item holds `quantity`, a whole number above 0.
3. An item holds a `transport` block: `speed` (`amount` in feet, `per` `round` or `hour`) and `capacity` in pounds.
4. An item holds a `tool` block: `ability` (a stat key), `craft` (item ids) and `utilize` (a name and a DC each).
5. An armor holds `donMinutes` and `doffMinutes`.
6. The module version is 12, with a no-op step for characters and for packs, each with its test; the published JSON Schema is regenerated.
7. Both imports fill the fields with the counts of §2, and the frame reports 0 problems.

#### 4. How to do it

1. Add the fields to `itemDefSchema`, with `rangeSchema` shared by `range` and `throwRange`.
2. Bump `FIFTH_EDITION_SCHEMA_VERSION` to 12; add a step to `FIFTH_EDITION_CHARACTER_MIGRATIONS` and to `FIFTH_EDITION_PACK_MIGRATIONS`; the two built packs say version 12.
3. Read the fields in `equipment.ts`: `throw_range`, `quantity`, `speed` and `capacity`, `ability`, `craft`, `utilize`, `don_time`, `doff_time`. A pace of "N mph" is stored as `N × 5280` feet an hour. Anything the parsers do not know throws.
4. Regenerate `pack.schema.json`.

**Technical choices (ADR 002):** the stored units are feet and pounds (§7.5), so a vehicle's miles an hour become feet an hour; times are minutes, named in the field; `tool` and `transport` are free of a category rule, since SRD 5.2.1's disguise kit is gear with a tool's checks in the categories file and a mount is `transport` with no rule to add.

#### 5. Stored data

The stored shape of an item grows by optional fields only. `schemaVersion` of the module goes 11 → 12; step `11 → 12` in both lists is a copy (a version 11 item is valid as it is). Tests: `character.test.ts`, "CONT-70", for each list, with a frozen input.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-equipment-values.test.ts` — new: every count of §2, the dagger, net, javelin, the four and five bundles, the camel, elephant, warhorse, galley and rowboat, the 12 armors' times, Alchemist's Supplies, the glassblower's tools, the bagpipes.
- `packages/system-5e/test/entity-types.test.ts`, `entities.ts`, `pack-json-schema.test.ts` — the new fields parse, and nine wrong shapes are refused with their path; the JSON Schema accepts the made-up entities.
- `packages/system-5e/test/character.test.ts` — the two migration steps.
- Control numbers from: the source files at `e6edf9a`, read by a script outside the repository.

#### 8. Checked against the source

- Counts: `throw_range` 8 / 7; `quantity` 4 (arrow, blowgun-needle, crossbow-bolt, sling-bullet: 20, 50, 20, 20) / 5 (arrows 20, bolts 20, bullets-firearm 10, bullets-sling 20, needles 50); `speed` 15, `capacity` 9, all in the SRD 5.1 file; `ability` 37, `craft` 20, `utilize` 36 (57 checks), `don_time` and `doff_time` 12 each, in the SRD 5.2.1 file.
- A check's DC stat is the tool's `ability` in all 57 checks, so a check stores a name and a DC only.
- SRD 5.2.1's PDF, Woodcarver's Tools: "Craft: Club, Greatclub, Quarterstaff, Ranged weapons (except Pistol, Musket, and Sling), Arcane Focus, Arrows, Bolts, Druidic Focus, Ink Pen, Needles". The source expands the two foci to their kinds, so it lists the quarterstaff and the staff twice; the import lists an item once, at its first place.
- A weapon's `range` in both SRDs is the melee reach (a dagger is `{normal: 5}`); the throw is in its own field and `range` is unchanged.

#### 9. Not in this ticket

- A weapon's ammunition and a bundle's container (`ammunition`, `storage` of SRD 5.2.1): CONT-82.
- Donning and doffing times in SRD 5.1: its source file has none; its armor table is prose, not in the repository.
- Showing any of these on the sheet or in the library: the sheet and library rows.

#### 10. Rake check

- Stored units: speed in feet, load in pounds, times in minutes named in the field.
- A stored-shape change has a migration and its test: yes, §5.
- The core names no game: the fields are in `system-5e`; `schema` and `engine` are untouched.
- Golden values: no expected value changed; the six fixtures' version number went 11 → 12, as CONT-06 did.
- Missing is not broken: a `craft` id names an item of the same pack; a missing one would show as missing.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 586 files, no fixes; `pnpm typecheck` clean; `pnpm test` 180 files, 2201 passed, 0 failed, 43.3 s, then speed 2 passed (after the rebase onto CONT-23); coverage statements 98.98 % (4375/4420), lines 99.79 % (3820/3828). `pnpm e2e`: 119 passed, 0 failed, 2.0 min. New tests: 15 in `import-equipment-values.test.ts`, 2 migration tests in `character.test.ts`, 9 refusal rows in `entity-types.test.ts`.

**First run found one thing in the source:** the Woodcarver's Tools list two items twice (§8); the frame refused the entity ("Holds an item twice"), so the import dedupes.

**Published schema:** `pack.schema.json` 105,077 → 107,490 bytes, under CONT-06's 150,000 limit.

**Difference from the row:** none in the field set. The row says `don_time` and `doff_time` for SRD 5.1 too; its source has none.

**Found, not fixed:** SRD 5.2.1's `ammunition` (a weapon's ammunition item: 9 weapons) and `storage` (a bundle's container: 5 bundles) have no field: new row CONT-82.

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-82 A weapon names its ammunition and a bundle its container

**Hat:** The item schema gets `ammunition` and `storage`, and the import fills them
**Depends on:** CONT-70 (the item schema step and the published JSON Schema routine)
**Size:** S
**Screen:** No
**SPEC:** §3 (SRD 5.2.1), §5.3 (item), §5.7 (the published JSON Schema), §5.8 (migrations); ADR 003, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/entity-types.ts` — changes: `weapon.ammunition` and the item's `storage`.
- `packages/content/src/import/equipment.ts` — reads `ammunition` and `storage`.
- `packages/system-5e/src/{system,character,pack}.ts` — the module version and the two no-op steps.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated by `pack-schema.test.ts --update`.

#### 2. What is missing now

Measured on `b063a10`, source at `e6edf9a`: SRD 5.2.1's Equipment file has `ammunition` on 9 weapons and `storage` on 5 items; the item schema has no field for either, and the import drops them.

#### 3. What it should look like when done

1. A weapon holds `ammunition`, an item id.
2. An item holds `storage`, an item id.
3. The module version is 14, with a no-op step for characters and for packs, each with its test; the published JSON Schema is regenerated.
4. The 2024 import fills 9 `ammunition` and 5 `storage`, each naming an item of the same pack; the 2014 import fills none; the frame reports 0 problems.

#### 4. How to do it

Add the two optional fields (`entityIdSchema`, as `tool.craft`); bump `FIFTH_EDITION_SCHEMA_VERSION` to 14 with a step in both lists; read `ammunition` and `storage` in `equipment.ts`; regenerate `pack.schema.json`.

**Technical choice (ADR 002):** an item id, not a key, so a library can link the ammunition and the container.

#### 5. Stored data

Optional fields only. Module version 13 → 14; step `13 → 14` in both lists is a copy. Tests: `character.test.ts`, "CONT-82", for each list, with a frozen input.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-equipment-values.test.ts` — the 9 weapon and ammunition pairs, the 5 bundle and container pairs, same-pack ids, none in SRD 5.1.
- `packages/system-5e/test/entity-types.test.ts`, `entities.ts` — the fields parse; a key that is not an id and a number are refused with their path.
- `packages/system-5e/test/character.test.ts` — the two migration steps.
- Control numbers from: the source files at `e6edf9a`, read by a script outside the repository.

#### 8. Checked against the source

- `ammunition` (9): blowgun → needles; hand, heavy, light crossbow → bolts; longbow, shortbow → arrows; musket, pistol → bullets-firearm; sling → bullets-sling.
- `storage` (5): arrows → quiver; bolts → case-crossbow-bolt; bullets-firearm, bullets-sling, needles → pouch.
- SRD 5.1's file has neither field.

#### 9. Not in this ticket

- Showing either on the sheet or in the library: the sheet and library rows.

#### 10. Rake check

- A stored-shape change has a migration and its test: yes, §5.
- The core names no game: the fields are in `system-5e`; `schema` and `engine` are untouched.
- Golden values: no expected value changed; the fixtures' version number went 13 → 14.
- Missing is not broken: an id naming no item would show as missing.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 960 files, no fixes; `pnpm typecheck` clean; `pnpm test` 233 files, 2813 passed, 0 failed, 62.9 s (after the last rebase); `pnpm e2e` 153 passed, 0 failed, 2.2 min. New tests: 3 in `import-equipment-values.test.ts`, 2 migration tests, 3 refusal rows.

**Published schema:** `pack.schema.json` 107,490 → 111,622 bytes after the rebase's other rows' changes too; regenerated, under the 150,000 limit.

**Difference from the row:** none.

**Found, not fixed:** two e2e specs are flaky under load, each failed in a full run and passed alone or in the next run. `library.spec.ts` lines 104 and 134 (the Sources switch) are CONT-140's. `library-prefer.spec.ts` (CONT-58, "Prefer 2014" left the 2014 wizard card in the list) is new: row CONT-143.

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-25 The Druid's levels 1 to 5 have mechanics in both SRDs

**Hat:** The Druid's features of levels 1 to 5 get hand-written mechanics in both SRDs
**Depends on:** CONT-16 (the merge), CONT-24 (the first mechanics files), CONT-08 (the imported class and features)
**Size:** M
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.3 (`UsesDef`), §5.5 (grants); ADR 002, ADR 003

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/spells.ts` — three tables: `AREAS_2024`, `DAMAGES`, `GROWTHS`, and the three lines that read them.
- `packages/content/test/import-spells-cont-72.test.ts` — new.
- `packages/content/test/import-spells.test.ts` — the counts and lists CONT-07 measured, moved by this row.

#### 2. What is missing now

Measured on `4e89430` from the fetched source:
- SRD 5.2.1 has `area_of_effect` on 0 of 339 spells; SRD 5.1 has it on 88. The 2024 words name an area (shape and size) in 72 or more.
- `damage` is missing or half empty in both SRDs: SRD 5.1's Glyph of Warding and Spirit Guardians list none, SRD 5.2.1's Flame Strike lists fire and not radiant, its Chromatic Orb and Disintegrate list none.
- A growth that joins an unlisted damage was left out: Spirit Guardians' and Glyph of Warding's 1d8, SRD 5.2.1's Chromatic Orb, Conjure Elemental, Disintegrate and Dragon's Breath.

#### 3. What it should look like when done

1. SRD 5.2.1: 74 spells have `range.area`; SRD 5.1 keeps its 88.
2. Every area's size and shape is in its spell's words (a test looks each one up).
3. Where SRD 5.1 has the spell, the two editions give the same area, but for five spells where the words win over the field (Sleep, Spike Growth, Sunburst, Sleet Storm, Flame Strike).
4. SRD 5.1 has 68 spells with `damage` (64 and 4: Contact Other Plane, Geas, Glyph of Warding, Spirit Guardians); SRD 5.2.1 has 98 (89 and 9).
5. Every damage this row adds is in its spell's words, roll and type: 10 added entries in SRD 5.1, 40 in SRD 5.2.1.
6. A damage the caster picks (Glyph of Warding, Chromatic Orb, Spirit Guardians, Sorcerous Burst) is one entry per type, and its growth is `pickOne` over all of them.
7. Wall of Ice grows by 2d6 in both editions.

#### 4. How to do it

1. Read the areas of SRD 5.2.1 from the words: every phrase "N-foot[-radius] Shape". Compare each with SRD 5.1's field for the same spell.
2. Read the damage rolls of every spell's words and compare them with `damage`; list each spell with a roll the field does not hold.
3. Put the area, the unlisted damages and the growths the words name in three tables by ruleset and spell index. The tables are data of the importer; the words are the truth, and a test checks each entry against them.
4. `rangeOf` takes the source's field and falls back to the table. `spellOf` appends the table's damages to the listed ones, takes a table growth before the words' one, and gives a `choice` spell's growth `damageTypes` and `pickOne`.

#### 5. Stored data

Nothing stored changes. The fields were made by CONT-05; this row only fills them. A built pack gets bigger by 74 areas and 30 damage entries.

#### 6. What a person will see

Not a screen. The cast panel (CONT-65) rolls the added damage and the Library's cards show the area once CONT-43 to CONT-52 show `range.area`.

#### 7. Tests

- `packages/content/test/import-spells-cont-72.test.ts` — 11: the area count; each area in its words; the editions agree but for five; examples; what is left out; each added damage in its words; which spells gain a damage; the other edition's data for Contact Other Plane, Geas and Magic Missile; the added damage and growth of Flame Strike, Ice Knife, Meteor Swarm, Disintegrate, Finger of Death, Wall of Thorns; the choices; what stays out.
- `packages/content/test/import-spells.test.ts` — the CONT-07 counts moved: area 2024 0 to 74, damage 64 to 68 and 89 to 98, the lists of slot growth and of `damageTypes`; Wall of Ice and Ice Knife now have a growth.
- Control numbers from: the fetched spells' words (§8). No rules text is written in a test.

#### 8. Checked against the source

- SRD 5.2.1's words, from the fetched `5e-SRD-Spells.json`: each area and each added damage, by spell. No second source was needed; the PDF was not opened, since the file holds the same words.
- The size of an area follows SRD 5.1's field: a sphere's or cylinder's radius, a cube's side, a cone's or line's length; an emanation's is its distance. SRD 5.1's field is not one rule for a cylinder (Flame Strike's 40 is its height, Moonbeam's 5 its radius); the radius is used in both.
- Contact Other Plane (6d6 psychic) and Geas (5d10 psychic): SRD 5.2.1's `damage` field lists them, and SRD 5.1's words give the same.
- Magic Missile: SRD 5.1's field is "3d4 + 3" (three darts of 1d4 + 1); SRD 5.2.1's words say three darts of 1d4 + 1 and list none.
- Wall of Ice: SRD 5.1's table for the listed 10d6 is 10d6, 12d6, 14d6, 16d6 at slots 6 to 9: 2d6 a level.

#### 9. Not in this ticket

- Damage in shapes the spell schema cannot hold (a random color, one per option, a repeat on a later turn, two growth dice): CONT-83.
- Showing the area on the Library's cards: CONT-43 to CONT-52.
- Areas for sizes that only cap an object or an image (Druidcraft, Minor Illusion, Fabricate), a sense's range (Detect Magic) or a side effect: not read, by the rule in `spells.ts`.

#### 10. Rake check

- **Everything is data / no rules text:** the tables hold keys, sizes and formulas, no sentences.
- **Missing is not broken:** a spell with no table entry imports as before.
- **Golden tests:** none touched. No expected value of a golden was changed.
- **Stored data:** unchanged; no migration.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` clean, no fixes; `pnpm typecheck` clean; `pnpm test` 178 files, 2147 passed, 0 failed (unit) and 2 passed (speed), lint + typecheck + test 59.4 s; `pnpm e2e` not run, `apps/web` is not touched. 11 new tests in `import-spells-cont-72.test.ts`; the CONT-07 counts and lists moved.

**Differences from the row:**
- The row said about 19 spells of each SRD roll an unlisted damage. By the words, 5 spells of SRD 5.1 and 15 of SRD 5.2.1 gain one (17 different spells); the rest of the 19 are the shapes in "Found, not fixed" and two that are no damage.
- Sleep and Color Spray roll hit points the spell can affect, not damage. They get none. The row named them with the damages; the source's roll with no type is a hit-point roll.
- No second source and no PDF read: the fetched file's words were enough.

**Decisions (ADR 002):**
- The tables are in `spells.ts`, by spell index, and a test reads each entry in its words, so a wrong entry fails a test.
- "The damage when the spell takes effect": a damage of a second turn, a side effect, one option of a list, a random color, a weapon hit's extra damage or a monster's attack is left out (listed in the comment of `DAMAGES`).
- `choice` damages: one entry per type and `pickOne` on the growth, as Flame Strike of SRD 5.1 already was.
- SRD 5.1 gets no new area: its field is the source's.
- Magic Missile's "3d4 + 3" for SRD 5.2.1 follows SRD 5.1's own field; there the growth is one more dart, not a die, so it has none.

**Found, not fixed:**
- Prismatic Spray and Prismatic Wall list `acid` 12d6 alone in SRD 5.2.1; the words say a color picked at random. Left as the source has it.
- The shapes of damage the schema cannot hold, with the spells (a new row, CONT-83).
- SRD 5.1 has areas that the 2024 words do not state as "N-foot Shape" (Black Tentacles was read from "20-foot square", but Call Lightning, Earthquake, Fire Storm, Control Water's neighbours, Detect Magic and others were not); about 20 spells of SRD 5.1's 88 have no 2024 area. Read where the words give a shape and a size; the rest wait for a source that states it.

**Changelog:** one line.

---

### CONT-37 The feats have mechanics

**Hat:** The feats whose words the engine can carry have their grants and effects
**Depends on:** CONT-16 (the merge), CONT-05 (`repeatable`, `abilityFrom`), CONT-66 (a take's own choices), CONT-63 (one casting stat per take), ENG-57 (a spell's own uses)
**Size:** S
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.5 (grants); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/srd-2024/feat/<slug>.json` — seven new files (§3).
- `packages/content/test/engine-cont-37.test.ts` — new: the real built feats, computed.

#### 2. What is missing now

Measured on `65a7c8b` after `pnpm fetch-source`: `buildEntities('2024')` has no file for any feat, so the 17 feats of SRD 5.2.1 and the one of SRD 5.1 all carry `meta.manual: true`. A character with Alert has `init.bonus` 0; one that takes Ability Score Improvement twice has no choice to make.

#### 3. What it should look like when done

1. **Alert** adds the proficiency bonus to initiative: `init.bonus` +2 at level 4, +3 at level 5.
2. **Defense** adds 1 to AC while armor is worn; **Archery** adds 2 to ranged weapon attack rolls (the effects SRD 5.1's fighting styles have).
3. **Ability Score Improvement** is a `distribute` grant (+2 to one score, or +1 to each of two); taken twice, each take asks on its own (`ability-scores`, `ability-scores-take-2`). **Grappler** (2024) is +1 to Strength or Dexterity.
4. **Skilled** is a proficiency grant of three skills a take. **Magic Initiate** is two `spell` grants: two cantrips, and one level 1 spell that is always prepared and cast once a long rest, with the casting stat picked from Intelligence, Wisdom or Charisma.
5. The other 10 feats of SRD 5.2.1 and Grappler of SRD 5.1 stay manual; `buildEntities` gives 0 problems for both rulesets.
6. The quality gate is green.

#### 4. How to do it

1. Write the seven files; a file holds only `grants` or `effects`.
2. The test builds both rulesets and computes golden B as a fighter, with a fighter that gives the repeatable feats at levels 4 and 8 (as CONT-66 did).

Technical choices (ADR 002):
- **Defense and Archery are chosen as the fighter's Fighting Style**, the real path, so they need no hand-made class grant.
- **The list of Magic Initiate is the three lists together**, written as ids, because a choice has no filter for a class's list at a level (new row CONT-107).
- **Skilled offers skills only**; a pick of skills or tools is one category per grant (CONT-107).
- **The epic boons stay manual**: their cap of 30 cannot depend on the stat picked (CONT-106).

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-37.test.ts` — 15: the build (no problem; exactly seven feats mechanized; the other 10 and SRD 5.1's Grappler manual); Alert +2/+3; Defense +1 and none under another style; Archery +2 ranged, 0 melee; ASI +2 and +1/+1 over two takes, each take asked, 17 then 20; Grappler's two stats; Skilled +3 on six skills over two takes; Magic Initiate's options (24 and 48), picks by take, one use a long rest, the stat of each take (DC 12 and 11).
- Mutation: with the Alert, Skilled and Magic Initiate files removed, 9 fail.
- Control numbers worked out by hand: golden B's STR 15 plus the background's +2 is 17; proficiency +2 to level 4 and +3 from level 5; WIS 12 is +1, CHA 10 is +0, so DC 8 + modifier + 3 is 12 and 11.

#### 8. Checked against the source

Read from 5e-database `e6edf9a` (the import in `packages/content/.source`) and the entities' own text:
- Alert: "add your Proficiency Bonus to the roll". Defense: "+1 bonus to Armor Class" in armor. Archery: "+2 bonus to attack rolls you make with Ranged weapons".
- ASI: "one ability score by 2, or two ability scores by 1", "can't increase a score above 20". Grappler: "Strength or Dexterity score by 1, to a maximum of 20".
- Skilled: "any combination of three skills or tools". Magic Initiate: two cantrips of one list, a level 1 spell of the same list "always prepared", cast "once without a spell slot", back on a long rest; the stat is chosen with the feat.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Savage Attacker, Great Weapon Fighting, Two Weapon Fighting and SRD 5.1's Grappler: no effect target for a rerolled die, a die floor or advantage against a grappled creature (they stay manual).
- The epic boons: CONT-106. One list for Magic Initiate, tools for Skilled, a use per take: CONT-107.
- Where each feat comes from (origin feats of backgrounds: CONT-36; Versatile of the human: CONT-35).

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed; the goldens read the mini-packs.
- **Everything is data:** seven JSON files and a test; no engine code.
- **Missing is not broken:** a feat with picks unmade has pending choices, no error.
- **Only open content:** the files hold grants and effects, never the SRD's words.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 685 files, no fixes; `pnpm typecheck` clean; `pnpm test` 191 files, 2352 passed, 0 failed, 34.5 s (15 new). No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none.

**Found, not fixed:**
- The epic boons' cap of 30 and Truesight (new row CONT-106).
- Magic Initiate offers the three lists together, Skilled has no tools, and both takes of Magic Initiate share one use of the spell (new row CONT-107).

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-33 The Wizard's levels 1 to 5 have mechanics in both SRDs

**Hat:** The Wizard's features of levels 1 to 5 carry the grants their words give
**Depends on:** CONT-16 (the merge), CONT-23 (the `proficient` filter on skills), CONT-24 (the first mechanics files), ENG-29 (resources)
**Size:** M
**Screen:** No
**SPEC:** §6.8 (mechanics, item 2: a tracked use), §5.5 (grants); ADR 002, ADR 004, ADR 019

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/<pack>/feature/<slug>.json` — three new files (§3).
- `packages/content/test/engine-cont-33.test.ts` — new: the real built Wizard, computed.

#### 2. What is missing now

Measured on `7e30e9d` after `pnpm fetch-source`: `buildEntities('2014')` and `('2024')` have no file for any Wizard feature, so a Wizard computed from the real import has no `resources.arcaneRecovery.max`, and SRD 5.2.1's Scholar is not a choice.

#### 3. What it should look like when done

1. **Arcane Recovery** (SRD 5.1 `arcane-recovery`, SRD 5.2.1 `wizard-arcane-recovery`) is the resource `arcaneRecovery`: 1 use, back on a long rest. Level 1 to 5 all show a maximum of 1.
2. **Scholar** (SRD 5.2.1 `wizard-scholar`, level 2) is a `skill` proficiency grant of level 2 choosing one skill the character is proficient with. At level 5 with INT +3, a chosen skill totals 3 + 2 × 3 = 9; at level 4 it totals 3 + 2 × 2 = 7.
3. `buildEntities` gives 0 problems for both rulesets and the new files are mechanized.
4. The quality gate is green.

#### 4. How to do it

1. Write the three files; a file holds only `grants`.
2. The test builds both rulesets, indexes the built entities and computes a Wizard at levels 1, 2, 4 and 5.

Technical choices (ADR 002):
- **Arcane Recovery is the use only.** How many slot levels it gives back is the class table's `arcaneRecoveryLevels` (SRD 5.1) or half the level rounded up (SRD 5.2.1); choosing slots to recover has no engine path (§9).
- **Scholar reuses Bard Expertise's filter** (`type: skill`, `proficient: true`), so it offers the skills the class's own picks gave.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-33.test.ts` — 15 (5 for each edition, 5 for SRD 5.2.1's Scholar): no problem and Arcane Recovery mechanized; the maximum of 1 at levels 1, 2, 4, 5; recovery on a long rest only; no warning; Scholar's totals 9, 6, 3 at level 5 and 7 at level 4, its options (only proficient skills), not offered at level 1.
- Mutation: with the Scholar file and the SRD 5.1 Arcane Recovery file removed, 7 fail.
- Control numbers worked out by hand: INT 16 is +3; proficiency +2 to level 4 and +3 at level 5.

#### 8. Checked against the source

Read from 5e-database `e6edf9a`, the import in `packages/content/.source`:
- SRD 5.1 Arcane Recovery: "Once per day when you finish a short rest"; SRD 5.2.1: "Once you use this feature, you can't do so again until you finish a Long Rest." One use, back on a long rest in both.
- SRD 5.2.1 Scholar: "Choose one of the following skills in which you have proficiency: Arcana, History, Investigation, Medicine, Nature, or Religion. You have Expertise in the chosen skill."
- SRD 5.1 has no Scholar. The Evocation (SRD 5.1) and Evoker (SRD 5.2.1) features of levels 2 and 3 are read in §9.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Spellcasting, the spellbook and the prepared list: the class's own fields; which spells the book holds is the person's list (ADR 019).
- Ritual Adept, Memorize Spell, Evocation Savant, Potent Cantrip, Sculpt Spells (both editions): no engine path; they stay `meta.manual: true`.
- Choosing the slots Arcane Recovery gives back.
- Levels 6 to 20.

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed.
- **Everything is data:** three JSON files and a test; no engine code.
- **Missing is not broken:** a Wizard without picks has pending choices, no error, no warning.
- **Only open content:** the files hold grants, never the SRD's words.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 590 files, no fixes; `pnpm typecheck` clean; `pnpm test` 181 files, 2216 passed, 0 failed, 42.0 s (15 new). No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none.

**Found, not fixed:**
- Scholar offers every proficient skill, not only the six the SRD names: a choice's `from` is a list or a filter, not both (new row CONT-85).

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-32 The Warlock's levels 1 to 5 have mechanics in both SRDs

**Hat:** The Warlock's features of levels 1 to 5 carry the effects and grants their words give, where the engine has a path for them
**Depends on:** CONT-16 (the merge), ENG-29 (resources), ENG-32 and ENG-57 (spell grants)
**Size:** M
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.5 (grants); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/<pack>/feature/<slug>.json` — two new files for each pack (§3).
- `packages/content/test/engine-cont-32.test.ts` — new: the real built features, computed.

#### 2. What is missing now

Measured on `68cb1a0`: every Warlock feature of both builds has `meta.manual: true`. A character with Pact of the Chain has no always-prepared spell; Magical Cunning has no `resources.magicalCunning.max`.

#### 3. What it should look like when done

1. **Beguiling Influence** (SRD 5.1 `eldritch-invocation-beguiling-influence`): a `skill` proficiency grant of level 1, fixed Deception and Persuasion. At proficiency +2 each total is 2 more than without it.
2. **Pact of the Chain** (SRD 5.1 `pact-of-the-chain`): a `spell` grant, fixed `find-familiar`, always prepared.
3. **Magical Cunning** (SRD 5.2.1 `warlock-magical-cunning`): the resource `magicalCunning`, 1 use, back on a long rest only. A short rest gives back nothing.
4. **Fiend Spells** (SRD 5.2.1 `fiend-patron-fiend-spells`): two `spell` grants, always prepared: at level 3 Burning Hands, Command, Scorching Ray, Suggestion; at level 5 Fireball, Stinking Cloud. A Warlock with no subclass has none.
5. `buildEntities` gives 0 problems for both rulesets, and these 2 + 2 features are mechanized.
6. The quality gate is green.

#### 4. How to do it

1. Write the four files; each holds only `grants`.
2. The test builds both rulesets, opens the packs, and computes a Warlock at levels 1 to 5. A feature no grant of the class gives yet (invocations, the pact boon) is given by hand through the character's `feats` list.

Technical choices (ADR 002):
- **Only what the engine can run is written.** A feature whose words need a path the engine has none for stays text (§9, §11), as CONT-24 did with Divine Order.
- **Magical Cunning is the use only.** The slots it gives back are Pact Magic's, a class field (CONT-08).
- **SRD 5.2.1's invocations have no entity in the import** (the feature is one text), so SRD 5.2.1 has no invocation file to write.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-32.test.ts` — 6: Beguiling Influence's two skills with the part that gave them and +2 on each total; Pact of the Chain's spell with and without the feature; Magical Cunning at levels 1 to 5, a short rest refused as unchanged, a long rest giving it back; Fiend Spells at levels 2, 3, 5 and with no subclass; both lists of mechanized ids.
- Mutations: with the Fiend Spells and Pact of the Chain files removed 4 of 6 fail.
- Control numbers from the SRD text (§8) and the class table's proficiency bonus (+2 at levels 1 to 4).

#### 8. Checked against the source

Read from the import of 5e-database `e6edf9a` (`packages/content/.source`):
- SRD 5.1 Beguiling Influence: "You gain proficiency in the Deception and Persuasion skills."
- SRD 5.1 Pact of the Chain: "You learn the find familiar spell and can cast it as a ritual. The spell doesn't count against your number of spells known."
- SRD 5.2.1 Magical Cunning: "regain expended Pact Magic spell slots but no more than a number equal to half your maximum (round up). Once you use this feature, you can't do so again until you finish a Long Rest."
- SRD 5.2.1 Fiend Spells table: level 3 Burning Hands, Command, Scorching Ray, Suggestion; level 5 Fireball, Stinking Cloud; "you thereafter always have the listed spells prepared."
- SRD 5.1 Agonizing Blast: "add your Charisma modifier to the damage it deals on a hit" (Eldritch Blast only). `damage.spell.bonus` (ENG-55) adds to every spell, so it would be wrong here; no file written.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Agonizing Blast (SRD 5.1 Eldritch Blast; SRD 5.2.1 a chosen cantrip): a bonus to one spell's damage needs a narrower target (CONT-86).
- The spells cast at will and the ones cast once with a Pact slot: Armor of Shadows, Beast Speech, Eldritch Sight, Fiendish Vigor, Mask of Many Faces, Misty Visions, Thief of Five Fates, Mire the Mind, Sign of Ill Omen (CONT-87).
- The choice of invocations with the class table's count (CONT-88).
- Pact pieces with no path: Pact of the Blade (a weapon made on demand), Pact of the Tome (three cantrips from any list), Thirsting Blade (a second attack), Devil's Sight, Dark One's Blessing (temporary hit points on a kill), Eldritch Spear and Repelling Blast (a spell's range and push).
- Pact Magic's slots and the cantrips and spells known: the class's own fields (CONT-08). Levels 6 to 20.

#### 10. Rake check

- **Golden tests are the truth:** no golden value changed.
- **Only open content:** the files hold grants, never the SRD's words.
- **Missing is not broken:** a Warlock with no picks has no warning from these files.
- **The core names no game:** nothing in `engine` or `schema` changed.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 610 files, no fixes; `pnpm typecheck` clean; `pnpm test` 183 files, 2231 passed, 0 failed, 33.6 s (6 new, after the rebase over other rows). No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none. The row's note said Agonizing Blast would get "a narrower target or a condition for `when`". Neither exists, and adding one is engine work outside this row's hat, so it is a new row (CONT-86) and the file is not written.

**Found, not fixed:**
- Agonizing Blast, Elemental Affinity, Empowered Evocation and Potent Spellcasting each add to the damage of some spells only; `damage.spell.bonus` adds to all (CONT-86).
- A spell a grant gives is either cast with a slot or through its own uses; there is no "at will", and no "once, with a Pact slot" (CONT-87).
- Invocations are plain features no grant offers; the class table's invocation count has no consumer (CONT-88).

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-31 The Sorcerer's levels 1 to 5 have mechanics in both SRDs

**Hat:** The Sorcerer's features of levels 1 to 5 carry the effects and grants their words give
**Depends on:** CONT-16 (the merge), ENG-29 (resources), ENG-14 (hit points and AC), ENG-15 (spell DC)
**Size:** M
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.4 (effect targets), §5.5 (grants); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/<pack>/feature/<slug>.json` — seven new files (§3).
- `packages/content/test/engine-cont-31.test.ts` — new: the real built Sorcerer, computed.

#### 2. What is missing now

Measured on `68cb1a0`: no Sorcerer feature has a mechanics file, so each carries `meta.manual: true`. A computed Sorcerer has no `resources.sorceryPoints.max`, no Draconic hit points and scales, and no always-prepared Draconic Spells.

#### 3. What it should look like when done

1. **Font of Magic** (SRD 5.1 `font-of-magic`, SRD 5.2.1 `sorcerer-font-of-magic`, level 2): the resource `sorceryPoints`, `max` the class table's `sorceryPoints` column, all back on a long rest. Levels 2 to 5 give 2, 3, 4, 5; level 1 has none.
2. **Draconic Resilience** (SRD 5.1 `draconic-resilience` from level 1, SRD 5.2.1 `draconic-sorcery-draconic-resilience` from level 3): `hp.max.bonus` adds the Sorcerer level, and an `ac.formulas` candidate with no armor worn: `13 + DEX` (SRD 5.1), `10 + DEX + CHA` (SRD 5.2.1). A level 5 Sorcerer with the test scores has 32 hit points and AC 15 in both.
3. **Innate Sorcery** (SRD 5.2.1 `sorcerer-innate-sorcery`, level 1): the resource `innateSorcery`, 2 uses, a long rest gives all back; two toggled effects, `spell.dc.bonus` +1 and advantage on `roll.attack.spell`, both off by default.
4. **Sorcerous Restoration** (SRD 5.2.1 `sorcerer-sorcerous-restoration`, level 5): the resource `sorcerousRestoration`, 1 use, a long rest gives it back.
5. **Draconic Spells** (SRD 5.2.1 `draconic-sorcery-draconic-spells`): the always-prepared spells of levels 3 and 5.
6. `buildEntities` gives 0 problems for both rulesets.
7. The quality gate is green.

#### 4. How to do it

1. Write the seven files; each holds only `effects` or `grants`, with ids the import does not use (CONT-16 §11).
2. Write the test on the built entities, as CONT-23's does.

Technical choices (ADR 002):
- **The hit point bonus is the Sorcerer level in both editions.** SRD 5.1: +1 at level 1 and +1 a level; SRD 5.2.1: +3 at level 3 and +1 a level after, which is the level again.
- **The scales are an `ac.formulas` candidate with `when: '!@armor.worn'`**, so the highest of it and the module's own counts, and a shield does not stop it (ENG-14).
- **Sorcerous Restoration is a use counter only.** The regained points need an action that gives points back up to half the level; there is none (found, §11).
- **Metamagic is not written.** The options and their point costs are text; the choices are the import's.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-31.test.ts` — 17: both builds have no problem and the files are mechanized; sorcery points 2, 3, 4, 5 and none at level 1; one resource, a long rest only; hit points 32 (27 without the subclass) and AC 15 (12 without) at level 5; SRD 5.1 level 1 (8 hit points, AC 15); SRD 5.2.1 level 2 and 3; Innate Sorcery's maximum, recovery and toggles (DC 14, then 15; mode 0, then 1); Sorcerous Restoration from level 5; Draconic Spells at levels 2, 3, 5.
- Mutations: with Draconic Resilience (SRD 5.1) removed 4 fail; Innate Sorcery removed 2; Font of Magic (SRD 5.1) removed 3; Draconic Spells removed 1.
- Control numbers worked out by hand (§8) with STR 10, DEX 14, CON 12, INT 10, WIS 10, CHA 16, a d6 hit die (6 at level 1, 4 after) and proficiency +2 to level 4, +3 at level 5.

#### 8. Checked against the source

Read from 5e-database `e6edf9a` in `packages/content/.source`:
- SRD 5.1 Font of Magic: "You have 2 sorcery points... as shown in the Sorcery Points column... You regain all spent sorcery points when you finish a long rest." The table column is 2, 3, 4, 5 at levels 2 to 5.
- SRD 5.2.1 Font of Magic: the same, "regain all expended Sorcery Points when you finish a Long Rest"; the column is 0, 2, 3, 4, 5 at levels 1 to 5.
- SRD 5.1 Draconic Resilience: "hit point maximum increases by 1 and increases by 1 again whenever you gain a level... When you aren't wearing armor, your AC equals 13 + your Dexterity modifier."
- SRD 5.2.1 Draconic Resilience: "Hit Point maximum increases by 3, and it increases by 1 whenever you gain another Sorcerer level... While you aren't wearing armor, your base Armor Class equals 10 plus your Dexterity and Charisma modifiers."
- SRD 5.2.1 Innate Sorcery: "spell save DC of your Sorcerer spells increases by 1... Advantage on the attack rolls of Sorcerer spells... twice, ... regain all expended uses... Long Rest."
- SRD 5.2.1 Sorcerous Restoration: "regain expended Sorcery Points, but no more than ... half your Sorcerer level (round down). Once you use this feature, you can't do so again until you finish a Long Rest."
- SRD 5.2.1 Draconic Spells: the table gives level 3 Alter Self, Chromatic Orb, Command, Dragon's Breath; level 5 Fear, Fly.
- SRD 5.1 Sorcerous Restoration is level 20, so it is not in this row.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Metamagic options and their costs, Flexible Casting (SRD 5.1: creating and converting slots), Font of Magic's slot conversions (SRD 5.2.1): no engine path yet.
- Dragon Ancestor's doubled bonus on Charisma checks with dragons, and the damage types it picks.
- Levels 6 to 20, and the other classes.

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed; the golden suites pass.
- **Everything is data:** only JSON files and a test; the engine is untouched.
- **Missing is not broken:** a Sorcerer with no picks has pending choices, no error.
- **Only open content:** the files hold effects and grants, never the SRD's words.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 631 files, no fixes; `pnpm typecheck` clean; `pnpm test` 185 files, 2270 passed, 0 failed, 40.3 s (17 new, after the rebase over CONT-29), and the speed project 2 passed. No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none.

**Found, not fixed:**
- `spell.dc.bonus` and `roll.attack.spell` are global: Innate Sorcery's +1 and advantage also reach another class's spells in a multiclass character, where the SRD says Sorcerer spells only. The toggle is off by default.
- Sorcerous Restoration has no action that gives sorcery points back, up to half the level, once a long rest; the use counter is all there is.
- Flexible Casting and Font of Magic's slot conversions have no path (creating a slot from points, a points gain from a slot). BACKLOG rows CONT-92 and CONT-93 hold this and the two above.

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

### CONT-28 The Paladin's levels 1 to 5 have mechanics in both SRDs

**Hat:** The Paladin's features of levels 1 to 5 carry the effects and grants their words give
**Depends on:** CONT-16 (the merge), CONT-64 (the `proficient` filter), CONT-23 and CONT-24 (the first mechanics files)
**Size:** M
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.3 (`UsesDef`), §5.4 (effects), §5.5 (grants); ADR 002, ADR 003

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/<pack>/feature/<slug>.json` — 7 new files for SRD 5.1 and 8 for SRD 5.2.1 (§3).
- `packages/content/test/engine-cont-28.test.ts` — new: the real built Paladin, computed.

#### 2. What is missing now

Measured on `7e30e9d`: every Paladin feature of levels 1 to 5 carries `meta.manual: true`. A built Paladin has no `resources.divineSense`, `layOnHands` or `channelDivinity`, the Defense style adds nothing to Armor Class, SRD 5.2.1's Weapon Mastery is not a choice, and neither Oath of Devotion spell list is prepared in SRD 5.2.1.

#### 3. What it should look like when done

1. **Divine Sense, SRD 5.1:** the resource `divineSense` with `max(0, 1 + @abilities.cha.mod)` uses, back on a long rest. At CHA 16 the maximum is 4, at 10 it is 1, at 8 it is 0. An action.
2. **Lay on Hands, both SRDs:** the resource `layOnHands` with `@classes.paladin.level * 5` points, back on a long rest: 5 at level 1, 10 at 2, 25 at 5. An action in SRD 5.1, a bonus action in SRD 5.2.1.
3. **Channel Divinity, SRD 5.1** (level 3): `channelDivinity`, 1 use, back on a short rest (a long rest gives back what a short one does). Sacred Weapon and Turn the Unholy are actions.
4. **Channel Divinity, SRD 5.2.1** (level 3): `channelDivinity` with `@classes.paladin.table.channelDivinityCharges` uses (2 at levels 3 to 5), a short rest gives back one, a long rest all. It is a bonus action (its Divine Sense). Sacred Weapon is `free`.
5. **Fighting Style, SRD 5.1:** the Defense option gives `+1` to `ac.bonus` while armor is worn (`when @armor.worn`); the Dueling option gives `+2` to `damage.weapon.melee.bonus` behind a switch that starts off ("One melee weapon in one hand, no other weapon").
6. **Fighting Style, SRD 5.2.1** (level 2): a choice of one feat of the category `fightingStyle` (4 feats).
7. **Weapon Mastery, SRD 5.2.1** (level 1): a `mastery` proficiency choice of 2 from the weapons the character is proficient with (38 for a Paladin).
8. **Paladin's Smite** (level 2) and **Faithful Steed** (level 5), SRD 5.2.1: Divine Smite and Find Steed always prepared with their own `uses` (1, back on a long rest): the resources `paladinsSmite` and `faithfulSteed`.
9. **Oath of Devotion Spells, SRD 5.2.1:** Protection from Evil and Good and Shield of Faith at level 3, Aid and Zone of Truth at level 5, always prepared. (SRD 5.1's list is already on the subclass.)
10. `buildEntities` gives 0 problems for both rulesets.
11. The quality gate is green.

#### 4. How to do it

1. Write the files; a file holds only `activation`, `effects` or `grants`, with ids the import does not use (CONT-16 §11).
2. The test builds both rulesets and computes a Paladin of each edition at the levels that change a number.

Technical choices (ADR 002):
- **Channel Divinity of SRD 5.1 lists a short rest only**, as CONT-24's file does: a long rest triggers the short rest's recovery too (`rests.ts`).
- **The 2024 maximum reads the class table**, not a literal 2, so level 11's third use needs no new file.
- **Divine Sense's maximum has a floor of 0**: the SRD's "1 + Charisma modifier" has no minimum, and a negative maximum is no count.
- **Dueling is a switch**, because "one melee weapon in one hand and no other weapon" is a fact about what is held and no number says it. Off, it shows 0.
- **The two SRD 5.1 style files are shared with the Fighter and the Ranger.** They are written here because the Paladin's choice offers them; another row writes an option no row has written.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-28.test.ts` — 17 (9 for SRD 5.1, 8 for SRD 5.2.1): the build has no problem; Divine Sense at CHA 16, 8, 10 and its recovery; Lay on Hands at levels 1, 2, 5 and its recovery; Channel Divinity at levels 1 to 5 and its rest; the oath's spells at levels 2, 3, 5 in both editions; Defense (+1, only the Defense pick, with the part that gave it); Dueling off and on; the weapon mastery offer (38) and two picks; the fighting style feats at level 2; Divine Smite and Find Steed and their free uses; the activations; the mechanized ids.
- Mutations: with the Defense file removed 2 fail; with SRD 5.2.1's weapon mastery file removed 2 fail; with SRD 5.2.1's Channel Divinity file removed 2 fail.
- Control numbers worked out by hand from the SRD text (§8) and the class table, with the test's Charisma set to 16, 8 and 10 (the dwarf and the background give none; the test checks the score).

#### 8. Checked against the source

Read from the import of 5e-database `e6edf9a` (the pinned source) in `packages/content/.source`:
- SRD 5.1 Divine Sense: "a number of times equal to 1 + your Charisma modifier. When you finish a long rest, you regain all expended uses."
- SRD 5.1 Lay on Hands: "a total number of hit points equal to your paladin level x 5"; SRD 5.2.1: "five times your Paladin level", as a Bonus Action. Both: "replenishes when you take a long rest".
- SRD 5.1 Channel Divinity: "You must then finish a short or long rest to use your Channel Divinity again." SRD 5.2.1: "twice. You regain one of its expended uses when you finish a Short Rest, and you regain all expended uses when you finish a Long Rest"; the class table's `channelDivinityCharges` is 0, 0, then 2 (measured from the import).
- Defense: "While you are wearing armor, you gain a +1 bonus to AC." Dueling: "+2 bonus to damage rolls with that weapon".
- SRD 5.2.1 Paladin's Smite: "always have the Divine Smite spell prepared... cast it without expending a spell slot... finish a Long Rest"; Faithful Steed: the same for Find Steed.
- SRD 5.2.1 Oath of Devotion Spells (level 3: Protection from Evil and Good, Shield of Faith; level 5: Aid, Zone of Truth). The source's text misspells "Shield of Faith" as "Shielf"; the spell is `srd-2024:spell/shield-of-faith`.
- SRD 5.1's Devotion subclass already has its spells (`domain-spells-3`, `-5`): Protection from Evil and Good and Sanctuary; Lesser Restoration and Zone of Truth. A test pins them.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Extra Attack (CONT-89, found first by CONT-29); Sacred Weapon's bonus to one weapon, Divine Smite's damage, Great Weapon Fighting and Protection (CONT-94); Blessed Warrior (CONT-95); Divine Health (CONT-96).
- Spellcasting, Sacred Oath, the subclass, Ability Score Improvement: the class's own fields and grants (CONT-08).
- Levels 6 to 20.
- The other classes: CONT-22, 26 to 33.

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed; the golden suites still pass.
- **Everything is data / the core names no game:** no engine code changed. The keys in the files are fifth-edition content.
- **Missing is not broken:** a Paladin without picks has pending choices, no error.
- **Only open content:** the files hold effects and grants, never the SRD's words.
- **Manual overrides win / `compute()` is pure:** nothing in their path changed.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 647 files, no fixes; `pnpm typecheck` clean; `pnpm test` 186 files, 2287 passed, 0 failed, 34.6 s (17 new, after the rebase over CONT-31). No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none.

**What the other mechanics rows can rely on:**
- `fighting-style-defense.json` and `fighting-style-dueling.json` (SRD 5.1) exist; the Fighter and the Ranger offer the same entities.
- A `spell` grant with `key` and `uses` is a free cast with its own resource (`paladinsSmite`, `faithfulSteed`); a class table's number reads as `@classes.<key>.table.<column>`.
- A weapon mastery choice is a `proficiency` grant of the category `mastery` with the filter `{ type: 'item', category: 'weapon', proficient: true }` on the feature, not the class.
- A Paladin feature with no file stays `meta.manual: true`: Divine Smite, Spellcasting, Sacred Oath, Oath Spells, Divine Health, Ability Score Improvement, Extra Attack (SRD 5.1); Spellcasting, Subclass, Ability Score Improvement, Extra Attack (SRD 5.2.1); Great Weapon Fighting and Protection (SRD 5.1 styles). CONT-60 marks them.

**Found, not fixed:** CONT-94 (one weapon's bonus, a hit that spends a slot, two styles), CONT-95 (Blessed Warrior), CONT-96 (Divine Health); Extra Attack is CONT-89, found first by CONT-29.

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-26 The Fighter's levels 1 to 5 have mechanics in both SRDs

**Hat:** The Fighter's features of levels 1 to 5 carry the effects and grants their words give
**Depends on:** CONT-16 (the merge), CONT-64 (the `proficient` filter), CONT-28 (the SRD 5.1 style files it shares the shape of)
**Size:** S
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.3 (`UsesDef`), §5.4 (effects), §5.5 (grants); ADR 002, ADR 003

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/<pack>/feature/<slug>.json` — 6 new files for SRD 5.1 and 6 for SRD 5.2.1 (§3).
- `packages/content/test/engine-cont-26.test.ts` — new: the real built Fighter, computed.

#### 2. What is missing now

Measured on `e3bf62e`: every Fighter feature of levels 1 to 5 carries `meta.manual: true`, except what the hand-written fixtures of golden B and B4 (ENG-10) hold in the mini-packs. A built Fighter has no `resources.secondWind` or `actionSurge`, no weapon mastery choice, and the three Fighter style options of SRD 5.1 and the Champion's Improved Critical do nothing.

#### 3. What it should look like when done

1. **Second Wind, SRD 5.1:** the resource `secondWind`, 1 use, back on a short rest (a long rest gives back what a short one does). A bonus action.
2. **Second Wind, SRD 5.2.1:** `secondWind` with `@classes.fighter.table.secondWindUses` uses (2 at levels 1 to 3, 3 at 4 and 5), a short rest gives back one, a long rest all. A bonus action.
3. **Action Surge, both SRDs** (level 2): `actionSurge`, 1 use, back on a short rest. SRD 5.1 reads its maximum from `@classes.fighter.table.actionSurges`. A free activation.
4. **Fighting Style, SRD 5.1:** the Archery option gives `+2` to `attack.weapon.ranged.bonus`; Defense gives `+1` to `ac.bonus` while armor is worn; Dueling gives `+2` to `damage.weapon.melee.bonus` behind a switch that starts off.
5. **Fighting Style, SRD 5.2.1** (level 1): a choice of one feat of the category `fightingStyle` (4 feats).
6. **Weapon Mastery, SRD 5.2.1:** a `mastery` choice of 3 from the weapons the character is proficient with (38) at level 1, and one more at level 4.
7. **Improved Critical, both SRDs** (the Champion, level 3): `crit.range` at most 19.
8. **Remarkable Athlete, SRD 5.2.1** (the Champion, level 3): advantage on initiative and on Strength (Athletics) checks.
9. `buildEntities` gives 0 problems for both rulesets.
10. The quality gate is green.

#### 4. How to do it

1. Write the files; a file holds only `activation`, `effects` or `grants`, with ids the mini-pack's fixtures already use, so golden B and B4 name the same choice keys.
2. The test builds both rulesets and computes a Fighter of each edition at the levels that change a number.

Technical choices (ADR 002):
- **SRD 5.1's Fighter style files are their own.** The import names them `fighter-fighting-style-*`; CONT-28's Defense and Dueling files are the Paladin's entities, so the Fighter's three are copies of the same effects.
- **Weapon Mastery follows the fixture's grant ids** (`kinds`, `kinds-4`) and the Paladin's filter (`proficient: true`). Levels 10 and 16 add a kind each and are beyond this row.
- **Action Surge of SRD 5.2.1 has a literal 1:** the class table has no column for it and level 17's second use is beyond this row.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-26.test.ts` — 13 (6 for SRD 5.1, 7 for SRD 5.2.1): Second Wind at levels 1 to 5 and its rests; Action Surge at levels 1 to 5, its rest and its activation; Defense (+1, only that pick, with the part that gave it); Archery and Dueling (off, then on); the Champion's critical range at levels 2 and 3, with and without the subclass; the style feats at level 1; the weapon mastery offer (38) at levels 1, 3 and 4 and four picks; Remarkable Athlete's two advantages and an unaffected skill; the mechanized ids.
- Mutations: with SRD 5.1's Defense file removed 2 fail; with SRD 5.2.1's Second Wind file removed 2 fail; with SRD 5.2.1's Improved Critical file removed 2 fail.
- Control numbers from the SRD text (§8) and the class table; the 38 weapons counted from the source's equipment file.

#### 8. Checked against the source

Read from the import of 5e-database `e6edf9a` (the pinned source):
- SRD 5.1 Second Wind: "a bonus action to regain hit points equal to 1d10 + your fighter level. Once you use this feature, you must finish a short or long rest". SRD 5.2.1: "twice. You regain one expended use when you finish a Short Rest, and you regain all expended uses when you finish a Long Rest"; the table's `second_wind_uses` is 2, 2, 2, 3, 3 (measured).
- Action Surge: "you must finish a short or long rest" (SRD 5.1) and "a Short or Long Rest" (SRD 5.2.1); SRD 5.1's table `action_surges` is 0 at level 1 and 1 at levels 2 to 5 (measured).
- Weapon Mastery: three kinds; the table's `weapon_mastery` is 3, 3, 3, 4, 4 (measured).
- Improved Critical: "critical hit on a roll of 19 or 20" (both). Remarkable Athlete (SRD 5.2.1): "Advantage on Initiative rolls and Strength (Athletics) checks". SRD 5.1's Remarkable Athlete is level 7, beyond this row.
- Defense, Dueling, Archery: the same wording as CONT-28 §8, and "+2 bonus to attack rolls you make with ranged weapons".
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Extra Attack (CONT-89); Great Weapon Fighting and Protection (CONT-94); Two-Weapon Fighting (CONT-91).
- Second Wind's healing, Tactical Mind, Tactical Shift and Remarkable Athlete's move (CONT-97).
- Fighter Subclass, Martial Archetype, Ability Score Improvement: the class's own fields and grants (CONT-08).
- Weapon Mastery's kinds at levels 10 and 16; Action Surge's second use; Indomitable and levels 6 to 20.
- The other classes: CONT-22, 27, 30, 32, 33.

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed; the golden suites still pass.
- **Everything is data / the core names no game:** no engine code changed.
- **Missing is not broken:** a Fighter without picks has pending choices, no error.
- **Only open content:** the files hold effects and grants, never the SRD's words.
- **Manual overrides win / `compute()` is pure:** nothing in their path changed.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 660 files, no fixes; `pnpm typecheck` clean; `pnpm test` 187 files, 2300 passed, 0 failed, 36.8 s (13 new). No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none.

**What the other mechanics rows can rely on:**
- A feature file can reuse the mini-pack fixture's grant ids, so a golden character's choice keys still match the built entity.
- A Fighter feature with no file stays `meta.manual: true`: Fighting Style options Great Weapon Fighting, Protection and Two-Weapon Fighting, Martial Archetype, Ability Score Improvement, Extra Attack (SRD 5.1); Tactical Mind, Subclass, Ability Score Improvement, Extra Attack, Tactical Shift (SRD 5.2.1). CONT-60 marks them.

**Found, not fixed:** CONT-97 (Second Wind's heal, Tactical Mind's die, a move that does not provoke). Not checked here: whether SRD 5.2.1's Improved Critical also reaches Unarmed Strikes through `crit.range`.

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-27 The Monk's levels 1 to 5 have mechanics in both SRDs

**Hat:** The Monk's features of levels 1 to 5 carry the effects and grants their words give
**Depends on:** CONT-16 (the merge), CONT-22 (the armor paths `@armor.worn` and `@shield` in a file's `when`)
**Size:** S
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.3 (`UsesDef`), §5.4 (effects), §5.5 (grants); ADR 002, ADR 003

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/<pack>/feature/<slug>.json` — 8 new files for SRD 5.1 and 6 for SRD 5.2.1 (§3).
- `packages/content/test/engine-cont-27.test.ts` — new: the real built Monk, computed.

#### 2. What is missing now

Measured on the pulled `main`: every Monk feature of levels 1 to 5 carries `meta.manual: true`. A built Monk has no `resources.ki` or `resources.focusPoints`, no Unarmored Defense formula in `ac.formulas`, and no Unarmored Movement in `speed.walk`.

#### 3. What it should look like when done

1. **The pool, both SRDs** (level 2): SRD 5.1 `ki` with `@classes.monk.table.kiPoints` points, SRD 5.2.1 `focusPoints` with `@classes.monk.table.focusPoints` (2, 3, 4, 5 at levels 2 to 5). A short rest and a long rest each give back all of it.
2. **Unarmored Defense, both SRDs:** the formula `10 + @abilities.dex.mod + @abilities.wis.mod` joins `ac.formulas` while no armor is worn and no shield is carried. At Dex 14 and Wis 16 the Armor Class is 15.
3. **Unarmored Movement, both SRDs** (level 2): the table's column (`unarmoredMovement` in SRD 5.1, `unarmoredMovementBonus` in SRD 5.2.1; 10 at levels 2 to 5) added to `speed.walk.bonus` with the same limit.
4. **Uncanny Metabolism, SRD 5.2.1** (level 2): `uncannyMetabolism`, 1 use, back on a long rest.
5. **Activations:** Flurry of Blows, Patient Defense, Step of the Wind (SRD 5.1) are bonus actions; Deflect Missiles, Slow Fall (SRD 5.1) and Deflect Attacks, Slow Fall (SRD 5.2.1) are reactions.
6. `buildEntities` gives 0 problems for both rulesets.
7. The quality gate is green.

#### 4. How to do it

1. Write the files; a file holds only `activation`, `effects` or `grants`.
2. The test builds both rulesets and computes a Monk of each edition at the levels that change a number.

Technical choices (ADR 002):
- **One pool shape for both editions:** the same recovery (short and long rest, all), under each edition's own key and column.
- **The "no armor, no shield" limit is `!@armor.worn && !@shield`**, as the SRD words it for all three features.
- **Uncanny Metabolism's use is a literal 1**, as in CONT-26: the class table has no column for it.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-27.test.ts` — 11 (4 per edition, 3 shared): the pool at levels 1 to 5 and its rests; Unarmored Defense (15, with the part that gave it, off with a shield and in chain mail's 16); Unarmored Movement (+10 from level 2, none with a shield or armor); Uncanny Metabolism and its long-rest-only recovery; the activations; the mechanized ids.
- Mutations: with SRD 5.1's Unarmored Defense file removed 2 fail; with SRD 5.2.1's Monk's Focus file removed 3 fail; with SRD 5.2.1's Unarmored Movement file removed 2 fail.
- Control numbers worked out by hand from the SRD text (§8) and the class tables: 10 + 2 + 3 = 15 for Dex 14 and Wis 16; the pool 2, 3, 4, 5.

#### 8. Checked against the source

Read from the import of 5e-database `e6edf9a` (the pinned source):
- SRD 5.1 Unarmored Defense: "while you are wearing no armor and not wielding a shield, your AC equals 10 + your Dexterity modifier + your Wisdom modifier". SRD 5.2.1: "While you aren't wearing armor or wielding a Shield, your base Armor Class equals 10 plus your Dexterity and Wisdom modifiers."
- SRD 5.1 Ki: "When you spend a ki point, it is unavailable until you finish a short or long rest"; the table's `ki_points` is 0, 2, 3, 4, 5 (measured). SRD 5.2.1 Monk's Focus: "until you finish a Short or Long Rest, at the end of which you regain all your expended points"; `focus_points` is 0, 2, 3, 4, 5 (measured).
- Unarmored Movement: "speed increases by 10 feet while you are not wearing armor or wielding a shield" (both); the tables' column is 0, 10, 10, 10, 10 (measured).
- Uncanny Metabolism: "Once you use this feature, you can't use it again until you finish a Long Rest."
- Flurry of Blows, Patient Defense, Step of the Wind: "as a bonus action"; Deflect Missiles, Deflect Attacks, Slow Fall: "use your reaction" / "take a Reaction".
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Martial Arts (die, Dexterity for unarmed strikes, the bonus strike) and Extra Attack (CONT-89).
- Spending a point for Flurry of Blows, Patient Defense, Step of the Wind, Stunning Strike, Deflect: the action that spends a point is the sheet's.
- The damage reduction of Deflect Missiles and Deflect Attacks, the fall reduction of Slow Fall, Uncanny Metabolism's heal.
- Open Hand Technique, Monastic Tradition, Subclass, Ability Score Improvement: the class's own fields and subclass rows.
- Levels 6 to 20; Stunning Strike (a spend and a save, no number on the sheet).
- The other classes: CONT-30, 32, 33.

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed; the golden suites still pass.
- **Everything is data / the core names no game:** no engine code changed.
- **Missing is not broken:** a Monk with no files for a feature stays `meta.manual: true`, no error.
- **Only open content:** the files hold effects and grants, never the SRD's words.
- **Manual overrides win / `compute()` is pure:** nothing in their path changed.

#### 11. What came out of it

**Gate:** `pnpm lint` 692 files, no fixes; `pnpm typecheck` clean; `pnpm test` 191 files, 2348 passed, 0 failed, 49.0 s (11 new), plus the speed project 2 passed. No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none.

**What the other mechanics rows can rely on:**
- A feature limited to "no armor and no shield" is `!@armor.worn && !@shield`.
- A Monk feature with no file stays `meta.manual: true`: Martial Arts, Open Hand Technique, Monastic Tradition, Deflect Missiles' reduction, Ability Score Improvement, Extra Attack, Stunning Strike, Monk's subclass fields (SRD 5.2.1: Martial Arts, Deflect Attacks' reduction, Subclass, Ability Score Improvement, Extra Attack, Stunning Strike, Open Hand Technique). CONT-60 marks them.

**Found, not fixed:** a SRD 5.2.1 Monk carrying only a shield has Armor Class 12 (10 + Dexterity 2), so the shield adds nothing. The cause was not investigated; the likely one is the engine's rule for a shield without proficiency, which is not this row's. A new BACKLOG row, CONT-105, asks for the check.

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-22 The Barbarian's levels 1 to 5 have mechanics in both SRDs

**Hat:** The Barbarian's features of levels 1 to 5 carry the effects and grants their words give
**Depends on:** CONT-16 (the merge), CONT-05 (the mastery filter's `tag`), CONT-23 (the first mechanics files)
**Size:** S
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.3 (`UsesDef`), §5.4 (effects), §5.5 (grants); ADR 002, ADR 003

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/<pack>/feature/<slug>.json` — 5 new files for SRD 5.1 and 6 for SRD 5.2.1 (§3).
- `packages/content/test/engine-cont-22.test.ts` — new: the real built Barbarian, computed.

#### 2. What is missing now

Measured on `a31c97f`: every Barbarian feature of levels 1 to 5 carries `meta.manual: true`. A built Barbarian has no `resources.rage`, no resistance, no Unarmored Defense formula in `ac.formulas`, no Fast Movement in `speed.walk`, and SRD 5.2.1's Weapon Mastery is not a choice.

#### 3. What it should look like when done

1. **Rage, both SRDs:** the resource `rage` with `@classes.barbarian.table.rageCount` uses (2, 2, 3, 3, 3 at levels 1 to 5). A bonus action. SRD 5.1 gives them back on a long rest; SRD 5.2.1 gives one back on a short rest and all on a long rest.
2. **Rage's benefits, both SRDs**, behind one switch "Rage active" (off): resistance to bludgeoning, piercing and slashing; `@classes.barbarian.table.rageDamageBonus` (2) to `damage.weapon.melee.bonus`; advantage on Strength checks and Strength saves. Each effect applies only while no heavy armor is worn.
3. **Unarmored Defense, both SRDs:** the formula `10 + @abilities.dex.mod + @abilities.con.mod` joins `ac.formulas` while no armor is worn. At Dex 14 and Con 16 the Armor Class is 15, and 17 with a shield.
4. **Reckless Attack, both SRDs** (level 2): advantage on melee weapon attack rolls behind a switch, off.
5. **Danger Sense** (level 2): SRD 5.1, advantage on Dexterity saves as a situational effect ("against effects you can see; not while blinded, deafened or incapacitated"); SRD 5.2.1, advantage on Dexterity saves unless the character has the Incapacitated condition.
6. **Fast Movement, both SRDs** (level 5): +10 to `speed.walk` while no heavy armor is worn.
7. **Weapon Mastery, SRD 5.2.1** (level 1): a `mastery` proficiency choice of 2 from the melee weapons (28), and one more from level 4.
8. `buildEntities` gives 0 problems for both rulesets.
9. The quality gate is green.

#### 4. How to do it

1. Write the files; a file holds only `activation`, `effects` or `grants`, with ids the import does not use (CONT-16 §11).
2. The test builds both rulesets and computes a Barbarian of each edition at the levels that change a number.

Technical choices (ADR 002):
- **Rage is a switch, not a state.** No path says "raging" and Rage's duration is a table's words; the switch is the same shape as Innate Sorcery's (CONT-31). Off, it shows nothing.
- **The rage's damage and Reckless Attack's advantage read the weapon kind `melee`, not "using Strength".** No effect target says which stat an attack used; the switch's label says "Strength attacks", and a finesse weapon used with Dexterity is the person's to leave off. The row below the line (CONT-99) lets an effect say it.
- **Danger Sense of SRD 5.1 is situational**, because "effects that you can see" is a fact about the effect, not about the character. SRD 5.2.1's has no such clause, so it applies by itself and `when` reads the Incapacitated condition's level.
- **The 2024 mastery count is two grants:** `kinds` (2) and `more-kinds` (1, from level 4), because a choice's `count` is a number, not a column. The class table's `weaponMastery` (2, 3 at level 4) is the source of both.
- **The mastery filter does not say `proficient`:** the Barbarian is proficient with every Simple and Martial weapon, and the SRD words the choice as "Simple or Martial Melee weapons".

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-22.test.ts` — 20 (11 for SRD 5.1, 9 for SRD 5.2.1): the test's scores; Rage's uses at levels 1 to 5 and its recovery in both editions; nothing while the switch is off; the three resistances, +2 damage and Strength advantage with it on; nothing in heavy armor; Unarmored Defense (15, 17 with a shield, the armor's own number in armor, with the part that gave it); Fast Movement (+10 at level 5, none in chain mail); Reckless Attack; Danger Sense in both editions, with the Incapacitated condition; the weapon mastery offer (28) and two picks, the third pick from level 4; the activations; the mechanized ids.
- Mutations: with SRD 5.1's Unarmored Defense file removed 2 fail; with SRD 5.2.1's Rage file removed 4 fail; with SRD 5.2.1's Weapon Mastery file removed 1 fails.
- Control numbers worked out by hand from the SRD text (§8) and the class table: 10 + 2 + 3 = 15; the test's scores are checked (Dexterity 14; Constitution 16 is a base 14 and the hill dwarf's +2 in SRD 5.1, a base 15 and the human's +1 in SRD 5.2.1); 10 simple and 18 martial melee weapons make 28.

#### 8. Checked against the source

Read from the import of 5e-database `e6edf9a` (the pinned source) in `packages/content/.source`:
- SRD 5.1 Rage: "If you aren't wearing heavy armor" (advantage on Strength checks and saves, +2 damage with a Strength melee weapon attack, resistance to bludgeoning, piercing and slashing); "You may rage 2 times at 1st level, 3 at 3rd"; "you must finish a Long Rest before you can rage again". The class table's `rageCount` is 2, 2, 3, 3, 3 and `rageDamageBonus` 2 at levels 1 to 5 (measured from the import).
- SRD 5.2.1 Rage: "if you aren't wearing Heavy armor", a Bonus Action; "You regain one expended use when you finish a Short Rest, and you regain all expended uses when you finish a Long Rest". Its table gives the same `rageCount` and `rageDamageBonus`, and `weaponMastery` 2, 2, 2, 3, 3.
- Unarmored Defense: "While you are not wearing any armor, your Armor Class equals 10 + your Dexterity modifier + your Constitution modifier. You can use a shield and still gain this benefit." (SRD 5.2.1: "base Armor Class equals 10 plus your Dexterity and Constitution modifiers".)
- Reckless Attack: "advantage on melee weapon attack rolls using Strength" (SRD 5.2.1: "Advantage on attack rolls using Strength").
- Danger Sense: SRD 5.1 "advantage on Dexterity saving throws against effects that you can see ... you can't be blinded, deafened, or incapacitated"; SRD 5.2.1 "Advantage on Dexterity saving throws unless you have the Incapacitated condition".
- Fast Movement: "speed increases by 10 feet while you aren't wearing heavy armor" (both).
- SRD 5.2.1 Weapon Mastery: "two kinds of Simple or Martial Melee weapons of your choice".
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Extra Attack (CONT-89).
- Primal Knowledge (SRD 5.2.1, level 3): its skill choice and the Strength check while raging (CONT-98).
- Rage's and Reckless Attack's "using Strength", and the advantage Reckless Attack gives to attacks against the Barbarian (CONT-99).
- Primal Path / Subclass, Path of the Berserker (Frenzy), Ability Score Improvement: the class's own fields and grants (CONT-08) and the subclass rows.
- Rage's end conditions, its extension and its ban on spells; a use of Rage is not spent when the switch is turned on (the action that spends a use is the sheet's).
- Levels 6 to 20; SRD 5.1's level 20 `rageCount` is the import's 9999 for "Unlimited" and is left as it is.
- The other classes: CONT-27, 30, 32, 33.

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed; the golden suites still pass.
- **Everything is data / the core names no game:** no engine code changed. The keys in the files are fifth-edition content.
- **Missing is not broken:** a Barbarian without picks has pending choices, no error.
- **Only open content:** the files hold effects and grants, never the SRD's words.
- **Manual overrides win / `compute()` is pure:** nothing in their path changed.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 672 files, no fixes; `pnpm typecheck` clean; `pnpm test` 188 files, 2320 passed, 0 failed, 31.1 s (20 new, after the rebase over CONT-26). No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none.

**What the other mechanics rows can rely on:**
- A d20 test's mode reads from `checks.<stat>.mode`, `abilities.<stat>.saveMode` and `attacks.<weapon>.mode`, not from the `roll.*` target; untrained heavy armor gives disadvantage to Strength and Dexterity tests, so a test that reads a mode sets the gear.
- A feature can add a damage resistance behind a switch: `defenses.resist` with `append` of a damage type's key, one effect for each type, the same switch label on all of them.
- A choice's filter `{ type: 'item', category: 'weapon', tag: 'melee' }` finds the 28 melee weapons of both packs.
- A Barbarian feature with no file stays `meta.manual: true`: Primal Path, Ability Score Improvement, Extra Attack, Frenzy (SRD 5.1); Primal Knowledge, Subclass, Ability Score Improvement, Extra Attack (SRD 5.2.1). CONT-60 marks them.

**Found, not fixed:** CONT-98 (Primal Knowledge), CONT-99 (an effect limited to Strength attacks, and advantage against the character); Extra Attack is CONT-89.

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-43 The Spells topic lists its spells by level with filters

**Hat:** The Spells topic fills its file in the library.
**Depends on:** CONT-18, CONT-19
**Size:** M
**Screen:** Yes — board `Library` in `docs/design/mockups/`; its row in `docs/design/BRIEF.md` Part 5 (P7)
**SPEC:** §7.3; ADR 012 item 3; ADR 013 item 5

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/topics/spells.ts` — fills the empty file of CONT-03 with `topic`. `apps/web/src/locales/en/libSpells.json` — its text. `library/topic.ts`, `library/list.ts` and `pages/LibraryPage.tsx` — one small change each, so a filter can give several values (§4).

#### 2. What is missing now

`topics/spells.ts` exports nothing. The Spells list is one flat A–Z list with a default icon, no marks and no filters: `def.groupings`, `def.markers` and `def.filters` are all undefined, and `defaultGroup(topicDef('spells'))` is `none`.

#### 3. What it should look like when done

1. The list opens grouped by level: "Cantrips", then "Level 1", "Level 2" and on, in level order.
2. A card has its school's icon (eight schools, one icon each, a default for any other), the school as its second line, and the marks V S M C R it carries.
3. A legend explains the five marks.
4. Filter has level, school, class, casting time, concentration, ritual and components (SPEC §7.3). A class or a component is many values, and a spell matches any of them.
5. Group can take the school, Sort can take the level.
6. The window's type line reads "Cantrip, Evocation", "Level 3, Evocation" or "Level 1, Divination (ritual)".
7. Nothing reads the edition: each ruleset has its own entries (ADR 013 item 5).

#### 4. How to do it

1. `TopicFilter.of` may return one value, a list or nothing; `filterValues(filter, entity)` in `topic.ts` makes it a list, and `list.ts` and the filter sheet call it.
2. `spells.ts` reads the spell's `level`, `school`, `castingTime`, `components`, `concentration`, `ritual` and `classes`.
3. The text is keys of `libSpells`. A school or a class is named by its key (`school.evocation`), the type line nests it with `$t(school.{{school}})`.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The Library at Spells, 360×800, dark and light. States as CONT-18 made them. New English keys: `level.*`, `school.*`, `class.*`, `time.*`, `typeLine.*`, `marker.*`, `group.*`, `sort.level`, `filter.*`, `answer.*` in `libSpells`.

#### 7. Tests

- `apps/web/test/cont-43-spells.test.ts` — four made-up spells (Fire Bolt, Detect Magic, Shield, Fireball): the headings and their order, the marks of each, the icons, the second and type lines, each filter's result, each value's English name, an entry that is not a spell.
- `apps/web/e2e/library-spells.spec.ts` — the page over the built-in mini-pack's Bless and Cure Wounds: the heading, the schools, the marks, the legend, no horizontal overflow at 360 px; filters in the address.
- `library-list.test.ts` — the Spells topic now opens grouped by level; the magic items topic still opens with none.
- Control numbers from: the SRD spell lines named in the test, and the two spells in `packages/content/src/packs/srd-2014.ts`.

#### 8. Checked against the source

Bless: level 1, enchantment, V S M, concentration, classes Cleric and Paladin; Cure Wounds: level 1, evocation, V S, no concentration, Bard, Cleric, Druid, Paladin, Ranger — both read from the pack file. No `[ПРОВЕРИТЬ]` here.

#### 9. Not in this ticket

- The window's properties box (range, components, duration): CONT-100.
- The packs' own names for a school or a class: CONT-101.
- Who can cast a spell in each ruleset: CONT-44.
- The real SRD spells: the app carries the mini-packs until CONT-61.

#### 10. Rake check

- **No look in a component, no visible literal:** the file holds keys and icons only; lint and `no-visible-literals` pass.
- **Everything is data:** no school or class is hardcoded in the page; the eight icons are a table in the topic file.
- **Ruleset checks:** none; no `if (ruleset …)`.
- **Missing is not broken:** an entry that is not a spell gives nothing; an unknown school gets the default icon.
- **Stored units, ids, golden values:** untouched.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 674 files, no fixes; `pnpm typecheck` clean; `pnpm test` 189 files, 2331 passed, 0 failed, 36.6 s, coverage statements 98.98 % (4379/4424), lines 99.79 % (3824/3832); `pnpm e2e` 121 passed, 0 failed, 1.7 min. Screenshots (`spells-dark.png`, `spells-light.png`, 360×800) were sent in the chat; they are not committed.

**Decisions (ADR 002):**
- A filter can have several values, because a spell has many classes and components; this changed `TopicFilter.of`, which is the one departure from "a row edits only its own file". The change is backwards compatible: the one-value form still works.
- A school and a class are read by key from `libSpells`, because a topic's `of(entity)` cannot reach the packs' `spellSchool` and `class` entities (CONT-101).
- A spell's type line was filled; the properties box was not (CONT-100), because it needs the range's area, a material's text and cost, and each duration kind.

**Differences from the row:** none.

**Found, not fixed:** CONT-100 (the properties box) and CONT-101 (the packs' names for a school or class).

### CONT-53 Quick rules show their topics as cards

**Hat:** The Quick rules page lists its topics as cards under a search field
**Depends on:** CONT-03 (the frame), CONT-15 and CONT-73 (the topics and rules in the packs), CONT-17 (search)
**Size:** M
**Screen:** Yes — `V3-QuickRules` in `docs/design/mockups/`, P17 in `docs/design/BRIEF.md` Part 5
**SPEC:** §9 (search); ADR 013 item 18

---

#### 1. Where the code lives

**Main file:** `apps/web/src/pages/QuickRulesPage.tsx` — changes: from the empty frame to the page.
- `apps/web/src/quickRules/topics.ts` — new: the pure part (the cards, the search, the addresses).
- `apps/web/src/locales/en/quickRules.json` — the page's text.
- `apps/web/test/quick-rules.test.tsx`, `apps/web/e2e/quick-rules.spec.ts` — new.
- `apps/web/test/phase3-frames.test.tsx`, `apps/web/e2e/navigation.spec.ts` — Quick rules leaves their "empty frame" lists, as the library did in CONT-18.

#### 2. What is missing now

Measured on `e3bf62e`: `QuickRulesPage` is 10 lines: the title and the back arrow, nothing else.

#### 3. What it should look like when done

1. Top to bottom: the title, a search field (placeholder "Search every rule", 44 px or more tall), then one card for each topic, showing its name and a chevron.
2. A card is one topic key, whichever packs carry it, in the order the packs first list it. Both rulesets have the same 17 topics, so the list has 17 cards, not 34.
3. A card opens `?topic=<key>`. CONT-54 reads that address and draws the window.
4. A search (`q` in the address) replaces the topics with the rules whose name matches, best match first, each card with the rule's name, source badge and "in <topic>"; it opens `?topic=<key>&rule=<id>`. A count and a "No rule is named" line show.
5. With no topic in any installed pack, the page says "No rules are installed yet."
6. No horizontal scroll at 360 px.

#### 4. How to do it

`topics.ts` has `topicCards(packs)`, `ruleHits(packs, query)` (the engine's `search` over the rules' names, CONT-17), `topicHref` and `ruleHref`. The page reads `installedPacks()`, draws cards with `Part name="card"`, and keeps the search in the address with `replace`, as the library page does. The browser's own clear button of a search field is hidden, so only the page's own shows.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Quick rules from the player page. States: topics (cards), searching with results, searching with none, no rules installed. Keys in `quickRules`: `title`, `search`, `clearSearch`, `topics`, `noTopics`, `count`, `noResults`, `inTopic`.

#### 7. Tests

- `apps/web/test/quick-rules.test.tsx` — 7: one card per key in first-seen order, none without topics (the built-in packs), search by name with its topic and pack, case and prefix, the addresses, the page's empty and no-result lines.
- `apps/web/e2e/quick-rules.spec.ts` — 2: title, back link, field height, empty line, no overflow, screenshots; a search in the address and its clear button.
- Control numbers from: the invented packs in the test (names made up, not rules text).

#### 8. Checked against the source

ADR 013 item 18: "the title and a search field; topics as cards". Board `V3-QuickRules`: title, field "Search every rule", cards with a name and a chevron, no icon or count. Nothing else to check.

#### 9. Not in this ticket

- The topic's window and the rule's window: CONT-54.
- Bookmarks from a window: CONT-55.
- Terms in rule text as links: CONT-42.

#### 10. Rake check

- **No look in a component:** the cards and the field are `Part`s; sizes are tokens.
- **No string literal in a component:** every visible string is an `quickRules` key.
- **Everything is data:** topic names and order come from the packs' `ruleTopic` entities.
- **Missing is not broken:** a rule whose topic is not in the packs shows the topic's key; no topic gives the empty line.
- **No rules text:** the tests use invented names.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 675 files, no fixes; `pnpm typecheck` clean; `pnpm test` 189 files, 2326 passed, 0 failed, 36.2 s (after the rebase over CONT-22 and CONT-26); `pnpm e2e` 121 passed, 0 failed, 1.7 min.

**Differences from §3:** none. The cards could not be shown in `pnpm e2e` as the mini-packs of SHEET-08 carry no `ruleTopic` (their entity counts are asserted by 6 tests); the e2e shows the empty line, and the cards were screenshotted once with 15 topics and one rule added by hand to the pack in a scratch edit, reverted before the commit.

**Decisions (ADR 002):** a card is one topic key across editions; a search lists rules, never topics; the source badge shows only on a search result, since a topic card has no one source.

**Found, not fixed:** the library page's search field (`LibraryPage.tsx`) shows two clear buttons in Chromium, the browser's and its own; this page hides the browser's. Written as CONT-102.

**Changelog:** one line.

---

### CONT-45 The Classes topic opens a class with its level table

**Hat:** A class's window shows its level table
**Depends on:** CONT-18 (the list), CONT-19 (the window)
**Size:** M
**Screen:** Yes — no `Classes` board exists in `V3-*`; the window follows `V3-Entry` (BRIEF P7, ADR 012 item 4, ADR 013); `V2-Classes` is a sample list only
**SPEC:** §3, §7.3; ADR 012 items 1 and 4, ADR 013 (a class is one entry per ruleset)

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/windows/ClassWindow.tsx` — the part under the window's text (changes: it was empty).
- `apps/web/src/library/class-table.ts` — new, pure: the columns and rows of a class's table, and its subclasses.
- `apps/web/src/library/topics/classes.ts` — the topic: second line, type line, properties box, `extra`.
- `apps/web/src/library/topic.ts`, `windows/EntryWindow.tsx` — `TopicDef.extra` (a topic's own part under the text) and a second argument of `properties` (the entries of the entry's pack, to name abilities).
- `apps/web/src/systems.ts` — `proficiencyBonusAt`, the facade over the module's rule.
- `locales/en/libClasses.json`, `libClass.json` — the texts.

#### 2. What is missing now

Measured on `e3bf62e`: the Classes topic lists its cards, and a card's window shows only the name, badge and text. `topics/classes.ts` and `ClassWindow.tsx` export nothing.

#### 3. What it should look like when done

1. A class's card has the second line "d8 hit die".
2. The window's type line is "Class, d8 hit die"; its box holds Hit die, Primary ability (when the class has it), Saving throws, Subclass level and Spellcasting (when it casts), with the abilities named from the entry's own pack ("Wisdom, Charisma").
3. Under the text: the subclasses the class has in its own pack and ruleset, or "This class has no subclass in its source."
4. Under them, the level table: 20 rows; Level (fixed at the left), Proficiency bonus, Features (the names of that level's `entity` grants, a dash for none, "Missing: <id>" for an entry the pack lacks), the class's own columns, and its spellcasting columns.
5. Spellcasting columns: cantrips known, spells known, prepared (only when the class gives it as a list), and one "Slots, level N" per spell level the class reaches; a pact class has "Spell slots" and "Slot level" instead. A zero is a dash.
6. The table scrolls sideways inside its box; the page never does (`scrollWidth` 360).

#### 4. How to do it

1. `classTableOf(class, packEntities)` builds the columns from the class's data only: own columns are the `levels[].table` keys in first-seen order, their headers the camelCase split into words.
2. The proficiency bonus is the module's rule, through the facade.
3. `ClassWindow` draws a native `table` with `th scope`, in a `card` part with `overflow-x-auto`; the level column is `sticky`.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

At 360×800, dark and light: the window of §3; screenshots were sent in the chat. States: a class with no subclass; a feature the pack lacks. Keys: `libClasses.*`, `libClass.*`.

#### 7. Tests

- `apps/web/test/library-classes.test.tsx` — 16: what the topic lists; the card's line, type line and box; the 20 rows and proficiency bonus (+2, +3 at 5, +4 at 9, +5 at 13, +6 at 17); the Fighter's own columns; feature names; the Cleric's and the Paladin's slot columns; the Wizard's prepared column; a pact class; a missing feature; the subclasses; the window's markup.
- `apps/web/e2e/library-classes.spec.ts` — 3, Chromium 360×800: the Cleric's window; the table scrolling inside its box with the level in view; a 2024 card and its own columns.
- Control numbers from: the mini-pack files' own values (SHEET-08), read by hand (the Cleric's slots at level 3 are 4 and 2, at level 20 4, 3, 3, 3, 3, 2, 2, 1, 1; the Fighter's Weapon Mastery is 6 at level 16; the Wizard's 2024 prepared spells are 4, 9 and 22 at levels 1, 5 and 20).

#### 8. Checked against the source

Nothing to check: no rules fact is used beyond the proficiency bonus the module already computes (`proficiencyBonus`, tested in ENG).

#### 9. Not in this ticket

- A subclass's own window, and links from a word to an entry: CONT-42.
- Features' texts inside the table: they are in the feature entries, which the library lists with CONT-61's real packs.
- Which spells a class can cast: CONT-44 shows it from the spell's side.

#### 10. Rake check

- **Everything is data:** no class, column or spell level is named in code; columns come from the class's data.
- **Rules in `engine` or `content`:** the one rule used, the proficiency bonus, comes from the module through `systems.ts`.
- **No look in a component, no visible literal:** parts, tokens and i18n keys only; lint passes.
- **Missing is not broken:** a missing feature reads "Missing: <id>".

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 650 files, no fixes; `pnpm typecheck` clean; `pnpm test` 187 files, 2303 passed, 0 failed, 47.8 s, then speed 2 passed; coverage statements 98.98 % (4379/4424), lines 99.79 % (3824/3832); `pnpm e2e` 122 passed, 0 failed, 1.9 min. Screenshots (`class-dark.png`, `class-light.png`, 360×800) were sent in the chat; they are not committed.

**Decisions (ADR 002):**
- The mockup folder has no `Classes` board, so the window follows `V3-Entry` and the table is the usual level table of a rulebook.
- A column's header is its key split into words ("secondWindUses" → "Second Wind Uses"); no pack has a title field for a column yet.
- The subclasses are a plain list; they are not links until CONT-42.

**Differences from the row:** none.

**Found, not fixed:**
- A class's columns have no title of their own in the schema, so a header like "Rage Damage" depends on the key's spelling; a title field would let a pack word it.
- The built-in packs carry no class text yet (CONT-61), so the window's text part says "no full text".

**Changelog:** one line.

---

### CONT-35 The 2024 species have mechanics

**Hat:** The SRD 5.2.1 species and lineages carry the effects, resources and spells their words give
**Depends on:** CONT-16 (the merge), CONT-63 (`abilityFrom`), ENG-57 (a spell grant's `uses` and `key`), ENG-64 (`inspiration.longRest`), ENG-10 (the 2024 fixtures), SHEET-66 (an effect sets the size)
**Size:** S
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.3 (`UsesDef`), §5.4 (effects), §5.5 (grants); ADR 002, ADR 003, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/srd-2024/feature/<slug>.json` — 32 new files; and `packages/content/mechanics/srd-2024/lineage/<slug>.json` — 8 new files (§3).
- `packages/content/test/engine-cont-35.test.ts` — new: the real built species, computed.

#### 2. What is missing now

Measured on `65a7c8b`: every species trait and lineage of SRD 5.2.1 carries `meta.manual: true`. Golden B's human has no `inspiration.longRest`, a built Dwarf has no `defenses.resist.poison` and no hit points for Dwarven Toughness, a built Dragonborn has no `resources.breathWeapon`, a Wood Elf's speed is 30, and no lineage has a spell grant.

#### 3. What it should look like when done

1. **Uses "a number of times equal to your Proficiency Bonus"** are a `resource` with `max` `@prof`: Breath Weapon (long rest), Stonecunning (long), Giant Ancestry (long, one resource for the six boons), Adrenaline Rush (short or long, all back). Proficiency bonus 2 at levels 1 to 4, 3 at level 5.
2. **Once between rests:** Draconic Flight and Large Form (a resource of 1 from level 5), Relentless Endurance (1). All back on a long rest.
3. **Resistances** are `defenses.resist` appends: the five Draconic Damage Resistances (acid, cold, fire, lightning, poison), Dwarven Resilience (poison), the three Fiendish resistances (fire, necrotic, poison).
4. **Dwarven Toughness:** `hp.max.bonus` add `@level`. **Gnomish Cunning:** advantage on the Intelligence, Wisdom and Charisma saves. **Resourceful:** `add 1` on `inspiration.longRest`.
5. **Advantage that depends on the thing saved against** (Brave, Dwarven Resilience, Fey Ancestry: a condition; Powerful Build: ending a grapple) is a `situational` effect: a hint and a switch in the roll dialog, never a standing mode.
6. **Large Form** (from level 5, behind a switch "Large Form active"): size Large, +10 feet of Speed, advantage on Strength checks.
7. **Versatile:** an `entity` grant choosing 1 feat of the category `origin`.
8. **Lineages' spells:** each lineage carries its cantrips as `spell` grants and its level 3 and level 5 spells as `spell` grants with `alwaysPrepared`, `uses` 1 back on a long rest and a `key` (`drowFaerieFire` and so on); the Forest Gnome's Speak with Animals has `@prof` uses. The casting stat is `abilityFrom` `int`, `wis`, `cha`. The Wood Elf lineage has `speed.walk` 35.
9. Golden B, and every other golden, compute as before.

#### 4. How to do it

1. Read the species and lineage entities the import built (CONT-09) and the text of each trait.
2. Write one mechanics file for each trait with a rule and for each lineage with spells.
3. Test the built pack with a fighter of golden B put into each species.

Technical choices (ADR 002):
- **The spells are on the lineage, not on the "You know the spell X" features.** CONT-63 asks for one casting-stat pick for each entity. Each spell feature is its own entity and is shared (Darkness is in two lineages), so the person would be asked three times. On the lineage entity the pick is asked once.
- **Thaumaturgy is on the Fiendish lineages too.** Otherworldly Presence says the spell uses the Fiendish Legacy's stat; on the lineage, one pick covers both. The feature keeps its words.
- **Giant Ancestry's six boons share one key,** `giantAncestry`; the person has one.
- **High Elf's Prestidigitation** is given fixed; the swap on a long rest is not modelled (§9).

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/engine-cont-35.test.ts` — 23: the pack builds with no problem and its spells exist; for each species the numbers of §3 at the levels the SRD gives.
- Control numbers from: the SRD 5.2.1 text of each trait (§8), golden B's proficiency bonus (SPEC §6.7), worked out by hand: Dwarven Toughness is 1, 3 and 5 hit points more than the human at levels 1, 3 and 5.

#### 8. Checked against the source

SRD 5.2.1, "Character Species", read from the imported trait texts: the traits above say "a number of times equal to your Proficiency Bonus" (Breath Weapon, Stonecunning, Giant Ancestry, Adrenaline Rush, Gnomish Lineage's Forest Gnome); the lineages' level 3 and 5 spells are "cast once without a spell slot, back on a Long Rest". Nothing marked `[ПРОВЕРИТЬ]` applies.

#### 9. Not in this ticket

- Darkvision, Tremorsense, Draconic Flight's Fly Speed and Powerful Build's carrying capacity: no path holds them (new rows, §11).
- Replacing the High Elf's cantrip on a long rest (§11).
- The SRD 5.1 races: CONT-34.
- What each action does (Breath Weapon's damage, Giant Ancestry's boons, Adrenaline Rush's temporary hit points): CONT-97's kind of row.

#### 10. Rake check

- **Everything is data:** files only; no species named in code.
- **Missing is not broken:** a spell the pack lacks would be a problem of the build, which has none.
- **Licensing:** the words of the SRD are the imported text; the files carry numbers and ids only.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 721 files, no fixes; `pnpm typecheck` clean; `pnpm test` 192 files, 2376 passed, 0 failed, 32.6 s, then speed 2 passed; coverage statements 98.98 % (4379/4424), lines 99.79 % (3824/3832). `pnpm e2e` not run: `apps/web` is not touched. The tests of `engine-cont-35.test.ts`: 23 passed.

**Differences from §3:** none. Every file merged with no build problem on the first run.

**Decisions (ADR 002):** the four in §4.

**Found, not fixed** (rows in `BACKLOG.md`):
- No path holds a sense, a Fly Speed or a carrying capacity, so Darkvision (every species but the human, halfling and goliath; 120 feet for the Drow, Dwarf and Orc), Stonecunning's Tremorsense, Draconic Flight's Fly Speed and Powerful Build's capacity stay words. The Wood Elf's Druidcraft has no feature of its own in the import; it is a grant on the lineage. CONT-103.
- The High Elf's Prestidigitation is fixed; the swap for another Wizard cantrip after a long rest has no way to be said. CONT-104.

**Changelog:** one line.

---

### CONT-34 The 2014 races have mechanics

**Hat:** The races' and subraces' traits of SRD 5.1 carry the effects, resources and spells their words give
**Depends on:** CONT-16 (the merge), CONT-09 (the traits as features), ENG-57 (a spell grant's own uses)
**Size:** S
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.3 (`UsesDef`), §5.4 (effects), §5.5 (grants); ADR 002, ADR 003

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/srd-2014/feature/<slug>.json` — 21 new files (§3).
- `packages/content/test/engine-cont-34.test.ts` — new: the real built races, computed.

#### 2. What is missing now

Measured on `65a7c8b` (after the pull): every trait of the nine races and four subraces carries only its words, apart from the grants the import made from the source's structure (proficiencies, languages, the trait lists). A built Hill Dwarf has no `hp.max.bonus`, a Tiefling has no Infernal Legacy spells and no resistance to fire, a Dragonborn has no Breath Weapon resource and no resistance to the damage type of its ancestry.

#### 3. What it should look like when done

1. **Dwarven Resilience:** poison resistance, and advantage on saves against poison as a situational effect on `roll.save.all`.
2. **Dwarven Toughness** (Hill Dwarf): `hp.max.bonus` adds `@level`.
3. **Fey Ancestry, Brave:** a situational advantage on `roll.save.all` ("Against being charmed", "Against being frightened"). **Gnome Cunning:** the same on the Intelligence, Wisdom and Charisma saves ("Against magic").
4. **Hellish Resistance:** fire resistance. **Draconic Ancestry** (10 options): resistance to the damage type of the dragon, as the source's `damage_type` names it.
5. **Relentless Endurance:** the resource `relentlessEndurance`, 1 use, back on a long rest.
6. **Breath Weapon:** the resource `breathWeapon`, 1 use, back on a short rest (a long rest gives back what a short one does). An action.
7. **Infernal Legacy:** Thaumaturgy from level 1; Hellish Rebuke from level 3 and Darkness from level 5, each its own `spell` grant with Charisma, 1 use and a long-rest recovery.
8. **High Elf Cantrip:** a choice of 1 of the source's 14 cantrips, cast with Intelligence.
9. Darkvision has no file (§11); no built race gives a warning on its sheet.
10. `buildEntities` gives 0 problems. The quality gate is green.

#### 4. How to do it

1. Write the files; a file holds only `activation`, `effects` or `grants`, reusing the mini-pack's ids (`srd-2014:feature/…`).
2. The test builds SRD 5.1 and computes golden A's person with the species swapped, so the grants' choice keys stay the ones golden A already uses.

Technical choices (ADR 002):
- **A race's trait is a feature, so its file is `feature/<slug>.json`;** the subraces need none: their only mechanics are in their traits.
- **The draconic ancestry's resistance sits on each of the ten `draconic-ancestry-<color>` features,** the options the person picks; the shared `damage-resistance` feature has no file, because it names no damage type.
- **The Hill Dwarf's hit points read `@level`** (the character's whole level), as the Draconic Sorcerer's read `@classes.sorcerer.level` for its class.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-34.test.ts` — 32: the merge and its mechanized list; no warning on 7 built races at level 5; Darkvision left bare; Dwarven Resilience and Dwarven Toughness at levels 1, 3 and 5 (and a dwarf with no subrace); the three situational saves; Hellish Resistance and the ten ancestries (the one type, and no other); Relentless Endurance and Breath Weapon with their rests and the action; Infernal Legacy at levels 1 to 5, its keys and a long rest; the High Elf cantrip's 14 options and its pick.
- Mutations: with `dwarven-toughness.json` removed 2 fail; with `infernal-legacy.json` removed 3 fail; with `draconic-ancestry-red.json` removed 2 fail.
- Control numbers from the SRD text (§8) and from the source's traits file.

#### 8. Checked against the source

Read from 5e-database `e6edf9a` (the pinned source), `2014/5e-SRD-Traits.json`:
- Dwarven Resilience: "advantage on saving throws against poison, and you have resistance against poison damage". Dwarven Toughness: "hit point maximum increases by 1, and it increases by 1 every time you gain a level". Fey Ancestry: "advantage on saving throws against being charmed". Brave: "advantage on saving throw against being frightened". Gnome Cunning: "advantage on all Intelligence, Wisdom, and Charisma saving throws against magic". Hellish Resistance: "resistance to fire damage".
- Relentless Endurance: "you cannot use this feature again until you finish a long rest". Breath Weapon: "can't use it again until you complete a short or long rest" (the trait's `usage` is `per rest`, 1).
- Infernal Legacy: thaumaturgy; "When you reach 3rd level … hellish rebuke … as a 2nd-level spell once … a long rest"; "5th level … darkness … once … a long rest. Charisma is your spellcasting ability". The three spells exist in `2014/5e-SRD-Spells.json`.
- Draconic ancestry: each `draconic-ancestry-<color>`'s `trait_specific.damage_type` — black acid, blue lightning, brass fire, bronze lightning, copper acid, gold fire, green poison, red fire, silver cold, white cold (measured).
- High Elf Cantrip: `trait_specific.spell_options` lists 14 cantrips; "Intelligence is your spellcasting ability for it".
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Darkvision's range: no path computes it (§11, CONT-103).
- Stonecunning and Artificer's Lore (a doubled proficiency on a check about one thing, CONT-109); the Tinker's tools proficiency (CONT-108).
- Lucky, Savage Attacks, Halfling Nimbleness, Naturally Stealthy, Trance: effects with no rule the engine computes; they stay `meta.manual: true` (CONT-60 marks them).
- Breath Weapon's damage, save and area; Hellish Rebuke's 2nd level; Dwarven Combat Training and Elf Weapon Training are already grants of the import.
- The 2024 species: CONT-35.

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed; the golden suites still pass.
- **Everything is data / the core names no game:** no engine code changed; the files hold keys, not code.
- **Missing is not broken:** a Dragonborn with no ancestry has no resistance and no error; the High Elf's cantrip is a pending choice.
- **Only open content:** the files hold effects, resources and grants, never the SRD's words.
- **Manual overrides win / `compute()` is pure:** nothing in their path changed.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 757 files, no fixes; `pnpm typecheck` clean; `pnpm test` 194 files, 2419 passed, 0 failed, 44.5 s (32 new). No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** Darkvision has no file. SPEC §5.4 lists `senses.<kind>` as a derived path, but the engine computes none: a file with `max 60` on `senses.darkvision` made every dwarf, elf, gnome, half-elf, half-orc and tiefling sheet carry the warning `noTarget` ("which the character has no value for; it is not applied"), measured. The test keeps the warnings of seven built races at none, so a file added before the path exists fails it.

**What the other mechanics rows can rely on:**
- A trait of a race that has no file stays `meta.manual: true`: Darkvision, Stonecunning, Dwarven Combat Training (a grant only), Tool Proficiency, Keen Senses, Trance, Elf Weapon Training, Extra Language, Lucky, Halfling Nimbleness, Naturally Stealthy, Draconic Ancestry (the choice), Damage Resistance, Artificer's Lore, Tinker, Skill Versatility, Menacing, Savage Attacks.
- A situational advantage on `roll.save.all` is an effect with `situational` and no toggle, as Danger Sense's.

**Found, not fixed:** CONT-103 (Darkvision's path, a row CONT-35 had already added), CONT-108 (Tinker's tools are in the source and no grant), CONT-109 (a doubled proficiency on a check about one thing).

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-30 The Rogue's levels 1 to 5 have mechanics in both SRDs

**Hat:** The Rogue's features of levels 1 to 5 carry the grants and timings their words give
**Depends on:** CONT-16 (the merge), CONT-05 and CONT-64 (the `proficient` filter), CONT-23 (the Expertise files)
**Size:** S
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.4 (effects), §5.5 (grants); ADR 002, ADR 003

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/<pack>/feature/<slug>.json` — 4 new files for SRD 5.1 and 7 for SRD 5.2.1 (§3).
- `packages/content/test/engine-cont-30.test.ts` — new: the real built Rogue, computed.

#### 2. What is missing now

Measured on `65a7c8b`: every Rogue feature of levels 1 to 5 carries `meta.manual: true`. A built Rogue has no Expertise pick, SRD 5.2.1's Weapon Mastery and Thieves' Cant are not choices, and no feature says when it is used.

#### 3. What it should look like when done

1. **Expertise, both SRDs** (level 1): a choice of 2 from the skills the character is proficient with, doubling the bonus. At +2 Stealth is 2 + 2 × 2 = 6, at +3 it is 8.
2. **Weapon Mastery, SRD 5.2.1** (level 1): a `mastery` choice of 2 from the weapons the Rogue is proficient with (19), with no later grant.
3. **Thieves' Cant, SRD 5.2.1** (level 1): the language `thievesCant` and a choice of one more language.
4. **Steady Aim, SRD 5.2.1** (level 3): advantage on the next attack roll behind a switch, off at first; a bonus action.
5. **Activations, both SRDs:** Sneak Attack `oncePerTurn`, Cunning Action `bonus`, Uncanny Dodge `reaction`.
6. `buildEntities` gives 0 problems for both rulesets.
7. The quality gate is green.

#### 4. How to do it

1. Write the files; a file holds only `activation`, `effects` or `grants`.
2. The test builds both rulesets and computes a Rogue of each edition at the levels that change a number.

Technical choices (ADR 002):
- **The mastery filter says `proficient: true`**, as the Fighter's, Paladin's and Ranger's do: the SRD words the choice "with which you have proficiency", and CONT-64 reads it through the module's `proficientWith`.
- **Sneak Attack is a timing only.** An effect's `damage.weapon.*.bonus` is a flat number, and the extra dice depend on a condition (CONT-110).
- **Expertise offers skills only** in SRD 5.1 as well; the Thieves' Tools alternative is CONT-111.
- **Steady Aim is a switch on `roll.attack.all`**: "your next attack roll" is any attack. The Speed 0 that follows has no path (CONT-110).
- **Thieves' Cant (SRD 5.2.1) is a fixed language and a free choice.** The choice's filter cannot leave `thievesCant` out, so a person may pick it twice; the pick adds nothing the second time.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-30.test.ts` — 16 (6 for each edition and 4 for SRD 5.2.1 alone): the build has no problem and every file is mechanized; Expertise at levels 1 and 5 (6 and 8 for the chosen skills, 4 and 2 for Acrobatics and Perception at level 1, the proficiency part 2 and 1); Expertise offers only the proficient skills; the three activations; Thieves' Cant and its language pick; the mastery offer (19) and two picks, with one choice at level 5; Steady Aim off, on, and absent at level 2.
- Mutations: with SRD 5.2.1's Weapon Mastery file removed 3 fail; with SRD 5.1's Expertise file removed 4 fail; with Steady Aim removed 2 fail; with Thieves' Cant removed 2 fail.
- Control numbers worked out by hand from the SRD text (§8) and the class lists: Dexterity 14 is +2; the 14 Simple weapons (10 melee and 4 ranged) and the 5 Martial ones the class lists make 19.

#### 8. Checked against the source

Read from the import of 5e-database `e6edf9a` (the pinned source) in `packages/content/.source`:
- SRD 5.1 Expertise: "choose two of your skill proficiencies, or one of your skill proficiencies and your proficiency with thieves' tools"; the second pick is at 6th level. SRD 5.2.1: "Expertise in two of your skill proficiencies of your choice", two more at level 6.
- SRD 5.2.1 Weapon Mastery: "two kinds of weapons of your choice with which you have proficiency". The class table has no mastery column. The class lists Simple weapons, Hand crossbows, Rapiers, Scimitars, Shortswords and Whips.
- SRD 5.2.1 Thieves' Cant: "You know Thieves' Cant and one other language of your choice". The 2024 language list has `thieves-cant`; the 2014 list has none.
- Steady Aim: "As a Bonus Action, you give yourself Advantage on your next attack roll on the current turn ... your Speed is 0 until the end of the current turn".
- Sneak Attack "Once per turn"; Cunning Action "Bonus Action" (SRD 5.1 "a bonus action on each of your turns"); Uncanny Dodge "Reaction". The class table's Sneak Attack is `sneakAttackDiceCount` 1, 1, 2, 2, 3 with value 6 (measured from the import).
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Sneak Attack's dice, Cunning Strike, Uncanny Dodge's halving, Steady Aim's Speed 0 (CONT-110).
- Expertise in Thieves' Tools, and SRD 5.1's Thieves' Cant language (CONT-111).
- Expertise at level 6: its second pick could repeat a skill that already has Expertise (CONT-90).
- Roguish Archetype / Rogue Subclass, Ability Score Improvement; the Thief's features.
- Levels 6 to 20.
- The other classes: CONT-27.

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed; the golden suites still pass.
- **Everything is data / the core names no game:** no engine code changed.
- **Missing is not broken:** a Rogue without picks has pending choices, no error.
- **Only open content:** the files hold grants, effects and timings, never the SRD's words.
- **Manual overrides win / `compute()` is pure:** nothing in their path changed.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 777 files, no fixes; `pnpm typecheck` clean; `pnpm test` 196 files, 2450 passed, 0 failed, 37.7 s (16 new, after the rebase over CONT-34). No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none. The first run of the build refused `thieves-cant` as a language key; the pack's keys are camelCase (`thievesCant`).

**What the other mechanics rows can rely on:**
- A weapon mastery choice for "weapons with which you have proficiency" is `{ type: 'item', category: 'weapon', proficient: true }`; for the Rogue it offers 19.
- A language the pack lists with a hyphen in its source index has a camelCase key.
- A Rogue feature with no file stays `meta.manual: true`: Thieves' Cant, Roguish Archetype, Ability Score Improvement (SRD 5.1); Cunning Strike, Rogue Subclass, Ability Score Improvement (SRD 5.2.1). CONT-60 marks them.

**Found, not fixed:** CONT-110 (extra damage dice, Cunning Strike, halving, Speed 0), CONT-111 (an Expertise choice over a skill or a tool; SRD 5.1's Thieves' Cant language).

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-41 The device keeps the search index

**Hat:** The device keeps the search index
**Depends on:** CONT-02, CONT-17, SHEET-09
**Size:** S
**Screen:** No
**SPEC:** §9 (search), §11 (Dexie tables); ADR 014 items 4 and 13

---

#### 1. Where the code lives

**Main file:** `apps/web/src/content/entityIndex.ts` — new. `apps/web/src/db/db.ts` — `EntityIndexRow` gets its fields. `apps/web/src/main.tsx` — calls the sync at start.

#### 2. What is missing now

`entityIndex` (CONT-02) exists and is empty: nothing writes it.

#### 3. What it should look like when done

1. After start, `entityIndex` holds one row per entity of every pack in use: 86 for `srd-2014`, 78 for `srd-2024` (SHEET-08 §7).
2. A row has `id`, `packId`, `packVersion`, `type`, `ruleset`, `key` (when the entity has one), `name` and `aliases` in both languages.
3. A pack whose version changed, or whose rows are fewer or more than its entities, is dropped and written again; a pack that has not changed is not touched.
4. The rows of a pack no longer in use are dropped.
5. `loadSearchIndex` builds CONT-17's search index from the stored rows alone.

#### 4. How to do it

`syncEntityIndex(packs)` runs in one Dexie transaction: group the stored rows by `packId`, drop packs not in use, rewrite stale ones with `bulkPut`. `main.tsx` calls it after `startPacks()`; a failure is logged and never blocks the app (SPEC §8.2).

#### 5. Stored data

The row shape grows. No Dexie version bump: CONT-02 fixed the table's indexes (`packId`, `type`) and a row field is not indexed; the table is empty before this row, so no stored row has the old shape.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `apps/web/test/entity-index.test.ts` — the rows, aliases, the sync (fill, keep, rewrite one pack, drop), the search over stored rows.
- `apps/web/e2e/storage.spec.ts` — Chromium holds `{ srd-2014: 86, srd-2024: 78 }` after start.
- Control numbers from: SHEET-08 §7 (86 and 78); the first entry of `srd-2014`, `srd-2014:ability/str`, read from the pack file.

#### 8. Checked against the source

Nothing to check.

#### 9. Not in this ticket

- The library's search keeps building its index in memory from the entries it lists (CONT-17); moving it onto the stored rows comes with the screen rows that need it.
- Words as links in text: CONT-42.

#### 10. Rake check

- **Ids are stable:** a row is keyed by the entity's id.
- **No telemetry, no external requests:** IndexedDB only.
- **Missing is not broken:** a failed sync is logged; the app starts.
- **Everything is data:** `type` and `ruleset` are read from the entity, never listed in code.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 779 files, no fixes; `pnpm typecheck` clean; `pnpm test` 197 files, 2457 passed, 0 failed (72 s with lint and typecheck); `pnpm e2e` 127 passed, 0 failed, 1.9 min.

**Differences from §3:** none. `storage.test.ts` wrote three rows with the old shape; they got the new fields.

**Found, not fixed:** nothing.

**Changelog:** nothing; no person can see the change.

---

---

### CONT-40 The conditions have mechanics

**Hat:** The conditions of both SRDs carry the effects and grants their words give, where the engine has a path for them
**Depends on:** CONT-16 (the merge), ENG-61 (recovery), ENG-34 (roll modes), SHEET-15 (defenses)
**Size:** S
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.4 (effects), §6.7 golden D; ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/srd-2014/condition/<slug>.json` (12 new files) and `packages/content/mechanics/srd-2024/condition/<slug>.json` (13 new files).
- `packages/content/test/engine-cont-40.test.ts` — new: the real built conditions, computed.

#### 2. What is missing now

Measured on `1128b00` after `pnpm fetch-source`: all 15 conditions of each build carry `meta.manual: true`. A character with Restrained has speed 30 and no disadvantage on anything; Exhaustion has no `maxLevel`, no effect and no recovery, so SRD 5.2.1's golden D numbers exist only in the hand-written mini-pack.

#### 3. What it should look like when done

1. **Exhaustion, SRD 5.2.1** is `maxLevel` 6, recovery of 1 level on a long rest and on a revival, `d20.all.bonus` −2 per level and `speed.all.bonus` −5 per level: golden B at level 2 has speed 20 and every d20 test −4 (golden D).
2. **Exhaustion, SRD 5.1** is the table by level, each level adding to the ones below: 1 disadvantage on ability checks; 2 speed halved; 3 disadvantage on attack rolls and saving throws; 4 hit point maximum halved; 5 speed 0. Golden A: speed 25 → 12 at level 2, hit points 12 → 6 at level 4, speed 0 at level 5.
3. **Disadvantage on attack rolls:** Blinded, Poisoned, Prone, Restrained (both). **On ability checks:** Poisoned. **On Dexterity saves:** Restrained.
4. **Speed 0:** Grappled, Restrained, Paralyzed, Petrified, Unconscious (both); SRD 5.1 Stunned too ("can't move").
5. **Incapacitated is given by** Paralyzed, Petrified, Stunned, Unconscious (both); SRD 5.2.1 Unconscious also gives Prone.
6. **Petrified** has resistance to all 13 damage types (both); SRD 5.1 is immune to poison damage; SRD 5.2.1 is immune to the Poisoned condition.
7. **Invisible:** advantage on attack rolls (SRD 5.1); advantage on initiative (SRD 5.2.1), with advantage on attacks behind a hint. **Incapacitated** (SRD 5.2.1): disadvantage on initiative.
8. **Frightened** (both) and SRD 5.2.1 **Grappled's** attack disadvantage are hints (`situational`): the roll stays normal until the person applies them.
9. Charmed and Deafened (both) and SRD 5.1's Incapacitated stay text; `buildEntities` gives 0 problems for both rulesets.
10. The quality gate is green.

#### 4. How to do it

1. Write the 25 files; a file holds `effects`, `grants`, and for Exhaustion `maxLevel` and `recovery`.
2. The test builds both rulesets and computes golden A (2014) and golden B (2024) with the condition stored.

Technical choices (ADR 002):
- **Only what the engine can run is written** (as CONT-24 and CONT-32 did). A condition's words about attacks made *against* the creature, automatic failures and automatic critical hits have no path (§9).
- **SRD 5.1's "can't move" is speed 0** for Paralyzed, Petrified, Stunned and Unconscious; SRD 5.2.1 says "Speed 0" itself. Stunned of SRD 5.2.1 says neither, so it has none.
- **SRD 5.1's "falls prone" (Unconscious) is not a grant:** it is an event in that text, while SRD 5.2.1 says the creature has the Prone condition.
- **All 13 damage types are written one by one** for Petrified, because an effect appends one key.
- **Exhaustion's effects are the hand-written mini-pack's** (SRD 5.2.1) so the built pack and the mini-pack agree until CONT-61 swaps them.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-40.test.ts` — 27: the build (no problem; exactly these 12 + 13 mechanized; the rest manual); Exhaustion of both editions level by level; each rule of §3 once per ruleset with its negative; the three differences between the editions.
- Mutation: with Restrained, Petrified and Exhaustion (SRD 5.1) and Unconscious (SRD 5.2.1) removed, 15 fail.
- Control numbers worked out by hand: golden B speed 30 − 5 × 2 = 20, d20 −2 × 2 = −4; golden A speed 25 × ½ = 12.5, rounded down to 12; hit points 12 × ½ = 6.

#### 8. Checked against the source

Read from 5e-database `e6edf9a` (`packages/content/.source`), `5e-SRD-Conditions.json` of both rulesets:
- SRD 5.1 Exhaustion: the six-level table; "A creature suffers the effect of its current level of exhaustion as well as all lower levels"; "Finishing a long rest reduces a creature's exhaustion level by 1".
- SRD 5.2.1 Exhaustion: "reduced by 2 times your Exhaustion level", "Speed is reduced by ... 5 times", "Finishing a Long Rest removes 1 of your Exhaustion levels", "You die if your Exhaustion level is 6".
- SRD 5.1: Blinded, Poisoned, Prone and Restrained, "disadvantage on attack rolls"; Poisoned "and ability checks"; Restrained "disadvantage on Dexterity saving throws"; Invisible "the creature's attack rolls have advantage"; Petrified "resistance to all damage", "immune to poison and disease".
- SRD 5.2.1: "Speed 0. Your Speed is 0 and can't increase" (Grappled, Paralyzed, Petrified, Restrained, Unconscious); Petrified "Immunity to the Poisoned condition"; Unconscious "You have the Incapacitated and Prone conditions"; Incapacitated "Disadvantage on the roll" (initiative); Invisible "Advantage on the roll", and its attack advantage is lost against a creature that can see you.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Attack rolls made against the creature (advantage, disadvantage, the 5-foot rule), automatic critical hits, automatic failure of Strength and Dexterity saves and of sight or hearing checks: no engine path (new row CONT-112).
- Charmed, Deafened, SRD 5.1's Incapacitated: only what the creature can or cannot do, or an effect on others. Prone's crawling and standing up, Grappled's dragging: movement rules, no path.
- Immunity to disease (SRD 5.1 Petrified): the diseases have no entity.
- Where the conditions are applied from (spells, monsters): their own rows. Swapping the mini-pack's Exhaustion for the built one: CONT-61.

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed; golden D's 20 and −4 are read as the check.
- **Everything is data:** 25 JSON files and a test; no engine code.
- **Missing is not broken:** a condition with an unmade rule is text with no warning.
- **Only open content:** the files hold effects and grants, never the SRD's words.
- **Formulas never run code:** the level reads are `@conditions.exhaustion.level >= N`.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 803 files, no fixes; `pnpm typecheck` clean; `pnpm test` 197 files, 2477 passed, 0 failed, 46.7 s (27 new). No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none.

**Found, not fixed:**
- Effects on attacks made against the creature, automatic critical hits and automatic failures have no path (new row CONT-112).

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

### CONT-47 The Backgrounds topic lists its entries

**Hat:** The Backgrounds topic fills its file in the library.
**Depends on:** CONT-18, CONT-19
**Size:** S
**Screen:** Yes — board `Library` in `docs/design/mockups/`; its row in `docs/design/BRIEF.md` Part 5 (P7)
**SPEC:** §3.1, §7.3; ADR 012 item 3; ADR 013 item 5

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/topics/backgrounds.ts` — fills the empty file of CONT-03 with `topic`. `apps/web/src/locales/en/libBackgrounds.json` — its text.

#### 2. What is missing now

`topics/backgrounds.ts` exports nothing. A background card has the default icon and no second line; its window has no type line and no properties box (`def.secondLine`, `def.typeLine` and `def.properties` are undefined).

#### 3. What it should look like when done

1. A card says how many skills the background gives: "2 skills" (none when it gives no fixed skill).
2. The window's type line reads "Background".
3. The window's box lists what the grants give, in this order: ability scores (the stats the background spreads or raises), feat, feature, skills, tools, languages. A pick reads "Choose N"; fixed names and a pick read "Insight, and choose 1".
4. A name comes from the entry's own pack; a key the pack does not name shows as it is; a grant that names a missing entry adds no row.
5. Nothing reads the edition: each ruleset has its own entries (ADR 013 item 5).

#### 4. How to do it

`backgrounds.ts` reads the entry's `grants` (`proficiency`, `entity`, `abilityScore`). `properties(entity, pack)` looks up a skill or an ability by key, and a feat or a feature by id, among the entry's own pack. The card line has no pack to look in (`secondLine(entity)`), so it counts.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The Library at Backgrounds, 360×800, dark and light; a background's window. States as CONT-18 made them. New English keys in `libBackgrounds`: `secondLine`, `typeLine`, `abilities`, `feat`, `feature`, `skills`, `tools`, `languages`, `list`, `choose`, `listAndChoose`.

#### 7. Tests

- `apps/web/test/cont-47-backgrounds.test.ts` — 8: what the topic lists, the card line, the type line, a 2014 box, a 2024 box, a background with no grants, fixed names with a pick, a grant that names a missing entry.
- `apps/web/e2e/library-backgrounds.spec.ts` — 3: the two cards over the built-in mini-packs, the 2014 and the 2024 window, no horizontal overflow at 360 px.
- Control numbers from: the Acolyte and the Soldier in `packages/content/src/packs/srd-2014.ts` and `srd-2024.ts`, and made-up entries in the unit test.

#### 8. Checked against the source

The Acolyte: skills Insight and Religion, two languages to pick, the feature Shelter of the Faithful. The Soldier: Strength, Dexterity and Constitution spread as +2/+1 or +1/+1/+1, the feat Savage Attacker, skills Athletics and Intimidation, one tool to pick — all read from the pack files. No `[ПРОВЕРИТЬ]` here.

#### 9. Not in this ticket

- The real SRD entries (one in SRD 5.1, four in SRD 5.2.1): the app carries the mini-packs until CONT-61.
- Names of tools and languages: a tool is a key without an entity in the packs, so it shows as the key until a pack names it; the Soldier's tool is a pick, so it reads "Choose 1".
- Mechanics of a background's feature: CONT-36.

#### 10. Rake check

- **No look in a component, no visible literal:** the file holds keys only; lint and `no-visible-literals` pass.
- **Everything is data:** no skill, ability or feat is hardcoded; names come from the entry's pack.
- **Ruleset checks:** none; no `if (ruleset …)`.
- **Missing is not broken:** an unknown key shows as it is; a missing entry adds no row; an entry that is not a background gives nothing.
- **Stored units, ids, golden values:** untouched.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 807 files, no fixes; `pnpm typecheck` clean; `pnpm test` 2492 passed, 0 failed, 37.7 s; `pnpm e2e` 130 passed, 0 failed, 1.8 min (after the rebase over CONT-41 and CONT-40).

**Decisions (ADR 002):** the card counts skills instead of naming them, because a topic's `secondLine(entity)` has no pack to look a skill's name up in, and widening that shared signature belongs to no row of this wave. The window names them.

**Differences from the row:** none.

**Found, not fixed:** a card cannot name pack entities (skills, a feat) in its second line; a ticket that wants it changes `TopicDef.secondLine` to take the pack, as `properties` does. Written as CONT-113.

**Changelog:** one line.

---

### CONT-48 The Feats topic lists its entries

**Hat:** The Feats topic groups, shows and narrows the feats
**Depends on:** CONT-18 (the list), CONT-19 (the window)
**Size:** S
**Screen:** Yes — no `Feats` list board exists (`V3-Feats` is the picker inside character creation); the list follows `V3-Library` and the window `V3-Entry` (BRIEF P7)
**SPEC:** §3.1 (the feats of each SRD), §5.1; ADR 010 item 3, ADR 012, ADR 013

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/topics/feats.ts` — changes: it was empty.
- `apps/web/src/locales/en/libFeats.json` — the texts.
- `apps/web/test/library-feats.test.ts`, `apps/web/e2e/library-feats.spec.ts` — new.

#### 2. What is missing now

Measured on `1128b00`: `topics/feats.ts` exports nothing, so the Feats topic lists its entries in one flat list, with no category, no type line and no prerequisites.

#### 3. What it should look like when done

1. Feats are grouped by category in SPEC §3.1's order: origin, general, fighting style, epic boon; a pack's own category after them; a feat with no category (SRD 5.1's Grappler) last.
2. A card's second line is the category; the window's type line is "Origin feat", "Fighting Style feat" and so on, "Feat" with no category, "Feat, <key>" for a category the app has no text for.
3. The window's box has one "Prerequisite" row for each prerequisite (ability, level, entity, proficiency, text, feature named; an entity the pack lacks reads "Missing: <id>") and a "Repeatable" row when the feat can be taken again.
4. The list can be narrowed by category.

#### 4. How to do it

The topic file only: `groupings`, `filters`, `secondLine`, `typeLine`, `properties`. The four category keys and their order are SPEC §3.1's own list; any other key is handled as data.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

At 360×800, dark and light: the grouped list; screenshots were sent in the chat. Keys: `libFeats.*`.

#### 7. Tests

- `apps/web/test/library-feats.test.ts` — 5: what the topic lists and the groups; the order of the six places; the card line and type line; the filter; the prerequisite rows and the repeat row.
- `apps/web/e2e/library-feats.spec.ts` — 2, Chromium 360×800: the grouped list with no sideways scroll; a category in the address.
- Control values from the mini-pack file's own feats (Alert, Savage Attacker: origin; Defense: fightingStyle).

#### 8. Checked against the source

SPEC §3.1 gives the four categories of SRD 5.2.1's 17 feats (4 origin, 2 general, 4 fighting style, 7 epic boon); no other rules fact is used.

#### 9. Not in this ticket

- A feat's text and links from a word to an entry: CONT-42, CONT-61.
- The feat picker of character creation: its own row (`V3-Feats`).

#### 10. Rake check

- **Everything is data:** a category is a key on the feat; only SPEC's four have a place in the order, the rest are handled by default.
- **No ruleset checks:** nothing reads the edition.
- **No look in a component, no visible literal:** the file has keys only.
- **Missing is not broken:** a missing entity reads "Missing: <id>".

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 809 files, no fixes; `pnpm typecheck` clean; `pnpm test` 200 files, 2497 passed, 0 failed, 47.3 s, then speed 2 passed; `pnpm e2e` 129 passed, 0 failed, 2.1 min. Screenshots (`feats-dark.png`, `feats-light.png`, 360×800) were sent in the chat; they are not committed.

**Decisions (ADR 002):** "Repeatable" is a box row, not a second type line, so each line stays one key. The prerequisite rows are one per prerequisite, because a box row holds one text.

**Differences from the row:** none.

**Found, not fixed:** the built-in mini-packs hold only 3 feats and no category names for general or epic boon, so those headings come from `libFeats` keys until CONT-61's real packs.

**Changelog:** one line.

---

### CONT-46 The Species topic lists species or races by ruleset

**Hat:** Fill the Species topic's file
**Depends on:** CONT-18, CONT-19
**Size:** S
**Screen:** Yes — the Library page at the Species topic and its window (BRIEF P7, ADR 010 item 3, ADR 012)
**SPEC:** §9 (the word "Race" in 2014, "Species" in 2024), §7.5 (feet)

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/topics/species.ts` — changes (was empty since CONT-03). `apps/web/src/locales/en/libSpecies.json` — changes (was `{}`). New: `apps/web/test/cont-46-species.test.ts`, `apps/web/e2e/library-species.spec.ts`.

#### 2. What is missing now

`topics/species.ts` is `export {}`, `libSpecies.json` is `{}`. The Species topic lists the species with the defaults of `topic.ts`: one flat list, no second line, no type line, no properties box, no grouping, no filter.

#### 3. What it should look like when done

1. The list opens grouped by edition: "Races (2014)" first, then "Species (2024)". The word comes from the edition's own `terms.species` in `EDITION_RULES`, not from a test of the edition.
2. A card's second line says the sizes and the walking speed: "Medium · 25 ft.", "Medium, Small · 30 ft.".
3. The window's type line says "Race, 2014 rules" or "Species, 2024 rules".
4. The window's box lists Size, each speed the species has (walking, flying, swimming, climbing, burrowing) and the creature type when it has one.
5. Grouping by size (smallest first) and sorting by walking speed (fastest first) are offered; filters by size and by creature type narrow the list. A species with two sizes matches either; one with no creature type is shown whatever is chosen.

#### 4. How to do it

Export `topic` from the file as CONT-43 and CONT-45 do. Sizes are translated in the file, because a card's text is one key with plain values.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Library at Species, 360×800. Keys of `libSpecies`: `heading.race` "Races ({{edition}})", `heading.species` "Species ({{edition}})", `typeLine.race`, `typeLine.species`, `secondLine.sizeSpeed`, `secondLine.sizeOnly`, `group.*`, `sort.speed`, `filter.*`, `size.*`, `speed.*`, `creatureType.humanoid`, `feet`. Empty and loading states are the page's own (CONT-18).

#### 7. Tests

- `apps/web/test/cont-46-species.test.ts` — grouping, order, edition choice, second line, type line, box rows, filters.
- `apps/web/e2e/library-species.spec.ts` — the list, the Human window, the Dwarf window and `?edition=2014` over the built-in packs, with the 360 px width check.
- Control numbers from: the packs' own lines: dwarf (2014) medium, walk 25; human (2024) medium or small, walk 30, humanoid.

#### 8. Checked against the source

Nothing to check. The values are the pack files' fields; no rules text is written.

#### 9. Not in this ticket

- A species' traits and lineages in its window (they need the entries' links, CONT-42, and the entries' text, CONT-61).
- Metres for speeds: the units setting converts on screen when it is built (SPEC §7.5).
- The topic picker's label stays "Species" (ADR 010 item 3).

#### 10. Rake check

- **No look in a component / no string literal:** the file holds keys only; the no-visible-literals test passes.
- **No `if (ruleset === …)`:** the word is read from `EDITION_RULES[...].terms`.
- **Stored units are feet:** speeds are stored and shown in feet; nothing is converted.
- **Missing is not broken:** a species with no walking speed or creature type draws without that part.

#### 11. What came out of it

**Gate, 2026-12-03:** `pnpm lint` 811 files, no fixes; `pnpm typecheck` clean; `pnpm test` 201 files, 2506 passed, 0 failed, 49.8 s (9 new, after the rebase over CONT-48); `pnpm e2e` 135 passed, 0 failed, 2.2 min (3 new).

**Differences from §3:** none. The size grouping first had every size at order 0, so the sections came out by name (Medium before Small); it now follows tiny to gargantuan.

**Found, not fixed:** a species' lineages (`lineage` entities, such as the hill dwarf) are not listed by the topic and not shown in a species window; they need a row once CONT-42 and CONT-61 are in.


### CONT-51 The Conditions topic lists its entries · XS

**Hat:** The Conditions topic says how many levels a condition has
**Where:** `apps/web/src/library/topics/conditions.ts` — it was empty
**Depends on:** CONT-18 (the list), CONT-19 (the window)
**Screen:** Yes — the list follows `V3-Library` and the window `V3-Entry` (BRIEF P7); the condition's text is the window's own

**What it should look like when done:**
1. A condition with `maxLevel` says "<n> levels" ("1 level") on its card, "Condition, <n> levels" in the window's type line, and has a "Levels" row in the window's box.
2. A condition with no levels has the type line "Condition", no second line and no box.

**Tests:** `apps/web/test/library-conditions.test.ts` — 2: Exhaustion (6 levels) on the card, type line and box; a condition with no levels stays plain. `apps/web/e2e/library-conditions.spec.ts` — 1, Chromium 360×800: Exhaustion listed with "6 levels", no sideways scroll. Control values: Exhaustion's own `maxLevel: 6` in the pack file.

**What came out of it:** Gate, 2026-12-04: `pnpm lint` 811 files, no fixes; `pnpm typecheck` clean; `pnpm test` 201 files, 2499 passed, 0 failed, 43.1 s; `pnpm e2e` 133 passed, 0 failed, 2.0 min. Screenshots (`conditions-dark.png`, `conditions-light.png`, 360×800) are in the e2e output folder; they are not committed. Decision (ADR 002): the text is the window's own, so the file adds only the levels. No difference from the row.
**Found, not fixed:** the built-in packs hold one condition (Exhaustion of SRD 5.2.1) and it has no text or summary; the 2014 pack has none. The conditions and their text come with CONT-61's real packs.
**Changelog:** one line.

---

### CONT-59 The About screen shows both SRDs' attribution

**Hat:** The About screen shows the attribution of both SRDs
**Depends on:** CONT-03 (the frame), SHEET-09 (the packs' `license.attribution`)
**Size:** S
**Screen:** Yes — no board of the app's About exists (`V3-About` is the sheet's About tab); built from `SettingsPage`'s cards and BRIEF P10, frame 1 ("About (license credits, thanks to ITS Theme, support links)")
**SPEC:** §3.4, §3.5, Appendix В

---

#### 1. Where the code lives

**Main file:** `apps/web/src/pages/AboutPage.tsx` — changes: from the empty frame to the page.
- `apps/web/src/locales/en/aboutApp.json` — the page's text.
- `apps/web/test/about-app.test.tsx`, `apps/web/e2e/about.spec.ts` — new.
- `apps/web/test/phase3-frames.test.tsx` — About leaves the "empty frame" list.

#### 2. What is missing now

`AboutPage` was 9 lines: the title and the back arrow, nothing else.

#### 3. What it should look like when done

1. One card for each built-in pack (SRD 5.1, SRD 5.2.1), with the pack's title, its edition badge and the pack's `license.attribution` word for word.
2. Under each statement, the license name as a link to the license's legal text, opened by the person in a new tab (`noopener noreferrer`).
3. The line "5E compatible." and no other mention of the publisher, of the game's name or of a logo.
4. No horizontal scroll at 360 px; the back arrow goes to Settings.

#### 4. How to do it

The page reads `installedPacks()`, keeps the built-in ones and draws `license` of each. The statements are not written in the page: the packs carry them (SHEET-09), so one text has one place.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

`/about` at 360×800. Keys of `aboutApp`: `title` "About", `compatible` "5E compatible.", `licenses` "Licenses". States: the packs are built in, so the list is never empty.

#### 7. Tests

- `apps/web/test/about-app.test.tsx` — each statement appears once, equal to the SRD PDF's; one card for each pack, the two license links with `target` and `rel`; "5E compatible." present; no "Wizards" outside the statements, no game name.
- `apps/web/e2e/about.spec.ts` — both statements visible, the links, back to `settings`, `scrollWidth` 360, two screenshots.
- Control texts from: page 1 of `SRD_CC_v5.1.pdf` and of `SRD_CC_v5.2.1.pdf` (§8).

#### 8. Checked against the source

`[ПРОВЕРИТЬ]` of SPEC §3.5 and Appendix В. Read with `pdftotext -layout`, page 1, on 2026-12-03:
- SRD 5.2.1 (`https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf`, SHA-256 `8974902d…3d87`, the pin of `pin.ts`): the statement is the one in the pack and in Appendix В, with curly quotes in "SRD 5.2.1".
- SRD 5.1 (`https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1.pdf`): the statement is the one in the pack, with curly quotes.
- Both pages ask for no other attribution regarding the publisher, and allow "compatible with fifth edition" or "5E compatible".
- Difference: Appendix В writes straight quotes around "SRD 5.1" and "SRD 5.2.1"; the PDFs write curly ones. The page shows the PDFs' words.

#### 9. Not in this ticket

- A link to About from Settings, the thanks to ITS Theme and the support links: CONT-114.
- The Sources page's list of books with their licenses: CONT-57.
- `THIRD_PARTY_NOTICES.md` (MIT notices of 5e-database): not in this row.

#### 10. Rake check

- Licensing: the statements are the PDFs' words; no other mention of the publisher; no game name or logo. The test checks it.
- No visible string in a component: the title and lines are `aboutApp` keys; the statements are pack data.
- No look in a component: classes use tokens only.
- No external request: the license is a link the person opens.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` no fixes; `pnpm typecheck` clean; `pnpm test` 201 files, 2499 passed, 0 failed, 47.9 s; `pnpm e2e` 133 passed, 0 failed, 2.0 min. Screenshots (`about-dark.png`, `about-light.png`, 360×800) were sent in the chat; they are not committed.

**Differences from §3:** none.

**Decisions (ADR 002):** the page reads the statements from the packs instead of copying Appendix В, so the app has one text per SRD and the pack test (`built-in.test.ts`) guards it.

**Found, not fixed:** nothing links to `/about` — new row CONT-114 (with the thanks to ITS Theme of ADR 005 and the support links).

**Changelog:** one line.

---

### CONT-50 The Magic items topic lists its entries

**Hat:** The Magic items topic marks, groups, shows and narrows the magic items
**Depends on:** CONT-18 (the list), CONT-19 (the window)
**Size:** S
**Screen:** Yes — no `Magic items` list board exists; the list follows `V3-Library` and the window `V3-Entry` (BRIEF P7)
**SPEC:** §3.1, §5.1; ADR 010 item 3, ADR 012, ADR 013

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/topics/magicItems.ts` — changes: it was empty.
- `apps/web/src/locales/en/libMagicItems.json` — the texts.
- `apps/web/test/library-magic-items.test.ts`, `apps/web/e2e/library-magic-items.spec.ts` — new.
- `apps/web/test/library-list.test.ts` — one line: its "default group is none" check named this topic; it names Monsters, which is still empty.

#### 2. What is missing now

Measured on `ea49738`: `topics/magicItems.ts` exports nothing, so the topic lists magic items flat, with no rarity, no attunement mark and no box.

#### 3. What it should look like when done

1. Rarity and attunement are marks on the card, with a legend: one mark per rarity of the import's table (common, uncommon, rare, very rare, legendary, artifact, varies) and one for attunement.
2. The list is grouped by rarity in the table's order; a rarity a pack adds comes after them.
3. The card's second line is the rarity; the window's type line adds "(requires attunement)" and, when the entry says who, "by <who>".
4. The window's box has Rarity, Attunement (with who) and Bonus rows, each only when it applies.
5. The list can be narrowed by rarity and by attunement.

#### 4. How to do it

The topic file only: `markers`, `markersOf`, `groupings`, `filters`, `secondLine`, `typeLine`, `properties`. The rarity keys are the seven `ITEM_RARITIES` of `smallTypes.ts` (CONT-14); any other key is handled as data.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

At 360×800, dark and light. Keys: `libMagicItems.*`. The built-in packs hold no magic items yet, so the list is empty until CONT-61.

#### 7. Tests

- `apps/web/test/library-magic-items.test.ts` — 6: what the topic lists; the groups and their order; the marks; the card line and type line; the box rows; the two filters.
- `apps/web/e2e/library-magic-items.spec.ts` — 1, Chromium: the topic opens with no sideways scroll.
- Control values are entries written in the test in the shape of the import (`item` with `magic`).

#### 8. Checked against the source

No rules fact is used; the rarity keys and the attunement shape (`true`, or the words of who) are read from `entity-types.ts` and the CONT-13 import.

#### 9. Not in this ticket

- An item's text and links from a word to an entry: CONT-42, CONT-61.
- The magic weapons and armor in the Weapons and Armor topics: CONT-49.

#### 10. Rake check

- **Everything is data:** a rarity is a key; only the table's seven have a mark and a place in the order.
- **No ruleset checks:** nothing reads the edition.
- **No look in a component, no visible literal:** the file has keys only.
- **Missing is not broken:** an unknown rarity shows its own key and has no mark.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 811 files, no fixes; `pnpm typecheck` clean; `pnpm test` 201 files, 2503 passed, 0 failed, 55.3 s; `pnpm e2e` 133 passed, 0 failed, 2.3 min. Screenshots (`magic-items-dark.png`, `magic-items-light.png`) were sent in the chat; they show an empty list, since no pack has magic items yet. They are not committed.

**Decisions (ADR 002):** the attunement mark is one mark for "requires attunement"; who may attune is in the window, not on the card. The e2e checks the page only, because no built-in entry exists to list.

**Differences from the row:** none.

**Found, not fixed:** the list cannot be seen with entries in the browser until CONT-61 builds the real packs; the grouping, marks and box are proved by the unit test only.

**Changelog:** none; a person sees no change until the packs carry magic items.

---

### CONT-57 The Sources page lists every book with its license

**Hat:** The Sources page lists each book on the device with its license and an in-use switch
**Depends on:** CONT-03 (the frame), CONT-02 (the `packs` table)
**Size:** S
**Screen:** Yes — `V3-Sources` in `docs/design/mockups/`, P17 in `docs/design/BRIEF.md` Part 5
**SPEC:** §5.7 (a pack's license); ADR 010 item 2, ADR 013 item 17

---

#### 1. Where the code lives

**Main file:** `apps/web/src/pages/SourcesPage.tsx` — changes: from the empty frame to the page.
`apps/web/src/content/sources.ts` — new: the rows and the stored choice. `apps/web/src/db/db.ts` — `PackRow` gets `inUse`. `apps/web/src/locales/en/sources.json` — the texts. `apps/web/test/phase3-frames.test.tsx` and `e2e/navigation.spec.ts` — Sources is no longer an empty frame.

#### 2. What is missing now

`SourcesPage` draws the title and the back arrow, nothing else (`phase3-frames.test.tsx` pinned that). `PackRow` is `{ id }`.

#### 3. What it should look like when done

1. The page lists one row for each pack on the device: SRD 5.1 and SRD 5.2.1, from the packs' own `title`, `ruleset`, `version` and `license`.
2. Each row says its license (the SPDX id, `CC-BY-4.0`, else the license's name), links to the license text, and carries a "built-in" chip.
3. Each row has a switch for "in use". Both are on at the first start.
4. A switch shows at once and is stored in the pack's `packs` row as `inUse`; it is still there after a reload. A pack with no row, or a row with no `inUse`, is in use.
5. The switch is 44 px tall; the page has no sideways scroll at 360 px.

#### 4. How to do it

`sourceRows(packs, inUse)` is pure. `readPacksInUse` and `savePackInUse` read and write the field and keep the row's other fields. The page reads once, keeps the choices in state, and logs a failed save.

#### 5. Stored data

`PackRow` takes an optional `inUse: boolean`. The row's table exists (Dexie version 3), so there is no new version and no migration, as CONT-02 §11 measured.

#### 6. What a person will see

The player page's Sources tile opens it. States: the list (full), "No books are installed." (no packs). Keys of `sources`: `title`, `intro`, `badgeBuiltIn`, `line`, `licenseLine`, `licenseLink`, `noSources`.

#### 7. Tests

- `apps/web/test/cont-57-sources.test.tsx` — the rows (ids, rulesets and `CC-BY-4.0` read from the packs), the default of "in use", a pack with no title or link, the stored field (read, write, other fields kept, a non-boolean ignored), the page's markup.
- `apps/web/e2e/sources.spec.ts` — Chromium at 360×800: both rows, license text and link, switches on and 44 px tall, no sideways scroll; a switch survives a reload and is stored as `{ id: 'srd-2014', inUse: false }`.
- Control numbers: the license and titles are the packs' own (`packages/content/src/packs/`).

#### 8. Checked against the source

The license text and link are the packs' `license` field, which SHEET-09 took word for word from the SRD legal page. No rules fact is used.

#### 9. Not in this ticket

- Lists that honour the switch (the library, search, Quick rules): found, see §11.
- Import a file, New pack and the groups for local and community packs: phase 5.
- The attribution texts: CONT-59. "Prefer 2014": CONT-58.

#### 10. Rake check

- **No look in a component, no visible literal:** classes are tokens, shapes are parts, every text is an i18n key; lint passes.
- **Only open content:** only the two built-in packs are listed.
- **Missing is not broken:** a pack with no stored row reads as in use.
- **No external request:** the license link opens only when the person taps it.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 812 files, no fixes; `pnpm typecheck` clean; `pnpm test` 201 files, 2503 passed, 0 failed, 36.6 s, then speed 2 passed; coverage statements 98.98 % (4379/4424), lines 99.79 % (3824/3832); `pnpm e2e` 134 passed, 0 failed, 1.8 min. Screenshots (`sources-dark.png`, `sources-light.png`, 360×800) were sent in the chat; they are not committed.

**Decisions (ADR 002):** "in use" is a field of the pack's row, as CONT-02 said. The switch is a 44 px button around a smaller track, so the tap target is large. The groups the board names for local and community packs are not drawn, because only built-in packs exist.

**Differences from the row:** none.

**Found, not fixed:** nothing reads `inUse` yet. The library list still has its own Sources sheet, which keeps its choice in the address, and Quick rules and search read every installed pack. A switch here is stored but changes no list. New row CONT-115 makes the lists read it.

**Changelog:** one line.

---

### CONT-20 Monsters are imported from both SRDs

**Hat:** The monsters of both SRDs become `monster` entities
**Depends on:** CONT-06 (the type), CONT-04 (the frame), CONT-68 (`keyOf`)
**Size:** M
**Screen:** No
**SPEC:** §3.1 (monsters in both SRDs), §5.1, §5.3; ADR 003; ADR 010 item 3

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/monsters.ts` — changes: from the empty importer to the real one.
- `packages/content/test/import-monsters.test.ts` — new.

#### 2. What is missing now

Measured on `ad0de45`: `monsters` names no type and no file, and makes nothing. The source at `e6edf9a` has 334 monsters in SRD 5.1 and 341 in SRD 5.2.1.

#### 3. What it should look like when done

1. The importer makes `monster`: 334 and 341, 0 problems in both rulesets. An id is `<pack>:monster/<source slug>`.
2. A number a table reads is a number: hit points and their formula, armor class (one for each way it is worked out), speed and senses in feet, the six scores, saves and skills (the monster's own bonus), challenge rating, proficiency bonus, experience (and, in SRD 5.2.1, in its lair: 29).
3. An ability keeps its words, its attack bonus, its damage parts that have dice, its save and DC, and its usage (times a day with the lair's, recharge die, rest). Counts: SRD 5.1 — traits 551, actions 841, reactions 12, legendary actions 99; SRD 5.2.1 — 354, 838, bonus actions 89, reactions 24, legendary actions 87.
4. A swarm's creature type is the type of what it is made of (`beast`, `undead`), and the entity is tagged `swarm`: 10 and 7. Only the 14 creature types of CONT-14 occur.
5. "Medium or small" is two sizes (30 in SRD 5.2.1). A condition immunity is listed once. A monster's `forms` are the ids of its imported forms (18 in each ruleset).
6. The 45 SRD 5.1 monsters that have a description keep it as their words.

#### 4. How to do it

1. The mapping CONT-06's test wrote moves into the importer, with the frame's `keyOf` for every key (a skill `sleight-of-hand` is `sleightOfHand`, as the hand-written packs write it).
2. A swarm: the source's type is a phrase ("swarm of Tiny beasts"). The key is the last word without its plural "s"; the `swarm` tag keeps what the phrase said. The size stays the monster's own (Medium for most, Large for SRD 5.2.1's swarm of bats).
3. Armor class: the source's `type` is the kind (SRD 5.1 only); the note is its `desc` (3), else the names of the armor it lists (34 in SRD 5.1, 28 in SRD 5.2.1).
4. Left out, because the schema has no field for it (and a field is a stored-shape change, so its own row): `gear`, the `spellcasting` block's spell list, a multiattack's structured actions, `choose` damage parts (the words say what they pick), and `image` (a path on the source's site: no external request, and the artwork's license is not the SRD's).
5. An unknown usage kind throws, so a source change is never imported as a wrong shape.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs do not carry the import yet; the Monsters topic is CONT-52.

#### 7. Tests

- `packages/content/test/import-monsters.test.ts` — 28: for each ruleset, 0 problems and one monster for each stat block with the source's slug; the counts of swarms, hover, two-size monsters, subtypes, words, lair experience, languages and condition immunities; every save, skill and armor class (and notes); every ability in its list; attack bonuses, DCs, damage parts and the three usages; forms resolve to imported monsters; the creature types are exactly the 14; each condition once; distances are whole feet. The stat blocks of the SRD 5.1 Aboleth, swarm of bats, Acolyte and Flying Sword, and the SRD 5.2.1 swarm of bats, Adult Red Dragon, Assassin and Bandit; no `image` or `gear`.
- Control numbers from: §8, measured by a script outside the repository.

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, measured 2026-12-04:
- 334 and 341 monsters, no repeated index, every index a slug.
- Totals: saves 321 and 279; skills 393 and 447; armor classes 341 and 341; damage parts with dice 655 and 733; attacks 545 and 440; DCs 129 and 243; usages per day 40 and 61, recharge 65 and 88, rest 12 and 1; hover 7 and 17; subtypes 76 and 0 (SRD 5.2.1 has none); languages not empty 200 and 341; monsters with a condition immunity 92 and 98.
- Types: "swarm of Tiny beasts" (10, SRD 5.1), "swarm of tiny beasts" (6) and "swarm of tiny undead" (1) (SRD 5.2.1). Swarms are Medium, except SRD 5.2.1's swarm of bats (Large).
- Not in the schema: `gear` (SRD 5.2.1, 55 monsters), `spellcasting` (SRD 5.1: 36 traits; SRD 5.2.1: 3 traits, 60 actions, 17 bonus actions, 7 legendary actions, 3 reactions), `image` (all).
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- The Monsters topic of the library: CONT-52.
- The built-in packs carrying the import: the build's own row.
- A monster's gear and spell list as fields: CONT-116.
- Structured multiattack and an attack's parsed range and reach: no row yet; the words are held.

#### 10. Rake check

- **Ids are stable:** an id is the source's slug; no clash with another type (the type is in the id).
- **Everything is data:** scores, saves, skills and senses use the source's keys; no stat or skill is named in the code.
- **Stored units are feet:** speeds and senses are converted from "40 ft." in the importer, once.
- **Missing is not broken:** a monster with no languages, no saves or no abilities simply lacks the field; a form that is not imported is left out.
- **No rules text:** the test asserts ids, keys, counts and numbers; the one phrase it reads is the Acolyte's first words, as a value of the field.
- **Only open content:** both sources are the SRDs; the artwork path is not imported.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 821 files, no fixes; `pnpm typecheck` clean; `pnpm test` 206 files, 2550 passed, 0 failed, 46.5 s (28 new), then speed 2 passed; coverage statements 98.98 % (4379/4424), lines 99.79 % (3824/3832). No `pnpm e2e`: `apps/web` is not touched.

**First run:** all 28 passed at once; the importer is the mapping CONT-06's test already proved on all 675 stat blocks, with the swarm type, the armor note and the forms added.

**Differences from the row:** none.

**Found, not fixed:** `gear` and the `spellcasting` spell lists are held in the words only; new row CONT-116 (a schema change with a migration). The 16 SRD 5.1 `choose` damage parts, the 134 SRD 5.1 monsters with no language, and a multiattack's structure stay in the words.

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-36 The backgrounds have mechanics

**Hat:** The backgrounds of both SRDs carry the mechanics mark, and their numbers are proved on the built entities
**Depends on:** CONT-10 (the imported grants), CONT-16 (the merge), CONT-37 (the feats a background gives)
**Size:** S
**Screen:** No
**SPEC:** §6.8 (mechanics, item 4: `meta.manual`), §5.5 (grants); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/<pack>/background/<slug>.json` — five new files, each `{}` (§3).
- `packages/content/test/engine-cont-36.test.ts` — new: the real built backgrounds, computed.

#### 2. What is missing now

Measured on `ad0de45` after `pnpm fetch-source`: `buildEntities('2014')` and `('2024')` give the 1 and 4 backgrounds `meta.manual: true`, though CONT-10 already put every effect of a background into its grants: skills, a tool, languages, the distributed scores, the origin feat, the items. A background in the library would read as "mechanics not automated" when nothing about it is left to do by hand.

#### 3. What it should look like when done

1. Each background (SRD 5.1 Acolyte; SRD 5.2.1 Acolyte, Criminal, Sage, Soldier) is in `mechanized` and has no `meta.manual`; `buildEntities` gives 0 problems for both rulesets.
2. On golden B at fighter 1 (standard array 15, 13, 14, 8, 12, 10; proficiency +2): Soldier with STR and CON gives STR 17, CON 15, Athletics 5, Intimidation 2; Criminal with DEX and INT gives DEX 15, INT 9, Sleight of Hand 4, Stealth 4 and, through Alert, `init.bonus` 2; Sage with INT and WIS gives INT 10, WIS 13, Arcana 2, History 2; Acolyte with WIS and CHA gives WIS 14, CHA 11, Religion 1, Insight 4.
3. Each 2024 background gives Common and the two languages picked, and its tool (the Soldier's gaming set is a pending choice of four until picked). The Acolyte and the Sage get Magic Initiate, whose spells are pending choices.
4. On golden A, SRD 5.1's Acolyte gives Insight 5 (WIS 16), Religion 1, the two picked languages and its feature.
5. SRD 5.1 Acolyte's feature (Shelter of the Faithful) stays `meta.manual: true`.
6. The quality gate is green.

#### 4. How to do it

1. Write the five empty files. The merge adds the fields a file holds; an empty object adds none, and the entity counts as carrying mechanics.
2. The test builds both rulesets, opens golden B with each background swapped in, and golden A with the real built 2014 pack.

Technical choices (ADR 002):
- **The files are empty because the grants are the mechanics.** A background has no effect an `effects` list could say that its grants do not. The one thing the words add is the spell list of the Acolyte's and the Sage's Magic Initiate; that has no field (CONT-107).
- **The feature stays manual.** Shelter of the Faithful is a table ruling, not a number.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-36.test.ts` — 15: the build (no problem; exactly the five backgrounds mechanized; no manual mark on a background; the feature still manual); each 2024 background's scores, skills, tool and, for the Criminal, Alert's initiative; Common and two languages on all four; the Soldier's pending set; Magic Initiate's pending cantrips for the Acolyte and the Sage; SRD 5.1's Acolyte on golden A.
- Mutation: with the five files removed, 2 fail (the two build tests). The numbers do not change, since the grants were already imported; the files change only the mark.
- Control numbers worked out by hand: a modifier is the score minus 10, halved, rounded down; proficiency +2 at level 1; golden A's WIS is 15 plus the hill dwarf's 1.

#### 8. Checked against the source

SRD 5.2.1, "Background Descriptions" (read for CONT-10): the stat picks, the feat, the two skills, the tool and the equipment of each background. SRD 5.1, Acolyte: two skills, two languages, a feature. Nothing marked `[ПРОВЕРИТЬ]` applies.

#### 9. Not in this ticket

- The spell list of Magic Initiate (Cleric) and (Wizard): CONT-107.
- A starting package or gold: CONT-71.
- The feats' own mechanics: CONT-37.

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed.
- **Everything is data:** five JSON files and a test; no engine code.
- **Missing is not broken:** a background with picks unmade has pending choices, no warning.
- **Only open content:** the files hold nothing; the test asserts ids, keys and numbers.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 827 files, no fixes; `pnpm typecheck` clean; `pnpm test` 207 files, 2565 passed, 0 failed, 54.7 s (15 new). No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none. The row's note said "this row adds what they do". Measured, they have nothing to add to the grants CONT-10 made, so the row's change is the mark, not new effects.

**Found, not fixed:**
- Golden B's Versatile pick is stored under `srd-2024:feature/versatile#feat`, the mini-pack's part. The real import names it `#origin-feat`, so on the built entities golden B has that one choice pending. It belongs to the swap in CONT-61; new row CONT-117.

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-49 The equipment topics list their entries

**Hat:** The Armor, Weapons and Items topics group, mark, show and narrow their entries
**Depends on:** CONT-18 (the list), CONT-19 (the window), CONT-70 (the item values)
**Size:** M
**Screen:** Yes — no equipment list board exists; the lists follow `V3-Library` and the window `V3-Entry` (BRIEF P7)
**SPEC:** §3.1, §5.1; ADR 010 item 3, ADR 012, ADR 013

---

#### 1. Where the code lives

- `apps/web/src/library/topics/armor.ts`, `weapons.ts`, `items.ts` — changes: they were empty.
- `apps/web/src/library/topics/equipment.ts` — new: reading an item, and the cost and weight rows.
- `apps/web/src/locales/en/libArmor.json`, `libWeapons.json`, `libItems.json` — the texts.
- `apps/web/test/library-equipment.test.ts` (15), `apps/web/e2e/library-equipment.spec.ts` (3) — new.

#### 2. What is missing now

Measured on `ad0de45`: the three topic files export nothing, so each topic lists its items flat, with no second line, box, marks, groups or filters.

#### 3. What it should look like when done

1. Armor: grouped light, medium, heavy, shields; the card says the armor class; marks for a Strength requirement and stealth disadvantage; the box has armor class, Strength, stealth, don, doff, cost, weight; narrowed by group.
2. Weapons: grouped simple melee, simple ranged, martial melee, martial ranged; the card says the damage; marks for versatile and thrown; the box has damage, two-handed damage, range, thrown range, properties, mastery, cost, weight; narrowed by group, kind, damage type and property.
3. Items: grouped by category in the table's order; the card says the cost; the box has cost, weight, pieces, a tool's ability, a mount's speed and load; narrowed by category.
4. A row shows only when the entry has the value. Magic items stay in Magic items.

#### 4. How to do it

Each topic file exports `topic` as CONT-50 does. A weapon's property, damage type and mastery and a tool's ability are entity keys, shown as the name of the entity with that key in the entry's own pack, else the key.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

At 360×800, dark and light. Keys: `libArmor.*`, `libWeapons.*`, `libItems.*`.

#### 7. Tests

- Unit, 15: what each topic lists; groups and order; card lines; marks; box rows; every filter.
- e2e, 3, Chromium: each topic opens with no sideways scroll.

#### 8. Checked against the source

No rules fact is used. Field shapes are read from `itemDefSchema` in `packages/system-5e/src/entity-types.ts`.

#### 9. Not in this ticket

- Showing weight and distance in the person's chosen unit in the window (see §11).
- The items' text and links: CONT-42, CONT-61.

#### 10. Rake check

- **Everything is data:** a group, category or property is a key; a key the table lacks shows itself.
- **No ruleset checks:** nothing reads the edition.
- **No look in a component, no visible literal:** the files have keys only.
- **Missing is not broken:** an unknown key shows as itself.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 823 files, no fixes; `pnpm typecheck` clean; `pnpm test` 206 files, 2537 passed, 0 failed, 47.5 s; `pnpm e2e` 143 passed, 0 failed, 2.1 min. Screenshots (armor, weapons, items; dark and light) were sent in the chat. They are not committed.

**Decisions (ADR 002):** the filter of a topic shows an entry with no value under every choice, so a weapon with no property has the value `none`, "No properties". A shield has no armor block, so its card says "Shields" and its box has cost and weight only.

**Differences from the row:** none.

**Found, not fixed:** (1) a topic cannot read the person's weight and distance settings, so the box says pounds and feet as stored; SPEC §7.5 wants conversion on screen. (2) A filter's value has no pack, so the damage-type and property filters show the key, not the entity's name.

**Changelog:** one line.

---

---

### CONT-69 Alignments and poisons have a place in the packs

**Hat:** The alignments and SRD 5.2.1's poisons are imported as entities
**Depends on:** CONT-14 (the small types, `keyOf`), CONT-15 (the topics), CONT-12 (the items)
**Size:** S
**Screen:** No
**SPEC:** §3.2, §5.1, §5.3; ADR 002 (a technical choice is made in the ticket), ADR 013 item 18 (the topics)

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/alignmentsPoisons.ts` (new). `registry.ts` gets one line.
- Tests: `packages/content/test/import-alignments-poisons.test.ts` (new); `import-frame.test.ts` (the registry's list of importers); `import-rules.test.ts` (runs the rules importer alone).

#### 2. What is missing now

Measured on `ad0de45`: no importer reads `Alignments` (9 entries in 2014, 10 in 2024) or `Poisons` (14, 2024 only). `grep -rn "Alignments\|Poisons" packages/content/src` finds nothing.

#### 3. What it should look like when done

1. SRD 5.1 has 9 `rule` entities from `Alignments`, SRD 5.2.1 has 10 (the nine and `unaligned`), each under the topic `origins`, in the source's order, with the source's name; the words are `**Abbreviation.** LG`, a blank line, then the source's words.
2. SRD 5.2.1 has 14 `item` entities from `Poisons`, alphabetical as the source: category `consumable`, `cost` in `gp` as the SRD prints it, tags `poison` and the kind (2 contact, 5 ingested, 3 inhaled, 4 injury), a `key` in camelCase, and the words `**Type.** Ingested poison`, a blank line, then the source's words.
3. SRD 5.1 has no poison item: it prints its sample poisons inside its rules, which CONT-15 imports.
4. The whole registry still runs with 0 problems in both rulesets, and no id is made twice.

#### 4. How to do it

1. Alignments are rules. No entity names an alignment by key (a monster's alignment is text, and the sheet keeps the character's as a note, SHEET-53), so a type with a key would have no reader. Alignment is a step of making a character, so the topic is `origins`, which had no rule in either ruleset.
2. Poisons are items. They have a price and are bought; SRD 5.2.1's own "Poison, Basic" is an item. No field holds the kind, so it is a tag (for a filter) and a labelled line of the words (for a reader), as the species importer labels its fields.
3. One importer file reads both, so one line in the registry. A poison of a kind the SRD does not name throws, so a new kind is never imported under a wrong tag.

#### 5. Stored data

Nothing stored changes. No schema, no new entity type, no migration.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `import-alignments-poisons.test.ts` — 12: no problem in either ruleset and in the whole registry; 9 and 10 rule ids in the source's order under `origins`; the abbreviation line and the words equal the source's; the topic exists in each ruleset; 14 item ids; each one's price, category and tags; the kinds counted 2, 5, 3, 4; the label line, the words and the key; no id twice; a made-up kind is refused.
- `import-frame.test.ts` — the registry's list gains `alignmentsPoisons`.
- `import-rules.test.ts` — runs the rules importer alone, since the whole registry now also makes rules of the topic `origins`; no expected value changed.
- Control numbers from: §8.

#### 8. Checked against the source

SRD 5.2.1 PDF (CC-BY-4.0), SHA-256 `8974902d…`, read with `pdftotext` on 2026-12-04:
- **Poisons:** pages 197 and 198, "Sample Poisons": 14 poisons in alphabetical order, each with a price in GP and a kind. Prices: Assassin's Blood 150, Burnt Othur Fumes 500, Crawler Mucus 200, Essence of Ether 300, Malice 250, Midnight Tears 1,500, Oil of Taggit 400, Pale Tincture 250, Purple Worm Poison 2,000, Serpent Venom 200, Spider's Sting 200, Torpor 600, Truth Serum 150, Wyvern Poison 1,200. Four kinds: contact, ingested, inhaled, injury. The source file (`2024/5e-SRD-Poisons.json`) agrees on all 14.
- **Alignments:** SRD 5.2.1 "The Nine Alignments" (Step 4 of character creation) and "Unaligned Creatures"; the source file has 10, SRD 5.1's has 9 with `desc`.
- No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- An alignment picker on the sheet that reads these entities: no row yet; the sheet's note stays text.
- A poison's save DC and damage as numbers: they stay in the words, as the SRD prints them (a mechanics row, if one is wanted).
- Poison items for SRD 5.1: its poisons are inside its rules.

#### 10. Rake check

- **Only openly licensed content:** SRD 5.1 and 5.2.1 files only; nothing copied from elsewhere.
- **Core names no game:** all of it is in `packages/content`; engine and schema are untouched.
- **Ids are stable:** the id is the source's slug; the test compares them.
- **Missing is not broken:** a made-up poison kind fails the import, not the app.
- **No rules text in a test:** the tests assert ids, counts, prices, tags and shapes; the words are compared with the source's own.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 832 files, no fixes; `pnpm typecheck` clean; `pnpm test` 209 files, 2592 passed, 0 failed, 50.5 s (12 new), then speed 2 passed; coverage statements 98.98 % (4379/4424), lines 99.79 % (3824/3832). No `pnpm e2e`: `apps/web` is not touched.

**Results:** SRD 5.1 imports 9 alignment rules; SRD 5.2.1 imports 10 alignment rules and 14 poison items. After the row, `origins` holds 9 rules (SRD 5.1) and 10 (SRD 5.2.1), where it held none.

**Differences from the row:** none. The row left the place to this ticket; the choice is §4 and needs no schema change.

**Found, not fixed:**
- `import-rules.test.ts` read the whole registry and counted every `rule` as one from `Rules`; it now runs the rules importer alone. Any later importer that makes rules would have broken it the same way.
- The Quick rules topic `origins` now holds only alignments; the rows of the Quick rules screens (CONT-53, CONT-54) decide how it reads.

**Changelog:** nothing for the changelog; a person sees nothing yet (the library screens that list rules and items are other rows).

### CONT-54 A Quick rules topic or rule opens in a floating window

**Hat:** A Quick rules topic and a rule each open in a floating window
**Depends on:** CONT-03 (the empty files); CONT-15 and CONT-73 (the `rule` and `ruleTopic` entities). The cards that open the windows are CONT-53's.
**Size:** M
**Screen:** Yes — board `QuickRule` (`V3-QuickRule`) in `docs/design/mockups/`, row P17 in `docs/design/BRIEF.md` Part 5
**SPEC:** ADR 013 item 18, ADR 014 item 5

---

#### 1. Where the code lives

**Main file:** `apps/web/src/quickRules/TopicWindow.tsx` — fills the empty file. It also holds `RulesWindow` (the shell both windows draw), `SourceBadge` and the `RuleItem` type.
- `apps/web/src/quickRules/RuleWindow.tsx` — fills the empty file.
- `apps/web/src/locales/en/rulesTopic.json`, `rulesRule.json` — the windows' text.
- `apps/web/test/rules-windows.test.tsx` — new.

#### 2. What is missing now

Measured on `0fa414a`: both files hold only `export {}`. `rulesTopic.json` and `rulesRule.json` are `{}`. The built-in packs hold no `rule` and no `ruleTopic` entity (`grep -c` on `srd-2014.ts` and `srd-2024.ts`: 0 and 0), so the windows are built on the entity shapes of CONT-15 and tested with a test pack.

#### 3. What it should look like when done

1. `TopicWindow` shows the topic's name, a share button (only where `navigator.share` exists), a close button, the introduction when the topic has text, and one card per rule: an icon circle, the name, the source badge.
2. A rule card calls `onOpenRule`; a topic with no rules says "This topic has no rules in the packs on this device."
3. `RuleWindow` shows the rule's name and close; a box "Topic: <name>" whose name is a button that calls `onBack`, and the source badge; the summary when there is one; the full text, or "Its source has no full text for this rule."
4. The topic window dims the screen with `scrim-mid`; the rule window dims everything below it, the topic window included, with `scrim-high`. Escape closes only the top window.
5. A source the device does not hold shows the pack id as the badge, never an error.

#### 4. How to do it

`RulesWindow` is a `sheet` part from 40 px below the top to the bottom, over a scrim button; the title is the dialog's label. `SourceBadge` reads the book through `descriptionOf`. The windows take their data as props; the page that opens them (CONT-53) looks the rules up.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not reachable yet: CONT-53's cards open the windows. Keys: `rulesTopic.share`, `rulesTopic.empty`, `rulesRule.topic`, `rulesRule.noText`.

#### 7. Tests

- `apps/web/test/rules-windows.test.tsx` — 4: the topic window's name, introduction, two cards, sources, scrim; the empty topic; the rule window's link, badge, summary, text, harder scrim; a rule with no text. Names and texts are invented, not rules text.

#### 8. Checked against the source

Nothing to check: no rules fact is used. ADR 013 item 18 gives the layout; `V3-QuickRule` the sizes.

#### 9. Not in this ticket

- The cards, search and opening a window: CONT-53.
- The bookmark button in both windows: CONT-55 (its file is empty).
- Dotted terms that open a rule: CONT-42.
- Rule icons by key: no icon vocabulary exists (below).

#### 10. Rake check

- **No look in a component:** parts, token classes and `scrim-*` only; no colour or size literal beyond the board's pixel sizes in token-less utilities.
- **No visible literal:** every string is a key; the badge shows data.
- **Missing is not broken:** a pack the device lacks shows its id.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 831 files, no fixes; `pnpm typecheck` clean; `pnpm test` 209 files, 2584 passed, 0 failed, 50.4 s (4 new); `pnpm e2e` 143 passed, 0 failed, 2.1 min (after rebasing on CONT-20, CONT-49 and CONT-53).

**Differences from §3:** none in behaviour. No 360×800 screenshots: nothing opens the windows until CONT-53 lands, so there is no screen to capture.

**Found, not fixed:**
- A rule's `icon` key has no vocabulary (ADR 014 item 5 names the field, nothing lists the keys), so every card shows one generic icon. New row CONT-118.
- The share button shares the name and the introduction through the browser's share sheet; ADR 013 names the button but not its content. CONT-53 or the owner may want a link instead.

**Changelog:** nothing for the changelog; a person sees nothing yet.

### CONT-39 The magic items with effects have mechanics

**Hat:** The magic items whose words the engine can carry have their effects, grants and base weapon or armor
**Depends on:** CONT-16 (the merge), CONT-13 (the import), CONT-05 (`baseKey`), CONT-67 (`baseKey` read), ENG-12, ENG-44, ENG-46
**Size:** M
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.4 (effect targets), §5.5 (grants); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/srd-2014/item/<slug>.json` (36 files) and `srd-2024/item/<slug>.json` (19 files).
- `packages/content/src/build/merge.ts` — changes: a file may place an imported `gear` item (its `category`).
- `packages/system-5e/src/proficient-with.ts` — changes: a magic item is never offered by a `proficient` filter.
- `packages/content/test/engine-cont-39.test.ts` — new: the real built items, computed.
- `packages/content/test/engine-cont-67.test.ts` — changes: one test follows the filter change.

#### 2. What is missing now

Measured on `ad0de45` after `pnpm fetch-source`: `buildEntities` has no `item` file in either ruleset, so all 362 magic items of SRD 5.1 and all 262 of SRD 5.2.1 carry `meta.manual: true`. A character wearing a Cloak of Protection has AC 17 and `saves.all.bonus` 0; one wearing a Belt of Hill Giant Strength has STR 13. A Dagger of Venom is `gear`, so it has no attack, and the build warns "an equipped weapon with no key, so it has no attack paths" for any item given a block without a key. SRD 5.1's Hammer of Thunderbolts has `magic.attunement` unset.

#### 3. What it should look like when done

1. **Ability scores.** The six belts of giant strength (SRD 5.1: hill 21, stone 23, frost 23, fire 25, cloud 27, storm 29) put STR at that score and raise `abilities.str.max` to it. Gauntlets of Ogre Power (STR 19), Headband of Intellect (INT 19) and Amulet of Health (CON 19) take the larger of the score and 19. Six ioun stones add 2 to a score, at most 20. The Belt of Dwarvenkind adds 2 to CON, gives poison resistance and Dwarvish, and a hint for the poison saves and for Persuasion with dwarves. An item that needs attunement gives none of it unattuned.
2. **AC, saves, defenses.** Cloak and Ring of Protection: +1 AC and +1 to every save. Bracers of Defense: +2 AC with no armor and no shield. Ioun Stone of Protection: +1 AC. Brooch of Shielding: force resistance. Boots of the Winterlands: cold resistance. Periapt of Proof against Poison: poison immunity and Poisoned immunity.
3. **Weapons and armor that name one base item** have their category, the base item's block, a `baseKey`, a key of their own and their `magic.bonus`: Dagger of Venom +1, Mace of Smiting +1, Scimitar of Speed +2, Sun Blade +2 (radiant, finesse), Dwarven Thrower +3 (thrown 20/60), Staff of Striking +3, Staff of Power +2 (and +2 AC, saves and spell attacks), in both SRDs; in SRD 5.1 also Oathbow, Hammer of Thunderbolts (+1 maul), Dwarven Plate +2, Elven Chain +1 (trained with itself) and Glamoured Studded Leather +1 (SRD 5.2.1 too). Bracers of Archery: proficiency with the longbow and shortbow, and +2 damage as a hint.
4. **Hammer of Thunderbolts** of SRD 5.1 requires attunement (its own text says "Giant's Bane (Requires Attunement)").
5. A choice of weapon kinds (a mastery) offers no magic weapon: the 2024 Fighter still has 38 weapons, the Paladin 38, the Rogue 19.
6. Every other magic item stays manual; `buildEntities` gives 0 problems for both rulesets.
7. The quality gate is green.

#### 4. How to do it

1. Write the files from one script kept outside the repository, so every value is typed once; each weapon and armor block is the imported base item's, measured with a dump of the real entities.
2. `merge.ts`: when the imported item is `gear` and the file names a `category`, the file's category is used before the join (§1).
3. `proficient-with.ts`: a magic item is not offered (§3 item 5); CONT-67's filter test uses a plain homebrew variant.
4. The test builds both rulesets and computes golden A (2014) and golden B (2024) carrying exactly the items in each case.

Technical choices (ADR 002):
- **The belts raise the maximum; the 19s do not.** A 19 never goes above the default maximum of 20.
- **The choose filter's `proficient` is the fix for the mastery lists**, not a new filter field: the filter picks kinds, and a magic weapon is not one. CONT-67's decision that the filter counts a magic weapon by its base is reversed; the attacks still read the base.
- **A named weapon or armor gets `key` = its slug in camel case**, the way the import makes keys; without a key it has no attack paths and no training by its own key.
- **The elven chain's training is a grant** of its own key (`armor` proficiency), the way ENG-46 reads training.
- **The non-dwarf half of the Belt of Dwarvenkind applies to everyone**: a dwarf already has each of those.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-39.test.ts` — 24: the build (no problem; files merged, other items manual; the placement rule and its limit); the mastery list (38); belts (21 to 29, maximum raised, nothing unattuned, a score never lowered); the 19s in both editions; six ioun stones and the cap of 20; the Belt of Dwarvenkind in both; protection (AC 18/19, save 6); the bracers of defense (13, 17, 12, 12); the staff of power (AC 19, +2, +2); defenses in both; weapon numbers for seven weapons; unattuned magic off; base proficiency kept; sun blade and thrower blocks; the hammer's attunement; armor classes; elven chain's training; bracers of archery.
- Mutation: with all `item` files moved away, all 23 tests of the first version failed; with the `proficient-with.ts` change reverted, the Fighter, Paladin and Rogue mastery tests fail (45, 45, 24 options).
- Control numbers worked out by hand: golden B STR 15 + 2 = 17 (+3), CON 14 + 1 = 15, DEX 13 (+1), chain mail 16 + Defense 1 = 17; golden A STR 13 (+1), CON 14 + 2 = 16, WIS 15 + 1 = 16, DEX 10, chain mail 16 + shield 2 = 18; proficiency +2.

#### 8. Checked against the source

Read from 5e-database `e6edf9a` (`5e-SRD-Magic-Items.json`, both rulesets) and the entities' own text:
- Belts: "your Strength score changes to a 21 … no effect if already equal or greater" (hill 21, stone 23, frost 23, fire 25, cloud 27, storm 29). SRD 5.2.1's belt is one entity with a table, so it stays manual.
- Gauntlets, Headband, Amulet: "score is 19 … no effect if already 19 or higher". Ioun stones: "increases by 2, to a maximum of 20", protection "+1 bonus to AC".
- Cloak and Ring of Protection "+1 bonus to AC and saving throws"; Bracers of Defense "+2 bonus to AC if you are wearing no armor and using no shield"; Brooch of Shielding "resistance to force damage"; Winterlands "resistance to cold damage"; Periapt "immune to the poisoned condition and … poison damage".
- Weapons: Dagger of Venom +1, Mace of Smiting +1 (+3 against constructs: left manual), Scimitar of Speed +2, Sun Blade +2 "radiant damage instead of slashing", "finesse property", Dwarven Thrower +3 "thrown property with a normal range of 20 feet and a long range of 60 feet", Staff of Striking +3, Staff of Power +2 "while holding it, +2 to AC, saving throws, and spell attack rolls". Armor: Dwarven Plate +2, Elven Chain +1 "proficient with this armor even if you lack proficiency with medium armor", Glamoured Studded Leather +1.
- Hammer of Thunderbolts (SRD 5.1): "Giant's Bane (Requires Attunement)". Its first line has none, which the import reads; the file sets `attunement: true`.
- ENG-46's note: of all magic items only the Bracers of Archery and the Elven Chain (and Sun Blade's "proficient with the sun blade" by shortsword or longsword) give a proficiency; none gives armor, weapon or tool proficiency by effect, so no `prof.*` path is needed.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Staffs and wands that cast spells with charges (Staff of Fire, Healing, Power's spells, ENG-51's choice of the casting stat): a recovery of "1d6 + 4" is a roll and a spell costs several charges (new row CONT-125).
- Boots of Striding and Springing (a speed that is at least 30), Goggles of Night and the Belt of Dwarvenkind's darkvision in SRD 5.2.1: no path for a speed floor or a sense (new row CONT-120; CONT-103 owns the sense).
- Items of "any" base (Weapon +N, Armor +N, Flame Tongue, Frost Brand, Vorpal Sword) and items that name two (SRD 5.2.1's Elven Chain, Dwarven Plate, Oathbow, Hammer of Thunderbolts): new row CONT-121.
- The 2024 families that are one entity with a table (Belt of Giant Strength, Ioun Stone, Dragon Scale Mail) and the 2014 Dragon Scale Mail colors: new row CONT-122.
- Extra damage and conditional bonuses (Sun Blade against undead, Mace of Smiting against constructs, the Dwarven Thrower's extra die), potions, scrolls, charges.

#### 10. Rake check

- **Golden tests are the truth:** no golden file or value changed; the goldens read the mini-packs, and the tests carry them by hand.
- **Everything is data:** JSON files; the one engine change is a module rule for a choice filter.
- **Overrides and breakdown:** each number shown comes from an effect with its source in the breakdown; the hints (`situational`) add nothing by themselves.
- **Missing is not broken:** an unattuned item is dormant, never an error.
- **Only open content:** the files hold effects, grants and base blocks, never the SRD's words.
- **No ruleset checks scattered:** the two editions' files are separate; no `if (ruleset)`.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 889 files, no fixes; `pnpm typecheck` clean; `pnpm test` 211 files, 2620 passed, 0 failed, 48.6 s, after the rebase on `7860690` (24 new, one of CONT-67's changed). No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none. One thing the first run showed: giving a magic weapon the category `weapon` put it in the weapon-mastery lists (3 tests failed: 45 and 45 options for 38, 24 for 19). It is fixed by §3 item 5, which reverses the filter half of CONT-67 (§3 item 3 there).

**Found, not fixed:**
- Charges that come back by a roll, and spells that cost several charges (new row CONT-125).
- A speed that is at least a value, and a sense (new row CONT-120).
- Items whose base is "any" or one of two (new row CONT-121).
- The families that are one entity in SRD 5.2.1, and the 2014 Dragon Scale Mail colors (new row CONT-122).

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

---

### CONT-44 A spell's window lists who can cast it in each ruleset

**Hat:** List the classes that have a spell, per ruleset, in its window
**Depends on:** CONT-43, CONT-19
**Size:** S
**Screen:** Yes — the spell window of `V3-Entry`, "who can use it" in `docs/design/BRIEF.md` Part 5
**SPEC:** §7.3; ADR 012 item 4, ADR 013 items 4 and 5

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/windows/SpellCasters.tsx` — changes (CONT-03's empty file). `apps/web/src/library/topics/spells.ts` sets it as the topic's `extra`. Text: `apps/web/src/locales/en/libSpellCasters.json`.

#### 2. What is missing now

`SpellCasters.tsx` held `export {};` and `libSpellCasters.json` held `{}`. A spell's window showed the type line, the box, the text and "See full description", and no list of classes.

#### 3. What it should look like when done

1. Under the spell's text, a "Who can cast it" heading and one line for each class that has the spell, written "Cleric (2014)".
2. A spell is one entry per ruleset (ADR 013 item 5). The window also lists the classes of the spell with the same key in every other installed pack, each with that pack's ruleset: "Wizard (2014)", then "Wizard (2024)". The window's own ruleset comes first.
3. A class the spell's pack does not hold shows `Missing: <key> (<ruleset>)`, never an error.
4. A spell with no class shows "No class has this spell in its source."
5. SRD 5.1 Bless in the built-in packs reads "Cleric (2014)", "Paladin (2014)". No sideways scroll at 360 px.

#### 4. How to do it

`castersOf(spell, packs)` collects the spells of the same key (the entry's `key`, else the last part of its id) from every pack, puts the spell's own ruleset first, and names each class from the entities of that spell's own pack and ruleset. `SpellCasters` draws it; its `packs` prop defaults to the installed packs, so a test can pass others.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The spell window at 360×800, under the text. Keys: `libSpellCasters.title`, `.none`, `.caster`, `.missing`.

#### 7. Tests

- `apps/web/test/cont-44-spell-casters.test.tsx` — 6: Bless's two lines; Cure Wounds with the classes the mini-pack lacks shown as Missing; a made-up 2024 Bless after the 2014 one; the window's own ruleset first; the empty list and a non-spell entry; the topic's `extra`.
- `apps/web/e2e/library-spells.spec.ts` — Bless's window at 360×800 lists the two lines; no sideways scroll.
- Control numbers from: the mini-pack file's own `classes` for Bless and Cure Wounds (SRD 5.1's lines).

#### 8. Checked against the source

The source's spell files, fetched at the pinned commit: SRD 5.1's `5e-SRD-Spells.json` has `subclasses` on 185 of 319 spells (values `lore`, `land`, `life`, `devotion`, `fiend`); SRD 5.2.1's has no `subclasses` field on any of 339. The `spell` schema has `classes` only.

#### 9. Not in this ticket

- The subclasses that have a spell: the schema has no field, so the row cannot list them (new row CONT-125).
- Real SRD spells in the app: CONT-61 puts the built packs in.

#### 10. Rake check

- **No look in a component:** token classes only, as `ClassWindow`.
- **No visible literal:** every string is a `libSpellCasters` key; the ruleset is data.
- **Missing is not broken:** a class the pack lacks shows `Missing: <key>`.
- **Each ruleset's own entries:** no `if (ruleset …)`; the lists are read from each pack.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` clean; `pnpm typecheck` clean; `pnpm test` 212 files, 2626 passed, 0 failed, 44.3 s (6 new); `pnpm e2e` 144 passed, 0 failed, 1.8 min (1 new). 360×800 screenshots sent in the chat.

**Differences from §3:** ADR 013 item 4 says "every class and subclass". Classes only: see below.

**Found, not fixed:**
- The `spell` schema has no subclass list, though SRD 5.1's source gives 185 spells one (CONT-07 dropped it). New row CONT-125: add the field (a stored-shape change: a migration step), fill it from the source, list the subclasses in this part of the window. SRD 5.2.1's source has none; its subclass spells come from the subclasses' features.
- The built-in packs are mini-packs (SHEET-08): Cure Wounds shows "Missing: bard (2014)" and others until CONT-61.

**Changelog:** one line.

---

### CONT-58 A ruleset switch hides the other edition's entries

**Hat:** A setting "prefer 2014" or "prefer 2024" leaves the other edition's copy out of the library lists
**Depends on:** CONT-18 (the list), CONT-19 (the badge), CONT-57 (the lists' shared choices)
**Size:** S
**Screen:** Yes — Settings, BRIEF P10 (not drawn yet, built from SHEET-04's parts as SHEET-13 did); the Library lists (`V3-Library`, BRIEF P7)
**SPEC:** §7.3 (a switch: 2014, 2024 or both); ADR 005 item 3.5

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/list.ts` — changes: `preferred(listed, edition)`, pure. `apps/web/src/settings/settings.ts` — a new choice `preferEdition`. `apps/web/src/pages/LibraryPage.tsx` — the list is passed through `preferred`. `apps/web/src/pages/SettingsPage.tsx` and `apps/web/src/locales/en/settings.json` — the Library group.

#### 2. What is missing now

Measured on `7860690`: `settingValues` has five choices and none names an edition. The Library lists show every entry of every pack, so with both SRDs a class both have (Wizard) is two cards. The edition badge already exists (`SourceBadge`, CONT-19).

#### 3. What it should look like when done

1. Settings has a Library group with the choice "Entries in both editions": Both (the first-start default), Prefer 2014, Prefer 2024.
2. With 2014 preferred, an entry that both editions have shows once, as its 2014 copy; with 2024 preferred, as its 2024 copy. An entry only one edition has stays whichever is preferred. With Both nothing is hidden.
3. Two entries are the same entry when their ids agree after the pack's name (`class/wizard` in `srd-2014` and `srd-2024`). A different kind of thing with a different id (Dwarf, Human) is not.
4. The choice is kept on the device (one row of `settings`, as SHEET-13 does) and read at start.
5. Every card shows its edition badge (CONT-19; nothing changes).
6. An entry hidden by the choice still opens from a link or a bookmark.

#### 4. How to do it

`preferred` collects the entries of the preferred edition, then drops each entry of another edition whose id after the `:` is in that set. The page keeps the full list for the entry window and gives `preferred(...)` to the filters, sources, search and count.

#### 5. Stored data

A new row key `preferEdition` in the `settings` table (SHEET-07 keyed rows by name). No new Dexie version and no migration: a row that is missing or holds another value reads as `none`.

#### 6. What a person will see

Settings at 360×800, dark and light: a "Library" group between Units and Dice, three radio chips. Keys of `settings`: `library.title`, `library.prefer`, `library.none`, `library.2014`, `library.2024`.

#### 7. Tests

- `apps/web/test/cont-58-prefer.test.ts` — 6: the three values; both copies with none; Wizard and Paladin of 2024 hidden when 2014 is preferred, and of 2014 when 2024 is; species stay; the input is not changed.
- `apps/web/test/settings.test.tsx` — the list of values, the default and the page's markup include the new choice.
- `apps/web/e2e/library-prefer.spec.ts` — Chromium 360×800: 6 class cards, then 4 after "Prefer 2014" and after a reload, then the 2024 Wizard shows and the 2014 one does not; no sideways scroll.
- Control numbers: the mini-pack files (SHEET-08): the 2014 classes Cleric, Wizard, Paladin; the 2024 classes Fighter, Wizard, Paladin.

#### 8. Checked against the source

ADR 005 item 3.5 and SPEC §7.3. No rules fact is used.

#### 9. Not in this ticket

- Search and Quick rules: found, see §11 (CONT-126).
- The Sources page's "in use" switch in the lists: CONT-115.

#### 10. Rake check

- **No look in a component, no visible literal:** parts and token classes; every text is an i18n key; lint passes.
- **Everything is data:** the choice names editions as values, not as code paths in the engine; nothing in `engine` changes.
- **Missing is not broken:** a bad stored value reads as `none`, as SHEET-13 does for every choice.
- **Ids are stable:** no id changes; a hidden entry still opens by its id.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 892 files, no fixes; `pnpm typecheck` clean; `pnpm test` 213 files, 2632 passed, 0 failed, 49.8 s; `pnpm e2e` 145 passed, 0 failed, 2.0 min (all after the last rebase). Screenshots (`settings-prefer-dark.png`, `settings-prefer-light.png`, `library-prefer-dark.png`, 360×800) were sent in the chat; they are not committed.

**Decisions (ADR 002):** "same entry" is the id after the pack's name, because the importers name both editions' entries by the same slug (CONT-68). The choice is a `settings` row, not a field of a pack's row, as CONT-02 §11 measured. The preference is applied before the edition filter, so with 2014 preferred the filter's "2024" lists only the 2024-only entries. The Settings group is built from SHEET-04's parts because BRIEF P10 is not drawn.

**Differences from the row:** the badge is not new (CONT-19 made it).

**Found, not fixed:** the app-wide search and Quick rules still show both copies. New row CONT-126.

**Changelog:** one line.

---

### CONT-21 The import's entry counts match the sources

**Hat:** Count each type in each edition against the pinned source
**Depends on:** CONT-20 (the last importer)
**Size:** S
**Screen:** No
**SPEC:** §12 stage 3 gate ("all entities pass the schema, the number of entries matches the source")

---

#### 1. Where the code lives

**Main file:** `packages/content/test/import-counts.test.ts` — new. Nothing else changes.

#### 2. What is missing now

Each importer's own test checks its own type. Nothing adds the types up against the fetched files, so a whole source file dropped from an importer, or an entity type added without a source, passes every test. Measured at `e6edf9a`: SRD 5.1 imports 2056 entities in 24 types, SRD 5.2.1 imports 1977 in 26 types, 0 problems each.

#### 3. What it should look like when done

1. For each ruleset, the count of every entity type equals a number computed from the fetched source files, and no type is imported that the test does not list.
2. The entity total equals the sum of those counts.
3. Every entry of every one-to-one source file has an entity under its id.
4. All ids are distinct.
5. The entities open as a pack with nothing refused, no warning, and none lost.

#### 4. How to do it

One test file. A table says which source file makes each one-to-one type. The rest are rules taken from the importers' headers: features are `Features` + `Traits` + background features; items are `Equipment` + `Magic-Items` + `Poisons`; rules are every `Rules` entry that is not a chapter + `Alignments`; tool kinds are the distinct references of the tool groups of `Proficiencies`. Types with no source file are constants measured from the source (§8). The importers are not changed.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/import-counts.test.ts` — 10 tests, 5 per ruleset.
- Control numbers: computed from the fetched files inside the test; the constants are in §8. A wrong constant (`areaShape` 5 to 4) was tried and fails 2 tests per edition; it was put back.

#### 8. Checked against the source

Measured from `5e-database` at `e6edf9a`:
- Size: 6 distinct sizes in both editions' monsters. Creature types: the monsters' `type` has 15 (2014) and 16 (2024) distinct strings, because of swarm and sub-kind spellings; the importer's 14 types are the SRD's list. The constant is the importer's table, so this one is a guard against a type being added or removed, not a proof against the source.
- Item rarity: 7 in 5.1 (6 names + `Varies`); 5.2.1's `rarity` text has 13 spellings of the same 6 rarities and "Rarity Varies". Constant 7.
- Area shapes: 5 distinct `area_of_effect.type` in 5.1. 5.2.1 has none; its texts name the same 5 and the Emanation: 6.
- Feat categories: 4 distinct `type` in 5.2.1's `Feats`; 5.1 has none.
- Rule topics: 15 of ADR 013 item 18 plus 2 (5.1) or 1 (5.2.1) extra, as `rules.ts` states.
- `Rules`: 0 chapters in 5.1 and 2 in 5.2.1; `Backgrounds`: 1 entry with a `feature` in 5.1, none in 5.2.1.

#### 9. Not in this ticket

- Counts inside an entity (levels of a class, entries of a spell list): each importer's own test.
- Rules chapters not in 5e-database: CONT-73 derives them; here they are counted as the fetch left them.

#### 10. Rake check

- **No rules text without an open license:** the test asserts ids and numbers only.
- **Measure, never estimate:** counts are computed from the files; constants are in §8.
- **Everything is data / engine purity:** a test only; no code changes.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 893 files, no fixes; `pnpm typecheck` clean; `pnpm test` 214 files, 2642 passed, 0 failed, 63.2 s (plus 1 file, 2 passed, in the second project). `apps/web` is untouched, so no e2e.

**Measured counts**, SRD 5.1 / SRD 5.2.1: spell 319 / 339, class 12 / 12, subclass 12 / 12, feature 446 / 299, species 9 / 9, lineage 4 / 24, background 1 / 4, feat 1 / 17, item 599 / 458, monster 334 / 341, rule 146 / 275, ruleTopic 17 / 16; total 2056 / 1977.

**Differences from the row:** none. The first run passed at once, so the test was checked by breaking a constant (§7), and the pack check was fixed once, because its first form read a field that does not exist and checked nothing.

**Found, not fixed:** the fixed-list types (creature types, rarities, sizes) have no file to count against, so the test cannot catch a missing one. Nothing else.

**Changelog:** nothing a person can see.

---

### CONT-55 A bookmark is kept from an entry's window

**Hat:** A bookmark button keeps an entry or a rule on the device
**Depends on:** CONT-02, CONT-19, CONT-54
**Size:** S
**Screen:** Yes — the entry window (board `V3-Entry`) and the rule window (board `QuickRule`) of `docs/design/mockups/`; their row in `docs/design/BRIEF.md` Part 5 (P17)
**SPEC:** §7.3; ADR 013 items 6 and 17, ADR 014 item 13

---

#### 1. Where the code lives

**Main file:** `apps/web/src/shared/BookmarkButton.tsx` — changes (CONT-03 left it empty). `apps/web/src/db/bookmarks.ts` — new: read, add and remove one row. `apps/web/src/db/db.ts` — `BookmarkRow` gains `kind`. `library/windows/EntryWindow.tsx` and `quickRules/RuleWindow.tsx` — each draws the button. `locales/en/bookmarkButton.json` — its text.

#### 2. What is missing now

Measured on `6f0c3a4`: `BookmarkButton.tsx` is `export {};`, `bookmarkButton.json` is `{}`, and neither window has a bookmark button. `BookmarkRow` holds only `id` and `addedAt`, so a bookmarked id cannot say whether it names a library entry or a rule.

#### 3. What it should look like when done

1. The entry window has a bookmark button next to Share, and the rule window has one before Close. Each is a 44 × 44 button.
2. A tap on an unmarked entry writes one row `{ id, kind, addedAt }` to the `bookmarks` table; the button then reads "Remove bookmark" and `aria-pressed="true"`, with a filled icon.
3. A second tap deletes the row; the button reads "Bookmark" again.
4. The mark is read from the row when the window opens, so it stays after a reload and after the window is closed and opened again.
5. An id has at most one row. Marking a marked id keeps the first row and its time; removing an unmarked id changes nothing.
6. An entry window for an address the library does not hold has no bookmark button.
7. If a write fails, the button stays as it was and a status line (read aloud, not drawn) says "The bookmark could not be saved."

#### 4. How to do it

`bookmarks.ts` takes the table as a last argument, defaulting to `db.bookmarks`, as the other `db/` files do. `BookmarkButton` reads the row in an effect keyed by the id, and changes its state only after the write resolves. `kind` is `'entry'` or `'rule'`; CONT-56 reads the name and the window to open from the id.

#### 5. Stored data

`BookmarkRow` gains `kind: 'entry' | 'rule'`. No new Dexie version and no migration: the `bookmarks` table has an index only on `addedAt`, nothing wrote a row before this ticket (CONT-02 measured 0 rows, and `db.ts` says later phase 3 rows add fields, never a version), so no stored row lacks `kind`.

#### 6. What a person will see

The entry window at 360×800 with the mark on (`bookmark-on.png`, sent in the chat). Keys of `bookmarkButton`: `add` "Bookmark", `remove` "Remove bookmark", `failed` "The bookmark could not be saved." The Quick rules page has no window open from a card yet (the topic window of CONT-54 is not mounted by a page), so the rule window's button is checked in markup only.

#### 7. Tests

- `apps/web/test/cont-55-bookmark.test.tsx` — 9: one row with its kind and time; a second add keeps the first row; entry and rule as two kinds; remove and a remove of nothing; one id's removal keeps another; a table of its own; the button's first state; the button in the entry window after Share, not in the not-found window; the button in the rule window before Close.
- `apps/web/test/storage.test.ts` — its two bookmark rows now carry `kind`.
- `apps/web/e2e/library-bookmark.spec.ts` — Chromium 360×800: the button is at least 44 × 44; a tap marks, a reload keeps it, Close and reopen keep it, a second tap removes it, a reload keeps it removed.
- Control numbers: the table's row count and `aria-pressed` after each step; the mini-pack's Bless (SHEET-08).

#### 8. Checked against the source

ADR 013 items 6 and 17 (the button's place and the section) and ADR 014 item 13 (a table on the device, outside any character). No rules fact is used.

#### 9. Not in this ticket

- The Bookmarks page's list: CONT-56.
- A bookmark button in the topic window of Quick rules: ADR 013 item 18 names none.
- Unmarking from the Bookmarks page: CONT-56.

#### 10. Rake check

- **A person's saved data:** the row lives only on the device and nothing uploads it; no stored shape of a character changes.
- **No look in a component, no visible literal:** the `icon-button` part and token classes; every text is an i18n key; lint passes.
- **Ids are stable:** the row is keyed by the entity's own id; renaming never changes it.
- **Missing is not broken:** a failed read shows the button unmarked; a failed write leaves it as it was.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` clean; `pnpm typecheck` clean; `pnpm test` 215 files, 2651 passed, 0 failed, 48.9 s (speed project: 2 passed); `pnpm e2e` 146 passed, 0 failed, 1.9 min (all after the last rebase). Screenshot `bookmark-on.png` (the Bless window, mark on) was sent in the chat; it is not committed. The rule window is not on a screen yet, so it has no screenshot.

**Decisions (ADR 002):** `kind` is stored so the Bookmarks page can open the right window without guessing from the id's shape. No version bump: nothing wrote a row before this ticket. A class opens in the entry window too, so it is bookmarked the same way.

**Differences from the row:** none.

**Found, not fixed:** nothing outside the hat.

---

### CONT-52 The Monsters topic lists its entries · M

**Hat:** The Monsters topic groups, marks, shows and narrows the monsters
**Where:** `apps/web/src/library/topics/monsters.ts` — it was empty; `apps/web/src/locales/en/libMonsters.json` — the texts
**Depends on:** CONT-18 (the list), CONT-19 (the window), CONT-20 (the import)
**Screen:** Yes — no `Monsters` list board exists; the list follows `V3-Library` and the window `V3-Entry` (BRIEF P7). A stat block's screen is not this row's.

**What it should look like when done:**
1. A card's second line says the challenge rating, the sizes and the creature type ("CR 1/4 · Medium Humanoid"); ratings below 1 are written 1/8, 1/4, 1/2.
2. The list opens grouped by challenge rating from the lowest; it can be grouped by creature type or by size instead, and sorted by challenge rating, hit points or armor class.
3. Two marks, with a legend: legendary actions, and a lair (the monster has `xpInLair`).
4. The window's type line says the sizes and the creature type; its box has Challenge (with XP when known), Armor class, Hit points ("256 (19d12)") and each speed the monster has, in feet.
5. The list can be narrowed by creature type and by size (a two-size monster matches both).

**Tests:** `apps/web/test/library-monsters.test.ts` — 8: the topic's own filter, the rating order with fractions, the two other groupings, card and type line, marks, the box, the two sorts, the two filters. `apps/web/e2e/library-monsters.spec.ts` — 1, Chromium 360×800: the page opens, no sideways scroll. `library-list.test.ts` — one line: its "default group is none" check named this topic; it names Conditions, and Monsters is checked to open on the rating. Control values: the SRD 5.1 Goblin (CR 1/4, 50 XP, AC 15, 7 (2d6)), Giant Rat (CR 1/8, 25 XP) and Adult Red Dragon (CR 17, 18,000 XP, AC 19, 256 (19d12), speeds 40/40/80) as the import gives them.

**What came out of it:** Gate, 2026-12-04: `pnpm lint` 898 files, no fixes; `pnpm typecheck` clean; `pnpm test` 216 files, 2659 passed, 0 failed, 61.0 s (after the last rebase); `pnpm e2e` 147 passed, 0 failed, 2.3 min. Screenshots (`monsters-dark.png`, `monsters-light.png`, 360×800) were sent in the chat; they are not committed. The built-in packs hold no monsters until CONT-61, so the unit test writes its entries and the screenshots show an empty list.
**Decisions (ADR 002):** the creature types are listed in the alphabet and the sizes smallest first, a key a pack adds comes after them (the way magic items treat rarities); the sorts put the highest value first; the box shows the armor class values of all the monster's ways, joined; the box leaves out the six scores, saves, senses and the abilities (the stat block's screen).
**Found, not fixed:** nothing new. CONT-116 (gear and spellcasting fields) still stands.
**Changelog:** one line.

---

### CONT-42 Entry text links a word to its entry or rule

**Hat:** A word of a text whose entry or rule exists is a link that opens it in a floating window
**Depends on:** CONT-19 (the entry window), CONT-54 (the rule window)
**Size:** M
**Screen:** No new screen: the text inside the entry window (`V3-Entry`), the rule window (`QuickRule`) and the sheet's description
**SPEC:** §4.2 (the link mark `{@…}`); ADR 013 item 18

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/term-links.ts` — new, pure. It builds the index of terms from the packs and cuts a text into plain pieces and links.
`apps/web/src/library/LinkedText.tsx` — new: one paragraph with its links (and its dice), and the window a link opens.
`windows/EntryWindow.tsx`, `quickRules/RuleWindow.tsx`, `shared/Description.tsx` — change: their text goes through `LinkedText`.
`locales/en/libEntry.json` — two keys.

#### 2. What is missing now

Measured on `6f0c3a4`: the three places that show a text draw it as a plain `<p>`. No word opens anything, and `splitDice` is the only piece of the text the entry window makes tappable. The SPEC's `{@…}` mark is read nowhere (`grep -rn "{@" apps packages --include=*.ts*` finds one line in an importer comment, none in a reader).

#### 3. What it should look like when done

1. In a text, a word that is the name of a rule or of a condition is a link in any case ("concentration" opens the Concentration rule).
2. A word that is the name of any other entry the library lists, or an alias of one, is a link only as it is written ("Fireball"); a lower-case "light" stays plain.
3. A word is a whole word: "prone" inside "sprone" is not a link.
4. A name in the other language matches too.
5. A word with no target stays plain. The pieces joined give the text back.
6. Only the first match of a target in one paragraph is a link.
7. An entry never links to itself, nor to its copy in the other edition. A name both editions have opens the copy of the text's own ruleset.
8. `{@kind id|label}` is a link when the id exists and its label as plain text when it does not; `{@roll …}` and `{@dc …}` are plain text.
9. A link opens its entry in the entry window, or its rule in the rule window, over the screen; a link in that window opens another over it. Escape closes the top one only. Focus returns to the link.
10. Dice stay tappable in the entry window and stay plain in the rule window.

#### 4. How to do it

`buildTermIndex` reads the names and aliases of every entity a library topic includes, then every rule, into a map from the lower-cased term to its targets, and one pattern of all terms, longest first. `splitLinks` runs the pattern over the text, drops matches inside a longer word, checks the case for entries, picks a target (not itself, own ruleset first) and keeps each target once. `LinkedText` draws the pieces, cuts the plain ones for dice, and holds the open target in state; the window is drawn in a portal in a `z-30` wrapper, so it is over every other window.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The text of an entry, a rule or a sheet description, with the linked words in bold with a dotted underline. A tap opens the window. Keys of `libEntry`: `openEntry` ("Open {{name}}"), `openRule` ("Open the rule {{name}}").
The built-in packs carry no text and no rules yet (CONT-61), so no link shows in the running app until they do; no screenshot is possible.

#### 7. Tests

- `apps/web/test/cont-42-term-links.test.tsx` — 13: rule in any case; condition in any case and in the other language; entry only as written, alias, plain words; whole words; first match once; no self link, own ruleset first; the `{@…}` mark; no packs; the markup of a link and of dice; the rule window with its topic; the entry window.
- Control numbers: invented entities in the built-in pack's frame; no rules text.

#### 8. Checked against the source

ADR 013 item 18 and SPEC §4.2. No rules fact is used.

#### 9. Not in this ticket

- The text of the SRDs and the rules in the built-in packs: CONT-61.
- A subclass's own window and a species' lineages as links: they open through the same index once they are listed by a topic.
- Plurals and other word forms ("conditions", "spells") are not matched.

#### 10. Rake check

- **No look in a component, no visible literal:** parts and token classes; the two labels are i18n keys; lint passes.
- **Missing is not broken:** a target missing from the packs opens the entry window's "not in the library" line; a `{@…}` mark with an unknown id is its label.
- **Everything is data:** the terms come from the packs and the topics' own `includes`, no name is written in code.
- **Ids are stable:** nothing is renamed.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 901 files, no fixes; `pnpm typecheck` clean; `pnpm test` 217 files, 2672 passed, 0 failed, 57.1 s; `pnpm e2e` 147 passed, 0 failed, 2.2 min (all after the last rebase).

**Decisions (ADR 002):** case rule (item 2 above) because the SRD text has no marks and a lower-case "light" is the word; first match once, so a paragraph is not a field of links; the same entry in the other edition counts as itself (the id after the pack's name, CONT-58). The sheet's description links too, with no own id (it holds the description only).

**Differences from the row:** the `{@…}` reader is a small parser in the same file, not a react-markdown plugin: the texts are plain strings and the app draws no Markdown.

**Not run:** the tap that opens a window has no browser test: the built-in packs have no text yet, and the app has no DOM test library. The windows are rendered by the unit tests; the tap is one `setState`.

**Found, not fixed:** nothing new.

**Changelog:** nothing yet: no built-in text has a link until CONT-61.

---

### CONT-56 The Bookmarks page lists the person's bookmarks

**Hat:** The Bookmarks page lists, opens and removes the bookmarks
**Depends on:** CONT-03 (the frame), CONT-55 (the rows)
**Size:** S
**Screen:** Yes — no `Bookmarks` board exists (BRIEF Part 5 lists it as "written in an ADR, not drawn yet"); the cards follow the Quick rules cards (CONT-53) and the library cards (CONT-18).
**SPEC:** §7.3; ADR 013 item 17, ADR 014 item 13

---

#### 1. Where the code lives

**Main file:** `apps/web/src/pages/BookmarksPage.tsx` — changes (CONT-03 left the frame). `apps/web/src/bookmarks/items.ts` and `href.ts` — new: a stored row read against the packs, pure. `apps/web/src/db/bookmarks.ts` — gains `listBookmarks`. `apps/web/src/locales/en/bookmarks.json` — the texts. `apps/web/e2e/navigation.spec.ts` — the Bookmarks tile is no longer an empty page (one line, as CONT-57 did for Sources).

#### 2. What is missing now

Measured on `b23355f`: the page is the title and the back arrow, nothing else; `bookmarks.json` holds `title`. A bookmark made by CONT-55's button cannot be seen anywhere but in its own window.

#### 3. What it should look like when done

1. The page lists every row of the `bookmarks` table, newest first; rows made in the same instant go in id order.
2. A card shows the name, the source badge and a second line: the library topic of an entry ("Spells"), or "Quick rules · <topic name>" for a rule.
3. A tap on a card opens the entry over its topic's list (`/library/<topic>?entry=<id>`), or the rule on the Quick rules page (`/quick-rules?topic=<key>&rule=<id>`).
4. Each card has a 44 × 44 × button that removes the row at once; the list watches the table, so a change made elsewhere shows without a reload.
5. No rows: "Nothing bookmarked yet. Tap the bookmark in an entry or a rule to keep it here."
6. A row whose id no installed pack holds, or whose kind does not fit the entity, shows "Missing: <id>" with no link and the same × button.
7. A failed read says "The bookmarks could not be read."; a failed removal says "The bookmark could not be removed." and the row stays.

#### 4. How to do it

`itemOf(row, packs)` finds the entity in the packs, then: kind `rule` needs a `rule` entity (its `topic` is the Quick rules topic); kind `entry` takes the first topic of the library's picker order whose `topicDef(topic).includes(entity)`. The page subscribes with `liveQuery`, as the Characters page does.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The page at 360×800 (`bookmarks-dark.png`, `bookmarks-light.png` with Bless bookmarked, `bookmarks-empty.png`), sent in the chat. Keys of `bookmarks`: `title`, `count` (one/other), `empty`, `failed`, `list`, `rule` "Quick rules", `missing`, `remove` "Remove bookmark {{name}}", `removeFailed`.

#### 7. Tests

- `apps/web/test/cont-56-bookmarks.test.tsx` — 8: newest first with the id tie-break; an empty table; an entry found with its source, topic and address; a rule found with its Quick rules address; an unknown id and rows of the wrong kind kept as missing; the given order kept; the first topic that lists an entry; the frame before the rows are read.
- `apps/web/e2e/bookmarks.spec.ts` — 1, Chromium 360×800: the empty page; a bookmark made in the Bless window is listed with its name, edition and topic; the × is at least 44 × 44; no sideways scroll; the card opens the window; × empties the list and a reload keeps it empty.
- `apps/web/e2e/navigation.spec.ts` — the Bookmarks tile no longer expects an empty page.
- Control values: the mini-pack's Bless (`srd-2014:spell/bless`, SHEET-08); the rule and its topic in the unit test are invented.

#### 8. Checked against the source

ADR 013 item 17 (the section, "stay on the device") and ADR 014 item 13 (a table outside any character). No rules fact is used.

#### 9. Not in this ticket

- A Bookmarks board and its design check: BRIEF Part 5 says none is drawn; the cards follow the existing lists.
- The Quick rules page does not mount its topic and rule windows yet (CONT-54's windows have no page), so a rule's card lands on that page with the address ready.

#### 10. Rake check

- **A person's saved data:** rows are read and deleted on the device only; nothing uploads.
- **No look in a component, no visible literal:** `card` and `icon-button` parts and token classes; every text is an i18n key.
- **Missing is not broken:** a missing id is a card, not an error.
- **Ids are stable:** a row follows its entity's id.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 905 files, no fixes; `pnpm typecheck` clean; `pnpm test` 218 files, 2680 passed, 0 failed, 57.7 s; `pnpm e2e` 148 passed, 0 failed, 2.4 min (all after the last rebase). Screenshots (360×800) were sent in the chat; they are not committed.

**Decisions (ADR 002):** a row of the wrong kind for its id is treated as missing rather than guessed at; the library topic of an entry is the first in the picker's order that lists it; a bookmark made on a 2014 entry is listed whatever "prefer 2014/2024" says, since the person chose it.

**Differences from the row:** none.

**Found, not fixed:** `QuickRulesPage` does not draw `TopicWindow` or `RuleWindow`, so a rule's bookmark card, like the search cards, opens the page without a window. It is for the row that mounts them; written as CONT-127.

**Changelog:** one line.

---

### CONT-123 A spell's effects count while its switch is on

**Hat:** The engine names a listed spell whose switch is on
**Depends on:** Nothing
**Size:** M
**Screen:** No
**SPEC:** §6.8 item 3; ADR 021 item 1

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/spell-switches.ts` — new: `switchedSpells`. `packages/system-5e/src/module.ts` — `entities` adds its result.

#### 2. What is missing now

`fifthEditionModule.entities` names the species, background, classes, feats, equipped items and the unconscious condition. It names no spell, so a spell's own `effects` never apply (ADR 021 context).

#### 3. What it should look like when done

1. A spell in any class's or subclass's `known` or `prepared` list, with a toggled effect whose switch is on, is named: its effects and grants apply.
2. The switch is the effect's part `<spell id>#<effect id>` in `state.toggles`; unset, the effect's `toggle.default` decides.
3. A listed spell with every switch off is not had, as today. A spell on no list is not had, whatever its switch.

#### 4. How to do it

`switchedSpells(character, find)` collects the listed ids once, keeps those that are spells with a toggled effect that is on, and returns `{ id }` for each. `entities` spreads it. `activeEffects` still filters each effect by its own switch.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The cast panel and "Active: <spell>" are CONT-124.

#### 7. Tests

- `packages/system-5e/test/cont-123.test.ts` — 4, on a made-up spell with a toggled `ac.bonus` +2 on golden A: off (stored false, or unset) is the AC without the spell; on is 2 higher; an unset switch follows `default: true`; an unlisted spell is not had even with its switch on.
- Control numbers: the effect's own +2, compared with golden A's AC without the spell; no value is copied from a run.

#### 8. Checked against the source

Nothing to check: no rules fact, ADR 021 only.

#### 9. Not in this ticket

- Casting turns the switch on, a rest or the end of concentration turns it off, "Active: <spell>": CONT-124.
- The spells' mechanics files: CONT-38.

#### 10. Rake check

- **Everything is data:** no spell id or effect is named in code.
- **Missing is not broken:** a listed id no pack has is skipped here; gathering already warns for a named one.
- **A stored-shape change needs a migration:** none changes.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 907 files, no fixes; `pnpm typecheck` clean; `pnpm test` 219 files, 2684 passed, 0 failed, 59.9 s (speed project 2 passed, 2.3 s). `pnpm e2e` not run: `apps/web` is untouched.

**Differences from the row:** none. A spell with a default-on switch counts with nothing stored, as `activeEffects` does for any effect.

**Found, not fixed:** nothing.

**Changelog:** nothing; no screen changes until CONT-124.

---

### CONT-115 The library, search and Quick rules leave out the books switched off on Sources

**Hat:** Make the lists read the Sources switches
**Depends on:** CONT-57, CONT-58
**Size:** S
**Screen:** No new screen. The library's Sources sheet (board "Library") and the Sources page (board "Sources") keep their look.
**SPEC:** §3 (packs), §9 (search); ADR 003 item 7, ADR 010 item 2, ADR 013 items 17 and 18

---

#### 1. Where the code lives

**Main file:** `apps/web/src/content/usePacksInUse.ts` — new, a hook that watches the switches and returns the installed packs that are in use. `content/sources.ts` gets the pure `packsInUse()`. `pages/LibraryPage.tsx` and `pages/QuickRulesPage.tsx` read the hook; `library/list.ts` loses the `off` choice.

#### 2. What is missing now

CONT-57 stores `inUse` in each pack's row, and no list reads it (`grep inUse apps/web/src` found only `content/sources.ts` and `SourcesPage.tsx`). The library has its own Sources sheet that keeps its choice in the address (`?off=srd-2024`), so a book switched off on the Sources page still fills the library, and Quick rules read every installed pack.

#### 3. What it should look like when done

1. With SRD 5.1 switched off on the Sources page, `/library/classes` lists 3 entries (all 2024) and a search for "cleric" finds none.
2. The library's Sources sheet shows the same switches: a box unticked there is the switch off on the Sources page, kept after a reload.
3. A book switched off is not a Filter choice and is not in the address (`off=` is gone).
4. Quick rules topics and rule search read the packs in use.
5. A link to an entry or a rule of a switched-off book still opens it.
6. A fresh device lists both SRDs.

#### 4. How to do it

Decision (ADR 002): the library's own sheet stays, as the board draws it, and writes the stored switch; the address no longer carries `off`. A hook watches the `packs` table with `liveQuery`, so a switch changes every open list at once. Until the first read lands, every pack is in use, which is what a fresh device holds. Windows, links and the term index keep reading every installed pack.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a new screen. The Sources sheet's counts still show what each book holds, switched on or off.

#### 7. Tests

- `apps/web/test/cont-115-in-use.test.ts` — 4: both SRDs in use when nothing is stored; a switched-off pack left out and taken back; the Classes topic lists only 2024 entries with 2014 off and none with both off; Quick rules topics and search with a pack off.
- `apps/web/test/library-list.test.ts` and eight sibling tests — the `off` choice is gone.
- `apps/web/e2e/library.spec.ts` — the Sources sheet test now checks the Sources page switch and the reload; a new test switches a book off on the Sources page and checks the list and its search.
- Control values: the Classes topic of the mini-packs, three classes in each SRD (cleric, paladin, wizard in 5.1; fighter, paladin, wizard in 5.2.1).

#### 8. Checked against the source

Nothing to check.

#### 9. Not in this ticket

- The device's search rows (`entityIndex`) are still written for every installed pack: CONT-128.
- The app-wide search honouring "prefer 2014": CONT-126.

#### 10. Rake check

- **A person's saved data:** the switch is the same row CONT-57 writes; nothing new is stored.
- **No visible literal, no look in a component:** no new text or style.
- **Missing is not broken:** a link to a switched-off book's entry opens it; nothing throws.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 907 files, no fixes; `pnpm typecheck` clean; `pnpm test` 220 files, 2688 passed, 0 failed, 57.4 s (after the last rebase); `pnpm e2e` 149 passed, 0 failed, 2.3 min.

**Differences from the row:** none. The row left "the sheet uses it or goes"; it uses it. The sheet's switch is no longer a Filter choice, so the Filter button's count does not include it.

**Found, not fixed:** `syncEntityIndex` is called at start with every installed pack, so the `entityIndex` rows of a switched-off book are kept, and nothing resyncs when a switch changes (its header says rows of a pack no longer in use are dropped). Nothing reads the rows yet. Written as CONT-128. Also: until the first watch result lands (a few ms) the lists show every pack.

**Changelog:** one line.


### CONT-100 A spell's window shows its range, casting time, components and duration

**Hat:** Fill a spell window's properties box
**Depends on:** CONT-43, CONT-72
**Size:** S
**Screen:** Yes — the spell's entry window (CONT-19's window, CONT-43's topic); no board draws the box, it follows the other topics' boxes
**SPEC:** §7.3

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/topics/spells.ts` — changes: `properties`. `apps/web/src/locales/en/libSpells.json` — new keys. `apps/web/test/entry-window.test.tsx` — one test's premise.

#### 2. What is missing now

The spells topic gave the window a type line and no `properties`, so the box under the type line was empty for a spell (`def.properties` undefined; measured by reading `topics/spells.ts`).

#### 3. What it should look like when done

1. A spell's box has rows Casting time, Range, Components, Duration, in that order; Bless (SRD 5.1) reads "1 action", "30 ft", "V, S, M (A sprinkling of holy water.)", "Concentration, up to 1 minute".
2. A range with an area says it: Fireball "150 ft (20-ft sphere)"; a self range with an emanation "Self (30-ft emanation)"; a pack's own shape keeps its key ("10-ft wall").
3. A material with a cost adds a row Material cost: "300 gp, consumed" or "50 gp".
4. Each duration kind has words: instantaneous, timed (round, minute, hour, day, with "Concentration, up to" for a concentration spell), until dispelled, until dispelled or triggered, special.
5. Every spell of both SRDs (319 + 339) gets four or five rows with no key left unsaid.

#### 4. How to do it

`rangeText`, `componentsText` and `durationText` build a `TopicText` each. Component letters, shapes and durations are i18next keys (`components.vsm`, `areaShape.sphere`, `duration.concentration.minute`), plural by `count`; the area is nested into the range with `$t(areaShape.<shape>)`.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The spell window at 360×800 (`spell-properties-dark.png`, `spell-properties-light.png`, Bless), sent in the chat. Keys of `libSpells`: `property.*`, `range.*`, `areaShape.*`, `components.*`, `materialCost.*`, `duration.*`.

#### 7. Tests

- `apps/web/test/cont-100-spell-properties.test.ts` — 7: Fireball, Detect Magic, Revivify, Shield, a kept cost with a sight range and "until dispelled or triggered", Wish's unlimited range, an emanation, a pack's own shape, a non-spell; and all 658 imported spells say four or five rows with no key, `$t(` or empty value.
- `apps/web/e2e/library-spells.spec.ts` — 1, Chromium 360×800: Bless's four rows and values, no sideways scroll.
- `apps/web/test/entry-window.test.tsx` — its "no box" test used the spells topic as the topic with no rows; it now takes the spells topic without `typeLine` and `properties`.
- Control values: SRD 5.1's own spell lines (Fireball, Detect Magic, Revivify, Shield, Bless), written by hand.

#### 8. Checked against the source

SRD 5.1 spell lines: Fireball 150 feet, 20-foot-radius sphere, V S M (tiny ball of bat guano and sulfur), instantaneous; Detect Magic self, V S, concentration up to 10 minutes; Revivify touch, 300 gp diamonds consumed; Shield 1 reaction, 1 round; Bless 30 feet, concentration up to 1 minute.

#### 9. Not in this ticket

- A casting time's `note` (a reaction's trigger) is not shown; the spell's text says it.
- A school and a class named by the pack, not by a key: CONT-101.

#### 10. Rake check

- **No visible literal, no look in a component:** every word is an i18n key; the box is CONT-19's.
- **Everything is data:** a pack's own area shape and school key show as is.
- **Stored units are feet:** a range is read in feet and said "ft".
- **No rules text added:** the material words are the entity's own `components.m`.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 906 files, no fixes; `pnpm typecheck` clean; `pnpm test` 219 files, 2687 passed, 0 failed, 46.4 s; `pnpm e2e` 149 passed, 0 failed, 2.0 min. Screenshots (360×800) were sent in the chat; they are not committed.

**Differences from the row:** the material's cost is its own row (the SRD words already name it, the row repeats it as a number); the casting time's `note` is left out (§9). One test of CONT-19 changed its premise (§7).

**Found, not fixed:** the 2-column box has an odd count of rows when a spell has a material cost (five rows); the last cell is left empty. Cosmetic; no row written.

**Changelog:** one line.

---

### CONT-103 A trait can give a sense, a Fly Speed and a larger carrying capacity

**Hat:** Give traits three new paths
**Depends on:** CONT-35 (the species' traits), ENG-48 (the `size` key path)
**Size:** M
**Screen:** No
**SPEC:** §5.4 (`senses.<kind>`, `speed.<kind>`), §6.1

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/senses.ts` — new: the `senses.<kind>` paths, `capacity.sizeUp` and `capacity.carry`.
- `packages/system-5e/src/combat.ts` — `speed.<kind>.grant` and `speed.<kind>.match` beside each speed.
- `packages/system-5e/src/system.ts` — `SENSE_KINDS`; `packages/system-5e/src/module.ts` — the steps added.
- `packages/content/mechanics/` — the trait files (§4).
- `apps/web/src/locales/en/breakdown.json` — one rule label, `carryingCapacity`.

#### 2. What is missing now

Measured on `f28ab57`: `compute()` has no `senses.*` path, so an effect aimed at one gets a `noTarget` warning and the Darkvision traits are words (`meta.manual`). `speed.fly` is 0 for every character, because a speed has only a species' number as its base. No path holds "counts as one size larger"; Powerful Build has only its grapple advantage, and no carrying capacity is computed at all.

#### 3. What it should look like when done

1. `senses.darkvision`, `senses.blindsight`, `senses.tremorsense`, `senses.truesight` are paths, 0 when the character lacks the sense; an effect gives a range with `max`, so the larger range wins.
2. Every SRD 5.1 race with Darkvision has 60 feet; SRD 5.2.1's dwarf and orc have 120, its elf, gnome and tiefling 60, and the drow elf 120 (its lineage's 120 over the elf's 60). A human has 0.
3. Stonecunning (SRD 5.2.1) gives Tremorsense 60 feet only while its switch is on. The Ranger's Feral Senses gives Blindsight 30 feet.
4. `speed.<kind>.grant` is a number a trait gives as a base, the larger of it and the species' own; Dragon Wings (SRD 5.2.1) give `speed.fly.grant` 60 while out.
5. `speed.<kind>.match` above 0 makes that speed equal to `speed.walk` as it is, with one `path` step. Draconic Flight (from level 5) and SRD 5.1's Dragon Wings use it while their switch is on.
6. `capacity.carry` is Strength × 15, ×½ for Tiny, doubled for each size above Medium; `capacity.sizeUp` shifts the size by that many steps, and Powerful Build adds 1.

#### 4. How to do it

`senseSteps()` returns the zero paths and the capacity step, which reads `size` with `readKey`. `speedOf` checks `match`, then `grant`, before the species' number. The four effects that need a switch (`stonecunning`, both Dragon Wings, Draconic Flight) use the existing `toggle`.

#### 5. Stored data

Nothing stored changes. A computed path is not stored.

#### 6. What a person will see

Not a screen. The breakdown label `carryingCapacity` is the only visible text.

#### 7. Tests

- `packages/content/test/engine-cont-103.test.ts` — 11: each race and species' Darkvision, the drow's larger range, the breakdown naming the trait, Tremorsense on and off, Feral Senses, Draconic Flight on, off and below level 5, following a changed Speed, the Dragon Wings effects, and the capacity for Medium, the Goliath and each size.
- Control numbers from: the SRDs' texts in §8, not from a run.

#### 8. Checked against the source

- SRD 5.1 `rule/strength`, "Lifting and Carrying": capacity = Strength × 15; "For each size category above Medium, double the creature's carrying capacity … For a Tiny creature, halve these weights."
- SRD 5.2.1 `rule/carrying-capacity`: Tiny Str × 7.5, Small/Medium × 15, Large × 30, Huge × 60, Gargantuan × 120.
- SRD 5.2.1 `feature/powerful-build`: "You also count as one size larger when determining your carrying capacity."
- SRD 5.2.1 `feature/draconic-flight`: "a Fly Speed equal to your Speed"; `feature/draconic-sorcery-dragon-wings`: "a Fly Speed of 60 feet"; `feature/stonecunning`: Tremorsense 60 feet for 10 minutes; `feature/ranger-feral-senses`: Blindsight 30 feet; `feature/darkvision-60` and `-120`.
- SRD 5.1 `feature/dragon-wings`: "a flying speed equal to your current speed"; `feature/darkvision`: 60 feet.

#### 9. Not in this ticket

- Showing the carrying capacity or the senses on the sheet: new row.
- The Epic Boon of Truesight and the cap on a boon's stat: CONT-106.
- Goggles of Night and the Belt of Dwarvenkind: CONT-120.

#### 10. Rake check

- **Everything is data:** the senses are paths an effect aims at; the size table is one constant in the module, not in the core.
- **Missing is not broken:** a character with no size reads as Medium.
- **No visible literal:** the one new label is an i18n key.
- **Golden values:** none changed.

#### 11. What came out of it
**Gate, 2026-12-04:** `pnpm lint` 913 files, no fixes; `pnpm typecheck` clean; `pnpm test` 219 files, 2691 passed, 0 failed, 49.1 s; `pnpm e2e` 148 passed, 0 failed, 2.2 min.

**Decisions (ADR 002):** the senses are four kinds (`darkvision`, `blindsight`, `tremorsense`, `truesight`); a Fly Speed equal to the Speed is `speed.fly.match`, taking the walking speed as it is, so armor, bonuses and conditions are not counted twice; a fixed number is `speed.<kind>.grant`, a base like a species' number. The size table of the carrying capacity is one constant in `senses.ts` (the module is 5e's), no schema field.

**Differences from the row:** CONT-34's test "leaves Darkvision with no effect" now says Darkvision gives `senses.darkvision` max 60; that test described the state this row ends. No golden value changed.

**Found, not fixed:** nothing on the sheet shows a sense or the carrying capacity, and `Items.tsx` counts no limit; written as CONT-141. A character's `speed.fly` shows only where a row draws it.

**Changelog:** nothing a person can see changes.

---

### CONT-71 The schemas hold the class and background values the imports left out

**Hat:** The schemas get the class and background fields the imports left out, and the imports fill them
**Depends on:** CONT-08 (the classes), CONT-10 (the backgrounds), CONT-70 (the last schema version step)
**Size:** M
**Screen:** No
**SPEC:** §3 (both SRDs), §5.5 (grants), §5.7 (the published JSON Schema), §5.8 (migrations); ADR 003, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/system.ts` — changes: two grant kinds, `startingEquipment` and `expandedSpells`.
- `packages/system-5e/src/starting-equipment.ts` — new: reads a `startingEquipment` answer (items, pending choices, warnings, gold).
- `packages/system-5e/src/expanded-spells.ts` — new: reads the spells an `expandedSpells` grant adds.
- `packages/system-5e/src/entity-types.ts` — a subclass's `levels`. `module.ts` — the hooks. `character.ts`, `pack.ts` — version 12 → 13 and its steps.
- `packages/schema/src/prerequisite.ts`, `packages/engine/src/prerequisites.ts`, `packages/engine/src/compute.ts` — a `level` prerequisite may name a class; a module may list ids a character has that are not gathered.
- `packages/content/src/import/startingEquipment.ts` — new: the source's choices as slots. `classes.ts`, `backgrounds.ts` — fill the new fields.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.

#### 2. What is missing now

1. No grant holds a starting package or gold. SRD 5.1's Acolyte has `starting_gold` (15 gp); SRD 5.2.1's four backgrounds and twelve classes say "Choose A or B"; SRD 5.1's classes have 39 `starting_equipment_options`. The importers give them no grant; the words keep every line.
2. SRD 5.1's Sorcerer `creating_spell_slots` (a list) has no column. Lore's `additional_magical_secrets_max_lvl` and Devotion's `aura_range` (7 `subclass_specific` entries) have no table.
3. SRD 5.1's Fiend list (10 spells) is spells to choose from, not spells always prepared; `classes.ts` imports no grant for it.
4. 21 invocations of SRD 5.1 have `prerequisites` in the source; the importer drops them. A `level` prerequisite is the character's level, but "5th level" in an invocation is a warlock level.

#### 3. What it should look like when done

1. `startingEquipment` grants: slots of options, each option with `items`, `any` (picks), `gold`. 39 slots in SRD 5.1's classes, 12 in SRD 5.2.1's, one in each of its 4 backgrounds, the Acolyte's 15 gp.
2. A stored answer (`<entityId>#<grantId>-<slotId>` = option id, then the picks) gives the option's items as an `item` grant beside the grant; unanswered slots are pending choices; a class taken after the first gives none.
3. The Sorcerer's table has `creatingSpellSlots1` to `5` from level 2; Lore and Devotion have `levels`; `@classes.<key>.subclass.table.<column>` reads them.
4. The Fiend's 10 spells are `expandedSpells` grants at levels 1, 3, 5, 7, 9, and give nothing.
5. The 21 invocations have prerequisites; the level is `{ kind: 'level', min, class: 'warlock' }`; a known or prepared spell meets an `entity` prerequisite.
6. Version 12 → 13 with a step for characters and for packs, each tested; the published JSON Schema regenerated.

#### 4. How to do it

1. Schemas first (§1), then the module's reading, then the importers, then tests, then `pack-schema.test.ts --update`.
2. An option is one answer; a slot of one option is no choice. `any` is one pick of one item from `from`, with `qty` of it ("any two simple weapons" is two entries).
3. The import of a choice follows the source's `option_type`: `counted_reference` (an item, or a category when its `url` names one), `choice` (a category, or a list of categories: SRD 5.2.1's Monk), `multiple` (a package), `money`.
4. The items an answer gives are an `item` grant, `<grantId>-chosen`, made by the module's `grantsOf`; gathering then looks them up and warns for one no pack has.

#### 5. Stored data

`FIFTH_EDITION_SCHEMA_VERSION` 12 → 13. Every change is additive (two grant kinds, `levels` on a subclass, `class` on a `level` prerequisite), so both steps return the file as it is. Each has a test (`character.test.ts`, "CONT-71"). A new stored shape for a character's answers is a `choices` key; nothing else in `CharacterDoc` changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/system-5e/test/cont-71.test.ts` — 16: the schema accepts and refuses; answers give items, pending choices, gold, warnings; a later class gives none; an expanded list; a subclass's table; a class-level prerequisite; a known spell meets an `entity` prerequisite.
- `packages/content/test/import-cont-71.test.ts` — 15: counts and shapes of both imports, every named item is in the pack.
- `character.test.ts` — the two version steps. `pack-json-schema.test.ts` — three more checks the JSON Schema cannot say.
- Control numbers: measured from 5e-database at `e6edf9a` by a script outside the repository (§8).

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, read by script, 2026-12-04: 2014 `Classes` 39 `starting_equipment_options` (option types: `counted_reference` 63, `choice` 19, `multiple` 8); 2024 `Classes` 12 (one each; `multiple` 13, `money` 25, `choice` 3); 2014 Acolyte `starting_gold` 15 gp; 2024 `Backgrounds` 4 `equipment_options`. 2014 `Levels` `class_specific.creating_spell_slots` is a list of five `{spell_slot_level, sorcery_point_cost}` pairs (2, 3, 5, 6, 7) at level 2 and after, empty at level 1. `subclass_specific`: Lore 3 entries (levels 3, 6, 14: 0, 3, 3), Devotion 4 (7, 15, 18, 20: 10, 10, 30, 30). The Fiend's `spells`: 10, with `Warlock 1/3/5/7/9`. 2014 `Features` with `prerequisites`: 21 (`level` 16, `feature` 5, `spell` 3); 2024 has 0. No `[ПРОВЕРИТЬ]` is involved.

#### 9. Not in this ticket

- Putting the items and the gold of an answer into the inventory and the coins, and asking for the answers: the creation wizard (phase 4).
- Offering the expanded list's spells next to the class list: the wizard and the level-up (phase 4).
- Showing a class-level prerequisite with its class's name in the library (`apps/web/src/library/topics/feats.ts` shows "level N").

#### 10. Rake check

- **Everything is data / the core names no game:** the new grant kinds are in `system-5e`; the core got one optional field (`class` on `level`) and one optional hook (`hasIds`); neither names a spell or an item.
- **No ruleset checks scattered:** the importer's two rulesets differ in the source's shape, not in an `if`.
- **Missing is not broken:** an item no pack has is a `missing` warning; an answer the slot does not offer is a warning, never a block.
- **Ids are stable:** slot and option ids come from position (`choice-1`, `a`), the grant's id is `starting-equipment`.
- **A stored-shape change has a migration and its test:** §5.
- **Golden values:** no expected value changed; the fixtures' version number went 12 → 13.
- **No rules text in a test:** ids, keys, counts and shapes.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 923 files, no fixes; `pnpm typecheck` clean; `pnpm test` 224 files, 2739 passed, 0 failed, 55.6 s, then speed 2 passed (after the rebase onto CONT-103); coverage statements 99.03 % (4521/4565), lines 99.79 % (3948/3956). `pnpm e2e`: 150 passed, 0 failed, 2.1 min.

**Published schema:** `pack.schema.json` 107,490 → 111,951 bytes.

**Differences from the row:**
- "Reads it in the engine's inventory step": there is no step that fills the inventory from grants, and an `item` grant's items are looked up, not had (ENG-49). The module gives the chosen items as an `item` grant and reports gold with `startingGoldOf`; the wizard puts them in the inventory.
- The `entity` prerequisite for a spell would have been unmet for every character, since a known spell is no gathered entity. A module may now list such ids (`hasIds`); fifth edition lists the spells in `systemData.spells`.
- The Sorcerer's level-1 row has no `creatingSpellSlots` columns (the source's list is empty there); the old table test now says so.
- Fighter (SRD 5.2.1) has three options, A, B and C.

**Found, not fixed:**
- SRD 5.2.1 prints "Book (prayers)" and similar notes after an item; the source's `note` has no field, so the slot's item is the plain item. The words keep the note. New row CONT-129.
- The library shows a `level` prerequisite as "level N" even with a class. New row CONT-130.

**Changelog:** nothing for the changelog; a person sees nothing yet.


---

### CONT-126 Search leaves out the copy of an entry that the preferred edition does not have

**Hat:** The Quick rules search reads the preferred edition
**Depends on:** CONT-58, CONT-17
**Size:** S
**Screen:** No (the existing Quick rules page, no new state)
**SPEC:** §9 (search); ADR 005 item 3.5

---

#### 1. Where the code lives

**Main file:** `apps/web/src/quickRules/topics.ts` — `ruleHits` takes the edition. `apps/web/src/pages/QuickRulesPage.tsx` passes `settings.preferEdition`. `apps/web/test/quick-rules.test.tsx` — new tests.

#### 2. What is missing now

Measured 2026-12-04: the Library's lists already apply `preferred()` (CONT-58) before searching, so its search is covered. `ruleHits` (the Quick rules search) did not read the setting: a rule in both editions was listed twice whatever `preferEdition` held.

#### 3. What it should look like when done

1. With `none`, a search lists both copies of a rule both editions have.
2. With `2014`, only the 2014 copy; with `2024`, only the 2024 copy.
3. A rule only the other edition has stays in the list.

#### 4. How to do it

`ruleHits(packs, query, edition = 'none')` runs the rules through `library/list.ts` `preferred()` before building the search index. The page passes `useSettings().preferEdition`.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a new screen. The Quick rules search shows one card instead of two for a rule both editions have, when an edition is preferred.

#### 7. Tests

- `apps/web/test/quick-rules.test.tsx` — four tests: both copies by default and with `none`; 2014 only; 2024 only; a rule only one edition has is kept. Expected lists are written by hand from the fixture packs.

#### 8. Checked against the source

Nothing to check.

#### 9. Not in this ticket

- The Library's own search: it already reads the setting through its lists (CONT-58).

#### 10. Rake check

No look and no string literal added to a component. No edition check outside `preferred()`.

#### 11. What came out of it

**Measured:** gate green after the change: lint clean, typecheck clean, `2692 passed, 0 failed, 61.8 s` (220 files) in `pnpm test`; e2e result in the commit report.

**Differences from the row:** the row spoke of "the app-wide search"; the only search not already covered was Quick rules', so that is what changed. Two equal matches come back in the engine's order, so the new test sorts ids before comparing.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-124 Casting a spell turns its switch on, and a rest or the end of concentration turns it off

**Hat:** A cast, a long rest and the end of concentration move a spell's switches
**Depends on:** CONT-123
**Size:** M
**Screen:** Yes — the Features tab and the cast panel; no board draws "Active: <spell>", so it reuses the Features card and the sheet's switch row (`docs/design/BRIEF.md` Part 5, Features and Cast rows)
**SPEC:** §6.8 item 3; ADR 021 items 2 and 3

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/casting.ts` (cast, end of concentration), `actions.ts` (`spellSwitchesOff`, `concentrationEnded`), `spell-switches.ts` (`spellSwitchesOn`, `spellSwitchesOffAtRest`, `activeSpells`), `rests.ts` (long rest). `hit-points.ts` and `conditions.ts` end the concentration through the same helper. `apps/web/src/sheet/ActiveSpells.tsx` — new; `FeatureList.tsx` and `CastPanel.tsx` mount it. `packages/engine/src/trackers.ts` — `withDropped` (see §11).

#### 2. What is missing now

A cast changes the slot and the concentration only. A spell's toggled effect stays off until the person flips it by hand, and nothing switches it off.

#### 3. What it should look like when done

1. `castSpell` writes `state.toggles["<spell id>#<effect id>"] = true` for each toggled effect, in the same entry as the slot (two changes: `systemData.state.slotsSpent.1`, then the switch).
2. A switch already stored on is not written again.
3. A new concentration spell switches off the spell it replaces.
4. `endConcentration`, damage that ends it, an incapacitating condition and death switch off the spell held.
5. A long rest switches off every listed spell's switch that shows on (stored on, or unset with its default on). A short rest leaves them.
6. The Features tab shows a card "Active spells" with "Active: <spell>" and the switch, and the cast panel shows the same row for its spell; the switch turns it off, one change with an Undo toast.

#### 4. How to do it

`spellSwitchesOn(character, spell)` lists the writes. `concentrationEnded(character)` is the concentration change plus `spellSwitchesOff` of the held spell (stored-on switches with the prefix `<id>#`; it needs no pack). `deathChanges`, `hit-points.ts` and `conditions.ts` call it instead of writing the concentration change themselves. `activeSpells` feeds the screen.

#### 5. Stored data

Nothing stored changes: `state.toggles` already exists (ADR 021).

#### 6. What a person will see

Features tab (`?tab=features`), 360×800: a card "Active spells" above the groups, only while a spell is on; each spell is "Active: <name>" and a switch row labelled with the effect's own label. Cast panel: the same row between the description and the warnings, only when that spell is on. i18n: `features.active.title` "Active spells", `features.active.spell` "Active: {{name}}".

#### 7. Tests

- `packages/system-5e/test/cont-124.test.ts` — 8: the cast's entry holds the slot and the switch; a cast with no slot; no rewrite of a switch already on; long rest off for two spells; short rest leaves it; end of concentration switches off only the held spell; a new concentration replaces; damage to 0 ends concentration and the switch.
- `apps/web/test/features.test.tsx` — 2: the card with the switch on, nothing with it off.
- `apps/web/e2e/sheet.spec.ts` — 1: cast Ward from the Spells tab, AC rises, the Features card shows it, the switch turns it off and AC returns.
- Control numbers: the effect's own +2 over golden A's AC without it (SPEC §6.7); no value copied from a run.

#### 8. Checked against the source

Nothing to check: no rules fact, ADR 021 only.

#### 9. Not in this ticket

- Spells' mechanics files: CONT-38.
- Duration in rounds (Shield): ADR 021 item 4, by hand.

#### 10. Rake check

- **Everything is data:** no spell or effect is named in code.
- **Manual overrides win:** untouched.
- **No look in a component:** the new row reuses `Part` and `SwitchRow`.
- **No literal string:** both strings are i18n keys.
- **A stored-shape change needs a migration:** none changes.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 925 files, no fixes; `pnpm typecheck` clean; `pnpm test` 225 files, 2753 passed, 0 failed, 56.0 s; `pnpm e2e` 151 passed, 0 failed, 2.2 min (after the last rebase; an earlier run failed `library.spec.ts` CONT-115 on a timeout under load, and it passed alone and on the rerun).

**Differences from the row:** a core fix was needed. `withDropped` (`packages/engine/src/trackers.ts`) drops a stored switch of an entity that the action made unhad; a long rest that switches a spell off makes it unhad, so the entry had two changes at one place and was refused. It now skips a place the action already changed. It also keeps a stored `false` for a default-on switch, which dropping would have turned back on.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-120 An item can make a speed at least a value, and the Goggles of Night give a sense

**Hat:** An item makes a speed at least a value
**Depends on:** CONT-39 (the magic items' mechanics), CONT-103 (the path for a sense)
**Size:** S
**Screen:** No
**SPEC:** §5.4 (effects), §6.1; ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/combat.ts` — changes: `speed.<kind>.min`, a floor on a speed's base.
- `packages/content/mechanics/srd-2014/item/` and `srd-2024/item/` — new: `boots-of-striding-and-springing.json`, `goggles-of-night.json`. `srd-2024/item/belt-of-dwarvenkind.json` — a Darkvision effect.
- `packages/content/test/engine-cont-120.test.ts` — new.

#### 2. What is missing now

1. A speed is a base (a species', a `speed.<kind>.grant`) plus bonuses, with no floor. No effect can say "your speed becomes 30 feet unless it is higher".
2. The three items have no mechanics: `packages/content/mechanics/*/item/` has no file for the Boots of Striding and Springing or the Goggles of Night, and the 2024 Belt of Dwarvenkind has no Darkvision effect.

#### 3. What it should look like when done

1. `speed.<kind>.min` (an effect with `max`) makes the base the larger of the source's, the grant and the floor; what the character adds still counts on top. The breakdown names `speed.<kind>.min` when the floor is the base.
2. Boots of Striding and Springing, attuned: the SRD 5.1 Dwarf's 25 feet is 30; a speed of 30 or 35 is unchanged; the speed is not reduced for heavy armor (Strength 8 in chain mail: 20 without the boots, 30 with them). Not attuned: nothing.
3. Goggles of Night: Darkvision 60 for a character without it, 120 for one with 60. The 2024 Belt of Dwarvenkind, attuned: Darkvision 60; a 120-foot Darkvision stays 120.

#### 4. How to do it

`speedOf` reads `speed.<kind>.min` and takes `max(own, grant, floor)` as the base. The Boots set `speed.armorReduction` to 0, as the SRD 5.1 Dwarf does (ENG-45). The Goggles add 60 to `senses.darkvision` in the `final` phase, so they apply after every species' `max`, whatever the order of the entities.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/engine-cont-120.test.ts` — the numbers of §3 on the real built entities, both rulesets, attuned and not.
- Control numbers from: SRD 5.1 Dwarf speed 25 and Darkvision 60, Human 30; SRD 5.2.1 Wood Elf 35, High Elf Darkvision 60, Dwarf 120; the items' text below.

#### 8. Checked against the source

- Boots of Striding and Springing, `5e-SRD-Magic-Items.json` (both rulesets): 2014 "your walking speed becomes 30 feet, unless your walking speed is higher, and your speed isn't reduced if you are encumbered or wearing heavy armor"; 2024 "your Speed becomes 30 feet unless your Speed is higher, and your Speed isn't reduced by you carrying weight in excess of your carrying capacity or wearing Heavy Armor".
- Goggles of Night: "you have darkvision out to a range of 60 feet. If you already have darkvision, wearing the goggles increases its range by 60 feet." (2024 the same, "Darkvision").
- 2024 Belt of Dwarvenkind: "If you aren't a dwarf or duergar, you gain … Darkvision. You have Darkvision with a range of 60 feet."

#### 9. Not in this ticket

- The jump distance of the Boots (three times, or 30 feet for 10 of movement): no path computes a jump.
- The encumbrance half of "isn't reduced": the app does not count a carried weight against a speed.
- Showing a sense on the sheet: CONT-141.

#### 10. Rake check

- **Everything is data:** the floor is a path any effect can target; no item id appears in code.
- **Manual overrides always win:** the floor is in the base of the speed; the `speed.all.mul` of a condition still applies after it.
- **Each system's rules live in its module:** the change is in `system-5e`.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 930 files, no fixes; `pnpm typecheck` clean; `pnpm test` 226 files, 2760 passed, 0 failed, 60.2 s, plus the speed project 2 passed, 0 failed. `pnpm e2e` not run: `apps/web` is untouched.

**Decisions (ADR 002):** the floor is on the base, before bonuses, so Longstrider on top of the Boots is 40, as in the rules. The Boots' words "isn't reduced by heavy armor" are `speed.armorReduction` set to 0. The Goggles use the `final` phase for their `add`, not the order of the entities. The 2024 Belt's Darkvision is a plain `max 60`: a dwarf or duergar already has 60 or more, so the rule's exception changes nothing.

**Differences from the row:** the row's title named the Goggles; the 2024 Belt of Dwarvenkind, in the row's note, is done with them.

**Found, not fixed:** the Boots' jump and the encumbrance half have no path (§9); written as CONT-131.

**Changelog:** one line; the Speed on the sheet is visible.

### CONT-101 A spell's school and class show their pack's names, not their keys

**Hat:** Name a spell's school and class by the pack's own entity
**Depends on:** CONT-43, CONT-100
**Size:** S
**Screen:** Yes — the Library's Spells topic (CONT-43's boards; no new board, the text on the card, the window and the filter sheet is the same)
**SPEC:** §7.3, §8.2

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/topics/spells.ts` — changes. `topic.ts` (the hooks take the entry's pack), `list.ts`, `LibraryPage.tsx`, `windows/EntryWindow.tsx` (pass it), `windows/SpellCasters.tsx` (exports `keyOf`), `locales/en/libSpells.json`.

#### 2. What is missing now

`schoolText(key)` is `school.<key>` and `classText(key)` is `class.<key>`, and `libSpells` holds those keys for the eight SRD schools and eight casting classes only. A homebrew school `chronomancy` read `school.chronomancy` on the card, in the window's type line, in the school headings and in both filters. A topic's `of(entity)` had no way to reach the `spellSchool` or `class` entity.

#### 3. What it should look like when done

1. The card's second line, the type line, the school heading and the school filter say the `spellSchool` entity's name from the spell's own pack: "Chronomancy".
2. The class filter says the `class` entity's name: "Time Warden".
3. A key the pack has no entity for says `Missing: <key>` (SPEC §8.2), in the type line too: "Level 2, Missing: gone".
4. The eight `school.*` and eight `class.*` keys are gone from `libSpells`; no name is kept in the text.

#### 4. How to do it

1. `secondLine`, `typeLine`, a grouping's `of` and a filter's `of` take an optional second argument, the entries of the entry's own pack (the way `properties` already did). `filterValues` takes it too. The page, `list.ts` and the window pass `each.pack.pack.entities`.
2. `spells.ts` finds the entity of the type and key (`keyOf` of CONT-44: its `key`, or the last part of its id) and says it with the key `name` (`{{name}}`), or `missing` (`Missing: {{id}}`).
3. The type line takes the name as `{{school}}`; a missing one adds the i18next context `missing`, and `typeLine.*_missing` read "Missing: <key>".
4. Technical choice (ADR 002): the pack is the entry's own pack, as CONT-44 does for the classes; a homebrew spell whose school only another pack holds shows `Missing: <key>`.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The Library at Spells, 360×800: the same texts as before for the built-in packs ("Evocation", "Cantrip, Evocation", "Level 1, Divination (ritual)", the class filter "Wizard"). New English keys: `name`, `missing`, `typeLine.cantrip_missing`, `typeLine.plain_missing`, `typeLine.ritual_missing`. Removed: `school.*`, `class.*`.

#### 7. Tests

- `apps/web/test/cont-101-spell-names.test.ts` — a made-up pack with a school "Chronomancy" and a class "Time Warden": the card and the type line, `Missing: gone` for a school the pack lacks, the school headings, the school and class filter labels.
- `apps/web/test/cont-43-spells.test.ts` — its pack now holds the schools and classes it names; the expected texts did not change.
- `apps/web/e2e/library-spells.spec.ts` — unchanged; it reads "Evocation" over the built-in mini-pack.
- Control numbers from: the names written by hand in the test's pack.

#### 8. Checked against the source

Nothing to check. The schools and classes of both built-in packs are entities (`spellSchool`, `class`) made by the import (CONT-71 and earlier).

#### 9. Not in this ticket

- Looking the key up in other installed packs when the entry's own pack lacks it: a new decision for the owner if it is wanted. Answered: the owner said yes (2026-12-05); CONT-185 owns the fact.
- The sheet's cast panel names a school by `computed.byKey`, already by entity (`CastPanel.tsx`).

#### 10. Rake check

- **No user-facing string literal in a component:** the words are `libSpells` keys; the names come from entities.
- **Missing is not broken:** a missing entity shows `Missing: <key>` and never throws.
- **Everything is data:** a school is no longer a key list in code; a custom school works as an SRD one.
- **No ruleset checks:** nothing reads the edition.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 924 files, no fixes; `pnpm typecheck` clean; `pnpm test` 225 files, 2742 passed, 0 failed, 48.4 s, then speed 2 passed; `pnpm e2e` 150 passed, 0 failed, 1.9 min (an earlier full run had one `library-prefer.spec.ts` failure under load; it passed 3 of 3 alone and in the second full run).

**Differences from the row:** none. The hooks' pack argument is optional, so the other topics and their tests did not change.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-114 Settings opens the About screen, with the thanks to ITS Theme

**Hat:** Settings opens the About screen, which thanks ITS Theme
**Depends on:** CONT-59 (the About screen)
**Size:** S
**Screen:** Yes — no board of Settings or the app's About exists; built from `SettingsPage`'s cards and BRIEF P10 frame 1 ("About (license credits, thanks to ITS Theme, support links)")
**SPEC:** §11; ADR 005 item 4 and the Patreon item

---

#### 1. Where the code lives

**Main file:** `apps/web/src/pages/SettingsPage.tsx` — changes: an About group with one row that opens `/about`.
- `apps/web/src/pages/AboutPage.tsx` — the Thanks section and the Support section.
- `apps/web/src/config/support.ts` — new: the owner's support URLs, empty until she gives them.
- `apps/web/src/locales/en/settings.json`, `aboutApp.json` — the text.
- `apps/web/test/cont-114-settings-about.test.tsx` (new), `apps/web/test/about-app.test.tsx`, `apps/web/e2e/about.spec.ts`.

#### 2. What is missing now

Nothing links to `/about`; Settings has Units, Library, Dice and Theme only. The About screen does not thank ITS Theme, which ADR 005 item 4 asks for.

#### 3. What it should look like when done

1. Settings has an About group with the row "About the app" ("Licenses, thanks and support"); a tap opens `/about`.
2. About has a Thanks card: "The first theme takes its colours from ITS Theme for Obsidian, by SlRvb." with "ITS Theme" a link the person opens (`noopener noreferrer`), and the line "Only the colour values are used, not its code."
3. About has a Support section with one link for each support URL that is set. With none set the section is not drawn, so no placeholder address ships.
4. No horizontal scroll at 360 px.

#### 4. How to do it

`config/support.ts` holds `SUPPORT_URLS` (`patreon`, `tips`), both `undefined`. The page keeps the ids whose URL is set. The ITS Theme link is the repository named in ADR 005's sources, read directly there.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Keys: `settings.about.{title,open,hint}`; `aboutApp.thanks.*`, `aboutApp.support.{title,patreon,tips}`. States: the Thanks card always; the Support section only when a URL is set (today: never).

#### 7. Tests

- `apps/web/test/cont-114-settings-about.test.tsx` — 2: the row links to `/about`; every support URL set is https.
- `apps/web/test/about-app.test.tsx` — the ITS Theme link (3 links with `target`/`rel`), no Patreon or tip text while no URL is set.
- `apps/web/e2e/about.spec.ts` — 1, Chromium 360×800: Settings → About by tap, the thanks, no Support heading, `scrollWidth` 360, two screenshots.

#### 8. Checked against the source

ADR 005 item 4: the About screen thanks ITS Theme; only its colour values are used (GPL-2.0 code is not copied). Repository URL from ADR 005's source list. Nothing else to check.

#### 9. Not in this ticket

- The Patreon and one-time-tip URLs: CONT-139 (the owner has no Patreon yet).
- A Purchases group, Language, Backup, AI: their own phases.

#### 10. Rake check

- No look in a component: classes use tokens only. No visible string in a component: `aboutApp` and `settings` keys.
- No external request: every link is opened by the person.
- No invented URL: the support URLs are empty.
- No game name or logo.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` no fixes; `pnpm typecheck` clean; `pnpm test` 222 files, 2698 passed, 0 failed; `pnpm e2e` 150 passed, 0 failed, 2.2 min (the e2e test added after that run, `about.spec.ts`, passed alone: 2 passed, 6.5 s). Screenshots (`settings-about-row.png`, `about-thanks.png`, 360×800) were sent in the chat; they are not committed.

**Differences from §3:** the support links are not shown: the owner has no Patreon yet, so the row closes with the places and no URLs (decided by her in the chat).

**Decisions (ADR 002):** the section hides while a URL is unset, so no placeholder ever ships.

**Found, not fixed:** one full e2e run once failed at `library.spec.ts:104` (CONT-18/CONT-115, Sources switch); the file passes alone (8 of 8) and the next full run passed (150 of 150). Looks timing-dependent; not touched here.

**Changelog:** one line.

---

### CONT-113 A library card's second line can name pack entries (a background's skills) · XS

**Hat:** The Backgrounds card names the skills from the entry's pack
**Where:** `apps/web/src/library/topics/backgrounds.ts`, `apps/web/src/locales/en/libBackgrounds.json`
**Depends on:** CONT-101
**Screen:** Library, Backgrounds (`docs/design/mockups/`, BRIEF Part 5); the card keeps its layout, only the text changes

**What it should look like when done:**
1. The card's second line is the fixed skills' names from the entry's own pack: "Insight, Religion"; a key the pack has no skill for shows as it is.
2. A background with no fixed skills has no second line.
3. The `secondLine_one` and `secondLine_other` count keys are gone.

**Tests:** `apps/web/test/cont-47-backgrounds.test.ts` and `apps/web/e2e/library-backgrounds.spec.ts` — names written by hand from the made-up pack and from the SRD Acolyte (Insight, Religion) and Soldier (Athletics, Intimidation).
**What came out of it:** CONT-101 had already given `secondLine` its optional `pack` argument, so only the topic and the locale changed. Gate, 2026-12-04: lint 931 files clean; typecheck clean; `pnpm test` 227 files, 2763 passed, 0 failed, 58.3 s, then speed 2 passed; `pnpm e2e` 151 passed, 0 failed, 2.1 min. Found, not fixed: nothing. Changelog: one line.

---


---

### CONT-38 The spells that give features have mechanics

**Hat:** Write the mechanics of the spells that change the sheet while they last
**Depends on:** CONT-123, CONT-124
**Size:** M
**Screen:** No
**SPEC:** §6.8 item 3; ADR 021

---

### CONT-99 An effect can be limited to Strength attacks, and a feature can give advantage against the character

**Hat:** An effect names the stat an attack uses, and the rolls made against the character
**Depends on:** CONT-22, CONT-81
**Size:** M
**Screen:** No
**SPEC:** §5.4, §6.5

---

#### 1. Where the code lives

**Main files:** `packages/content/mechanics/srd-2014/spell/*.json` and `srd-2024/spell/*.json` — new, 11 files each. `packages/content/test/engine-cont-38.test.ts` — new. No code changes.

#### 2. What is missing now

No `spell` folder exists under `packages/content/mechanics/`: every imported spell carries `meta.manual: true` and no effect. CONT-123 and CONT-124 (ADR 021) made the engine count a spell's toggled effects and made a cast turn them on, so a mechanics file on a spell is now read.

#### 3. What it should look like when done

1. Each spell below has one effect per number it changes, each behind a switch whose default is off.
2. Golden A (2014 hill dwarf cleric 1, DEX +0, speed 25, no gear: AC 10) and golden B (2024 human fighter 1, DEX +1, speed 30, no gear: AC 11) show, with the switch on: Mage Armor AC 13 / 14 (and chain mail's own AC when armor is worn); Shield AC 15 / 16; Shield of Faith 12 / 13; Barkskin 16 / 17, and plate armor's 18 / 19 when that is higher; Longstrider speed 35 / 40; Haste speed 50 / 60, AC 12 / 13 and advantage on DEX saves; Fly speed 60; Spider Climb a climb speed of 25 / 30; Stoneskin resistance to bludgeoning, piercing and slashing; Darkvision 60 (2014, a dwarf already has it) and 150 (2024); Pass without Trace Stealth +10.
3. With the switch off, none of it changes.

#### 4. How to do it

One JSON file per spell and ruleset, `{ "effects": [...] }`, each effect with `toggle: { label, default: false }`. Mage Armor appends an `ac.formulas` candidate `13 + @abilities.dex.mod` when `!@armor.worn`; Barkskin appends the constant, 16 or 17 (the highest candidate counts, so it is a floor). Shield and Shield of Faith add to `ac.bonus`; Longstrider to `speed.walk.bonus`; Haste adds to `ac.bonus`, multiplies `speed.all.mul` by 2 and gives `roll.save.dex` advantage; Fly takes `speed.fly.grant` to at least 60; Spider Climb sets `speed.climb.match`; Stoneskin appends three damage types to `defenses.resist`; Darkvision takes `senses.darkvision` to at least 60 / 150; Pass without Trace adds 10 to `skills.stealth.bonus`.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. A cast of one of these spells shows "Active: <spell>" (CONT-124) and the numbers above.

#### 7. Tests

- `packages/content/test/engine-cont-38.test.ts` — 11, on the real built entities: the build has no problem and the files are merged; every effect's switch defaults to off; each row of §3 for both goldens, on and off.
- Control numbers: the SRD text of each spell (§8) and SPEC §6.7 goldens A and B; no value was copied from a run.

#### 8. Checked against the source

SRD 5.1 and 5.2.1 spell text, read from the pinned 5e-database files: Mage Armor (base AC 13 + DEX, ends if armor is donned), Shield (+5 AC), Shield of Faith (+2 AC), Barkskin (AC at least 16 in 2014, 17 in 2024), Longstrider (+10 feet), Haste (speed doubled, +2 AC, advantage on DEX saves), Fly (60 feet), Spider Climb (climb speed equal to walking), Stoneskin (resistance to bludgeoning, piercing, slashing), Darkvision (60 feet in 2014, 150 in 2024), Pass without Trace (+10 Stealth).

#### 9. Not in this ticket

- Shillelagh: the engine fixes a weapon's stat by its kind and takes the die from the item, so no effect writes a stat swap for a club or quarterstaff and a d8. CONT-142.
- Aid, Warding Bond: Aid's bonus grows with the slot, which the engine does not know on a cast; Warding Bond depends on the distance to the caster and shares damage. Both stay words.
- Rounds: Shield ends at the start of the next turn; the switch is turned off by hand (ADR 021 item 4).

#### 10. Rake check

- **Everything is data:** nothing is named in code; the files are data.
- **Formulas never run code:** two formulas, `13 + @abilities.dex.mod` and a constant.
- **Content and licensing:** the files carry numbers and labels, no SRD text.
- **Manual overrides win:** no effect uses a phase that skips them.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint`, `pnpm typecheck` clean; `pnpm test` 228 files, 2774 passed, 0 failed, 54.1 s, then speed 2 passed, 2.1 s. `pnpm e2e` not run: `apps/web` is untouched.

**Differences from the row:** Shillelagh is not written: the row said the engine reads its stat swap and die, and it does not (CONT-142). Written beyond the row's list: Haste, Fly, Spider Climb, Stoneskin, Darkvision and Pass without Trace.

**Found, not fixed:** Shillelagh (CONT-142). The 2014 Stoneskin resists only nonmagical damage; the resistance list holds a plain damage type, so it resists all of the three types. Barkskin is a base-AC candidate, so a shield's +2 still adds to it where the SRD's "AC can't be less than 16" would be read as a total.

**Changelog:** one line.

---

### CONT-127 The Quick rules page draws the topic and rule windows its cards and bookmarks open

**Hat:** Mount the topic and rule windows on the Quick rules page
**Depends on:** CONT-54, CONT-115, CONT-126
**Size:** S
**Screen:** Yes — Quick rules; its boards in `docs/design/mockups/` and its row in `docs/design/BRIEF.md` Part 5 (the windows themselves are CONT-54's and are not redrawn)
**SPEC:** §9; ADR 013 item 18

---

#### 1. Where the code lives

**Main file:** `apps/web/src/pages/QuickRulesPage.tsx` — changes: reads `topic` and `rule` and draws the windows.
`apps/web/src/quickRules/topics.ts` — adds `topicEntry`, `topicRules`, `ruleEntry`.
`apps/web/test/cont-127-quick-rules-windows.test.tsx` — new.

#### 2. What is missing now

`QuickRulesPage.tsx` imports neither `TopicWindow` nor `RuleWindow` (found by CONT-56). A topic card, a search card and a rule's bookmark card open `?topic=` or `?rule=` and no window appears.

#### 3. What it should look like when done

1. `?topic=<key>` draws the topic's window with its rules as cards.
2. `?topic=<key>&rule=<id>` draws the rule's window over the topic's.
3. `?rule=<id>` alone draws the rule's window alone.
4. A topic or rule no installed pack holds draws no window.
5. A tap on a rule card in the topic window adds `rule`; Close on the rule window removes `rule`; Close on the topic window removes both; the topic link in the rule window leaves `rule` and sets `topic`.
6. A rule opens from any installed pack, even one switched off on Sources; a topic's rule list holds the books in use only.

#### 4. How to do it

Three pure lookups in `topics.ts`; the page reads the address, passes the entries to the two windows, and edits the address with `replace`. The topic's rules follow `settings.preferEdition` as the search does (CONT-126).

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The windows of CONT-54 over the Quick rules page. No new strings.

#### 7. Tests

- `apps/web/test/cont-127-quick-rules-windows.test.tsx` — the page at each address above, and the three lookups, on small invented packs.
- The built-in packs carry no rules yet (CONT-61), so no e2e or screenshot can show a window.

#### 8. Checked against the source

Nothing to check.

#### 9. Not in this ticket

- The windows' look (CONT-54). Rule icons (CONT-118). Rules in the built-in packs (CONT-61).

#### 10. Rake check

- No string literal in a component: none added. Missing is not broken: an unknown key draws no window and no error. No look in the component: none added.

#### 11. What came out of it

Gate: lint, typecheck and `pnpm test` green, 2805 passed, 0 failed, 55.4 s (232 files); new test file 6 tests. E2E after the last rebase: 152 passed, 0 failed, 2.1 min. Differences from §3: none. A close of the rule window with a `topic` still in the address returns to the topic window; with `rule` alone it returns to the bare page.
Found, not fixed: the built-in packs have no rules, so the windows on this page cannot yet be seen in a browser or a screenshot (CONT-61 owns the content).
Changelog: one line.

### CONT-102 The library's search field shows one clear button, not two · XS

**Hat:** The library's search field hides the browser's own clear button
**Where:** `apps/web/src/pages/LibraryPage.tsx` — the search input; `apps/web/e2e/library.spec.ts` — one test
**Depends on:** Nothing
**Screen:** Library (`docs/design/mockups/`, BRIEF Part 5); the field keeps its layout, only the browser's button goes

**What it should look like when done:**
1. After a person types in the library's search field, the page's own clear button is the only one.
2. The field hides the browser's button the way the Quick rules field does (`[&::-webkit-search-cancel-button]:appearance-none`).

**Tests:** `apps/web/e2e/library.spec.ts` — one page clear button is shown, and the built stylesheet holds a rule that turns off the browser's button for the field; control values: one button, from the page's own markup.
**What came out of it:** One class added to the input. Gate, 2026-12-04: lint 959 files clean; typecheck clean; `pnpm test` 2807 passed, 0 failed (2805 in `apps/web`, 2 in the other package); `pnpm e2e` 153 passed, 0 failed, 2.1 min. The test reads the stylesheet, not `getComputedStyle`: Chromium reports `auto` for this pseudo-element on the Quick rules field too, which already hides it. Found, not fixed: nothing. Changelog: one line.

---
### CONT-118 Quick rules' rules get icons by key · S

**Hat:** A rule's card draws the icon its key names
**Where:** `packages/content/src/import/rules.ts`, `apps/web/src/quickRules/TopicWindow.tsx`
**Depends on:** CONT-54
**Screen:** Quick rules, a topic's window (`docs/design/mockups/`, board `QuickRule`; BRIEF Part 5); the card keeps its layout, only the picture changes

**What it should look like when done:**
1. Each rule carries an `icon` key: the key of its topic's picture, 18 keys (`move`, `action`, `bonusAction`, `reaction`, `combat`, `interaction`, `environment`, `damage`, `health`, `ability`, `origin`, `condition`, `feature`, `spell`, `multiclass`, `equipment`, `appendix`, `glossary`).
2. The topic window draws a picture for each key; an unknown key, or a rule with none, draws the generic scroll.
3. No schema change: `icon` was already an optional key on `rule` (ADR 014 item 5).

**Tests:** `packages/content/test/import-rules.test.ts` (both rulesets: each rule's icon, the table's size, four keys written by hand) and `apps/web/test/rule-icons.test.ts` (18 keys, 18 different pictures, the fallback).
**What came out of it:** Decision (ADR 002): the key is per topic, because the source marks no rule with a picture. Gate, 2026-12-04: lint clean; typecheck clean; `pnpm test` 231 files, 2790 passed, 0 failed, 48.8 s, then the new file 2 passed; `pnpm e2e` 152 passed, 0 failed, 2.0 min (two earlier full runs each had one failure at `library.spec.ts:104`, the timing flake CONT-140 already holds; it passes alone). Found, not fixed: nothing new. Changelog: one line.

---

**Main file:** `packages/system-5e/src/attacks.ts` — changes. `rolls.ts` (targets, `attacked.mode`), `sheet-roll.ts` (the dialog's targets), the four Rage and Reckless Attack mechanics files in `packages/content/mechanics/`.

#### 2. What is missing now

Rage's damage is on `damage.weapon.melee.bonus` and Reckless Attack's advantage on `roll.attack.weapon.melee`: both kind-wide, so a finesse weapon used with Dexterity gets them. No target says "rolls against the character".

#### 3. What it should look like when done

1. `damage.weapon.stat.<stat>.bonus` is added to the damage of a weapon attacking with `<stat>` (the stat `statOf` picks, finesse included).
2. `roll.attack.weapon.stat.<stat>` gives advantage or disadvantage to the attacks made with `<stat>`.
3. `roll.attacked` gives the mode `attacked.mode` of attack rolls against the character.
4. Rage (both SRDs) uses the first, Reckless Attack (both SRDs) the second, and has a second switch on the third.

#### 4. How to do it

New paths in `attacks.ts` (`damageStatBonusPath`), the stat added to `ROLL_TARGETS.weaponAttack`, `attacked` added to `ROLL_TARGETS` and `ROLL_MODE_PATHS`, the four files edited.

#### 5. Stored data

Nothing stored changes. Targets are strings; no schema field, no `schemaVersion`.

#### 6. What a person will see

Not a screen. Reckless Attack lists one more switch.

#### 7. Tests

- `packages/system-5e/test/attacks.test.ts` — a Strength-only effect on a finesse weapon: applies with Strength +3, not with Dexterity 18; values worked out by hand.
- `packages/content/test/engine-cont-22.test.ts` — Rage's +2 on the new path, `attacked.mode` 1 only with the second switch, both SRDs.

#### 8. Checked against the source

Rage's damage and Reckless Attack's advantage are on attacks "using Strength" in both SRDs (CONT-22 §8). Reckless Attack gives attack rolls against the character advantage until the next turn.

#### 9. Not in this ticket

- The roll dialog does not show `attacked.mode` yet; no screen reads it.
- A stat other than Strength and Dexterity for an attack: no system rule picks one.

#### 10. Rake check

Pure `system-5e` change, no UI. Stats come from `ATTACK_STATS`. Manual overrides unchanged. No stored shape changes.

#### 11. What came out of it

Gate, 2026-12-04: `pnpm lint` no fixes; `pnpm typecheck` clean; `pnpm test` 2789 passed, 0 failed, 45.0 s plus 2 passed in the second suite. `pnpm e2e` not run: `apps/web` is untouched. Existing tests changed only where a step or a mode was added (`damage.weapon.stat.str.bonus` in a damage breakdown, `attacked.mode` in the mode lists); no golden value changed. Found, not fixed: nothing. Changelog: one line.

---

### CONT-130 The library names the class a prerequisite's level belongs to · S

**Hat:** The Feats topic shows a class-level prerequisite with its class's name
**Depends on:** CONT-71 (`class` on a `level` prerequisite), CONT-48 (the Feats topic)
**Size:** S
**Screen:** No (the existing window's box, no new state)
**SPEC:** §5.5 (prerequisites), §8.2 (missing is not broken), §9 (strings)

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/topics/feats.ts` — `prerequisiteText`, the `level` case. `apps/web/src/locales/en/libFeats.json` — `prerequisite.classLevel`. `apps/web/test/library-feats.test.ts` — one new test.

#### 2. What is missing now

Read 2026-12-04: a `level` prerequisite with `class` (CONT-71) showed "Level N or higher", as if it were the character's level.

#### 3. What it should look like when done

1. `{ kind: 'level', min: 5, class: 'warlock' }` shows "Warlock level 5", the name from the entity with that `key` in the entry's own pack.
2. A key no entity in the pack has shows "Missing: <key>".
3. A `level` with no `class` shows "Level N or higher", as before.

#### 4. How to do it

A `hasKey` check beside `keyName`; the `level` case picks `prerequisite.classLevel`, `prerequisite.missing` or `prerequisite.level`. The text is an i18next key.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The prerequisite row of a feat's window reads "Warlock level 5" where it read "Level 5 or higher".

#### 7. Tests

- `apps/web/test/library-feats.test.ts` — one test: a class that the pack has, a class it has not, and a level with no class. Expected rows written by hand.

#### 8. Checked against the source

Nothing to check.

#### 9. Not in this ticket

- A window for a feature: no topic lists `feature` entities, so the 21 invocations (features, SRD 5.1) have no window to show the text in.

#### 10. Rake check

No look and no string literal added to a component. The class name comes from the pack, never from code.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 960 files, no fixes; `pnpm typecheck` clean; `pnpm test` 233 files, 2814 passed, 0 failed, 64.7 s; `pnpm e2e` 153 passed, 0 failed, 2.1 min.

**Differences from the row:** "the same text in the feature's window": no library topic lists `feature` entities (only `feats.ts` reads `prerequisites`), so there is no feature window. The text is ready for it; the window itself is not this row.

**Found, not fixed:** the invocations of SRD 5.1 are `feature` entities with prerequisites and no library window shows them. Nothing filed: a feature window is a screen question for the owner's design (BRIEF Part 5), not a row yet.

**Changelog:** one line.

---

### CONT-93 A spell save DC or attack effect can name one class's spells

**Hat:** An effect names the class whose spells it changes
**Depends on:** CONT-31, CONT-99
**Size:** S
**Screen:** No
**SPEC:** §5.4, §6.5

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/spellcasting.ts`, `rolls.ts`, `sheet-roll.ts`; `packages/content/mechanics/srd-2024/feature/sorcerer-innate-sorcery.json`. Tests: `packages/system-5e/test/spellcasting.test.ts`, `rolls.test.ts`, `training.test.ts`, `packages/content/test/engine-cont-31.test.ts`.

#### 2. What is missing now

`spell.dc.bonus` and `roll.attack.spell` reach the spells of every class, so Innate Sorcery's +1 DC and spell-attack advantage (SRD 5.2.1 says "Sorcerer spells") also applied to a Wizard level of a multiclass character.

#### 3. What it should look like when done

1. An effect on `spell.dc.bonus.class.<key>` adds to the DC of that class's spells only.
2. An effect on `roll.attack.spell.class.<key>` gives that class's spell attacks advantage or disadvantage only.
3. The two effects of Innate Sorcery use them with the key `sorcerer`; the switches stay off by default.
4. `spell.dc.bonus` and `roll.attack.spell` keep reaching every class.

#### 4. How to do it

Follows CONT-99's pattern (a target path that names a part, as `roll.attack.weapon.stat.<stat>`). Each casting class gets a zero step `spell.dc.bonus.class.<key>`, summed into `classes.<key>.spell.dc` after `spell.dc.bonus`, and a mode step `classes.<key>.spell.attackMode` that reads `roll.attack.spell`, `roll.attack.spell.class.<key>` and `roll.attack.all`. The roll dialog's test for `classes.<key>.spell.attack` reads that mode and those targets. The global `spell.attackMode` stays for stat-named castings (`abilities.<stat>.spell.attack`).

#### 5. Stored data

Nothing stored changes. Two derived paths per casting class are new; no schema or `schemaVersion` change.

#### 6. What a person will see

Not a screen. With Innate Sorcery on, the Sorcerer's spell DC and attack roll change and a Wizard level's do not.

#### 7. Tests

- `spellcasting.test.ts`: a made-up feat naming the wizard on golden C 2024: wizard DC 14, paladin 13; wizard spell attack mode 1, paladin 0, global 0.
- `engine-cont-31.test.ts`: Innate Sorcery on moves `classes.sorcerer.spell.attackMode` to 1 and leaves `spell.attackMode` at 0.
- Existing exact-list tests list the new zero paths; no expected value of a number changed.

#### 8. Checked against the source

SRD 5.2.1, Innate Sorcery: "Sorcerer spells" get +1 to the save DC and Advantage on attack rolls. Read from the pinned 5e-database file when CONT-31 was written.

#### 9. Not in this ticket

- Naming a class in a Cleric-style subclass's spell list, or other classes' effects: none exists yet.

#### 10. Rake check

- Everything is data: the class key is in the file; code builds the path from the class's key.
- Missing is not broken: a class that does not cast has no such path, and an effect on it does nothing.
- Manual overrides win: the DC step sits in the same sum as before.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint`, `pnpm typecheck` clean; `pnpm test` 233 files, 2815 passed, 0 failed (after the last rebase), then speed 2 passed, 2.5 s. `pnpm e2e` not run: `apps/web` is untouched.

**Found, not fixed:** nothing.

**Changelog:** one line.

Differences from the row: the class mode lives at `classes.<key>.spell.attackMode`, so a sheet roll of a class's spell attack no longer reads `spell.attackMode`.

---

### CONT-80 A feature can spend a spell slot to regain one use of a resource

**Hat:** A `slotRegain` grant and one action that turns a spell slot into a use of a resource
**Depends on:** CONT-23 (the Bard's resource), CONT-82 (the schema slot)
**Size:** S
**Screen:** Yes, a small part of the Features tab (board V3-Features, `docs/design/BRIEF.md` Part 5, row P4); no board draws it
**SPEC:** §5.5 (grants), §5.8 (migrations), §6.4 (slots); ADR 004, ADR 014 item 10

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/slot-regain.ts` — new: `slotToUse` (the action) and `slotRegainsOf`.
- `packages/system-5e/src/system.ts` — the `slotRegain` grant kind; module version 14 to 15.
- `packages/system-5e/src/{character,pack}.ts` — the two no-op steps.
- `packages/content/mechanics/srd-2024/feature/bard-font-of-inspiration.json` — the grant.
- `apps/web/src/sheet/sections/FeatureList.tsx`, `apps/web/src/systems.ts`, `apps/web/src/locales/en/{features,toast}.json` — the buttons.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.

#### 2. What is missing now

Measured on `5295070`: no action changes a slot and a resource's uses together, and no schema field says a feature allows it. The 2024 Font of Inspiration file holds the resource grant only. `cast` (`casting.ts`) is not touched, since rows 87 and 104 edit it.

#### 3. What it should look like when done

1. A `slotRegain` grant, `{ kind: 'slotRegain', resource: <key> }`, is a fifth-edition grant kind.
2. `slotToUse(character, index, { slot, resource }, stamp)` spends one slot (a level 1 to 9 slot, or `pact`) and gives back one use of `resource`, as one entry with two changes; undoing the entry restores both.
3. It is refused as `notOffered` when no grant the character has names the resource, as `noUseSpent` when no use is spent, and with the slot's own refusals (`noSlotLeft`, `badLevel`).
4. A level 5 Bard with CHA 16 in SRD 5.2.1 who has spent 2 of 3 uses and no slot: a level 1 slot gives slots spent `{ "1": 1 }` and uses spent 1. SRD 5.1 offers nothing.
5. The Features tab shows, under a resource's uses, one button for each slot level with a slot left ("Level 1 slot, 2 left"; "Pact slot, N left"), only while a use is spent and the character has such a grant.
6. The module version is 15 with a no-op step for characters and for packs, each tested; the published JSON Schema is regenerated.

#### 4. How to do it

Add the grant kind beside `expandedSpells`; write `slot-regain.ts` on top of `spendSlot` (so the slot rules are the cast's) and `settled`; add the grant to the 2024 file; add the buttons to `Uses` as `SlotRegain`; bump the version and add the steps.

**Technical choices (ADR 002):**
- **A grant kind of `system-5e`, not a field on the core resource grant:** slots are fifth edition's, and the core names no game (ADR 004). A feature field would not do, because a mechanics file holds only effects or grants (CONT-16).
- **No slot level is fixed:** SRD 5.2.1 says "a spell slot", so any level, and pact slots, are offered.
- **`spendSlot` is called, not copied,** and its change is put in the new entry, so a refusal of a slot is the slot's own.
- **A new function in its own file,** so the cast action is not changed.

#### 5. Stored data

A new grant kind only; no stored field changes shape. Module version 14 → 15; step `14 → 15` in both lists is a copy. Tests: `character.test.ts`, "CONT-80", for each list, with a frozen input.

#### 6. What a person will see

The Features tab at 360×800, under a resource's circles and "n of m left": a line "Regain one use with a spell slot" and one secondary button for each slot level with a slot left, wrapped. States: no button while no use is spent, or no slot is left, or no grant offers it (nothing is drawn). Keys in `features.json`: `slotRegain`, `slotRegainLevel` ("Level {{level}} slot, {{left}} left"), `slotRegainPact` ("Pact slot, {{left}} left"); `toast.json`: `done.slotToUse` ("{{name}} regained with a slot"). No board draws the buttons; they use the existing secondary button part. The built-in packs carry no Bard until CONT-61, so no screenshot of a real Bard exists; the draw is tested on a made-up feat.

#### 7. Tests

- `packages/content/test/engine-cont-80.test.ts` — on the real built entities: SRD 5.2.1 names `bardicInspiration`, SRD 5.1 none; a level 1 slot and a level 3 slot each give one of 3 uses back; one entry with two changes, undone whole; the four refusals.
- `packages/system-5e/test/character.test.ts` — the two steps; `entity-types.test.ts` — the kind list.
- `apps/web/test/features.test.tsx` — the buttons on a made-up feat: shown with a use spent, not shown with none spent or no slot left; `toast.test.tsx` — the action has its text.
- Control numbers from: SRD 5.2.1's Bard table (4/3/2 slots at level 5) and Bardic Inspiration's `max(1, CHA mod)`, worked by hand.

#### 8. Checked against the source

- SRD 5.2.1 Bard, Font of Inspiration: "you can expend a spell slot (no action required) to regain one expended use of Bardic Inspiration" (as the row's note, from CONT-23 §8). The short and long rest recovery stays as CONT-23 wrote it.
- SRD 5.1's Font of Inspiration gives uses back on a short rest only; it has no slot rule, so its file is not changed.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Sorcery points and slots (CONT-92) and the cast action's other changes (CONT-87, CONT-104).
- A board for the buttons: the Features board does not draw them.

#### 10. Rake check

- The core names no game: the grant kind, the action and the buttons' data are in `system-5e`; `schema` and `engine` are untouched.
- A stored-shape change has a migration and its test: §5.
- Golden values: no expected value changed; only the fixtures' version number went 14 → 15.
- No look in a component: the buttons use the `button-secondary` part and the existing text classes; every string is an i18next key.
- Everything is data: the resource key is in the pack file, not in code.
- Manual overrides and `compute()` are not touched.

#### 11. What came out of it

**Gate, 2026-12-04, after the last rebase (on `2761b65`):** `pnpm lint` 962 files, no fixes; `pnpm typecheck` clean; `pnpm test` 234 files, 2825 passed, 0 failed, 60.8 s (plus 2 passed in the second suite); `pnpm e2e` 151 passed, 1 failed in the full run, 152 passed, 0 failed in the run before the rebase's other rows landed. The failures are `library.spec.ts` lines 104 and 134 (the Sources switch, CONT-140's flaky specs): each passes alone, 104 three times and 134 twice, and neither touches this row. New tests: 6 in `engine-cont-80.test.ts`, 2 in `features.test.tsx`, 2 migration tests; `entity-types.test.ts` and `toast.test.tsx` each gained one list row.

**Published schema:** `pack.schema.json` 111,622 → 112,197 bytes; regenerated, under the 150,000 limit.

**Difference from the row:** the row lists "the sheet's slot and resource trackers"; both are used through `spendSlot` and the resource path, and neither file changed.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-109 A check about one thing can add double the proficiency bonus (Stonecunning, Artificer's Lore)

**Hat:** A feature names the subject of a History check that gets a doubled proficiency bonus
**Depends on:** CONT-34
**Size:** S
**Screen:** No
**SPEC:** §5.4

### CONT-85 A choice can name its list and still keep only what the character is proficient with

**Hat:** A choice filter can name the keys it may find
**Depends on:** CONT-64 (the `proficient` filter), CONT-23 (`proficient` on skills), CONT-33 (Scholar's file)
**Size:** S
**Screen:** No
**SPEC:** §5.5 (grants, `Choose`); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main files:** `packages/content/mechanics/srd-2014/feature/stonecunning.json` and `artificers-lore.json` — new. `packages/content/test/engine-cont-109.test.ts` — new. No code changes.

#### 2. What is missing now

Neither SRD 5.1 trait has a mechanics file (CONT-34 §11), so both stay manual and add nothing.

#### 3. What it should look like when done

1. Each trait has one effect on `skills.history.bonus`, `op: add`, with a `situational` text that names the subject: "On a check about the origin of stonework"; "On a check about magic items, alchemical objects or technological devices".
2. Its value is `(2 - @skills.history.prof) * @prof`: with the sheet's own proficiency already counted, the trait brings the total to double the bonus. At proficiency bonus +2 that is 4 (not proficient), 2 (proficient), 0 (expertise); at +3, 6 and 3.
3. History's total, bonus and warnings do not change (a situational effect is never applied to a number).

#### 4. How to do it

The existing `situational` field is the subject: the convention of Dueling and Bracers of Archery (a situational `add` on a numeric path). No new target and no schema field are needed, so none is added. The formula reads `prof` and `skills.history.prof`, both paths the engine computes.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. See §11: the roll dialog does not show a situational bonus yet.

#### 7. Tests

- `packages/content/test/engine-cont-109.test.ts` — 4: the build has no problem and merges both files; each file's target, op and text, History's bonus 0 and no warning at levels 1 and 5, with and without History proficiency; the formula's value for levels 0, 1, 2 at bonus +2 and 0, 1 at +3.
- Control numbers: the SRD 5.1 text of both traits (§8) and SPEC §6.7 golden A (proficiency bonus +2 at level 1, +3 at level 5).

#### 8. Checked against the source

- SRD 5.1, Dwarf, Stonecunning: an Intelligence (History) check related to the origin of stonework gives proficiency in History and double the proficiency bonus, instead of the normal one.
- SRD 5.1, Rock Gnome, Artificer's Lore: an Intelligence (History) check related to magic items, alchemical objects or technological devices adds twice the proficiency bonus, instead of any proficiency bonus normally applied.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Showing and adding a situational bonus on a roll: CONT-144.
- SRD 5.2.1's Stonecunning is Tremorsense (CONT-35, unchanged).

#### 10. Rake check

- Formulas never run code: the value is a plain formula with a path read each side.
- Everything is data: both files are JSON; no code and no schema changed.
- Golden values: none changed.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` clean; `pnpm typecheck` clean; `pnpm test` 235 files, 2829 passed, 0 failed, 51.3 s. `pnpm e2e` not run: `apps/web` is untouched. The checkout is on a detached HEAD named for no development branch, so the push goes to `main` only.

**Difference from the row:** the row says no target limits a bonus to a check "about" something. The `situational` field already does that, so no target was added.

**Found, not fixed:** the roll dialog offers only advantage and disadvantage from a situational effect, so these bonuses (and Dueling's, Bracers of Archery's) are not shown on a roll. Filed as CONT-144.

**Changelog:** nothing; a person sees no change.
**Main file:** `packages/schema/src/grant.ts` — changes: the choice filter gets `keys`. `packages/engine/src/gather.ts` — changes: `matches` reads it. `packages/content/mechanics/srd-2024/feature/wizard-scholar.json` — changes.

#### 2. What is missing now

A choice's `from` is a list or a filter, never both. Scholar's file used `{ type: skill, proficient: true }`, so a Wizard proficient with Stealth was offered Stealth. Measured before the change: the new Scholar test with skills Arcana, History and Stealth offered all three.

#### 3. What it should look like when done

1. A filter may carry `keys`, a list of keys; the filter finds only entries with one of them, then applies its other fields.
2. A Wizard proficient with Arcana, History and Stealth is offered Arcana and History at Scholar, not Stealth.
3. A filter with `keys` and a `count` above the length of `keys` is refused by the schema.
4. The published `pack.schema.json` is regenerated.

#### 4. How to do it

Add `keys: uniqueList(entityKeySchema).optional()` to the filter and widen the count check to read `keys`. Add one clause to `matches`. List the six skills in Scholar's file.

**Technical choices (ADR 002):**
- **`keys` inside the filter, not `proficient` beside a list:** every place that reads a filter (the options, the not-an-option warning, the wait for proficiencies gathered later) then works unchanged.
- **Keys, not ids:** a proficiency choice names keys, as `fixed` does. An entity choice would name the same keys.

#### 5. Stored data

Nothing stored changes. A pack file may carry a new optional field; no `schemaVersion` bump, as the field is optional and no file stored before has it.

#### 6. What a person will see

Not a screen. The Scholar choice lists six skills, not every skill of the character.

#### 7. Tests

- `packages/engine/test/cont-85.test.ts` — made-up cards: a filter with `keys` and `proficient` offers only the card both agree on; a filter with `keys` alone offers the named cards; a pick outside the names warns.
- `packages/content/test/engine-cont-33.test.ts` — Scholar never offers Stealth.
- `packages/schema/test/pack.test.ts` — the count check over `keys`.
- Control numbers from: SRD 5.2.1 Scholar, the six names (§8); the made-up cards are read by hand.

#### 8. Checked against the source

SRD 5.2.1, Wizard, Scholar (level 2): choose one of Arcana, History, Investigation, Medicine, Nature and Religion "in which you have proficiency". From the row's note, written by CONT-33 from the same text. `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- A web screen for the choice; the pending-choices list already shows the options.
- SRD 5.1: it has no such choice.

#### 10. Rake check

- The core names no game: `keys` is a plain list of keys; `proficient` stays the module's to say.
- Missing is not broken: a key with no entry is simply not found.
- Golden values: none changed.
- A stored-shape change needs a migration: none, §5.

#### 11. What came out of it

**Gate, 2026-12-04, after the last rebase (on `3c485d0`):** `pnpm lint` 966 files, no fixes; `pnpm typecheck` clean; `pnpm test` 236 files, 2832 passed, 0 failed, 56.4 s; `pnpm e2e` 153 passed, 0 failed, 2.1 min. New tests: 2 in `cont-85.test.ts`, 1 in `engine-cont-33.test.ts`, 1 row in `pack.test.ts`.

**Published schema:** `pack.schema.json` 112,197 → 112,427 bytes; regenerated, under the 150,000 limit.

**Found, not fixed:** nothing.

**Changelog:** one line.


### CONT-132 The Prefer-edition e2e waits for the setting to be saved before it opens the library · XS

**Hat:** The Prefer-edition e2e waits for the stored setting before it leaves the Settings page
**Where:** `apps/web/e2e/library-prefer.spec.ts`
**Depends on:** CONT-58
**Screen:** No

**What it should look like when done:**
1. After each click on a "Prefer" radio, the test waits until the `preferEdition` row of the `settings` store holds the chosen value, and only then opens the library.
2. The app is unchanged.

**Tests:** `apps/web/e2e/library-prefer.spec.ts` (the one test, now with two waits on the stored row); control values are the radio's own values, `2014` and `2024`.
**What came out of it:** Cause, measured in `apps/web/src/settings/useSettings.ts`: `changeSetting` shows the choice at once (the radio is checked) and calls `saveSetting` without waiting, so a `goto` right after the click can drop the IndexedDB write. The app is right by design (SHEET-13: a change shows at once and is saved after); the test was wrong, so only the test changed. The wait also covers the first click, which CONT-143 describes: CONT-143 is the same flake, filed twice, and this fix should close it; it is left open for the director. Proof: the spec alone, 30 of 30 passed in 41.1 s. Full `pnpm e2e` on the final tree, three runs in a row: 153 passed, 0 failed, 2.2 min; 153 passed, 0 failed, 2.1 min; 153 passed, 0 failed, 2.0 min. Before the rebase, three more runs had 153 passed, then 152 passed with 1 failed at `library.spec.ts:134` (the CONT-140 flake), then 153 passed; this spec passed in every run. Gate, 2026-12-04: lint clean (962 files); typecheck clean; `pnpm test` 234 files, 2825 passed, 0 failed, 67.2 s, then 2 passed, 3.3 s. Found, not fixed: `library.spec.ts` still fails in some full runs; CONT-140 owns it (in an earlier set of three runs on the unfixed tree it failed in all three). Changelog: no line, nothing a person can see.

---

### CONT-141 The sheet shows the senses and the carrying capacity, and warns past the limit

**Hat:** Show two computed numbers on the sheet
**Depends on:** CONT-103 (the paths `senses.<kind>` and `capacity.carry`), SHEET-50 (the Gear tab)
**Size:** S
**Screen:** Yes — the Main and Gear tabs; no board draws these two numbers, so they use the chips of the passive checks (`V3-Sheet`) and the Gear tab's amber warning (BRIEF Part 5, sheet)
**SPEC:** §6.1, §7.2, §7.5, §8.2

---

#### 1. Where the code lives

**Main file:** `apps/web/src/sheet/sections/Senses.tsx` — new: the Main tab's senses.
- `packages/system-5e/src/sheet-senses.ts` — new: which senses the character has. `sheet-gear.ts` — the capacity and whether the weight is over it.
- `apps/web/src/sheet/sections/Items.tsx` — the capacity number and the warning; `tabs.ts`, `systems.ts` — the section and `senses`.
- `SheetNumber.tsx`, `BreakdownSheet.tsx`, `OverrideEditor.tsx`, `SheetContext.ts` — a `weight` format (pounds stored, shown in lb or kg).
- `apps/web/src/locales/en/` — `checks`, `gear`, `sheet`, `breakdown`.

#### 2. What is missing now

Measured on `5295070`: no screen reads `senses.*` or `capacity.carry`. The Gear tab says "Carrying 61 lb" and has no limit.

#### 3. What it should look like when done

1. Under "Passive checks", a "Senses" section has one chip for each sense above 0 ("Darkvision 60 ft"); with none, no section.
2. A long press on a chip opens its breakdown, named "Darkvision".
3. The Gear tab shows "Carrying capacity 255 lb" (Strength 17 × 15) under the carried weight; it opens its breakdown, and can be overridden by hand in pounds.
4. Weight above the capacity shows an amber alert, "Carrying 261 lb: more than the 255 lb you can carry."; weight equal to it shows none. Nothing is removed or refused.
5. Distances and weights follow the person's ft/m/sq and lb/kg settings.

#### 4. How to do it

`fifthEditionSenses` reads `computed.values`; `fifthEditionGear` reads `capacity.carry` and sets `overCapacity` when the weight is above it. Both are named by the module, so a system with other senses fills its own.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Main tab, 360×800: "Senses" chips, in the passive checks' style. Gear tab: the capacity line and the amber alert. Keys: `checks:senses`, `checks:sense.<kind>`, `gear:capacity`, `gear:overCapacity`, `sheet:weight.lb|kg`, `breakdown:override.pounds`.

#### 7. Tests

- `packages/system-5e/test/cont-141.test.ts` — 3: senses above 0 only, the limit is exclusive, no limit given.
- `apps/web/test/cont-141-senses-capacity.test.tsx` — 6: no section for a human, a sense with its range and path, capacity 255 lb, no warning at 255 lb, a warning at 256 lb, lb to kg.
- `apps/web/e2e/cont-141-senses-capacity.spec.ts` — 2: both tabs at 360×800, the breakdown opens.
- Control numbers from: golden B's STR 17 (SPEC §6.7) and the rule Strength × 15 (§8).

#### 8. Checked against the source

- Capacity = Strength × 15, ×2 per size above Medium: read for CONT-103 (SRD 5.1 "Lifting and Carrying"; SRD 5.2.1 `rule/carrying-capacity`), see its §8. This row did not read the SRD text again.
- "Past the limit" means weight above `capacity.carry`, as the row says. The SRDs' encumbrance variants (lower thresholds) are not used.

#### 9. Not in this ticket

- A Fly Speed on the sheet (CONT-103 left it to the row that draws speeds).
- Encumbrance's speed penalty; the SRD's variant thresholds and a push, drag or lift limit.

#### 10. Rake check

- **No look in a component / no literal:** tokens and parts as the passive chips; every text is an i18next key.
- **UI reads only `Computed`:** both numbers are `SheetNumber`s on a path, with breakdowns.
- **Manual overrides win:** the capacity and a sense take the usual override form.
- **Stored units:** pounds and feet stored; conversion only on screen.
- **Missing is not broken:** no `capacity.carry` means no line and no warning.
- **Golden values:** none changed.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 965 files, no fixes; `pnpm typecheck` clean; `pnpm test` 235 files, 2824 passed, 0 failed, 47.5 s, then 2 passed in the second suite; `pnpm e2e` 155 passed, 0 failed, 1.8 min (two runs before it had the Sources and Prefer 2014 library tests fail on a race that `origin/main` has without this commit: CONT-140 and CONT-143 own it).

**Decisions (ADR 002):** the capacity is a `SheetNumber` with a new `weight` format, so it follows lb/kg and opens a breakdown; the override form says "Type pounds". "Past the limit" is weight above `capacity.carry`; the line is amber and refuses nothing. The senses use the passive checks' chips; no board draws them.

**Differences from the row:** `sheet.test.tsx` counted 14 sections; it counts 15 now (the Senses section). No golden value changed.

**Found, not fixed:** the built-in packs hold only the mini SRD, with no species that has a sense, so no character gets a sense from its species in the app yet; the tests and screenshots set one by hand. No other row needed.

**Changelog:** one line.

---

### CONT-112 Rolls made against a creature and automatic failures have a path

**Hat:** Give the conditions' rolls against the creature and automatic failures their targets
**Depends on:** CONT-40, CONT-99
**Size:** M
**Screen:** No
**SPEC:** §5.4, §6.5

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/rolls.ts` — adds `ATTACKED_CRIT`, `AUTO_FAIL`, `AUTO_FAIL_SENSES` and their steps. `packages/content/mechanics/srd-2014/condition/*.json` and `srd-2024/condition/*.json` — 7 files changed and `deafened.json` new, in each. `packages/content/test/engine-cont-112.test.ts` — new; `engine-cont-40.test.ts` — Deafened is no longer text.

#### 2. What is missing now

CONT-40 left these words as text: attack rolls against the creature (Blinded, Paralyzed, Petrified, Restrained, Stunned, Unconscious, Invisible), the automatic critical hit within 5 feet (Paralyzed, Unconscious), the automatic failure of Strength and Dexterity saves (Paralyzed, Petrified, Stunned, Unconscious) and of checks that need sight (Blinded) or hearing (Deafened).

#### 3. What it should look like when done

1. Advantage against the character: Blinded, Paralyzed, Petrified, Restrained, Stunned, Unconscious. Disadvantage: Invisible. Both on `roll.attacked`, CONT-99's target; no second path.
2. `attacked.crit` is 1 with Paralyzed or Unconscious; `autoFail.throw.str` and `.dex` are 1 with Paralyzed, Petrified, Stunned or Unconscious; `autoFail.check.sight` with Blinded; `autoFail.check.hearing` with Deafened. Every one is 0 with none of them, in both rulebooks.
3. The other saves stay 0, and Prone changes nothing.

#### 4. How to do it

The four new paths are numbers of 0 or 1 with an empty step (as `senses.<kind>`), so an effect with op `max` and value 1 gives 1 and two sources count once. `attacked.crit` is read as "a hit from an attacker within 5 feet", which is what both SRDs say, so it needs no switch. No schema change: a target is a free string and `max` is an existing op.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Nothing new: the numbers have a breakdown that names the condition, and no screen reads them yet (CONT-145).

#### 7. Tests

- `engine-cont-112.test.ts` — 23 on the real built packs, both rulebooks: the paths are 0 with no condition; each of the 8 conditions gives its row; the other saves and Prone stay 0; the breakdown of `attacked.mode` names the condition; Blinded with Invisible cancels while the crit counts once.
- Control values: the SRD text of each condition (§8), golden A and B with no condition of their own.

#### 8. Checked against the source

SRD 5.1 and 5.2.1 conditions, read from the pinned 5e-database files: Blinded and Deafened (automatically fail a check that needs sight or hearing), Paralyzed and Unconscious (a hit within 5 feet is a critical hit), Paralyzed, Petrified, Stunned and Unconscious (automatically fail Strength and Dexterity saving throws), Invisible (attack rolls against the creature have disadvantage). Prone's rule depends on the attacker's distance (CONT-146).

#### 9. Not in this ticket

- Prone's attacks against the creature (CONT-146); a screen for any of the numbers (CONT-145).
- 2024 Grappled's disadvantage against targets other than the grappler; Invisible's "unless the attacker can see you".

#### 10. Rake check

- **Everything is data:** the paths and effects name no stat in code but those the character has (`input.stats` with a save); the files are data.
- **Formulas never run code:** no formula is written.
- **Content and licensing:** the files carry numbers and ids, no SRD text.
- **Manual overrides win:** the paths are ordinary derived numbers, so an override takes them away.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` clean (969 files); `pnpm typecheck` clean; `pnpm test` 239 files, 2864 passed, 0 failed, then speed 2 passed. `pnpm e2e` not run: `apps/web` is untouched.

**Differences from the row:** Deafened is written too (the row's "hearing checks"), so `engine-cont-40.test.ts` no longer lists it as text. The path for a save is `autoFail.throw.<stat>`, not `.save.`: ENG-13's test counts every path with `.save` in it. "How the sheet shows them" is not done: it is a screen and needs a board, so it is CONT-145.

**Found, not fixed:** CONT-145 (no screen reads the numbers; a save or a check that fails on its own still rolls), CONT-146 (Prone's distance rule).

**Changelog:** no line, a person sees nothing yet.


### CONT-144 The roll dialog shows a situational bonus and adds it when the person switches it on (Stonecunning, Artificer's Lore, Dueling)

**Hat:** The roll dialog adds a situational bonus that is switched on
**Depends on:** CONT-109 (found it), SHEET-39 (the dialog)
**Size:** S
**Screen:** Yes — the Roll dialog board in `docs/design/mockups/`; BRIEF Part 5, P5, sheet 1 ("situational hints as small chips")
**SPEC:** §5.4 (`situational`), §9

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/sheet-roll.ts` (changes: `Situational` carries a number; `bonusTargets` on a test and on its damage), `apps/web/src/sheet/roll.ts` and `apps/web/src/shared/RollDialog.tsx` (change), `apps/web/src/systems.ts` (the `situational` signature), `apps/web/src/locales/en/roll.json` (two keys). `apps/web/e2e/roll-situational.spec.ts` — new.

#### 2. What is missing now

`fifthEditionSituational` lists only an `advantage` or `disadvantage` effect on a `roll.*` target. A situational `add` (Stonecunning, Artificer's Lore, Dueling, Bracers of Archery) is data and the dialog never offers it.

#### 3. What it should look like when done

1. A situational `add` on a bonus path the test's number reads is a switch in the dialog's "Situational" section, with its text and its number: "On a check about stonework: +2".
2. A situational `add` on a bonus path the weapon's damage reads is a switch that reads "…: +2 damage".
3. Switched on, a d20 bonus joins the formula (`1d20 + 5` becomes `1d20 + 7`) and the total; a damage bonus joins the damage roll only. Switched off, the roll is the sheet's number.
4. The number is the effect's value read from the sheet as it stands (Stonecunning's formula gives 4, 2 or 0 by the History proficiency).
5. The sheet's numbers and breakdowns do not change.

#### 4. How to do it

`RollTest.bonusTargets` and `RollDamage.bonusTargets` name the paths each total adds (the same ones `checks.ts`, `attacks.ts` and `spellcasting.ts` sum). `Situational` becomes a mode switch (`sign`) or a bonus switch (`amount`, `to: 'd20' | 'damage'`). `evaluateNumber` reads the effect's value over `computed.values`. The dialog adds `situationalBonus(offered, on, to)` to the d20 number and to the damage number.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The Roll dialog at 360×800: the Situational chips, off and on (screenshots in the chat). New keys, `roll` namespace: `bonusHint` "{{situation}}: {{amount}}", `bonusDamageHint` "{{situation}}: {{amount}} damage".

#### 7. Tests

- `packages/system-5e/test/sheet-roll.test.ts` — 3 new: the d20 bonus listing with its value, the damage listing and its absence from the d20, the sheet's numbers unchanged. The old `toEqual` checks gain `bonusTargets`.
- `apps/web/test/roll.test.tsx` — 3 new: the chip text, the total 17 for a face 10 with +5 and +2, the damage chip.
- `apps/web/e2e/roll-situational.spec.ts` — 2: the formula 5 → 7 and the total; the damage switch leaves the attack formula alone.
- Control numbers: SPEC §6.7 golden B (Athletics +5, proficiency +2); (2 - 1) * 2 = 2 by hand.

#### 8. Checked against the source

SRD 5.1 Stonecunning and Artificer's Lore, as CONT-109 §8. `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- The app's built-in packs do not hold the mechanics files yet, so no built-in character shows Stonecunning in the app today; the tests use the character's own feat.

#### 10. Rake check

- No look in a component: the chip is the existing `Switch`. No string literal: two i18n keys.
- Formulas never run code: `evaluateNumber`; a missing path gives 0 and a warning.
- Golden values: none changed. Manual overrides: untouched.

#### 11. What came out of it

**Gate, 2026-12-04:** `pnpm lint` 967 files, no fixes; `pnpm typecheck` clean; `pnpm test` 239 files, 2870 passed, 0 failed, 50.4 s; `pnpm e2e` 157 passed, 0 failed, 2.0 min, after the last rebase (on `6a1fa5a`). The checkout is a detached HEAD naming no development branch, so the push goes to `main` only.

**Found, not fixed:** the web app's built-in packs are the hand-written golden packs (`packages/content/src/packs`), with no `mechanics/` merge, so Stonecunning is not an effect in the running app. CONT-61 (the built-in packs are the full SRDs) already owns it, so no new row.

**Changelog:** one line.

### CONT-140 The Sources e2e test waits for the switch's saved value before it leaves the page · XS

**Hat:** The Sources e2e tests wait for the stored switch value before they leave the Sources page
**Where:** `apps/web/e2e/library.spec.ts`
**Depends on:** CONT-115
**Screen:** No

**What it should look like when done:**
1. After each click on a Sources page switch, the test waits until the pack's row in the `packs` store holds the new `inUse` value, and only then opens the library.
2. The app is unchanged.

**Tests:** `apps/web/e2e/library.spec.ts`, the test "CONT-18 Sources turns a book off; CONT-115 it is the Sources page switch" and its neighbour "CONT-115 a book switched off on the Sources page leaves the library list and its search"; a helper `storedInUse` reads the row with raw IndexedDB. Control values are the switch's own states (`true` after the second click of the first test, `false` then `true` in the second).
**What came out of it:** Cause, read in `apps/web/src/pages/SourcesPage.tsx`: `change` sets the page state at once (so `aria-checked` flips) and calls `savePackInUse` without waiting. Waiting for `aria-checked` proves nothing about the store, and a `goto` right after the click can drop the IndexedDB write. The app is right by design; the test was wrong, so only the test changed. The neighbour test (CONT-115) had the same two clicks and failed once in a three-run set before the fix, so it got the same wait (same file, same cause). Gate, after rebasing on a009194 (CONT-132 is on main since 7053e51): `pnpm lint` clean; `pnpm typecheck` clean; `pnpm test` 238 files, 2841 passed, 0 failed, 48.1 s, then 2 passed, 2.3 s. `pnpm e2e` three full runs: 155 passed, 0 failed, 1.8 min; 155 passed, 0 failed, 1.8 min; 155 passed, 0 failed, 1.8 min (an earlier set on 7053e51 gave 153, 153, 153, all 0 failed). Before the fix (three full runs, own tree): `library.spec.ts` failed once (the CONT-115 neighbour), the CONT-18 Sources test passed in all three; the other failures were `library-prefer.spec.ts`, CONT-132's. After the fix and with CONT-132 on main, nothing failed in three runs, so the green runs are the two fixes together; the CONT-18 test did not fail in my runs before the fix either (the row's 4 in 9 was not reproduced here), so the fix is proved by the cause and the wait, not by a before/after failure count. Found, not fixed: nothing. Changelog: no line, nothing a person can see.

### CONT-92 Sorcery points and spell slots turn into each other, and spent points come back up to a limit

**Hat:** Three grant kinds and three actions that move sorcery points and spell slots
**Depends on:** CONT-31 (the resource `sorceryPoints` and Sorcerous Restoration's use), CONT-80 (`slotToUse`, the style), CONT-85 (the schema slot, closed)
**Size:** M
**Screen:** Yes, a small part of the Features tab (board V3-Features, `docs/design/BRIEF.md` Part 5, row P4); no board draws it
**SPEC:** §5.5 (grants), §5.8 (migrations), §6.4 (slots); ADR 004, ADR 014 item 10


### CONT-145 The sheet shows what a condition does to attacks against the character, and a save or a check that fails on its own

**Hat:** Show the conditions' attack and automatic-failure numbers on the sheet
**Depends on:** CONT-112 (found it), SHEET-39 (the dialog), SHEET-42 (the Conditions card)
**Size:** S
**Screen:** Yes — no board existed for it; BRIEF Part 5 has a row (see §6)
**SPEC:** §6.2, §7.2, §9

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/slot-convert.ts` — new: `slotToResource`, `resourceToSlot`, `resourceRestore`, `convertOffersOf`.
- `packages/system-5e/src/system.ts` — grant kinds `slotToResource`, `resourceToSlot`, `resourceRestore`; module version 15 to 16.
- `packages/system-5e/src/character.ts` — `state.slotsCreated` (optional) and the `15 → 16` step; `pack.ts` — the step for packs.
- `packages/system-5e/src/spellcasting.ts` — a made slot adds to its level's maximum, with a breakdown step; `rests.ts` — a long rest takes made slots away; `actions.ts` — `SLOTS_CREATED_PATH`.
- `packages/content/mechanics/srd-2024/feature/{sorcerer-font-of-magic,sorcerer-sorcerous-restoration}.json`, `srd-2014/feature/{flexible-casting-converting-spell-slot,flexible-casting-creating-spell-slots}.json` — the grants.
- `apps/web/src/sheet/sections/FeatureList.tsx` (`Convert`), `apps/web/src/systems.ts`, `apps/web/src/locales/en/{features,toast,breakdown}.json` — the buttons.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.

#### 2. What is missing now

Measured on `7053e51`: CONT-31 gave the resource `sorceryPoints` (SRD 5.1 Font of Magic, SRD 5.2.1 Font of Magic) and Sorcerous Restoration's one use, and nothing moves points into a slot or a slot into points. No stored field holds a slot beyond the class table: `slotsSpent` is never below 0 and a slot's maximum is the table's.

#### 3. What it should look like when done

1. Three fifth-edition grant kinds: `slotToResource { resource }`, `resourceToSlot { resource, class?, slots: { <level>: { cost, minLevel? } } }`, `resourceRestore { resource, uses, limit }` (`limit` is a formula).
2. `slotToResource(character, index, { slot, resource }, stamp)` spends one slot (level 1 to 9, or `pact`) and takes the slot's level off the points spent, as one entry with two changes. Refused as `notOffered`, with the slot's own refusals, and as `overMaximum` when fewer points are spent than the slot gives.
3. `resourceToSlot(character, index, { level, resource }, stamp)` spends the cost in points and adds one to `state.slotsCreated[level]`, as one entry. Refused as `notOffered`, `noSuchSlot` (a level with no cost), `levelTooLow` (below `minLevel` of the named class), `notEnoughPoints`.
4. `resourceRestore(character, index, { resource }, stamp)` takes `min(points spent, limit)` off the points spent and spends one use of the resource `uses`, as one entry. Refused as `notOffered`, `noUseLeft`, `nothingSpent`.
5. A level 5 Sorcerer (5 points; slots 4 / 3 / 2) who makes a level 3 slot has 3 slots of level 3 and 0 points left; its breakdown ends with "Slots made from points"; a long rest takes the slot away.
6. SRD 5.2.1 Restoration at Sorcerer level 5 gives back at most `floor(5 / 2)` = 2 points.
7. The Features tab shows, under a resource with such grants, only the buttons it offers now (`convertOffersOf`); a slot level that cannot be made now is drawn disabled.
8. The module version is 16 with a no-op step for characters and for packs, each tested; the published JSON Schema is regenerated.

#### 4. How to do it

Add the three grant kinds beside `slotRegain`; write `slot-convert.ts` on top of `spendSlot` and `settled`; add `slotsCreated` and one wrapper in `spellcastingSteps` that adds it to each level's slots; clear it in `longRest`; add the grants to the four files; add `Convert` to `Uses`; bump the version and add the steps.

**Technical choices (ADR 002):**
- **Three grant kinds, not one:** each says one thing (a gain, a cost table, a restore), as `slotRegain` does; one kind with optional halves would allow a file that offers nothing.
- **The costs and least levels are data in the grant,** keyed by slot level (a record, so no level is named twice); the gain from a slot is its level, as both SRDs say, so it is not a table.
- **`class` names whose level `minLevel` is compared to,** read from `classes.<key>.level`; SRD 5.1 has no least level, so its grant has none.
- **A made slot is a stored count, `state.slotsCreated`,** read into the slot maximum by the compute pipeline, so the sheet, the cast and the rests see one number; the other way (a negative spent count) would give `slotsSpent` a second meaning. The field is optional, so a version 15 file is already valid and the step is a copy.
- **The limit is a formula,** `floor(@classes.sorcerer.level / 2)`, so the rule is in the pack, not in code (D3).
- **The restore action does not read the rest log:** "when you finish a Short Rest" is the person's to say, as `slotToUse`'s timing is; the action is limited by the use it spends.
- **A pact slot can be turned into points** (its level is the gain); points never make a pact slot.
- **`convertOffersOf` is the module's,** so the component holds no rule (CLAUDE.md, the engine rules).

#### 5. Stored data

`state.slotsCreated`: optional, `{ "<level>": positive integer }`. Module version 15 → 16; step `15 → 16` in both lists is a copy. Tests: `character.test.ts`, "CONT-92", for each list, with a frozen input, and the field's bounds.

#### 6. What a person will see

The Features tab at 360×800, under the circles of a resource that has such a grant: a line "Gain points from a spell slot" with one secondary button for each slot level that has one left and fits ("Level 2 slot: +2"); a line "Make a spell slot with points" with one button for each level the grant prices ("Level 3 slot: 5 points"), disabled while it cannot be made; a line "Regain up to 2 spent points" with the button "Regain 2 points". Keys in `features.json`: `convert.*`; `toast.json`: `done.slotToResource`, `done.resourceToSlot`, `done.resourceRestore`; `breakdown.json`: `rule.createdSlots`. No board draws the buttons; they use the existing secondary button part.

#### 7. Tests

- `packages/content/test/engine-cont-92.test.ts` — 20, on the real built entities: both builds name sorcery points with the SRD costs 2 / 3 / 5 / 6 / 7 and SRD 5.2.1's least levels 2 / 3 / 5 / 7 / 9; a slot gives points, one entry undone whole; the maximum and no-slot refusals; a made slot (3 slots of level 3, breakdown step, spent three times, the fourth refused); a long rest takes it away; the cost, level and key refusals; the least level at Sorcerer 4 and 3; Restoration gives 2 of 5, 1 of 1, and is refused with its use spent, with nothing spent, in SRD 5.1 and at level 4.
- `packages/system-5e/test/character.test.ts` — the two steps and `slotsCreated`'s bounds; `entity-types.test.ts` — the kind list.
- `apps/web/test/features.test.tsx` — the buttons on a made-up feat; `toast.test.tsx` — the three actions have their text.
- Control numbers from: both SRDs' Sorcerer tables (5 points and 4 / 3 / 2 slots at level 5), the Creating Spell Slots table, and Restoration's half level, worked by hand.

#### 8. Checked against the source

- SRD 5.1 (5e-database `2014/5e-SRD-Features.json`, `flexible-casting-converting-spell-slot`): "you can expend one spell slot and gain a number of sorcery points equal to the slot's level"; `creating-spell-slots` lists "no higher in level than 5th" and that the slot "vanishes when you finish a long rest". The costs are in `2014/5e-SRD-Levels.json`, Sorcerer level 3 `class_specific.creating_spell_slots`: levels 1 to 5 cost 2, 3, 5, 6, 7.
- SRD 5.1 Font of Magic: "You can never have more sorcery points than shown on the table for your level" — the reason for `overMaximum`.
- SRD 5.2.1 (the PDF `SRD_CC_v5.2.1.pdf`, Sorcerer, Font of Magic): converting needs no action and gives "Sorcery Points equal to the slot's level"; creating is a Bonus Action, "no higher than level 5", and the slot vanishes on a Long Rest; the table gives cost 2 / 3 / 5 / 6 / 7 and "Min. Sorcerer Level" 2 / 3 / 5 / 7 / 9.
- SRD 5.2.1 Sorcerous Restoration (level 5): "regain expended Sorcery Points, but no more than a number equal to half your Sorcerer level (round down). Once you use this feature, you can't do so again until you finish a Long Rest."
- SRD 5.1's Sorcerous Restoration is level 20 and gives 4 points every short rest, a different rule; it is not in this row (§9).
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- SRD 5.1's level 20 Sorcerous Restoration (4 points on a short rest) and Metamagic's point costs.
- A board for the buttons: the Features board does not draw them.
- The rest summary does not list a made slot that vanishes.

#### 10. Rake check

- The core names no game: the grant kinds, the actions and the offers are in `system-5e`; `schema` and `engine` are untouched.
- A stored-shape change has a migration and its test: §5.
- Golden values: no expected value changed; only the fixtures' version number went 15 → 16, and the "newer than current" tests went to 17.
- No look in a component: the buttons use the `button-secondary` part and the existing text classes; every string is an i18next key.
- Everything is data: costs, least levels, limit and resource keys are in the pack files, not in code.
- Manual overrides and `compute()`: an override on `spell.slots.levelN` still wins, since the made slots are added in the step before the `final` phase.

#### 11. What came out of it

**Gate, 2026-12-05, after the last rebase (on `455203b`):** `pnpm lint` 979 files, no fixes; `pnpm typecheck` clean; `pnpm test` 240 files, 2896 passed, 0 failed, 44.5 s (plus 2 passed in the second suite); `pnpm e2e` 157 passed, 0 failed, 1.8 min (153 passed, 0 failed before the rebase). The two known flaky specs did not fail.

**New tests:** 20 in `engine-cont-92.test.ts`, 3 in `features.test.tsx`, 3 in `character.test.ts` (two migration steps and `slotsCreated`'s bounds); `entity-types.test.ts` and `toast.test.tsx` each gained list rows. Mutations, each caught: a long rest that keeps the made slots (2 fail), a restore with no limit (1 fail), a made slot that adds nothing to the maximum (2 fail).

**Published schema:** `pack.schema.json` 112,427 → 115,462 bytes; regenerated, under the 150,000 limit.

**Differences from the row:** SRD 5.1 has no Sorcerous Restoration below level 20 and its Flexible Casting is two features, so the 2014 grants sit on `flexible-casting-converting-spell-slot` and `flexible-casting-creating-spell-slots`, not on `font-of-magic`. SRD 5.2.1's least Sorcerer level per slot is new in the grant (`minLevel`).

**Existing tests edited:** the "newer than current" cases in `character.test.ts` and `import-character.test.tsx` now use version 17; the migration-list lengths went 14 → 15. No golden expected value changed.

**No screenshot:** no board draws the buttons, and the built-in packs' Sorcerer is reached only through a character built in a test; the draw is tested on a made-up feat, as in CONT-80.

**Found, not fixed:** nothing outside the row's hat. Two limits are written in §4 and §9: the restore action does not read the rest log, and the rest summary does not list a made slot that vanishes.

**Changelog:** one line.


### CONT-143 The Prefer 2014 e2e test waits for the saved setting before it checks the library list · XS

**Hat:** Close the row as already done by CONT-132, after measuring that the fix holds
**Where:** `apps/web/e2e/library-prefer.spec.ts` (not changed)
**Depends on:** CONT-132
**Screen:** No

**What it should look like when done:**
1. The Prefer 2014 test passes on every run, because it waits for the stored `preferEdition` row (CONT-132).
2. No file of the app or the tests changes.

**Tests:** none added. Measured on 7053e51 (CONT-132's commit): `library-prefer.spec.ts` alone, 10 runs, 10 passed, 0 failed, 5.0–5.9 s each. Full `pnpm e2e`, 3 runs: 153 passed; 152 passed + 1 failed; 152 passed + 1 failed.
**What came out of it:** The row is a duplicate of CONT-132, so nothing was built. The two full-run failures were both the same test, `library.spec.ts` "CONT-115 a book switch …" (`toHaveCount` failed); it is the flake CONT-140 is fixing, not this one. `library-prefer.spec.ts` did not fail in any of the 13 runs.

**Found, not fixed:** the `library.spec.ts` flake above (CONT-140 owns it).

**Changelog:** none; a person sees no change.

**Main files:** `packages/system-5e/src/sheet-roll.ts` (`Against`, `fifthEditionAgainst`; `RollTest` gains `autoFail` and `senseChecks`), `sheet-checks.ts` (a save's `fail` path, `senseFails`), `apps/web/src/systems.ts` (`against`), `apps/web/src/sheet/roll.ts` (`failsOf`, `RollSwitches.needs`), `apps/web/src/shared/RollDialog.tsx`, `apps/web/src/sheet/sections/Conditions.tsx`, `SavingThrows.tsx`, `Skills.tsx`, locales `conditions`, `checks`, `roll`. Tests: `apps/web/test/against-and-autofail.test.tsx`, `apps/web/e2e/against-autofail.spec.ts`.

#### 2. What is missing now

`attacked.mode`, `attacked.crit`, `autoFail.throw.<stat>` and `autoFail.check.<sense>` hold numbers (CONT-112) and no screen reads them.

#### 3. What it should look like when done

1. The Conditions card, under the chips, has a tappable line for `attacked.mode` (advantage or disadvantage, nothing when 0) and one for `attacked.crit` (when 1). A tap opens the breakdown, which names the condition.
2. A save whose `autoFail.throw.<stat>` is 1 says "Fails" under its number; a tap opens why.
3. The Skills section says "Checks that need sight fail on their own" (or hearing) while that path is 1.
4. The Roll dialog for such a save shows "Fails on its own" with the condition as a chip, and no Roll button, no Advantage or Disadvantage switches.
5. For a check or skill, while a sense path is 1 the dialog offers a switch for that sense ("Sight"); on, it fails like the save. Off, it rolls as before.
6. Death saves, initiative and attacks never fail on their own.

#### 4. How to do it

The module names the paths (`against`, a save's `fail`, `senseFails`, `RollTest.autoFail`, `RollTest.senseChecks`); the screens read `computed` at them and open the ordinary breakdown. Whether a check needs a sense depends on the situation, so the person says so with a switch, as with a situational effect. No schema change, no stored change.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Screenshots at 360×800 are in the chat. No board existed; BRIEF Part 5 has a new row describing what was reused (chips, tappable lines, the situational switches, the result card). New keys: `conditions` (`againstAdvantage`, `againstDisadvantage`, `againstCrit`), `checks` (`saveFails`, `senseFails.*`), `roll` (`needs`, `needsSense.*`, `needsHint`, `autoFail`, `autoFailBecause`).

#### 7. Tests

- `against-and-autofail.test.tsx` — 12: the card says nothing with no condition, advantage plus crit for Paralyzed, disadvantage for Invisible, nothing when Blinded and Invisible cancel; the two saves marked and no other; the sight and hearing lines; the dialog's failed save without a Roll button, a Constitution save that rolls, the Sight switch, `failsOf` by switch, and no failure for death save, initiative, attack.
- `against-autofail.spec.ts` — 3 e2e at 360×800: the Main tab, a failed save in the dialog, a check with Sight on and off.
- Updated: `sheet-roll.test.ts` and `sheet-checks.test.ts` list the new fields; no expected number changed.

#### 8. Checked against the source

SRD 2024 conditions as CONT-112 §8: Paralyzed (advantage against, a hit within 5 feet is a critical hit, Strength and Dexterity saves fail), Blinded (checks that need sight fail), Deafened (hearing). `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

Prone's distance switch (CONT-146). A skill is not tied to a sense by the module: the person switches it.

#### 10. Rake check

- **Everything is data:** senses and stats come from the paths the module builds from the packs.
- **Missing is not broken:** a pack with no such paths shows nothing.
- **No user-facing literal in a component, no look in a component:** every string is a key; chips and cards use the existing parts.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 977 files, no fixes; `pnpm typecheck` clean; `pnpm test` 240 files, 2882 passed, 0 failed, 44.8 s; `pnpm e2e` 160 passed, 0 failed, 1.7 min (the run before it: 159 passed, 1 failed, `library.spec.ts` "CONT-115 a book switched off…"; that test alone, 3 runs: 2 passed, 1 failed; with the changes stashed, 1 run passed).

**Differences from the row:** the built-in packs hold only Exhaustion as a condition, so the tests use the character's own conditions with the effects of the 2024 SRD files. No board existed; the row reuses the sheet's parts (BRIEF Part 5).

**Found, not fixed:** CONT-147 (the e2e race above).

**Changelog:** one line.

### CONT-106 The epic boons have mechanics

**Hat:** A distribution grant can raise the maximum of the stat it was put on
**Depends on:** CONT-37, CONT-103
**Size:** S
**Screen:** No
**SPEC:** §5.5 (grants), §6.1 step 4 (the base phase), §6.2 (breakdown)
---

### CONT-79 Song of Rest's extra healing joins a short rest's Hit Dice

**Hat:** A short rest adds one extra roll of hit points when a feature gives the character a die for it
**Depends on:** CONT-23 (the Bard's file set), ENG-21 (the rests), ENG-64 (the target style)
**Size:** S
**Screen:** No (the Rest panel's roll is CONT-148)
**SPEC:** §6.4 (rests), §5.4 (effect targets); ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/schema/src/grant.ts` — changes: the `distribute` grant gets `raisesMaxTo`.
`packages/engine/src/stats.ts` — changes: a stat's maximum takes the raise.
`packages/content/mechanics/srd-2024/feat/boon-of-*.json` — seven new files.
`apps/web/public/schema/5e/pack.schema.json` — regenerated.

#### 2. What is missing now

The seven epic boons of SRD 5.2.1 are `meta.manual` entities. Each one says "Increase one ability
score of your choice by 1, to a maximum of 30". The maximum is `abilities.<key>.max`. An effect on
it cannot depend on which stat the person picked, and formulas read levels and class levels, not a
grant's pick. A file would raise all six maximums or none. Truesight had no sense target before
CONT-103; it has one now (`senses.truesight`).

#### 3. What it should look like when done

1. `{ kind: 'abilityScore', mode: 'distribute', …, raisesMaxTo: 30 }` raises the maximum of each stat
   the pick names to at least 30, and no other stat's. A maximum already higher stays.
2. The maximum's breakdown has a `grant` step naming the boon, with the change that reaches 30.
3. Each of the seven boons offers the six stats, one pick, `+1` and `raisesMaxTo: 30`.
4. Boon of Truesight also gives `senses.truesight` 60.
5. With golden B and a base STR of 19: no pick gives STR 20 (cut), maximums all 20. A pick of STR
   gives STR 22, maximum 30, the other five maximums 20.

#### 4. How to do it

`stats.ts` collects, per picked stat, the highest `raisesMaxTo` among the distributions that gave
it, and adds one `grant` step to the maximum before the effects on the maximum apply. The seven
files are the Ability Score Improvement shape with one pattern `[[1]]`.

#### 5. Stored data

Nothing stored on a character changes. The pack schema gains one optional field, so every pack
that exists stays valid: no `schemaVersion` bump and no migration.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/engine-cont-106.test.ts` — the build, the pick, the cap per stat, the
  breakdown, all seven boons, Truesight, two boons on two stats.
- `packages/schema/test/mechanics.test.ts` — `raisesMaxTo` accepts 30, refuses 0 and 30.5.
- Control numbers from: SRD 5.2.1 Epic Boons text (5e-database 2024 `5e-SRD-Feats.json`), golden B
  (STR 15, background +2 on STR).

#### 8. Checked against the source

5e-database 2024 `5e-SRD-Feats.json`, the seven `epic-boon` entries, all with "Increase one ability
score of your choice by 1, to a maximum of 30" and `minimum_level: 19`. Boon of Truesight: "You have
Truesight with a range of 60 feet."

#### 9. Not in this ticket

- The boons' other benefits (Peerless Aim, Blink Steps, Improve Fate, Overcome Defenses,
  Overwhelming Strike, Free Casting, Merge with Shadows, Shadowy form) stay in the feat's words.
- Giving a boon to a class at level 19: the class rows.

#### 10. Rake check

- Everything is data: the field takes any stat key, `san` as well as `str`.
- A pick that is not a stat the character has warns (`noStat`) and raises nothing.
- Breakdown: the raised maximum has its own step. Manual overrides still win after it.
- No rules text added: the files hold numbers and keys.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 989 files, no fixes; `pnpm typecheck` clean; `pnpm test` 242 files, 2924 passed, 0 failed, 56.6 s; `pnpm e2e` 160 passed, 0 failed, 2.1 min.

**Decisions (ADR 002):** the field is on the grant, not an effect, because the pick lives on the
grant. It is a target number ("to at least"), not "+10", so a stat with a higher own maximum keeps it.
Only `distribute` has it. `fixed` has no use for it yet.

**Differences from the row:** CONT-37's test that listed the manual feats (`boon-of-truesight` among
them, 17 − 7) now says 17 − 14. No golden value changed.

**Found, not fixed:** nothing.

**Changelog:** nothing a person can see changes.

---
**Main file:** `packages/system-5e/src/short-rest-bonus.ts` — new: the target `rest.shortBonusDie` and its step.
- `packages/system-5e/src/{rests,module,index}.ts` — `shortRest` takes `bonusRoll`; the step is registered; the export.
- `packages/content/mechanics/srd-2014/feature/song-of-rest-d{6,8,10,12}.json` — new, one effect each.
- `packages/content/test/engine-cont-79.test.ts` — new.

#### 2. What is missing now

Measured on `440db7d`: a short rest adds only the hit dice's rolls; no path holds an extra die; the four SRD 5.1 Song of Rest features (`song-of-rest-d6` level 2, `-d8` level 9, `-d10` level 13, `-d12` level 17) have no mechanics file. The class table has `songOfRestDie`: 0 at level 1, 6 at levels 2 to 8, 8 at 9 to 12, 10 at 13 to 16, 12 at 17 to 20 (printed by a test run).

#### 3. What it should look like when done

1. `rest.shortBonusDie` is a computed path of every character, 0 until an effect raises it.
2. Each Song of Rest feature `max`-sets it to `@classes.bard.table.songOfRestDie`; an SRD 5.1 Bard of level 2 to 8 has 6, 9 to 12 has 8, 13 to 16 has 10, 17 or more has 12; level 1 and every SRD 5.2.1 character have 0 (SRD 5.2.1 has no Song of Rest).
3. `shortRest(character, index, { hitDice, bonusRoll })` adds `bonusRoll` once to the hit points the dice gave, however many dice were spent, up to the maximum.
4. It is refused as `noBonusDie` (the die is 0), `noHitDieSpent` (no hit die in the ask), and `badBonusRoll` (not a whole 1 to the die's faces). Without `bonusRoll` the rest is as before.
5. `outcome.bonus` is `{ die, roll }` when the rest added it.

#### 4. How to do it

Same shape as ENG-64's `inspiration.longRest`: a step registered by the module, read by the rest from `computed.values`. The effect goes in a mechanics file (CONT-16), so no schema field or grant kind is new.

**Technical choices (ADR 002):**
- **A computed target, not a grant kind:** no stored or published shape changes, so no schema slot and no version bump.
- **The same effect in all four files, with `max`:** each feature then counts as mechanized, and the class table gives the die for every level.
- **The roll is asked for, not made:** like a hit die's roll, the person rolls it (the panel's dice, CONT-148).

#### 5. Stored data

None. No module version change.

#### 6. What a person will see

Nothing yet: the Rest panel does not ask for the roll (CONT-148).

#### 7. Tests

`engine-cont-79.test.ts` on the real built Bard (5 tests): the die at levels 1, 2, 8, 9, 12, 13, 16, 17, 20 and none in SRD 5.2.1; a d8 rolling 4 (CON +2) and an extra roll 5, from 12 hit points, to 23, one entry that undoes whole; two dice and one extra roll, from 1 to 16; the three refusals; no `bonusRoll` gives 18. All values worked by hand from the SRD 5.1 text and the stat block.

#### 8. Checked against the source

SRD 5.1 Song of Rest (read from the pinned source `e6edf9a`): "If you or any friendly creatures who can hear your performance regain hit points at the end of the short rest by spending one or more Hit Dice, each of those creatures regains an extra 1d6 hit points", to 1d8 at 9, 1d10 at 13, 1d12 at 17. Once, however many dice. `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

The panel's roll (CONT-148); a friendly Bard's die for a character that has no Song of Rest (CONT-149).

#### 10. Rake check

Core names no game: the path and step are in `system-5e`. No migration needed: nothing stored changes. Golden values untouched. No look and no string in a component: no component changed.

#### 11. What came out of it

**Gate, 2026-12-05 (on `440db7d`):** `pnpm lint` 987 files, no fixes; `pnpm typecheck` clean; `pnpm test` 242 files, 2913 passed, 0 failed (plus 2 passed in the second suite). `pnpm e2e` not run: `apps/web` is untouched. New tests: 5.

**Difference from the row:** the row says "reads the die from the class table"; it does, in the effect's formula, not in the rest's code.

**Found, not fixed:** CONT-148 (the Rest panel has no extra roll) and CONT-149 (a character with no Song of Rest cannot take a friendly Bard's roll).

**Changelog:** none; nothing a person can see changes yet.

### CONT-94 A feature adds to the attack or damage of one chosen weapon, or of a hit that spends a slot

**Hat:** A situational effect adds to one weapon's attack or dice to a hit's damage
**Depends on:** CONT-28 (found it), CONT-144 (the dialog's situational switches), CONT-99 (the attack targets)
**Size:** M
**Screen:** Yes — the Roll dialog's Situational chips (CONT-144's board, one new line of text); BRIEF Part 5, P5, sheet 1
**SPEC:** §5.4 (`situational`), §6.5

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/attacks.ts` (`damageDicePath`), `packages/system-5e/src/sheet-roll.ts` (`SituationalDice`, the dice target in a weapon's damage `bonusTargets`), `apps/web/src/sheet/roll.ts` (`situationalDice`), `apps/web/src/shared/RollDialog.tsx`, `apps/web/src/locales/en/roll.json` (one key). Mechanics: `srd-2014/feature/channel-divinity-sacred-weapon.json`, `srd-2024/feature/devotion-sacred-weapon.json` (changed), `srd-2014/feature/divine-smite.json` (new). `packages/content/test/engine-cont-94.test.ts` — new.

#### 2. What is missing now

An effect's target is a weapon kind, never one weapon, so Sacred Weapon (both SRDs) has no effect. A hit's extra dice (Divine Smite) have no target: `damage.weapon.*.bonus` holds a flat number.

#### 3. What it should look like when done

1. **One chosen weapon** is the weapon the person is rolling: a situational `add` on `attack.weapon.<kind>.bonus` shows as a switch on that weapon's attack roll. The person switches it on for the imbued weapon only.
2. **What a hit adds** is a situational `add` on `damage.weapon.<kind>.dice` with a dice value (`2d8`). Switched on, the dice join the damage roll once (a critical hit rolls them twice with the weapon's own).
3. Sacred Weapon adds `max(1, @abilities.cha.mod)`: at Charisma 16 it is +3, at 10 and 8 it is +1. SRD 5.1: melee and ranged weapons; SRD 5.2.1: melee only.
4. SRD 5.1's Divine Smite (level 2) offers 2d8, 3d8, 4d8, 5d8, 5d8 for a 1st to 5th-level slot, and 1d8 for an undead or a fiend; melee only.
5. The sheet's numbers do not change.

#### 4. How to do it

No new effect field, no stored change. `damageDicePath(kind)` names the target; no sheet number reads it, so only a situational effect can sit on it. `fifthEditionSituational` returns `{ dice }` for an `add` on a damage target whose value has a dice term, and `{ amount }` as before otherwise. The dialog joins the switched-on dice to the weapon's dice (`2d6 + 2d8 + 4`).

Technical choices (ADR 002): the weapon is chosen on the roll, because no formula reads a pick and no inventory entry has a flag for it (a flag is a schema change). Divine Smite is one effect per slot level because the dice depend on the slot and the dialog has no slot control.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The Roll dialog of a melee attack lists the chips "Sacred Weapon: With the weapon imbued by Sacred Weapon: +3" and "Divine Smite: On a melee hit, expending a 1st-level slot: +2d8 damage". New key, `roll` namespace: `diceDamageHint` "{{situation}}: +{{dice}} damage". The built-in packs are not yet the full SRDs (CONT-61), so the chips are not on a built-in character; no screenshot is made.

#### 7. Tests

- `packages/content/test/engine-cont-94.test.ts` — 6, on the real built packs.
- `packages/system-5e/test/sheet-roll.test.ts` — 2: the dice listing and a flat add on the same target; the sheet's damage unchanged.
- `apps/web/test/roll.test.tsx` — 1: only the switched-on dice join the text, `2d6 + 2d8 + 4`.
- Control numbers: the SRD text (§8); Charisma modifiers +3, 0 and -1 by hand.

#### 8. Checked against the source

Read from the import of 5e-database `e6edf9a`: SRD 5.1 Sacred Weapon "add your Charisma modifier to attack rolls made with that weapon (with a minimum bonus of +1)", any weapon held. SRD 5.2.1 "attack rolls you make with that weapon (minimum bonus of +1)", a melee weapon. SRD 5.1 Divine Smite: "2d8 for a 1st-level spell slot, plus 1d8 for each spell level higher than 1st, to a maximum of 5d8... increases by 1d8 if the target is an undead or a fiend", on a melee weapon hit. SRD 5.2.1's Divine Smite is a spell (CONT-28), so it is no hit rider.

#### 9. Not in this ticket

- Great Weapon Fighting's reroll and Protection's reaction: CONT-150.
- A chip shown only to a character that has the slot, the damage type of added dice, and spending the slot: CONT-151.
- Sneak Attack's dice (CONT-110) and Shillelagh (CONT-142) build on this hook.

#### 10. Rake check

- Everything is data: files only; the code names no feature. Formulas never run code: `max(...)` and a dice text.
- No string literal in a component: one key. No look in a component: the existing `Switch`.
- Golden values and manual overrides: untouched. Content: numbers and labels, no SRD text.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` and `pnpm typecheck` clean; `pnpm test` 242 files, 2917 passed, 0 failed, 59.4 s; `pnpm e2e` 160 passed, 0 failed, 2.3 min, after the last rebase (on `440db7d`). The checkout is a detached HEAD naming no development branch, so the push goes to `main` only. One existing test changed: the greatsword's damage `bonusTargets` list gained `damage.weapon.melee.dice`; no golden value changed.

**Found, not fixed:** CONT-150 (Great Weapon Fighting, Protection), CONT-151 (a chip's `when` is not read, so every slot level shows; no damage type on added dice; the slot is not spent). SRD 5.1's Great Weapon Fighting and Protection files stay manual.

**Changelog:** one line.

### CONT-147 The "book switched off" e2e test in library.spec.ts waits for the setting to be saved before it checks the list · XS

**Hat:** The "book switched off" e2e test waits for the switch to show its stored state before it clicks it again
**Where:** `apps/web/e2e/library.spec.ts`
**Depends on:** CONT-140
**Screen:** No

**What it should look like when done:**
1. After the second visit to the Sources page, the test waits until the first switch shows `aria-checked="false"` (the stored value) before it clicks it.
2. After that click, the test waits for `aria-checked="true"`, then for the stored `inUse` to be `true`, and only then opens the library.
3. The app is unchanged.

**Tests:** `apps/web/e2e/library.spec.ts` ("CONT-115 a book switched off on the Sources page…"); control values are the switch's own `aria-checked` and the stored `inUse` of the first pack row.
**What came out of it:** The test already waited for the stored value after each click (CONT-140's polls). What it did not wait for is the second visit: `SourcesPage` shows every switch as on until its first read of the `packs` table lands (`inUse[pack.id] ?? true`, `SourcesPage.tsx`), so a click right after `goto('sources')` can toggle from the shown state, not the stored one. The app is right by design (the switches show at once; a tap before the read is the newer word); only the test changed. I could not make the failure happen: on the unchanged test, 30 runs alone, 40 runs with 4 busy CPU loops beside it, and 20 runs with the page's CPU throttled 12 times all passed. So the fix is from reading the code, not from a failing run before and a passing run after. Proof on the final tree: the test alone 30 of 30 passed, 29.8 s; full `pnpm e2e` three times in a row: 160 passed, 0 failed, 1.9 min; 160 passed, 0 failed, 1.9 min; 160 passed, 0 failed, 1.9 min. Gate, 2026-12-05: `pnpm lint` 981 files, no fixes; `pnpm typecheck` clean; `pnpm test` 241 files, 2908 passed, 0 failed, 54.1 s, then 2 passed, 1.9 s. **Found, not fixed:** the first failure the row names (`toHaveCount`) is not explained by this race; if `library.spec.ts` fails again, a failing run's trace is the next step. **Changelog:** nothing a person can see.

### CONT-116 A monster keeps its gear and the spells its spellcasting names

**Hat:** A monster keeps its gear list and the spells of its spellcasting blocks
**Depends on:** CONT-06, CONT-20
**Size:** S
**Screen:** No
**SPEC:** §5.1, §5.7, §5.8

---

### CONT-110 A feature's extra damage dice have a path: Sneak Attack and Cunning Strike

**Hat:** A hit's added dice can grow with a level, and can be taken away
**Depends on:** CONT-30 (found it), CONT-94 (the dice hook)
**Size:** M
**Screen:** Yes — the Roll dialog's Situational chips (CONT-94's board; no new line of layout); BRIEF Part 5, P5, sheet 1
**SPEC:** §5.4 (`situational`), §6.5, §6.8

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/entity-types.ts` — changes: `monster` gains `gear`, and a monster's ability gains `spellcasting`. `packages/content/src/import/monsters.ts` fills both. `packages/system-5e/src/{system,character,pack}.ts` bump the module's schema version and add the step. `apps/web/public/schema/5e/pack.schema.json` is regenerated.

#### 2. What is missing now

CONT-20 kept both in the words only. Measured on 5e-database `e6edf9a`: SRD 5.2.1 has 55 monsters with a `gear` string (110 pieces); SRD 5.1 has 36 spellcasting blocks (313 spells) and SRD 5.2.1 has 90 (379 spells), in traits, actions, bonus actions, reactions and legendary actions. The schema had no field for either.

#### 3. What it should look like when done

1. An ability may have `spellcasting`: `ability`, and when the source gives them `dc`, `attackBonus`, `level`, `school`, `components`, `slots`, and `spells` (each: `spell` as an id, `level`, `usage` of `atWill` or `perDay` with `times`, `notes`).
2. A monster may have `gear`: a list of `{ name, quantity?, item? }`.
3. All 36 + 90 blocks and 313 + 379 spells are kept; all 55 lists and 110 pieces.
4. The module's schema version is 17, with a no-op step for characters and for packs.

#### 4. How to do it

Technical choices (ADR 002): a spell is an id of the pack's own `spell` entity (SRD 5.1 gives only a `url`, so the index is its last part). A gear piece keeps the source's words; "(3)" after them is its `quantity`; it is an `item` only when the words are exactly an equipment name of the same source. No plural guessing, so "Javelins (3)" has no `item`: 20 of 110 pieces have none ("Holy Symbol", "Half Plate Armor", plurals), and 90 do. Components are stored in lower case (`v`, `s`, `m`) because a key starts with a lower-case letter.

#### 5. Stored data

`FIFTH_EDITION_SCHEMA_VERSION` 16 → 17. Both new fields are optional, so the characters' and the packs' steps return the file as it is. Tests for both steps are in `packages/system-5e/test/character.test.ts`.

#### 6. What a person will see

Not a screen. The library does not show a monster yet.

#### 7. Tests

- `packages/content/test/import-monsters.test.ts` — counts of blocks, spells, at-will, per-day, notes and slot tables per ruleset; every spell id and item id is one the pack imports; the Archmage, the Green Hag, the Assassin and the Ogre as the source gives them.
- `packages/system-5e/test/character.test.ts` — the version, the two steps, and the "newer" refusals at 18.
- Control numbers: counted from the source files by a script outside the repository.

#### 8. Checked against the source

Counts above, from 5e-database `e6edf9a`. SRD 5.1 spells have `url` and no `index`; SRD 5.2.1's have both. SRD 5.1 has no `gear` field. Spell `usage` kinds in the source: `at will`, `per day` (times 1, 2 or 3).

#### 9. Not in this ticket

- What a monster's spells do when cast, and a screen that shows them: no row yet.
- Naming a plural gear piece's item ("Javelins (3)"): a hand-written mapping, if ever wanted.

#### 10. Rake check

- Ids are stable and a missing reference is not broken: ids are built as the other importers build them; none is checked at import beyond the test.
- A stored-shape change has a migration: version 17 with its tests. No rules text added: numbers, ids and the source's own short notes.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 997 files, no fixes; `pnpm typecheck` clean; `pnpm test` 244 files, 2953 passed, 0 failed, 76.1 s; `pnpm e2e` 160 passed, 0 failed, 2.5 min. One web test changed: the "newer version" import test now uses 18. No golden value changed (only their `systemSchemaVersion` field, 16 → 17). The checkout was a detached HEAD naming no development branch, so the push goes to `main` only.

**Found, not fixed:** nothing.

**Changelog:** nothing a person can see.

**Main files:** `packages/system-5e/src/sheet-roll.ts` (`withTableNumbers`), `apps/web/src/sheet/roll.ts` (`joinDice`, `signedDice`), `apps/web/src/shared/RollDialog.tsx`, `apps/web/src/locales/en/roll.json` (`diceDamageHint`, the sign is now part of the dice). Mechanics: `srd-2014/feature/sneak-attack.json`, `srd-2024/feature/rogue-sneak-attack.json` (changed), `srd-2024/feature/rogue-cunning-strike.json` (new). `packages/content/test/engine-cont-110.test.ts` — new.

#### 2. What is missing now

Sneak Attack's files hold `oncePerTurn` and no dice. A count of dice is digits (ENG-08), so an effect cannot write "the Rogue table's number of d6". Cunning Strike has no file.

#### 3. What it should look like when done

1. Sneak Attack, both SRDs, melee and ranged weapon hit: a switch adding 1d6 at levels 1 and 2, 2d6 at 3 and 4, 3d6 at 5 (the table's `sneakAttackDiceCount` and `sneakAttackDiceValue`).
2. SRD 5.2.1 Cunning Strike (level 5): three switches (Poison, Trip, Withdraw) that each take 1d6 away from the damage; none at level 4; none in SRD 5.1.
3. The sheet's numbers do not change.

#### 4. How to do it

No new effect field, no stored change. CONT-94's target `damage.weapon.<kind>.dice` is the target; this is not a second hook.
- A dice value may hold numbers in braces, `{@classes.rogue.table.sneakAttackDiceCount}d{@classes.rogue.table.sneakAttackDiceValue}`. `fifthEditionSituational` works each out to a whole number before it reads the text as dice.
- A dice text that starts with `-` takes dice away. The dialog joins parts with `joinDice` (`2d6 - 1d6`) and shows the sign (`signedDice`); a critical hit doubles the removed die with the rest.

Technical choices (ADR 002): braces, not a new effect field, because the value is already text and no schema changes. The weapon's Finesse property is not read (the dice target is the weapon kind): the chip's text says "using a finesse or ranged weapon" and the person switches it on. Cunning Strike is three chips of a 1d6 cost each, because the cost is per effect and the dialog has no choice control.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The Roll dialog of a weapon attack lists "Sneak Attack: With advantage, or with an enemy of the target next to it, using a finesse or ranged weapon: +3d6 damage" and "Cunning Strike: Poison: Adding the Poison effect to a Sneak Attack costs 1d6: -1d6 damage". Key `diceDamageHint` is now "{{situation}}: {{dice}} damage". The built-in packs are not yet the full SRDs (CONT-61), so the chips are not on a built-in character; no screenshot is made.

#### 7. Tests

- `packages/content/test/engine-cont-110.test.ts` — 9, on the real built packs: levels 1 to 5 in both SRDs for melee and ranged; no sheet number; none for a Fighter; Cunning Strike at level 5, absent at level 4 and in SRD 5.1.
- `packages/system-5e/test/sheet-roll.test.ts` — 1: `{1 + 2}d{2 * 3}` is `3d6`, `-1d6` keeps its minus.
- `apps/web/test/roll.test.tsx` — 1: `2d6 + 2d6 - 1d6`, `2d6 - 1d6 + 4`, the signs.
- Control numbers: the Rogue table as imported (1, 1, 2, 2, 3 dice of d6, measured in `import-classes.test.ts`); SRD text (§8).

#### 8. Checked against the source

Read from the import of 5e-database `e6edf9a`: SRD 5.1 Sneak Attack "Once per turn... extra 1d6 damage ... if you have advantage on the attack roll. The attack must use a finesse or a ranged weapon", or another enemy of the target within 5 feet; SRD 5.2.1 the same with an ally. SRD 5.2.1 Cunning Strike: Poison, Trip and Withdraw each "Cost: 1d6"; "You remove the die before rolling". SRD 5.1 has no Cunning Strike.

#### 9. Not in this ticket

- Cunning Strike's saving throw and condition, Uncanny Dodge's halving, Steady Aim's Speed 0, a Finesse check on the weapon: CONT-152.
- A chip shown only when it can be used, damage type of added dice: CONT-151.

#### 10. Rake check

- Everything is data / formulas never run code: files hold braces and class-table paths, evaluated by the formula reader. No SRD text in the files.
- No string literal in a component: the one key changed. Golden values and manual overrides untouched.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` and `pnpm typecheck` clean; `pnpm test` 245 files, 2964 passed, 0 failed (the second pass 2 passed), after the last rebase; `pnpm e2e` 160 passed, 0 failed, 1.9 min. The checkout is a detached HEAD naming no development branch, so the push goes to `main` only. No golden value changed.

**Found, not fixed:** CONT-152 (the effects of Cunning Strike, Uncanny Dodge's halving, Steady Aim's Speed 0, no Finesse check on the weapon). Cunning Strike's chips do not check that Sneak Attack is switched on.

**Changelog:** one line.

---

### CONT-148 The Rest panel asks for the Song of Rest roll and shows it

**Hat:** The short-rest frame asks for the extra roll that a feature gives after a hit die is spent
**Depends on:** CONT-79 (the `bonusRoll` ask and `rest.shortBonusDie`), SHEET-45 (the Rest panel), SHEET-74 (typed faces)
**Size:** S
**Screen:** Yes — the Rest panel, short frame (board V3-Rest in `docs/design/mockups/G-Rest.dc.html`; `docs/design/BRIEF.md` Part 5, row P6)
**SPEC:** §6.4 (rests), §6.5 (typed dice), §9 (strings)

---

#### 1. Where the code lives

**Main file:** `apps/web/src/sheet/panels/RestPanel.tsx` — changes: one more roll row, the ask carries `bonusRoll`.
`packages/system-5e/src/sheet-rest.ts` — changes: `fifthEditionRestBonusDie` and the `bonusDie` list line.
`apps/web/src/systems.ts` — changes: `restBonusDie` on the sheet system.
`apps/web/src/locales/en/rest.json` — changes: five keys.
`packages/content/test/engine-cont-148.test.ts` — new. `apps/web/e2e/sheet.spec.ts` — one new test.

#### 2. What is missing now

`shortRest` takes `bonusRoll` and `rest.shortBonusDie` holds the die's faces (CONT-79), but the panel's ask is `{ hitDice }` only, so a Bard's short rest never adds the Song of Rest roll and the panel cannot show it.

#### 3. What it should look like when done

1. While `rest.shortBonusDie` is above 0 and at least one hit die is spent, the short frame shows an "Extra roll" row with the button "Roll the extra d6" (the die's own faces).
2. The roll is fair, or, with "I roll myself" on, the face typed in one more field; it is logged like a hit die's roll.
3. Once rolled the row reads "Extra d6 rolled N" with a "Take back" button; the list under "What comes back" has the line "Extra d6 rolled N: N hit points more", and the hit points line includes it.
4. Taking back the last hit die removes the row and the roll. No row at all for a character whose die is 0 (golden B, a level 1 Bard).
5. Confirm runs the same action for real with the roll: one change, one "Undo".

#### 4. How to do it

The module owns the die and the line (`fifthEditionRestBonusDie`, a `bonusDie` `RestLine` made from `outcome.bonus`); the panel holds the roll in state and passes it as `bonusRoll`. The panel only offers the row; the rest itself still refuses a bad or unasked roll, so no rule is written in the component.

**Technical choices (ADR 002):** the roll's state is dropped whenever no hit die is spent, so the preview never meets `noHitDieSpent`. The typed field for the extra die is the last of the same `TypedFaces` list.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The short frame at 360×800, after a hit die is spent: "Extra roll", then "Roll the extra d6"; after the roll: "Extra d6 rolled 1" with "Take back". Keys in `rest`: `bonusHeading` "Extra roll", `bonusSpend` "Roll the extra {{die}}", `bonusRolled` "Extra {{die}} rolled {{roll}}", `bonusTakeBack` "Take back the extra {{die}} that rolled {{roll}}", `line.bonusDie` "Extra {{die}} rolled {{roll}}: {{roll}} hit points more".

#### 7. Tests

- `packages/content/test/engine-cont-148.test.ts` — the die (6 at Bard level 5, 0 at level 1) and the `bonusDie` line on the real built Bard.
- `apps/web/e2e/sheet.spec.ts` ("CONT-148 …") — golden B with a feat of its own that sets `rest.shortBonusDie` to 6 (the built-in packs hold no Bard class yet): no row before a die is spent, the row after, the roll, the line, take back, row gone with the die; 360 px wide.
- Control numbers from: the CONT-79 test's hand-worked Bard (d6 at levels 2 to 8, SRD 5.1 class table).

#### 8. Checked against the source

SRD 5.1 Song of Rest: "regain hit points at the end of the short rest by spending one or more Hit Dice, each of those creatures regains an extra 1d6 hit points" (the die rises with Bard level). Read in CONT-79 §8. `[ПРОВЕРИТЬ]`: none.

#### 9. Not in this ticket

A friendly Bard's die for a sheet with no Bard of its own (CONT-149).

#### 10. Rake check

No rule in a component: the die, the refusals and the line text's numbers come from the module. No look in a component: the row reuses the hit-dice row's parts and classes. Every string is an i18n key. The roll is logged. No golden value touched.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 998 files, no fixes; `pnpm typecheck` clean; `pnpm test` 246 files, 2967 passed, 0 failed (after the last rebase); `pnpm e2e` 161 passed, 0 failed, 2.4 min. New: 3 unit tests, 1 e2e test. Screenshot at 360×800 sent in the chat; scrollWidth is 360.

**Differences from the row:** the e2e cannot use a real Bard, because the built-in packs (the mini-packs of SHEET-08) hold no Bard class. It uses golden B with a local feat that sets the die. The real Bard's die and line are the unit test's (real built content).

**Found, not fixed:** nothing.

**Changelog:** one line.

### CONT-146 Prone's attack rule has a switch for the attacker's distance

**Hat:** Give an effect a switch it follows inverted, and use it for Prone
**Depends on:** CONT-112 (found it), CONT-145 (the Conditions card)
**Size:** S
**Screen:** Yes — no board existed; BRIEF Part 5 has a row (see §6)
**SPEC:** §5.4 (`toggle`), §5.8, §6.2

---

#### 1. Where the code lives

**Main files:** `packages/schema/src/effect.ts` (`unless`), `packages/engine/src/effects.ts` (`activeEffects`, `switchedOn`), `packages/system-5e/src/sheet-conditions.ts` (`ConditionShown.toggles`), `packages/system-5e/src/{system,character,pack}.ts` (version 17 to 18), `packages/content/mechanics/srd-2014/condition/prone.json` and `srd-2024/condition/prone.json`, `apps/web/src/sheet/ToggleSwitch.tsx` (new; moved out of `FeatureList.tsx`), `apps/web/src/sheet/sections/Conditions.tsx`, `apps/web/public/schema/5e/pack.schema.json` (regenerated).

#### 2. What is missing now

Prone's words are "advantage if the attacker is within 5 feet, otherwise disadvantage". `attacked.mode` holds one sign for every attacker. An effect applies only while its own switch is on, and a `when` formula cannot read `state.toggles`, so one switch cannot turn one effect on and another off.

#### 3. What it should look like when done

1. An effect may say `unless: "<effect id>"`, the id of another effect of the same entity that has a `toggle`. It applies while that switch is off (stored value, else its default). An effect with both `toggle` and `unless` is refused.
2. Prone, in both rulebooks, has `attacker-near` (switch "The attacker is within 5 feet", default off, advantage on `roll.attacked`) and `attacker-far` (`unless: attacker-near`, disadvantage on `roll.attacked`). `attacked.mode` is -1 with the switch off and 1 with it on.
3. The Conditions card shows a condition's switches under the chips; a tap flips it as one change with an Undo toast.
4. Prone's own disadvantage on its attacks, `attacked.crit` and the saves do not change.

#### 4. How to do it

Add `unless` to the effect fields with a refine; `activeEffects` skips an effect whose lead switch is on; `ConditionShown` carries the condition's toggles; the card draws them with the Features tab's switch (moved to its own file). Module version 17 to 18, a copy step for characters and for packs.

#### 5. Stored data

Nothing stored changes in shape: `unless` is optional. Module version 17 to 18; step `17 to 18` in both lists is a copy. Tests: `character.test.ts`, "CONT-146", for each list, with a frozen input.

#### 6. What a person will see

The Conditions card at 360x800 (screenshots in the chat): under the chips, a switch row "The attacker is within 5 feet" and the line "Attacks against you have disadvantage", which turns into "...have advantage" when it is switched on. No board existed; BRIEF Part 5 has a row. No new i18n key: the label is the pack's.

#### 7. Tests

- `packages/content/test/engine-cont-146.test.ts` — 12 on the real built packs, both rulebooks: 0 with no condition; -1 off; 1 on; the breakdown names Prone; Prone with Restrained cancels off and stays advantage on; crit, saves and `toggleGone` untouched.
- `packages/schema/test/mechanics.test.ts` — `unless` accepted, a bad id refused, `unless` with `toggle` refused.
- `packages/system-5e/test/character.test.ts` — the two version 17 steps; fixtures to version 18.
- `apps/web/test/prone-switch.test.tsx` — 3: switch off with the disadvantage line, on with the advantage line, no switch without one.
- `apps/web/e2e/prone-switch.spec.ts` — 1 at 360x800: the flip, the stored value after a reload, back.
- Control values: SRD 5.1 and 5.2.1 Prone (§8).

#### 8. Checked against the source

SRD 5.1 and 5.2.1 Prone, as the packs' source text: an attacker within 5 feet has advantage on attack rolls against the creature, otherwise disadvantage. `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- `allSwitched` in `defenses.ts` (a preview that treats every switch as on) turns an `unless` effect off; no defense effect uses `unless`.
- A switch for an attacker that "can see you" (Invisible) or other situational words.
- The built-in packs hold only Exhaustion as a condition (CONT-61), so the running app shows the switch only for a character's own Prone.

#### 10. Rake check

- **Everything is data:** the rule is two effects in a pack file; the engine names no condition.
- **A stored-shape change needs a migration:** the version bump, steps and tests are in §5.
- **Formulas never run code:** no formula is written.
- **No look in a component, no user-facing literal:** the existing switch row; the label is pack data.
- **Manual overrides win:** `attacked.mode` is an ordinary derived number.

#### 11. What came out of it

**Gate, 2026-12-05, after the last rebase (on `5688a0b`):** `pnpm lint` 1004 files, no fixes; `pnpm typecheck` clean; `pnpm test` 248 files, 2986 passed, 0 failed, 55.4 s (plus 2 passed in the second suite); `pnpm e2e` 162 passed, 0 failed, 1.9 min. The checkout is a detached HEAD naming no development branch, so the push goes to `main` only.

**New tests:** 13 in `engine-cont-146.test.ts` (6 for each rulebook and 1 for 2024 Unconscious), 1 in `mechanics.test.ts`, 2 in `character.test.ts` (the two version 17 steps), 3 in `prone-switch.test.tsx`, 1 e2e. Mutation, caught: an effect that ignores `unless` (6 fail).

**Published schema:** `pack.schema.json` regenerated, 119,698 bytes, under the 150,000 limit.

**Existing tests edited:** `engine-cont-112.test.ts`: Prone's `attacked.mode` is -1 (it was 0 when Prone gave nothing against the creature), and 2024 Unconscious is 0 by default, because it also makes the creature Prone and the far attacker's disadvantage cancels its advantage (1 with the switch on, tested in `engine-cont-146.test.ts`). `sheet-conditions.test.ts` lists the new `toggles` field. The fixtures' version number went 17 to 18 and the "newer than current" cases to 19. No golden expected value changed.

**Differences from the row:** the row said "show a condition's switch where the person sets it"; it is on the Conditions card, under the chips, the Features tab's switch moved into `ToggleSwitch.tsx` so both use one. A condition another entry gives (2024 Unconscious gives Prone) shows its switch too.

**Found, not fixed:** the BACKLOG table row of CONT-145 still shows 🔲 though its ticket is archived with a closed gate. `allSwitched` in `defenses.ts` (§9).

**Changelog:** one line.

### CONT-95 A choice of spells can name another class's list (SRD 5.2.1's Blessed Warrior)

**Hat:** A choice filter names a class's list and a level
**Depends on:** CONT-28
**Size:** S
**Screen:** No
**SPEC:** §5.5 (grants, choose)

---

#### 1. Where the code lives

**Main file:** `packages/schema/src/grant.ts` — changes: the choice filter gains `classList` and `level`.
- `packages/engine/src/gather.ts` — `ChooseFilter` and `matches` read them.
- `packages/content/mechanics/srd-2024/feature/paladin-fighting-style.json` — the Blessed Warrior grant.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.
- Tests: `packages/engine/test/cont-95.test.ts`, `packages/content/test/engine-cont-95.test.ts`.

#### 2. What is missing now

A `spell` choice lists spells by id or by a filter on `type`, `tag`, `category` or `keys`. No filter says "of the Cleric's list" or "of level 0", so the Paladin's Fighting Style (SRD 5.2.1) had no Blessed Warrior and a Paladin of level 2 had no cantrip choice.

#### 3. What it should look like when done

1. A filter `classList: "<key>"` keeps the entries whose `classes` field names that key; `level: <n>` keeps those whose `level` field is `n` (0 is a cantrip). An entry without the field does not match.
2. A Paladin of SRD 5.2.1 at level 2 has a pending choice `srd-2024:feature/paladin-fighting-style#blessed-warrior` of two, offering the seven Cleric cantrips; at level 1 none.
3. The grant is cast with Charisma (`ability: cha`).
4. A pick outside the list gives the existing `notAnOption` warning.

#### 4. How to do it

Two optional fields in the schema's filter, two lines in `matches`, read off the entry as `category` is. The filter is system-neutral: it names two fields, and a module's type fills them. The Paladin file gets a second grant.

#### 5. Stored data

A new optional field of a filter inside a pack's entities; no stored value changes meaning, so no `schemaVersion` bump (as CONT-85's `keys`). The JSON Schema is regenerated.

#### 6. What a person will see

Not a screen. The Paladin's Features tab lists a second pending choice at level 2, "Blessed Warrior", offering the seven Cleric cantrips (sheet choices read the grant already).

#### 7. Tests

- `engine/test/cont-95.test.ts` (2): made-up charms; `classList` finds a and b, `level: 0` finds a and c, both finds a; a pick off the list warns and one on it does not.
- `content/test/engine-cont-95.test.ts` (4): the build has no problem; the grant is `spell` with `cha`; at level 2 the seven options, none at level 1; two picks leave no pending choice and no warning, and both are granted spells.
- Control values: the Cleric's level 0 spells of SRD 5.2.1 read from `5e-SRD-Spells.json` (5e-database e6edf9a): guidance, light, mending, resistance, sacred-flame, spare-the-dying, thaumaturgy.

#### 8. Checked against the source

SRD 5.2.1, Paladin, Fighting Style: "Instead of choosing one of those feats, you can choose the option below. Blessed Warrior. You learn two Cleric cantrips of your choice ... The chosen cantrips count as Paladin spells for you, and Charisma is your spellcasting ability for them. Whenever you gain a Paladin level, you can replace one of these cantrips with another Cleric cantrip." Read from `5e-SRD-Features.json`, `paladin-fighting-style`.

#### 9. Not in this ticket

- "Instead of": the choice is offered beside the Fighting Style feat, not in place of it: CONT-154.
- Druidic Warrior of the Ranger: CONT-153.
- Magic Initiate's one list for both spells and Skilled's skills-or-tools: CONT-107 (below).
- Primal Knowledge's class skill list: CONT-98 (below).

#### 10. Rake check

- Everything is data: the class key and level are in the file; no class name in code.
- The core names no game: the filter reads two fields by name, as it reads `category`.
- Missing is not broken: an entry without `classes` or `level` simply does not match.
- Prerequisites warn; the replacing of a cantrip at a Paladin level is editing the pick.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` clean; `pnpm typecheck` clean (6 packages); `pnpm test` 250 files, 2991 passed, 0 failed, 59.8 s; `pnpm e2e` 162 passed, 0 failed, 2.1 m (`apps/web` changed only by the regenerated JSON Schema).

**Left open for CONT-107:** the filter says "of this class's list at this level" for a fixed class and level. Magic Initiate asks for one list chosen once for both picks (Cleric, Druid or Wizard), so its level 1 spell must read the class chosen with the cantrips: a filter whose `classList` comes from an earlier pick. `classList` and `level` are the two fields that filter will fill. Its per-take resource key is untouched.
**Left open for CONT-98:** Primal Knowledge's "this class's list" for skills needs the same idea on keys: a class has no skill list as an entity field, so the filter cannot read it; `classList` reads the entry's `classes`, which a skill does not have.

**Found, not fixed:** CONT-153 (Druidic Warrior), CONT-154 (the "instead of" is two pending choices).

**Changelog:** one line.

---


### CONT-97 A check's one-off die has a path: Tactical Mind's 1d10 is a switch in the roll dialog

**Hat:** A situational effect can add dice to a check's d20 roll, and Tactical Mind uses it
**Depends on:** CONT-94 (the dice target), CONT-144 (the situational switches), CONT-26 (the Fighter's files)
**Size:** M
**Screen:** Yes, one new hint line in the roll dialog (no new layout)
**SPEC:** §5.4 (effects), §6.8 (mechanics); ADR 002

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/checks.ts` (`CHECK_DICE_PATH`), `packages/system-5e/src/sheet-roll.ts` (`SituationalDice.to`, the check, skill and initiative `bonusTargets`), `apps/web/src/sheet/roll.ts` (`situationalDice(…, to)`, `d20Text(…, dice)`), `apps/web/src/shared/RollDialog.tsx`, `apps/web/src/locales/en/roll.json`, `packages/content/mechanics/srd-2024/feature/fighter-tactical-mind.json` (new).
- `packages/content/test/engine-cont-97.test.ts` — new; `apps/web/test/roll.test.tsx` and `packages/system-5e/test/sheet-roll.test.ts` — updated.

#### 2. What is missing now

Measured on `c8b2aff`: a situational `add` on a d20 test could only add a number; dice joined the damage roll only. Tactical Mind (SRD 5.2.1) was manual. Second Wind's heal, Tactical Shift's move and Remarkable Athlete's move had no effect target.

#### 3. What it should look like when done

1. A situational `add` whose value has dice (`1d10`), on `checks.all.dice`, shows in the roll dialog of an ability check, a skill check and an initiative roll, and adds its dice to the d20 roll when switched on: `1d20 + 3 + 1d10`.
2. Tactical Mind is that effect, from Fighter level 2; its text says the use of Second Wind is spent by hand, and not spent if the check still fails.
3. A saving throw does not offer it.
4. The heal and the two moves are split out (§9).

#### 4. How to do it

Technical choices (ADR 002):
- **A feature's one-off boost is a situational effect on a path no sheet number reads**, the way CONT-94's `damage.weapon.<kind>.dice` is. No schema change: `SituationalDice` is a system type, and an effect's target is any path.
- **`checks.all.dice`, not one target for each stat.** The six abilities are data (D3), and a target does not take a `*` in a situational lookup.
- **The die joins before the roll.** The dialog rolls once, so "after failing" is the person's choice to switch it on, as for every situational bonus (CONT-144).
- **The spent use is not automatic.** The effect has no cost; the situational text says to spend a use of Second Wind, and that it is not spent when the check still fails.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

In the roll dialog of a check of a Fighter of level 2 or more: a switch "Tactical Mind", with the line "…: 1d10 on the roll". Not screenshotted: it is one more switch of the existing row.

#### 7. Tests

- `packages/content/test/engine-cont-97.test.ts` — 3: the build has no problem; the built Fighter of level 2 offers `1d10` to the d20 on `checks.str.total`, `skills.athletics.total` and `init.total`; level 1 and a saving throw offer none.
- `apps/web/test/roll.test.tsx` — 1: the d20 dice and the damage dice are kept apart; `1d20 + 3 + 1d10`, `1d20 + 1d10`, `1d20 - 1`.
- Expected values come from the SRD words (§8), not from a run.

#### 8. Checked against the source

- SRD 5.2.1 Tactical Mind (Fighter, level 2): "When you fail an ability check, you can expend a use of your Second Wind to push yourself toward success. Rather than regaining Hit Points, you roll 1d10 and add the number rolled to the ability check, potentially turning it into a success. If the check still fails, this use of Second Wind isn't expended." Read from the pack's feature text in the import.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Second Wind's heal (1d10 plus the Fighter level): CONT-155.
- Tactical Shift's and Remarkable Athlete's move without provoking: CONT-156.
- Spending the use when the die is used, and not spending it when the check still fails: CONT-155's button is the place to look at it.

#### 10. Risks

None found.

#### 11. What was learned

**Done:** 1 new file, 8 edited, 1 new test file. The gate stayed green after the two old expected lists (the check, skill and initiative `bonusTargets`, and the damage dice entry's new `to`) were updated to the new shape; they hold structure, not golden values.

**Gate, 2026-12-05:** `pnpm lint` clean; `pnpm typecheck` clean; `pnpm test` 249 files, 2990 passed, 0 failed; `pnpm e2e` 162 passed, 0 failed, 2.3 m.

**Found, not fixed:** CONT-155 (Second Wind's heal), CONT-156 (a move without provoking). The ability check path `checks.all.dice` is also what a later Bardic Inspiration die on a check can use.

**Changelog:** one line.

---


### CONT-98 A feature's skill choice and a rage's Strength check have a path (SRD 5.2.1's Primal Knowledge)

**Hat:** Primal Knowledge's skill choice and its Strength switches are written as data
**Depends on:** CONT-22, CONT-85, CONT-95
**Size:** S
**Screen:** No
**SPEC:** §5.4 (effects), §5.5 (grants, choose)

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/srd-2024/feature/barbarian-primal-knowledge.json` (new).
- Test: `packages/content/test/engine-cont-98.test.ts` (new).
- No schema, engine or system edit: the slot CONT-78 holds was not needed.

#### 2. What is missing now

Measured on the import: `srd-2024:feature/barbarian-primal-knowledge` had text only, no grant and no effect. CONT-95's note said the choice needed a "class's skill list" and the Strength check needed an effect that replaces a skill's stat.

#### 3. What it should look like when done

1. A Barbarian of level 3 has a pending choice of one skill, offering the six skills of the Barbarian's level 1 list; at level 2 none.
2. Five switches, one for each of Acrobatics, Intimidation, Perception, Stealth and Survival, set that skill's stat to Strength when on; all are off by default.
3. A pick off the list gives the existing `notAnOption` warning.

#### 4. How to do it

Technical choices (ADR 002):
- **The list is the `keys` filter of CONT-85, with the six keys written out.** No filter reads "the class's list": a class has no skill list as an entity field, so CONT-95's `classList` cannot be used on skills. The list is the SRD's own fixed one, so writing it out is the same fact in a second place; a class change would need the file to follow.
- **The Strength check is a `set` on `skills.<key>.ability`** (ENG-43), the path an effect or an override may set. No new effect was needed.
- **One switch for each skill, not one for Rage.** The words say "you can make it", so it is the player's choice for each check; and the effect does not read the Rage toggle, as a toggle is not a condition another effect can read.

#### 5. Stored data

Nothing stored changes. No `schemaVersion` bump.

#### 6. What a person will see

On a Barbarian of SRD 5.2.1 at level 3, the Features tab lists a pending choice "Primal Knowledge" and five switches. Not a screen change: the sheet already reads grants, choices and effect switches.

#### 7. Tests

- `content/test/engine-cont-98.test.ts` (4): the build has no problem; the six options at level 3, none at level 2; a pick on the list leaves no pending choice and no warning, a pick off it warns; each of the five skills reads `str` with the switch on and its own stat off, another skill and level 2 are untouched.
- Control values: the Barbarian's list read from `5e-SRD-Classes.json` (5e-database e6edf9a): Animal Handling, Athletics, Intimidation, Nature, Perception, Survival.

#### 8. Checked against the source

SRD 5.2.1 Barbarian, Primal Knowledge (level 3), read from `5e-SRD-Features.json`: "You gain proficiency in another skill of your choice from the skill list available to Barbarians at level 1. In addition, while your Rage is active, ... whenever you make an ability check using one of the following skills, you can make it as a Strength check even if it normally uses a different ability: Acrobatics, Intimidation, Perception, Stealth, or Survival."

#### 9. Not in this ticket

- "Another skill" leaves out skills the character already has: the filter that does this, `proficient: false`, drops the pick itself once it is made (measured on the golden Barbarian), so it was not used: CONT-157. Until then the choice may offer a skill already held.
- The switches do not check that Rage is on; the person turns them on while raging.

#### 10. Rake check

- Everything is data: only a JSON file, no skill name in code.
- Manual overrides still win: the `set` is an ordinary effect.
- Missing is not broken: no new reference.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` clean; `pnpm typecheck` clean; `pnpm test` 252 files, 2999 passed, 0 failed, 67.5 s; `pnpm e2e` 162 passed, 0 failed, 2.3 m (`apps/web` not touched).

**Found, not fixed:** CONT-157 (a choice of "another" proficiency).

**Changelog:** one line.

---

### CONT-78 A spell's damage can be one of several, repeat on a later turn, or grow in two dice

**Hat:** A spell can say damage that is one of several options, damage that comes on a later turn or round, and a growth per option
**Depends on:** CONT-72 (the damages the source lists), CONT-05 (the scaling fields)
**Size:** M
**Screen:** No
**SPEC:** §5.7, §5.8, §6.8; ADR 002, ADR 003

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/entity-types.ts` — three new schemas (`laterDamageSchema`, `damageOptionSchema`, `damageOptionsSchema`) and two optional spell fields.
- `packages/content/src/import/spells.ts` — `SHAPES`, one table by ruleset and spell index, and the three lines that read it.
- `packages/system-5e/src/system.ts`, `pack.ts`, `character.ts` — version 18 to 19 and its two copy steps.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.
- Tests: `packages/content/test/import-spells-cont-78.test.ts` (new), `packages/system-5e/test/cont-05.test.ts`, `character.test.ts`, `packages/content/test/import-spells.test.ts`.

#### 2. What is missing now

Measured on `ec7a58c`: a spell has `damage` (one list, all of it applies when the spell takes effect) and `scaling` (one growth die). The words of both SRDs give damage in four shapes this cannot hold; CONT-72 left them out.
- SRD 5.1's Prismatic Spray and SRD 5.2.1's list one color, `acid`, as the spell's damage. SRD 5.2.1's Prismatic Wall lists it too, and SRD 5.1's lists none.
- Fire Shield, Arcane Hand, Bestow Curse (and SRD 5.2.1's Conjure Elemental) say one damage per option.
- Acid Arrow, Vitriolic Sphere, Weird, Tsunami, Wall of Ice and Storm of Vengeance say damage on a later turn or round.
- Arcane Hand grows its two effects by 2d8 and 2d6: `growthOf` finds two dice and gives none.

#### 3. What it should look like when done

1. A spell may say `damageOptions`: who picks (`caster`, `random`, `each`) and a list of options, each with its `damage`, a `growth` die for each slot level above the spell's own, and its own `laterDamage`.
2. A spell may say `laterDamage`: a roll, a type and when it comes (`nextTurn`, `eachTurn`, `round` with `rounds`, `event`), a `growth`, and for a round a `reducedBy`.
3. SRD 5.1 has 5 spells with `damageOptions` and 4 with `laterDamage`; SRD 5.2.1 has 6 and 6.
4. Prismatic Spray (random) and Prismatic Wall (each) have the five colors that deal damage, fire, acid, lightning, poison, cold, at 10d6 (SRD 5.1) and 12d6 (SRD 5.2.1), and no single `damage`: SRD 5.2.1's `damage` count goes from 98 to 96.
5. Arcane Hand's Clenched Fist grows by 2d8 and its Grasping Hand, with `@mod`, by 2d6, in both editions.
6. Every roll and type of the table is in the spell's words.
7. The stored shape changed: `FIFTH_EDITION_SCHEMA_VERSION` 18 to 19, a copy step for a character and for a pack, each with a test; the published JSON Schema agrees with Zod.
8. The quality gate is green.

#### 4. How to do it

1. Read the words of the twelve spells in both editions, and the Prismatic tables of SRD 5.2.1 in its PDF.
2. Add the schemas. The new fields sit beside `damage` and `scaling`, which keep their meaning, so a reader that does not know them still rolls what it rolled.
3. Add `SHAPES` and read it in `spellOf`.
4. Bump the version, add the steps and their tests, regenerate the JSON Schema, move the counts CONT-72 measured.

Technical choices (ADR 002):
- **New fields, not a change to `damage`.** `damage` stays "all of it applies at once", so the cast panel and `spellDice` are untouched and nothing already stored changes meaning.
- **The growth sits on the entry it grows**, not as a second die in `scaling`: an option's `growth` and a later entry's `growth`. `scaling` stays one die for the spell's `damage`.
- **A random or each-in-turn pick lists no `damage`.** The source's one entry was the first color; keeping it would make the panel roll acid for a spell that rolls five colors. A caster's pick keeps the source's listing (Fire Shield's fire), which is a valid default.
- **Conjure Elemental (SRD 5.2.1)**: "the damage increases by 1d8" is read as both the 8d8 and the 4d8, one die each.
- **Bestow Curse** has one option, its necrotic curse: the other curses deal no damage and are not listed.

#### 5. Stored data

A pack's spell may carry `damageOptions` and `laterDamage`; both are optional, so every version 18 file opens as it is. Module version 18 to 19. Nothing in a character changes.

#### 6. What a person will see

Not a screen. The cast panel and the Library cards do not read the new fields yet (§11, the new row).

#### 7. Tests

- `import-spells-cont-78.test.ts` — 14: which spells have each shape; each table roll and type in the spell's words; Prismatic Spray and Wall; Fire Shield; Arcane Hand; Bestow Curse; Conjure Elemental; Acid Arrow, Vitriolic Sphere, Weird; Tsunami; Wall of Ice; Storm of Vengeance.
- `cont-05.test.ts` — 5 for the schema, each judged by Zod and by the JSON Schema, which must agree (a round range that ends before it starts is Zod's alone).
- `character.test.ts` — 2: a version 18 character and pack open as they are; the copy step does not change its input.
- `import-spells.test.ts` — SRD 5.2.1's `damage` count 98 to 96.
- Control numbers come from the spells' words (§8), not from a run.

#### 8. Checked against the source

- Each spell's words in the fetched `5e-SRD-Spells.json` at `e6edf9a`, both editions.
- SRD 5.2.1's fetched Prismatic Spray and Prismatic Wall keep only the Orange and Green rows of their tables. The SRD 5.2.1 PDF (`SRD_CC_v5.2.1.pdf`, pages 154 and 155) holds all five: Red 12d6 Fire, Orange 12d6 Acid, Yellow 12d6 Lightning, Green 12d6 Poison, Blue 12d6 Cold. SRD 5.1's words give the same five at 10d6. The PDF and the SRD agree, so no stop: the file only lost rows.
- Fire Shield's fetched SRD 5.1 words say "fire damage or cold" for the shield chosen; warm is fire and chill is cold in both.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- The cast panel rolling an option, a later damage and an option's growth: new row.
- The Library showing them.
- Bestow Curse's other curses, Conjure Elemental's elemental of SRD 5.1 (a creature, no damage).

#### 10. Rake check

- **Everything is data:** the table holds keys, rolls and types, no sentences.
- **Missing is not broken:** a spell with no entry imports as before.
- **Golden tests:** none touched. The golden fixtures changed their version number from 18 to 19 and no expected value.
- **Stored data:** migration 18 to 19 with its test.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1011 files, no fixes; `pnpm typecheck` clean; `pnpm test` 253 files, 3020 passed, 0 failed (unit) and 2 passed (speed), lint + typecheck + test 84.6 s; `pnpm e2e` 162 passed, 0 failed, 2.1 m (run before the rebase over CONT-98, which no `apps/web` file of this row depends on). 21 new tests.

**Differences from §3:** none.

**What CONT-86 can build on:** a spell's `damageOptions.options[].damage[]` and `laterDamage[]` hold damages typed by the same `type` key as `damage[]`, so a bonus limited to a damage type or a spell can read all three lists with one walk. `spell-dice.ts` is untouched: `damage`, `scaling` and `SpellDice` mean what they meant. A bonus that must apply to an option's damage reads `damageOptions`, which no code does yet.

**Decisions (ADR 002):** in §4.

**Found, not fixed:** the cast panel (CONT-65) and the Library's spell card read none of the new fields, so Prismatic Spray now rolls nothing in the panel (it rolled acid alone, a wrong value) and Fire Shield rolls fire only. New row CONT-158.

**Changelog:** none: no screen shows the change.

---

### CONT-89 Extra Attack sets how many attacks the Attack action makes

**Hat:** A number for the attacks of the Attack action, set by Extra Attack, and the sheet reads it
**Depends on:** CONT-29 (found there), CONT-26, CONT-28, CONT-32 (the class files)
**Size:** M
**Screen:** Yes, one line on the Attacks card
**SPEC:** §5.4 (effects), §6.1, §6.8 (mechanics); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/attacks.ts` (`ATTACKS_PER_ACTION_PATH`, `BASE_ATTACKS_PER_ACTION`), `apps/web/src/systems.ts` (`attackCountPath`), `apps/web/src/sheet/sections/Attacks.tsx`, `apps/web/src/locales/en/attacks.json`, `apps/web/src/locales/en/breakdown.json`; 14 new files `packages/content/mechanics/srd-2014/feature/{barbarian,monk,paladin,ranger}-extra-attack.json`, `extra-attack-1/2/3.json` and `srd-2024/feature/{barbarian,fighter,monk,paladin,ranger}-extra-attack.json`, `fighter-two-extra-attacks.json`, `fighter-three-extra-attacks.json`.
- `packages/content/test/engine-cont-89.test.ts` (new), `packages/system-5e/test/attacks.test.ts`, `packages/content/test/engine-cont-29.test.ts`, `apps/web/e2e/real-packs.spec.ts` (updated).

#### 2. What is missing now

Measured on `fa00497`: `compute()` gave each weapon's attack but no number for how many attacks the Attack action makes. All 14 Extra Attack features of both SRDs were `meta.manual: true`.

#### 3. What it should look like when done

1. Every character has `attack.count`, 1 before any feature.
2. Extra Attack of the five classes sets it to 2; the Fighter's later features set 3 and 4.
3. Features do not add up: the highest counts.
4. The Attacks card shows the number, with its breakdown, when it is more than 1.

#### 4. How to do it

Technical choices (ADR 002):
- **A path with a base step, and each feature an effect `max`.** No schema change: an effect's target is any path, as `crit.range` is. `max` (not `add`) because the SRD text says each Fighter feature gives the whole number, and a second class's Extra Attack must not make three.
- **The Fighter's features are one effect each, by the level that grants them** (2014: Extra Attack, (2), (3); 2024: Extra Attack, Two, Three).
- **The line is not drawn while the number is 1**, so a character with no Extra Attack sees no new line.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

On the Combat tab, under "Attacks": "Attacks per Attack action 2". Screenshot at 360×800 sent in the chat.

#### 7. Tests

- `packages/content/test/engine-cont-89.test.ts` — 20 on the real built entities of both SRDs: no problem and none of the 7 features manual; each of the five classes gives 1 at level 4 and 2 at level 5; the Fighter 3 at level 11 and 4 at level 20; Fighter 5 with Barbarian 5 is 2, Fighter 11 with Paladin 5 is 3, Fighter 4 with Ranger 4 is 1; the breakdown is the rule step 1 and the feature's +1.
- `packages/system-5e/test/attacks.test.ts` — the default 1 and its one step.
- `apps/web/e2e/sheet.spec.ts` — the line is absent at 1, shows 2, shows 3 with a second source (not 5), and a long press opens the breakdown.
- Expected values come from the SRD words (§8), not from a run.

#### 8. Checked against the source

- SRD 5.1 (5e-database, `5e-SRD-Features.json`): Barbarian, Monk, Paladin, Ranger level 5: "you can attack twice, instead of once, whenever you take the Attack action on your turn". Fighter: same, "three when you reach 11th level in this class and … four when you reach 20th".
- SRD 5.2.1: "You can attack twice instead of once…"; Two Extra Attacks "three times"; Three Extra Attacks "four times".
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- The Bard College of Valor's Extra Attack: not in SRD 5.1 or SRD 5.2.1, so no entity.

#### 10. Risks

None found.

#### 11. What was learned

**Done:** 14 new mechanics files, 1 new test file, 7 edited files. The Ranger's Extra Attack is no longer manual; CONT-29's test list of manual features lost it.

**The app's built-in packs are the hand-written ones that stop at level 4** (`apps/web/src/content/packs.ts`), so a person sees the new line only once the built SRD packs are in the app. The e2e therefore gives the character a made-up feat with the same effect (`max 2`, `max 3`). The real files are proved on the built SRD entities by `engine-cont-89.test.ts`.

**Gate, 2026-12-05:** `pnpm lint` clean; `pnpm typecheck` clean; `pnpm test` 254 files, 3040 passed, 0 failed; `pnpm e2e` 163 passed, 0 failed.

**Found, not fixed:** nothing outside the hat.

**Changelog:** one line.

---

### CONT-86 A bonus to damage can be limited to one spell, a school or a damage type

**Hat:** A bonus to a spell's damage can aim at one spell, one school, one damage type or a class's cantrips
**Depends on:** CONT-78 (damages typed by the same key), ENG-55 (`damage.spell.bonus`)
**Size:** M
**Screen:** No
**SPEC:** §5.4, §6.8; ADR 002, ADR 021

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/spell-dice.ts` — the four aims, `aimedBonusPath`, `spellPathKey`, `aimedBonusSteps` and `addAimedBonuses`.
- `packages/system-5e/src/module.ts` — `derive` adds `aimedBonusSteps(input)`.
- `packages/content/mechanics/srd-2014/feature/eldritch-invocation-agonizing-blast.json`, `srd-2014/feature/empowered-evocation.json`, `srd-2024/feature/evoker-empowered-evocation.json` (new).
- Tests: `packages/system-5e/test/cont-86.test.ts`, `packages/content/test/engine-cont-86.test.ts` (new).

#### 2. What is missing now

Measured on `07a1c97`: `damage.spell.bonus` adds to the first damage of every spell, so no feature can use it. Agonizing Blast, Elemental Affinity, Empowered Evocation and both Potent Spellcastings each aim at one spell, one type, one school or one class's cantrips.

#### 3. What it should look like when done

1. An effect may name `damage.spell.id.<spell>.bonus`, `damage.spell.school.<school>.bonus`, `damage.spell.type.<type>.bonus` or `damage.spell.cantrip.<class>.bonus`; each is a number path with its breakdown, 0 while no applying effect names it.
2. `spellDice` adds each such bonus once to one damage roll: the first damage for a spell, a school or a class's cantrips; the first damage of that type for a type.
3. SRD 5.1's Agonizing Blast (Charisma, Eldritch Blast), SRD 5.1's Empowered Evocation and SRD 5.2.1's Evoker Empowered Evocation (Intelligence, Evocation) have their effect.
4. The quality gate is green.

#### 4. How to do it

1. Read the five features' words in both rulebooks (§8).
2. Add the paths and the sum in `spell-dice.ts`; `derive` makes a path for each target an effect names.
3. Write the three mechanics files; test them on the built packs.

Technical choices (ADR 002):
- **No schema edit.** An effect's target is camelCase steps, so a spell is named by its id's slug in camelCase (`eldritch-blast` is `eldritchBlast`), the same in both rulebooks and in a homebrew pack that reuses the slug. The path exists for each target some effect names, whatever its switch says now (as `defenses.*`); a spell with no such effect reads no value and adds nothing, with no warning.
- **Added to one roll.** "One damage roll of that spell" (Empowered Evocation, Elemental Affinity) and Agonizing Blast's per-hit roll are the first damage of the type or the first damage; the player's choice among several rolls is not modelled.
- **`spellDice` takes `school` and `classes` as optional**, so a caller that passes less than a whole spell reads no aim by school or class.

#### 5. Stored data

No stored shape changes. Nothing to migrate.

#### 6. What a person will see

Not a screen. The built-in packs are not yet the full SRDs (CONT-61), so no sheet shows it yet.

#### 7. Tests

- `cont-86.test.ts` — 9: the path of a spell and of an aim; each aim reaches only what it names; both added once after the scaling; 0, absent and non-number values; the paths a character computes, with their breakdown and with a switch off.
- `engine-cont-86.test.ts` — 5, on the built packs: Eldritch Blast with Agonizing Blast at Charisma 12 (+1); another cantrip untouched; Empowered Evocation at Intelligence 8 (-1, SRD 5.1) and at Intelligence 15 (+2, SRD 5.2.1) on Fireball, none on Cure Wounds; the three files are in `mechanized`.
- Expected values come from golden A's and golden C 2024's scores (SPEC §6.7), not from a run.

#### 8. Checked against the source

- SRD 5.1 (fetched `5e-SRD-Features.json`, `e6edf9a`): Agonizing Blast "add your Charisma modifier to the damage it deals on a hit" (Eldritch Blast); Empowered Evocation "one damage roll of any wizard evocation spell"; Elemental Affinity "one damage roll of that spell", type from the draconic ancestry.
- SRD 5.2.1: Evoker's Empowered Evocation "a Wizard spell from the Evocation school ... one damage roll"; Elemental Affinity, one of five types chosen; Agonizing Blast (PDF page 71) one chosen Warlock cantrip; Blessed Strikes and Elemental Fury have Potent Spellcasting as one of two options, Wisdom, all of the class's cantrips.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Elemental Affinity (CONT-159) and SRD 5.2.1's Agonizing Blast, Blessed Strikes and Elemental Fury (CONT-160): each depends on a choice the packs have no entity for. SRD 5.1 has no Potent Spellcasting.

#### 10. Rake check

- **Everything is data:** a spell, school, type and class are keys in a path, never named in code.
- **Missing is not broken:** a path no effect names adds nothing and warns nothing.
- **Golden tests:** none touched.
- **Stored data:** none.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` and `pnpm typecheck` clean; `pnpm test` 256 files, 3054 passed, 0 failed (unit) and 2 passed (speed), 65.6 s. `pnpm e2e` not run: no `apps/web` file changed. 14 new tests.

**Differences from §3:** the row named Elemental Affinity, both Potent Spellcastings and SRD 5.2.1's Agonizing Blast. The target they need exists; their files do not, because each needs the character's choice (a type, a cantrip, an option) and no pack entity holds it. SRD 5.1 has no Potent Spellcasting. Moved to CONT-159 and CONT-160.

**Found, not fixed:** Empowered Evocation (SRD 5.1) is for wizard spells only; the school aim also reaches an Evocation spell from another class that a Wizard casts. A bonus to one of two typed damages (Flame Strike) always takes the first of the type.

**Changelog:** none: the built-in packs have no Warlock or Wizard until CONT-61.

---

### CONT-125 A spell keeps the subclasses that have it

**Hat:** A spell can name the subclasses that have it, and the window lists them
**Depends on:** CONT-44 (the casters list), CONT-07 (the spell import)
**Size:** S
**Screen:** Yes — a part of the spell's window, no new board: it adds lines to the list CONT-44 built (`library/windows/SpellCasters.tsx`); no row of `docs/design/BRIEF.md` Part 5 changes
**SPEC:** §5.7, §5.8, §7.3; ADR 003, ADR 013 item 4

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/entity-types.ts` — one optional spell field, `subclasses`.
- `packages/content/src/import/spells.ts` — reads the source's `subclasses`.
- `packages/content/src/packs/srd-2014.ts` — the two mini-pack spells (Bless, Cure Wounds) carry the source's list.
- `packages/system-5e/src/system.ts`, `pack.ts`, `character.ts` — version 19 to 20 and its two copy steps.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.
- `apps/web/src/library/windows/SpellCasters.tsx` and `apps/web/src/locales/en/libSpellCasters.json` — the lines.
- Tests: `packages/content/test/import-spells-cont-125.test.ts` (new), `packages/system-5e/test/cont-05.test.ts`, `character.test.ts`, `apps/web/test/cont-44-spell-casters.test.tsx`, `apps/web/e2e/library-spells.spec.ts`.

#### 2. What is missing now

Measured on `07a1c97`, in the fetched source at `e6edf9a`: `2014/5e-SRD-Spells.json` gives 185 of 319 spells a `subclasses` list (232 pairs: lore 157, land 47, life 9, devotion 9, fiend 10). `2024/5e-SRD-Spells.json` has no such field (0 of 339). The importer reads `classes` and drops `subclasses`, and the `spell` schema has no field for it, so the window lists classes only.

#### 3. What it should look like when done

1. A `spell` may say `subclasses`: a list of subclass keys with no repeat, optional.
2. SRD 5.1's 319 spells import with the source's list: 185 have one, 232 pairs, by subclass lore 157, land 47, life 9, devotion 9, fiend 10, each list in the source's order. SRD 5.2.1's 339 have none.
3. A spell's window lists, after the classes of each ruleset, the subclasses its entry names: "Life subclass (2014)". A subclass the pack does not hold reads "Missing: lore subclass (2014)", never an error.
4. A file of version 19 opens as it is at version 20, character and pack.

#### 4. How to do it

1. `subclasses: uniqueList(entityKeySchema).optional()` on the spell, beside `classes`.
2. The importer maps the source's refs with `keyOf`, as `classes` does, and writes the field only when the list is not empty.
3. `FIFTH_EDITION_SCHEMA_VERSION` 19 to 20; a copy step in both lists; the schema file regenerated.
4. `castersOf` returns each line with a `kind` (`class` or `subclass`); a ruleset's subclass lines follow its class lines. One more i18n key, `subcaster`.

Decision (ADR 002): the line says "subclass" and not the class it belongs to; the list keeps the source's order.

#### 5. Stored data

`ContentPack` changes: a spell's `subclasses` (optional). `FIFTH_EDITION_SCHEMA_VERSION` 19 to 20. Migration 19 to 20 is a copy step: no version 19 pack has the field, so each entity is kept as it is (`pack.ts`; `character.ts` for a character, whose own data holds no spell fields that change). Tested in `character.test.ts`. Nothing else stored changes.

#### 6. What a person will see

The spell's window at 360×800, under the spell's text, the list "Who can cast it" (CONT-44). Opens from a spell's card in the Library. States: with subclasses, without (as before), a subclass the pack lacks (Missing). New text, `libSpellCasters`: `subcaster` = "{{name}} subclass ({{ruleset}})".

#### 7. Tests

- `import-spells-cont-125.test.ts` — 185 of 319, 232 pairs, the five counts; each list equals the fetched source's; every key is a subclass of the same pack; SRD 5.2.1 has none.
- `cont-05.test.ts` — the field is accepted, a repeat, an empty key and a name that is no key are refused, by Zod and by the JSON Schema.
- `character.test.ts` — a version 19 character and pack open as they are; the copy step does not change its input.
- `cont-44-spell-casters.test.tsx`, `library-spells.spec.ts` — the lines of Bless: "Cleric (2014)", "Paladin (2014)", "Missing: lore subclass (2014)", "Life subclass (2014)".
- Control numbers come from the fetched source (§8), not from a run of the importer.

#### 8. Checked against the source

- `2014/5e-SRD-Spells.json` at `e6edf9a`: 319 spells, each has `subclasses` (134 empty), 185 not empty, 232 pairs, no repeat inside a list. Bless is `["lore","life"]`, Cure Wounds `["lore","life"]`, Acid Arrow `["lore","land"]`, Blight `["land"]`.
- `2024/5e-SRD-Spells.json`: no `subclasses` field.
- `[ПРОВЕРИТЬ]`: none involved. The list is the source's, copied; no rules text is written.

#### 9. Not in this ticket

- A filter of the Spells topic by subclass.
- The sheet's subclass spell lists (they come from `expandedSpells` grants, CONT-71).

#### 10. Rake check

- **Everything is data:** a list of keys; no subclass is named in code.
- **Missing is not broken:** a subclass the pack lacks shows `Missing: …`.
- **No string in a component:** the new text is an i18n key.
- **Golden tests:** none touched. The golden fixtures changed their version number from 19 to 20 and no expected value.
- **Stored data:** migration 19 to 20 with its test.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1012 files, no fixes; `pnpm typecheck` clean; `pnpm test` 257 files, 3064 passed, 0 failed (unit) and 2 passed (speed), 56.4 s (after the rebase onto CONT-86); `pnpm e2e` 162 passed, 0 failed, 2.1 min.

**Differences from §3:** none.

**Found, not fixed:** none.

**Changelog:** one line.

---

### CONT-105 A Monk with only a shield gets Armor Class from it, or the reason is written · XS

**Hat:** Check why a Monk with only a shield gains no Armor Class, and pin the answer in a test
**Where:** `packages/content/test/engine-cont-27.test.ts`
**Depends on:** CONT-27
**Screen:** No

**What it should look like when done:**
1. SRD 5.1 Monk, Dex 14, shield only: Armor Class 14 (base 12, shield +2).
2. SRD 5.2.1 Monk, same: Armor Class 12, and the breakdown of `ac.bonus` holds the rule step `untrainedShield`.

**Tests:** `engine-cont-27.test.ts`, the Unarmored Defense case — exact totals and the rule step. Control numbers from: SRD 5.1 Armor table (a shield adds +2), SRD 5.2.1 Armor Training ("You gain the Armor Class benefit of a Shield only if you have training with it"); the Monk of SRD 5.2.1 has no shield training.
**What came out of it:** Not a bug. Measured on `main`: SRD 5.1 gives `ac.total` 14 (`ac.base` 12, `ac.bonus` +2 from `srd-2014:item/shield`); SRD 5.2.1 gives 12 (`ac.bonus` 0, one rule step `untrainedShield`, from ENG-46's `rulesets/2024.ts` `untrained.shield: ['noArmorClass']`). The SRD 5.2.1 text settles it, so no code changed. CONT-27's loose bounds (`>= 12`, `< 15`) became exact values per edition. Gate, 2026-12-05: lint 1032 files clean; typecheck clean; test 257 files, 3064 passed, 0 failed (unit) and 2 passed (speed), 70.9 s; e2e not run (`apps/web` untouched). Found, not fixed: none. Changelog: nothing.
### CONT-142 A weapon attack can use another stat and another damage die (Shillelagh)

**Hat:** A named weapon's attack, damage and damage die have targets an effect can change
**Depends on:** CONT-38 (found it), CONT-89, CONT-91, CONT-94 (the attack code it edits)
**Size:** M
**Screen:** No
**SPEC:** §5.4, §6.1

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/attacks.ts` (the key targets, `weaponDamageDice`), `sheet-attacks.ts` and `sheet-roll.ts` (the dice they show and roll). Mechanics: `srd-2014/spell/shillelagh.json`, `srd-2024/spell/shillelagh.json` (new). `packages/content/test/engine-cont-142.test.ts` (new).

#### 2. What is missing now

A weapon's stat is fixed by its kind and its die is the item's own, and `attack.weapon.melee.bonus` would reach every melee weapon, so no effect can say "a club or a quarterstaff".

#### 3. What it should look like when done

1. Four targets by a weapon's `key` or `baseKey`: `attack.weapon.key.<key>.bonus`, `damage.weapon.key.<key>.bonus`, `damage.weapon.key.<key>.faces` (the die's faces, 0 for the weapon's own) and `damage.weapon.key.<key>.count` (0 for the weapon's own count).
2. The hit and damage of an equipped weapon add the first two; the third and fourth change the first dice term of the damage formula, on the Combat tab and in the Roll dialog.
3. Shillelagh, both rulebooks, one switch (ADR 021): a club or quarterstaff attacks and damages with Wisdom instead of Strength, and rolls a d8. SRD 5.2.1: d10 at level 5, d12 at 11, 2d6 at 17.
4. Nothing changes with the switch off, and no other weapon changes.

#### 4. How to do it

Technical choices (ADR 002): the stat swap is an `add` of `@abilities.wis.mod - @abilities.str.mod`, a number the engine already sums, so the breakdown lists it and no schema changes. The casting stat is Wisdom because both SRDs give the spell to the Druid only. The die is a `set` on `faces` with a `when` on `@level` for each tier; 2d6 is `faces` 6 with `count` 2.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The Combat tab shows the club as `1d8` with the damage bonus +3 while Shillelagh is on (hill dwarf cleric 1: 1d4, +1 before). No new text, so no screenshot.

#### 7. Tests

- `packages/content/test/engine-cont-142.test.ts`: 5, on the real built packs: the build, the 2014 hit, damage and die, another weapon unchanged, the four 2024 die tiers, the 2024 stat swap.
- `packages/system-5e/test/attacks.test.ts`: 3 expected step lists gained the weapon's key line (not golden values).

#### 8. Checked against the source

5e-database `e6edf9a`. SRD 5.1: "you can use your spellcasting ability instead of Strength for the attack and damage rolls of melee attacks using that weapon, and the weapon's damage die becomes a d8"; Druid only. SRD 5.2.1: the same, "Cantrip Upgrade. The damage die changes when you reach levels 5 (d10), 11 (d12), and 17 (2d6)"; Druid only. Hand numbers: golden A STR 13 (+1), WIS 16 (+3), proficiency +2; club hit 3 then 5, damage +1 then +3.

#### 9. Not in this ticket

- The weapon becoming magical (SRD 5.1) and the damage type choice of Force (SRD 5.2.1): no path.
- Rage and a roll mode keyed to Strength still read Strength while the spell is on.

#### 10. Rake check

Everything is data: the code names no spell. No string literal in a component: none touched. Golden values: untouched.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` and `pnpm typecheck` clean; `pnpm test` 261 files, 3080 passed, 0 failed, 66.0 s, then 2 passed, 2.5 s. `pnpm e2e` not run: `apps/web` is untouched.

**Found, not fixed:** see the two lines of §9; they are the new row CONT-162.

**Changelog:** one line.

### CONT-91 A fighting style's off-hand damage and a terrain's doubled proficiency have a path

**Hat:** Two situational effects, an off-hand damage and a doubled proficiency, for three SRD 5.1 features
**Depends on:** CONT-29, CONT-99, CONT-144
**Size:** M
**Screen:** No
**SPEC:** §5.4, §6.8

---

#### 1. Where the code lives

**Main files:** `packages/content/mechanics/srd-2014/feature/` — five new files: `fighter-` and `ranger-fighting-style-two-weapon-fighting.json`, `natural-explorer-1-terrain-type.json`, `-2-terrain-types.json`, `-3-terrain-types.json`. No schema or engine change.

#### 2. What is missing now

The five features carry `meta.manual: true` (measured by `engine-cont-29.test.ts`, which asserted it).

#### 3. What it should look like when done

1. Two-Weapon Fighting offers a situational `add` of `max(@abilities.<stat>.mod, 0)` on `damage.weapon.stat.str.bonus` and `.dex.bonus`. STR 16 gives 3, DEX 8 gives 0, DEX 14 gives 2.
2. Natural Explorer offers `if(@skills.<key>.prof == 1, @prof, 0)` on the ten Intelligence and Wisdom skills' `.bonus`. Survival and Nature at level 1 give 2; Arcana, not proficient, gives 0.
3. Neither changes a sheet number. The five files lose `meta.manual`.

#### 4. How to do it

Situational `add` effects (CONT-144): the roll dialog lists them and the person switches them on. A terrain is not named: the switch text says "related to your favored terrain".

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Two new switches in the roll dialog. Not a screen.

#### 7. Tests

- `packages/content/test/engine-cont-91.test.ts` — 7 tests: the amounts above, no sheet number changed, no build problem, no `manual` mark.
- `engine-cont-29.test.ts` — the "stays manual" test is removed.
- Control numbers: modifiers and proficiency bonus +2 at level 1 worked by hand.

#### 8. Checked against the source

- SRD 5.1 Fighting Style: "you can add your ability modifier to the damage of the second attack". A negative modifier is already applied, so the effect adds 0 then.
- SRD 5.1 Natural Explorer: "your proficiency bonus is doubled if you are using a skill that you're proficient in". With Expertise it is already doubled, so only a proficiency level of exactly 1 adds.

#### 9. Not in this ticket

- A tool proficiency on an Intelligence or Wisdom check (no skill, so no path).
- SRD 5.2.1's Two-Weapon Fighting feat (a different rule, not in the row).
- The rest of Natural Explorer (travel rules, no number).

#### 10. Rake check

- Formulas run no code. Skill keys are data in the effects; the core names no skill.
- Manual overrides and the golden values are untouched.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` clean; `pnpm typecheck` clean; `pnpm test` 258 files, 3070 passed, 0 failed, 98.4 s (unit) and 2 passed (speed). No `apps/web` file changed, so no e2e.

**Differences from §3:** none. A skill's key is `animalHandling` in a target and `animal-handling` in an effect id.

**Found, not fixed:** CONT-161 (the 2024 feat `two-weapon-fighting` is still manual). The Fighter 2014 file was done here too, since it is the same text as the Ranger's.

**Changelog:** one line.

---

### CONT-90 A choice's filter can keep the skills that lack Expertise

**Hat:** A choice filter's `expertise` flag
**Depends on:** CONT-64
**Size:** S
**Screen:** No
**SPEC:** §5.5 (`Choose`), §6.1

---


### CONT-87 A spell a feature gives can be cast at will, or once with a Pact slot

**Hat:** A spell grant says how its cast is paid, and nine invocation files use it
**Depends on:** CONT-32 (found it), CONT-80 and CONT-92 (the style; they do not touch the cast), CONT-90 (the schema slot, closed)
**Size:** M
**Screen:** Yes, a line of the Spells tab (board V3-Spells, `docs/design/BRIEF.md` Part 5); no board draws these two words
**SPEC:** §5.5 (grants), §5.8 (migrations), §6.4 (slots); ADR 004, ADR 014 items 7 and 10, ADR 021

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/casting.ts` — `spendingUse` pays a cast by the grant's `cast`.
- `packages/system-5e/src/system.ts` — `cast` on `spellGrantSchema`; module version 20 to 21.
- `packages/system-5e/src/{character,pack}.ts` — the two no-op steps.
- `packages/system-5e/src/sheet-spells.ts` — `GrantedSpell.cast`.
- `packages/content/mechanics/srd-2014/feature/eldritch-invocation-*.json` — nine new files.
- `apps/web/src/sheet/sections/SpellList.tsx`, `apps/web/src/locales/en/spells.json` — the line of a granted spell.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.

#### 2. What is missing now

Measured on `f7524d7`: a `spell` grant is cast with a slot, or through its own `uses` (ENG-57); a grant with no `uses` and no `key` is refused as `noSpellUses`. No field says "no cost" or "one use and one Pact slot". The nine SRD 5.1 invocations that name a spell have no mechanics file.

#### 3. What it should look like when done

1. A `spell` grant has an optional `cast`: `atWill` or `pactSlot`. `atWill` takes no `uses` (and no `key`); `pactSlot` needs `uses` (and so `key`).
2. A cast through an `atWill` grant (`castSpell` with `grant`) spends no slot and no use; it is never refused for a count.
3. A cast through a `pactSlot` grant spends one use and one Pact slot, in one entry that undoes whole. Refused as `noUseLeft` with the use spent, `noSlotLeft` with every Pact slot spent (the use is left alone), and `slotTooLow` when the Pact slot's level is below the spell's.
4. SRD 5.1's Armor of Shadows, Beast Speech, Eldritch Sight, Fiendish Vigor, Mask of Many Faces and Misty Visions give mage armor, speak with animals, detect magic, false life, disguise self and silent image `atWill`, cast with Charisma. Thief of Five Fates, Mire the Mind and Sign of Ill Omen give bane, slow and bestow curse `pactSlot`, with one use back on a long rest.
5. A Warlock 5 (two Pact slots of level 3) who casts bane through Thief of Five Fates has one Pact slot spent and `thiefOfFiveFates` 1 spent; a second cast is refused until a long rest. A Warlock 2 (Pact slots of level 1) casting slow is refused: slot level 1, spell level 3.
6. The Spells tab's "From your features" row says "at will, no spell slot" for the first kind and "1/LR · one Pact slot" for the second; tapping either opens the cast panel with the grant.
7. The module version is 21 with a no-op step for characters and for packs, each tested; the published JSON Schema is regenerated.

#### 4. How to do it

Add `cast` and two refinements to `spellGrantSchema` (and the same two rules in its JSON Schema meta); rewrite `spendingUse` to return a list of changes, with the Pact slot taken from `spending(…, 'pact')`; pass `cast` through `fifthEditionSpells`; show it in `SpellRow`; write the nine files; bump the version.

**Technical choices (ADR 002):**
- **One field with two words, not two flags:** the two ways exclude each other, and one enum cannot say both.
- **`atWill` has no `uses`:** a use it never spends would show "1 of 1 uses left" for nothing.
- **`pactSlot` reuses the grant's own uses** (ENG-57), so the once-per-long-rest limit, the rest and the breakdown are the core's resource, not new code.
- **The Pact slot is taken by `spending`,** the cast's own function, so its refusals (`noSlotLeft`, the level check) are the slot's own.
- **No class check:** an invocation is cast "using a warlock spell slot", and the Pact slot is the character's only one of that kind.
- **A prerequisite (Mire the Mind and Sign of Ill Omen need Warlock 5) warns and never blocks** (CLAUDE.md); the files hold none, since the invocations are picked by CONT-88.

#### 5. Stored data

A new optional field on a grant in a pack's entity; no character field changes. Module version 20 to 21; step `20 → 21` in both lists is a copy. Tests: `character.test.ts`, "CONT-87", for each list, with a frozen input; `entity-types.test.ts` for the field's rules.

#### 6. What a person will see

The Spells tab at 360×800, in "From your features": the second line of a granted spell reads `Level 1 · at will, no spell slot · from <feature>`, or `Level 1 · 1/LR · one Pact slot · from <feature>` followed by "1 of 1 uses left". Keys in `spells.json`: `atWill`, `pactSlot`. The built-in packs carry no Warlock invocation as a pick until CONT-88, so no screenshot of a real character exists; the draw is tested on a made-up feat.

#### 7. Tests

- `packages/content/test/engine-cont-87.test.ts` — 8, on the real built entities: the nine invocations give the named spell with the named way; an at-will cast spends nothing; bane through Thief of Five Fates spends one use and one Pact slot in one entry, undone whole; the second cast is refused and a long rest gives the use back; both Pact slots spent refuses with the use untouched; slow at Warlock 2 and 5; two invocations keep separate uses.
- `packages/system-5e/test/entity-types.test.ts` — `cast`'s rules; `character.test.ts` — the two steps.
- `apps/web/test/spells.test.tsx` — the two lines, on a made-up feat.
- Control numbers from: SRD 5.1's Warlock table (Pact slots 2 of level 1 at level 2, 2 of level 3 at level 5) and the four spells' levels, worked by hand.

#### 8. Checked against the source

- 5e-database `2014/5e-SRD-Features.json` at the pinned commit `e6edf9a`: Armor of Shadows "cast mage armor on yourself at will, without expending a spell slot or material components"; Beast Speech (speak with animals), Eldritch Sight (detect magic), Fiendish Vigor (false life, "as a 1st-level spell"), Mask of Many Faces (disguise self), Misty Visions (silent image), each "at will, without expending a spell slot". Thief of Five Fates (bane), Mire the Mind (slow, prerequisite level 5) and Sign of Ill Omen (bestow curse, level 5) "once using a warlock spell slot. You can't do so again until you finish a long rest".
- The nine spells' ids exist in `2014/5e-SRD-Spells.json`.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- A pick of invocations and the class table's count (CONT-88): the files give a spell to whoever has the feature.
- SRD 5.2.1: its Eldritch Invocations are not in the import (CONT-88's note).
- Magic Initiate-style "once, or with a slot" grants: a different rule.

#### 10. Rake check

- The core names no game: the field is in `system-5e`'s grant; `schema` and `engine` are untouched.
- A stored-shape change has a migration and its test: §5.
- Golden values: no expected value changed; only the fixtures' version number went 20 → 21 and the "newer than current" tests went to 22.
- No look in a component: no class was added; every string is an i18next key.
- Everything is data: the spell, the stat and the limit are in the pack files, not in code.
- Manual overrides and `compute()` are not touched.

#### 11. What came out of it

**Gate, 2026-12-05, on `f7524d7`:** `pnpm lint` 1053 files, no fixes; `pnpm typecheck` clean; `pnpm test` 262 files, 3092 passed, 0 failed, 67.1 s (plus 2 passed in the second suite); `pnpm e2e` 163 passed, 0 failed, 2.2 min.

**New tests:** 8 in `engine-cont-87.test.ts`, 1 in `entity-types.test.ts`, 2 in `character.test.ts` (the two migration steps), 1 in `spells.test.tsx`.

**Published schema:** `pack.schema.json` 115,462 (CONT-92) → 126,258 bytes (other rows landed between); regenerated, under the 150,000 limit. The two refinements are written as two `not` rules in `allOf`, since the project's linter refuses an object with a `then` key.

**Differences from the row:** none in scope. The mechanics files sit on `eldritch-invocation-*` features; nothing offers those features to a character yet (CONT-88), so a character gets them only through a test or a made feat.

**Existing tests edited:** the version numbers in the golden fixtures, `character.test.ts` and `import-character.test.tsx` (20 → 21, newer 21 → 22, lists 19 → 20). No golden expected value changed.

**No screenshot:** no board draws the two words, and the built-in packs carry no invocation pick (CONT-88); the draw is tested on a made-up feat.

**Found, not fixed:** the cast panel's switch hint for a granted spell still reads "to spend one use of the feature that gives this spell". It is wrong for an at-will spell (spends nothing) and incomplete for a Pact one (also spends a Pact slot). The text is in `apps/web/src/locales/en/cast.json`; filed as CONT-163.

**Changelog:** one line.

### CONT-150 A feature rerolls low damage dice and spends a reaction to cut a hit (SRD 5.1's Great Weapon Fighting and Protection)

**Hat:** A situational effect rerolls the weapon's low damage dice, and a feature is a reaction
**Depends on:** CONT-94 (the dice hook), CONT-144 (the dialog's situational switches)
**Size:** M
**Screen:** Yes — the Roll dialog's Situational chips (CONT-144's board; one new line of text and one line of result); BRIEF Part 5, P5, sheet 1
**SPEC:** §5.4 (`situational`), §6.5

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/attacks.ts` (`damageRerollPath`, `isRerollPath`), `packages/system-5e/src/sheet-roll.ts` (`SituationalReroll`, the reroll path in a weapon's damage `bonusTargets`), `apps/web/src/sheet/roll.ts` (`situationalReroll`, `rerollingDie`, `firstDice`), `apps/web/src/shared/RollDialog.tsx`, `apps/web/src/locales/en/roll.json` (two keys). Mechanics, SRD 5.1: `fighter-fighting-style-great-weapon-fighting.json`, `fighting-style-great-weapon-fighting.json` (the Paladin's), `fighter-fighting-style-protection.json`, `fighting-style-protection.json` — all new. `packages/content/test/engine-cont-150.test.ts` and `apps/web/e2e/roll-reroll.spec.ts` — new.

#### 2. What is missing now

The four files had no mechanics file, so each carried `meta.manual: true`. A roll had no reroll, and no feature was marked a reaction.

#### 3. What it should look like when done

1. A Fighter (level 1) or a Paladin (level 2) who chose Great Weapon Fighting is offered, in the dialog of a melee weapon's damage, the switch "With a two-handed or versatile melee weapon held in two hands: reroll a 2 or lower on the weapon's dice".
2. Switched on, each die of the weapon's own damage dice that shows a 1 or a 2 is rolled once more and the new face stands, even if it is a 1 or a 2. Dice a hit adds (Divine Smite's 2d8) are not rerolled. A critical hit's doubled weapon dice are.
3. After the damage roll, the dialog lists the faces that were rolled again: "Rerolled: 1, 2".
4. The switch is not offered for a ranged weapon, and not to a character without the style. No number of the sheet changes.
5. Protection (Fighter and Paladin) is a reaction: the Turn tab lists it under Reaction. It adds no switch and no number.
6. When the person rolls the dice themselves ("I roll myself"), nothing is rerolled for them: they type each die.

#### 4. How to do it

An effect on `damage.weapon.melee.reroll` with op `max` and the value `2`, and a `situational` text. No sheet number reads that path (the same way as `damage.weapon.*.dice`); `fifthEditionSituational` returns `{ reroll, to: 'damage' }` for a `max` on a reroll path in the damage targets. The dialog wraps its die source: the first N dice it is asked for (N is the dice of the weapon's own terms in the formula as rolled) are drawn again once when a face is at most the value; the faces that were drawn again are kept in a list for the line of result.

Technical choices (ADR 002):
- **The reroll is made at the die source, not in the dice grammar.** A new `r2` term in the formula and in `rolledTermSchema` is a stored-shape change in the roll record (`results.length` equals `count`), and the schema slot is held by CONT-107. The roll record keeps the face that stands; the faces that were rolled again are shown in the dialog only, and are not in the roll log.
- **"Two-handed or versatile, held in two hands" is the chip's words, not a test.** An effect's target is a weapon kind, never a weapon property (the same limit as CONT-152 records for Sneak Attack's Finesse), and what the hands hold is no number.
- **The highest value wins** (`max`): two sources of a reroll do not add.
- **Protection is `activation: reaction` and nothing else.** Its disadvantage lands on another creature's attack roll; the sheet never rolls one, so no path can carry it. The sheet has no per-round tally of reactions (`sheet-turn.ts` only groups features by activation), so there is nothing to spend.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The Roll dialog of a melee attack lists the chip "Great Weapon Fighting" with the hint "With a two-handed or versatile melee weapon held in two hands: reroll a 2 or lower on the weapon's dice". After the damage roll, under the total: "Rerolled: 1". New keys, `roll` namespace: `rerollHint`, `rerolled`.

#### 7. Tests

- `packages/content/test/engine-cont-150.test.ts` — 5, on the real built SRD 5.1 pack: a Fighter and a Paladin are offered `2` on melee; not on ranged; not with Dueling; no sheet number moves; Protection is a reaction in both; the four files have no manual mark and the build has no problem.
- `apps/web/test/roll.test.tsx` — 4: the highest switched-on value (0 with none on); scripted dice (1, 6, 5, then 2 and 1) give 6, 5, 2, 1 with the first 1 listed as rerolled; a new 1 or 2 stands; the weapon terms of `2d6 + 2d8 + 4` hold 2 and 4 dice.
- `apps/web/e2e/roll-reroll.spec.ts` — 1: the switch on a made-up feat shows its hint, turns on, the damage rolls (at least 5 on golden B's greatsword), the page is 360 wide.
- Control numbers: the SRD text (§8); the scripted faces by hand.

#### 8. Checked against the source

Read from the import of 5e-database `e6edf9a`, SRD 5.1 features: Fighter `fighter-fighting-style-great-weapon-fighting` "When you roll a 1 or 2 on a damage die for an attack you make with a melee weapon that you are wielding with two hands, you can reroll the die and must use the new roll, even if the new roll is a 1 or a 2. The weapon must have the two-handed or versatile property"; the Paladin's copy has the same rule. `fighter-fighting-style-protection` and the Paladin's: "you can use your reaction to impose disadvantage on the attack roll. You must be wielding a shield." SRD 5.2.1's Great Weapon Fighting (a feat) treats a 1 as a 3, which is no reroll; it is not part of this row.

#### 9. Not in this ticket

- SRD 5.2.1's Great Weapon Fighting (a 1 counts as a 3) and the Heavy Weapon Master-style effects: no row yet.
- The faces rolled again in the roll log, and a chip shown only for a two-handed or versatile weapon: a log needs a version step of the roll record; the chip needs weapon properties as a target.
- Protection's shield test and its disadvantage on another creature's roll: no path.

#### 10. Rake check

- Everything is data: four files; the code names no feature. Formulas never run code: the value is `2`.
- No string literal in a component: two keys. No look in a component: the existing `Switch` and text styles.
- Golden values and manual overrides: untouched. Content: numbers and labels, no SRD text. Stored units, ids: untouched.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` and `pnpm typecheck` clean; `pnpm test` 263 files, 3101 passed, 0 failed, 82.4 s; `pnpm e2e` 164 passed, 0 failed, 2.5 min. A first `pnpm test` run had one failure: `sheet-roll.test.ts` lists the greatsword's damage `bonusTargets`, which now ends with `damage.weapon.melee.reroll` (the same kind of path list change CONT-94 made). I added the path to the list; no golden value changed.

**Screenshot:** the roll dialog with the reroll switch on, from `roll-reroll.spec.ts`, sent in the chat (pixel-7 viewport, page width 360 checked by the test).

**What differs from §3:** nothing in the behaviour. The built-in packs are not yet the full SRDs, so the e2e uses a made-up feat with the same effect as the file.

**Found, not fixed:** CONT-164 (SRD 5.2.1's Great Weapon Fighting feat has no mechanics file; its rule is a 1 counted as a 3, not a reroll), CONT-165 (the faces a reroll replaced are not in the roll log; a chip cannot name a weapon property). Both are rows in `BACKLOG.md`.

**Changelog:** one line.

### CONT-107 A feat's choice keeps to one list and its uses count per take (SRD 5.2.1's Magic Initiate)

**Hat:** A choice reads the class its earlier pick names, and a repeated take keeps its own resource
**Depends on:** CONT-37, CONT-95
**Size:** S
**Screen:** No
**SPEC:** §5.5 (grants, choose), §5.3 (resources)

---

#### 1. Where the code lives

**Main file:** `packages/schema/src/grant.ts` — changes: the choice filter gains `classListFrom` and `classListAmong`.
- `packages/engine/src/gather.ts` — `ChooseFilter`, `matches`, `classesPicked`, and `keyOfTake` (exported).
- `packages/engine/src/derived.ts` — a `resource` grant's maximum is read under `keyOfTake`.
- `packages/system-5e/src/casting.ts`, `sheet-spells.ts` — a granted spell's uses are read under `keyOfTake`.
- `packages/system-5e/src/{system,pack,character}.ts` — `FIFTH_EDITION_SCHEMA_VERSION` 21 → 22, the two migration steps.
- `packages/content/mechanics/srd-2024/feat/magic-initiate.json` — both choices are filters.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.
- Tests: `packages/engine/test/cont-107.test.ts`, `packages/content/test/engine-cont-107.test.ts`, `packages/system-5e/test/character.test.ts` (the two steps).

#### 2. What is missing now

Magic Initiate (SRD 5.2.1) listed the 24 cantrips and the 48 level 1 spells of the Cleric, Druid and Wizard lists together, so a character could take Cleric cantrips and a Wizard spell. Both takes of the feat shared the resource `magicInitiate`, so one use served both.

#### 3. What it should look like when done

1. `classListFrom: "<grantId>"` keeps the entries whose `classes` name a class that every item picked in that grant (same entity, same take) names. While that grant has no pick it narrows nothing.
2. `classListAmong: [...]` keeps the entries on one of those classes, and bounds the classes `classListFrom` reads.
3. Magic Initiate's cantrips are `type spell, level 0, classListAmong cleric/druid/wizard` (24); its level 1 spell is `level 1, classListFrom cantrips, classListAmong cleric/druid/wizard` (48 before a cantrip is picked).
4. A level 1 spell off the picked cantrips' list gives the `notAnOption` warning.
5. Take 1 of a repeatable entity keeps the key `magicInitiate`; take `n` after it has `magicInitiateTake<n>`, with its own maximum, spending and recovery.

#### 4. How to do it

Technical choices (ADR 002): the list is not picked as a value of its own. It is read from the cantrips, because no grant kind picks a bare class. The cost is that the cantrips themselves are not forced to one list (see 11). `classListAmong` is needed because Light is also a Bard, Sorcerer and Wizard cantrip: without a bound, a Bard-only level 1 spell would be offered after Light and Mage Hand. The take's key is a camelCase suffix (`Take2`) because a resource key is a camelCase word, and `-take-2` is the form of a part id.

#### 5. Stored data

A new optional pair of fields inside a pack's entities: `schemaVersion` of the fifth-edition module 21 → 22, with the pure steps `(file) => ({ ...file })` in `pack.ts` and `character.ts` and a test of each (`character.test.ts`). No stored character value changes meaning: a character's uses spent of take 2 would be stored under `magicInitiateTake2`; none exists, as the key was never made before.

#### 6. What a person will see

Not a new screen. At level 4 and 8, Magic Initiate's level 1 spell offers only spells of a list the cantrips chosen are on; the Spells tab's "From your features" line counts each take's use on its own.

#### 7. Tests

- `engine/test/cont-107.test.ts` (4): made-up charms; no pick offers all within the bound; picks a / a+b / b+c / a+c offer w+x, w+x, w+y, none; a pick off the list warns and one on it does not; `keyOfTake` of take 1, 2 and 3.
- `content/test/engine-cont-107.test.ts` (6): the build has no problem; 24 cantrips and 48 level 1 spells before a pick; Guidance+Light offer Bless and Cure Wounds, not Magic Missile or Shield; Fire Bolt+Mage Hand offer Magic Missile and Shield, not Bless or Cure Wounds; a pick off the list warns; the second take reads its own cantrips; each take has a maximum of 1.
- `system-5e/test/character.test.ts` (2): the 21 → 22 steps of a character and of a pack.
- Control values: the `classes` of those spells in `5e-SRD-Spells.json` (5e-database e6edf9a), in the comment of the content test.

#### 8. Checked against the source

SRD 5.2.1, Magic Initiate, read from `5e-SRD-Feats.json` (5e-database e6edf9a): "You learn two cantrips of your choice from the Cleric, Druid, or Wizard spell list." "Level 1 Spell. Choose a level 1 spell from the same list you selected for this feat's cantrips. ... You can cast it once without a spell slot, and you regain the ability to cast it in that way when you finish a Long Rest." Repeatable: "You can take this feat more than once, but you must choose a different spell list each time."

#### 9. Not in this ticket

- The two cantrips are not forced to the same list: CONT-166.
- Skilled's "skills or tools": a choice across two categories of proficiency: CONT-167.
- "a different spell list each time" (a second take may not repeat the list): CONT-168.

#### 10. Rake check

- Everything is data: the three classes are in the file; no class name in code.
- The core names no game: the filter reads `classes` and `level` by name, as for `classList` (CONT-95); `keyOfTake` knows only a key and a take.
- Missing is not broken: no pick to read, or an entry without `classes`, gives no error; an empty list offers nothing and warns `fewOptions`.
- A stored-shape change has a migration and its test: §5.
- Golden values: no expected value changed; only the fixtures' version number went 21 → 22.
- Manual overrides and `compute()` stay pure.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1055 files, no fixes; `pnpm typecheck` clean (6 packages); `pnpm test` 264 files, 3104 passed, 0 failed, 68.8 s (plus 2 passed in the second suite); `pnpm e2e` 163 passed, 0 failed, 2.3 m (`apps/web` changed only by the regenerated JSON Schema and a version number in a test).

**Existing tests edited:** the version numbers in the golden fixtures, `character.test.ts` and `import-character.test.tsx` (21 → 22, newer 22 → 23, lists 20 → 21). `engine-cont-37.test.ts` passes unchanged (24 cantrips, 48 spells before a pick). No golden expected value changed.

**Published schema:** `pack.schema.json` 126,639 bytes, regenerated.

**Differences from the row:** the row's note also said Skilled offers skills only where the words say skills or tools. That is a different shape (a choice across two categories), so it moved to CONT-167, as the commit message says.

**Found, not fixed:** CONT-166 (the cantrips are not forced to one list), CONT-167 (Skilled), CONT-168 (a different list for each take).

**Changelog:** one line.

---

---

### CONT-108 A trait's tool proficiency that the source lists becomes a grant (the Rock Gnome's Tinker)

**Hat:** The Tinker of SRD 5.1 gives its tools proficiency as a grant on the built pack
**Depends on:** CONT-09 (the traits as features), CONT-34 (the races' mechanics)
**Size:** XS
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.5 (grants); ADR 002, ADR 003

---

#### 1. Where the code lives

- `packages/content/test/engine-cont-108.test.ts` — new: the built Tinker and a computed gnome.
- No source file changes.

#### 2. What is missing now

The row's note (found by CONT-34) said the import makes no grant of Tinker's Tools. Measured on `f102b9e`: it does. `buildEntities('2014')` gives `srd-2014:feature/tinker` the grant `{ id: 'tools', kind: 'proficiency', category: 'tool', fixed: ['tinkersTools'] }`, and `packages/content/test/import-species.test.ts` already asserts it. The import (CONT-09) turns a trait's listed proficiencies into grants; CONT-34 had looked at the mini-pack's feature, which has none.

#### 3. What it should look like when done

1. The built Tinker holds the grant for `tinkersTools`.
2. A computed Rock Gnome has the tool proficiency `tinkersTools`; a Forest Gnome does not.

#### 4. How to do it

Nothing to build. A regression test holds the two facts on the real built pack (after the merge with `mechanics/`).

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a new screen. The Rock Gnome's proficiencies already list Tinker's Tools.

#### 7. Tests

- `packages/content/test/engine-cont-108.test.ts` — 2: the built grant; the computed Rock Gnome has it and the Forest Gnome has not.

#### 8. Checked against the source

The grant comes from the source's trait `proficiencies` at the pinned `e6edf9a`; the import test (CONT-09) holds the key. `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- The Tinker's device-making rules (words only, `meta.manual`).

#### 10. Rake check

No golden value, engine code, schema or pack source changed. Only open content is involved.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1062 files, no fixes; `pnpm typecheck` clean; `pnpm test` 266 files, 3115 passed, 0 failed, 57.9 s (2 new). No `pnpm e2e`: `apps/web` is not touched.

**Differences from §3:** none, but the row's premise was wrong: the grant existed since CONT-09. The mechanics file the note suggested is not needed; Tinker stays `meta.manual: true` for its words.

**Found, not fixed:** nothing.

**Changelog:** none; nobody sees a change.

---

### CONT-119 A spell can cost several charges, and a resource's recovery can be a roll

**Hat:** A spell grant's cost in uses, a roll as a recovery amount, and the three staffs that use them
**Depends on:** CONT-39 (found it), ENG-57 (a spell cast through its grant's own uses), ENG-51 (the casting stat pick), CONT-107 (the schema slot, closed)
**Size:** M
**Screen:** No
**SPEC:** §5.5 (grants), §5.8 (migrations), §6.4 (rests); ADR 002, ADR 004, ADR 014 item 7

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/casting.ts` — changes: a cast spends the grant's `cost`.
- `packages/system-5e/src/system.ts` — the spell grant's `cost`; module version 22 to 23; `character.ts`, `pack.ts` — the two no-op steps.
- `packages/engine/src/{formula,derived,trackers}.ts` — `rollsDice`; a roll recovery is its average in `compute()`; `recoveryOf` names the roll; `recoveredOn` leaves a roll to the person; `regainByRoll`.
- `packages/content/mechanics/srd-2014/item/staff-of-{fire,healing,power}.json` and `srd-2024/item/…` — the grants (the two Power files already held the weapon block).
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.

#### 2. What is missing now

Measured on `56ef406`: `spellGrantSchema` has no field for a cost, and `castSpell` spends exactly one use (`spent + 1`). A recovery `amount` is a formula read by `evaluateNumber`, which refuses a dice term: "1d6 + 4" would be 0 with a `recoveryFormula` warning. The Staffs of Fire, Healing and Power are `meta.manual` in both rulesets: no charges, no spells.

#### 3. What it should look like when done

1. A spell grant may say `cost`, a whole number above 0, only with `uses`. A cast through its uses spends `cost` uses (1 when it names none), and is refused as `noUseLeft` (now with `cost`) when fewer are left.
2. A recovery `amount` may be a roll such as "1d6 + 4". `compute()` gives it as its average (`resources.<key>.recovery.<event>` = 7.5, the breakdown showing the formula), with no warning. `recoveryOf` gives `roll: "1d6 + 4"` beside the count 7.
3. A rest never gives back a roll (`recoveredOn` skips it); `regainByRoll(character, computed, { key, on, roll }, stamp)` gives back the total the person rolled, which must lie where the dice can put it (5 to 10 for 1d6 + 4; 6 to 20 for 2d8 + 4), never below 0 spent. Refused as `notARoll`, `badRoll` (with `min` and `max`) and `unchanged`.
4. Staff of Fire (10 charges, 1d6 + 4 at dawn): burning hands 1, fireball 3, wall of fire 4; and resistance to fire. Staff of Healing (10, 1d6 + 4): cure wounds 1, lesser restoration 2, mass cure wounds 5. Staff of Power (20, 2d8 + 4): magic missile and ray of enfeeblement 1, levitate 2, cone of cold, fireball, hold monster, lightning bolt and wall of force 5, globe of invulnerability 6. Both rulesets, each staff a resource of its own (`staffOfFire`, `staffOfHealing`, `staffOfPower`). Nothing of it while the staff is not attuned.
5. The module version is 23 with a no-op step for characters and for packs, each tested; the published JSON Schema is regenerated.

#### 4. How to do it

`cost` beside `cast` in the grant (refined to need `uses`, and its JSON Schema `dependentRequired`); `spendingUse` reads it. `rollsDice` (parse as a roll, at least one dice term) is the one test of "this amount is a roll"; `derived.ts` uses `averageOf` for such a recovery; `recoveryOf` and `recoveredOn` read the same test. `regainByRoll` takes the bounds from `rollFormula` with every die at 1 and at its faces. One grant for each cost, all with the staff's key, so the key is one resource (ENG-29).

**Technical choices (ADR 002):**
- **A roll is the person's, not a rest's.** A rest has no dice; the staffs' event is `dawn`, which no rest triggers today, so nothing is lost. The person rolls and enters the total, as with a hit die.
- **The average is the computed value,** so the breakdown shows the formula and `compute()` stays deterministic (§6.1).
- **`cost` is a field of the spell grant of `system-5e`,** not of the core resource: it is the cast that spends it.
- **The casting stat is a pick** (`abilityFrom`): Fire from Intelligence, Wisdom, Charisma (druid, sorcerer, warlock, wizard); Healing from Wisdom, Charisma (bard, cleric, druid); Power from Intelligence, Charisma (sorcerer, warlock, wizard).

#### 5. Stored data

A new optional grant field only; no stored field of a character changes. Module version 22 to 23; step `22 → 23` in both lists is a copy. Tests: `character.test.ts`, "CONT-119", for each list, with a frozen input.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61. The cast panel already shows a refusal for `noUseLeft`; no new string.

#### 7. Tests

- `packages/content/test/engine-cont-119.test.ts` — 14, on the real built entities: no build problem and the staffs are not manual; maximum, dawn average and `roll` for all three staffs in both rulesets; nothing unattuned; no rest gives the roll back; casts of cost 1, 3 and 4 (8 spent in all); a cast refused with 3 left for a cost of 4, and the cost 3 one allowed; Power's 1, 2, 5, 6 and Healing's 1, 2, 5 in both rulesets; `regainByRoll` in range, to 0, out of range (4, 11, 6.5), the bounds of 2d8 + 4, no roll, no resource, nothing spent; fire resistance.
- `packages/system-5e/test/entity-types.test.ts` — `cost` needs `uses` and is a whole number above 0; `character.test.ts` — the two steps.
- Mutation: with the cost fixed at 1 in `casting.ts`, 4 of the 14 fail.
- Control numbers worked out by hand: 1d6 + 4 is 5 to 10, average 3.5 + 4 = 7.5; 2d8 + 4 is 6 to 20, average 9 + 4 = 13; Fire 7 spent leaves 3, so fireball (3) passes and wall of fire (4) does not.

#### 8. Checked against the source

Read from 5e-database `e6edf9a` (`5e-SRD-Magic-Items.json`, both rulesets):
- Staff of Fire: "10 charges … burning hands (1 charge), fireball (3 charges), or wall of fire (4 charges) … regains 1d6 + 4 expended charges daily at dawn"; "resistance to fire damage while you hold this staff".
- Staff of Healing: "10 charges … cure wounds (1 charge per spell level, up to 4th), lesser restoration (2 charges), or mass cure wounds (5 charges) … 1d6 + 4 … at dawn".
- Staff of Power: "20 charges … 2d8 + 4 … at dawn … cone of cold (5), fireball (5th-level version, 5), globe of invulnerability (6), hold monster (5), levitate (2), lightning bolt (5th-level version, 5), magic missile (1), ray of enfeeblement (1), wall of force (5)". SRD 5.2.1's tables give the same costs.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- A cost that grows with the level cast (Cure Wounds' "1 charge per spell level", the 5th-level Fireball and Lightning Bolt): the grants give cure wounds at 1, and fireball and lightning bolt at 5 as the item says; the engine casts them at their own level (CONT-170).
- A button on the sheet to roll the dawn recovery and enter it, and the roll shown as "1d6 + 4" instead of its average; the roll of a d20 when the last charge goes (CONT-171).
- Power Strike, Retributive Strike, and the other staffs and wands (charm, wonder, and so on).

#### 10. Rake check

- **Golden tests are the truth:** no expected value changed; the fixtures' version number went 22 to 23, and three refusals of `noUseLeft` gained `cost: 1`.
- **Everything is data:** the costs and rolls are in the pack files; no item is named in code.
- **`compute()` is pure:** a roll is read as its average; the roll itself is an action with the total given.
- **Missing is not broken:** an unattuned staff is dormant; an unpicked casting stat is a pending choice, as before.
- **A stored-shape change has a migration and its test:** §5.
- **No ruleset checks scattered:** the two rulesets have their own files.
- **Only open content:** the files hold ids, numbers and keys, never the SRD's words.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1067 files, no fixes; `pnpm typecheck` clean; `pnpm test` 267 files, 3132 passed, 0 failed, 64.2 s (plus 2 passed in the second suite); `pnpm e2e` 164 passed, 0 failed, 2.0 min. New tests: 14 in `engine-cont-119.test.ts`, 1 in `entity-types.test.ts`, 2 migration tests; three `noUseLeft` expectations in `spell-uses.test.ts` gained `cost: 1`, and the version numbers of the fixtures and of the newer-file tests went up by one. `pack.schema.json` 126,894 bytes, under the 150,000 limit.

**Differences from §3:** none. `recovery.amount` is plain text in the schema, so a roll there needed no schema change; only `cost` did.

**Found, not fixed:**
- A cost that grows with the level cast (new row CONT-170).
- The sheet's way to roll a dawn recovery, the roll's text, and the last-charge d20 (new row CONT-171).

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-77 A choice between two bundles of features has a place in a pack (SRD 5.2.1's Divine Order)

**Hat:** A feature's text that lists bundles becomes a one-of choice between bundle entities
**Depends on:** CONT-16 (the merge), CONT-24 (the Cleric), CONT-95 (the cantrip choice by class list)
**Size:** M
**Screen:** No
**SPEC:** §5.5 (grants), §6.8 (mechanics); ADR 002, ADR 003

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/classes.ts` — changes: `BUNDLES`, `bundlesOf`, and `featuresOf` gives the feature the choice.
- `packages/content/mechanics/srd-2024/feature/cleric-divine-order-protector.json`, `cleric-divine-order-thaumaturge.json` — new.
- `packages/content/test/engine-cont-77.test.ts` — new.
- `packages/content/test/import-counts.test.ts` — the expected number of features of SRD 5.2.1 counts the two bundles.

#### 2. What is missing now

Measured on `414123b`: the Divine Order feature of SRD 5.2.1 (`srd-2024:feature/cleric-divine-order`) is text only, `meta.manual`. A Cleric at level 1 has no pending choice and gets neither the weapon and armor training, nor the cantrip, nor the check bonus.

#### 3. What it should look like when done

1. The import makes two `feature` entities, `cleric-divine-order-protector` and `cleric-divine-order-thaumaturge`, named "Divine Order: Protector" and "Divine Order: Thaumaturge", each with its own sentences of the SRD text.
2. Divine Order has an `entity` grant `order`, choose 1 of the two. A level 1 Cleric has the pending choice `srd-2024:feature/cleric-divine-order#order`.
3. Protector gives `weapon martial` and `armor heavy`, each with its part in the proficiency list.
4. Thaumaturge asks for one Cleric cantrip (the seven of CONT-95), cast with Wisdom, and adds `max(1, Wisdom modifier)` to Arcana and Religion checks only.
5. Before a pick, nothing of either bundle applies.

#### 4. How to do it

The answer to "how does a pack say one of these bundles": **an entity per bundle, chosen by an ordinary `entity` grant.** No schema change: an effect with a condition on a choice would need a new kind of condition, and the bundle entities reuse the choice, the part names and the breakdown that exist.
The source has no entity for a bundle and a mechanics file cannot add one (CONT-16), so the importer makes them: `BUNDLES` lists the features and the names of their bundles (`cleric-divine-order`: Protector, Thaumaturge); the bundle's text is the line of the feature's text that starts "<Name>. ". A feature in the list with no such line is an import error. The two files hold what each bundle does.

#### 5. Stored data

Nothing stored changes. A pick is stored as any choice is, under the part `srd-2024:feature/cleric-divine-order#order`.

#### 6. What a person will see

Not a screen. The built packs (CONT-61) carry it.

#### 7. Tests

- `packages/content/test/engine-cont-77.test.ts` — 5: the build (no problem, the two entities with their names and text, both mechanized); the pending choice at level 1 and nothing applied before it; Protector's two proficiencies with their parts; Thaumaturge's cantrip choice (seven options), the granted cantrip, no martial or heavy; the check bonus at Wisdom 8, 12 and 18 (+1, +1, +4) on Arcana and Religion and not on History, Nature or Medicine.
- `packages/content/test/import-counts.test.ts` — features of SRD 5.2.1 are the source's plus 2.
- Control numbers from: SRD 5.2.1 as §8 reads them (no value comes from a run).

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, `2024/en/5e-SRD-Features.json`, read 2026-12-05: `cleric-divine-order` says "Protector. Trained for battle, you gain proficiency with Martial weapons and training with Heavy armor. Thaumaturge ... You know one extra cantrip from the Cleric spell list. ... a bonus to your Intelligence (Arcana or Religion) checks. The bonus equals your Wisdom modifier (minimum of +1)." `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- The Druid's Primal Order: new row CONT-172.
- Replacing the choice later (Divine Order is picked once at level 1; SRD 5.2.1 lets a later level change it only through Blessed Warrior-like features, none of this row).

#### 10. Rake check

- **Golden tests are the truth:** no golden value changed.
- **Everything is data:** the options are entities and grants; the abilities and skills are keys in the file.
- **Missing is not broken:** an unmade pick is a pending choice and nothing applies.
- **Ids are stable:** the bundle ids are `<feature id>-<slug of the name>`.
- **Only open content:** the bundle text is the SRD's CC-BY-4.0 sentences, imported, not typed.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1070 files, no fixes; `pnpm typecheck` clean; `pnpm test` 268 files, 3137 passed, 0 failed, 59.5 s. No `pnpm e2e`: `apps/web` is not touched. No golden value moved.

**Decisions (ADR 002, technical):** an entity per bundle, not an effect with a condition on a choice (§4).

**Found, not fixed:** the Druid's Primal Order is the same shape (new row CONT-172). CONT-83 (the four lands) can use the same way: an entity per land.

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-104 A cantrip a trait gives can be replaced after a long rest

**Hat:** A spell grant's pick can be replaced after each long rest
**Depends on:** CONT-35 (found it), CONT-107 (the schema slot, closed), CONT-119 (the schema slot before it, closed)
**Size:** S
**Screen:** No; the pick shows in the existing Choices panel. The button that starts a swap is CONT-173.
**SPEC:** §5.5 (grants), §5.8 (migrations), §6.4 (rests); ADR 004, ADR 014

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/swap-choice.ts` — new. `swapMarkedAtRest` and `swapChoice`.
- `packages/system-5e/src/system.ts` — `swap` on `spellGrantSchema`; module version 23 to 24.
- `packages/system-5e/src/character.ts` — `state.swapReady`; the step `23 → 24`. `pack.ts` — the same step.
- `packages/system-5e/src/{actions,rests,index}.ts` — `SWAP_READY_PATH`, the long rest's call, the export.
- `packages/content/mechanics/srd-2024/lineage/elven-lineage-high-elf.json` — the grant.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.

#### 2. What is missing now

Measured on `414123b`: the High Elf lineage's first grant is `fixed: ["srd-2024:spell/prestidigitation"]`. No field says "this pick may be replaced after a rest", and nothing marks a pick as replaceable. A made pick (`choices[part]`) is changed by no action.

#### 3. What it should look like when done

1. A `spell` grant has an optional `swap`: `long`. It needs `choose` (a fixed spell has no pick to replace).
2. A long rest marks every grant with `swap: 'long'` that has a pick: its part goes into `state.swapReady`, one entry with the rest's other changes. A rest of a character with no pick marks nothing.
3. `swapChoice(character, part, stamp)` takes the pick and the mark away in one entry, so the normal pending choice offers the list again. It is refused as `notSwappable` when the part is not marked.
4. The new pick is made as any pick is. A second swap is refused until the next long rest marks the part again.
5. The High Elf grant is a choice of one Wizard cantrip (`classList: wizard`, `level: 0`) with `swap: long`; the grant id is `cantrip`.
6. The module version is 24, with a no-op step for characters and for packs, each tested; the published JSON Schema is regenerated.

#### 4. How to do it

Add `swap` and its rule to `spellGrantSchema` and its JSON Schema meta; add `swapReady` to the trackers; write `swap-choice.ts` in the style of CONT-92's actions; call `swapMarkedAtRest` from `longRest`; change the file.

**Technical choices (ADR 002):**
- **The swap reopens the choice, it does not set the new pick.** The list, the filter and the "not already known" rule are the pending choice's own; no second copy of them.
- **A mark in `state`, not a log search.** The rest is the person's say, as in CONT-92; the mark says "a long rest came since this pick", and it is stored with the character.
- **`swap` names the rest (`long`), as an enum of one.** A short-rest swap (a Warlock's Pact of the Tome) is one more word, with no change of shape.
- **The grant id went from `prestidigitation` to `cantrip`.** The grant gave a fixed spell before; no saved character holds a pick under the old part id.

#### 5. Stored data

`state.swapReady` is a new optional list of grant parts. Module version 23 to 24; the step `23 → 24` in both lists is a copy, since the field is optional and no old file holds a pick that is marked. Tests: `character.test.ts`, "CONT-104", for each list, with a frozen input; `entity-types.test.ts` for the rule.

#### 6. What a person will see

The High Elf of SRD 5.2.1 gets a choice on the Features tab: one Wizard cantrip (it was Prestidigitation, fixed). After a long rest, the pick is marked as swappable; the button that starts the swap is CONT-173. Not a new screen; no new string.

#### 7. Tests

- `packages/content/test/engine-cont-104.test.ts` — 7, on the real built pack: it builds with no problem and the grant is the choice with `swap`; the Wizard cantrips are offered (Prestidigitation, Light, Mage Hand, Fire Bolt) and Fireball and Guidance are not; a pick leaves nothing pending; a short rest marks nothing; a swap before a long rest is refused; a long rest marks the part, the swap reopens the choice in one entry that undoes whole; a second swap is refused until the next long rest; a rest with no pick changes nothing.
- `packages/system-5e/test/entity-types.test.ts` — `swap`'s rules; `character.test.ts` — the two steps.
- Control numbers from: SRD 5.2.1's High Elf text; the cantrips' lists in the SRD's spell file.

#### 8. Checked against the source

- SRD 5.2.1, Elf, High Elf lineage: "You know the Prestidigitation cantrip. Whenever you finish a Long Rest, you can replace this cantrip with a different cantrip from the Wizard spell list." (the text CONT-35 §8 read).
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- The button that starts a swap, and a line on the Features tab that says "can be swapped" (CONT-173).
- Prestidigitation as the first pick: a choice has no default, so the person picks the first cantrip too (CONT-173 says whether a default is needed).
- The 2014 High Elf (SRD 5.1): its cantrip is a plain choice with no swap.

#### 10. Rake check

- The core names no game: `swap` is in `system-5e`'s grant; `schema` and `engine` are untouched.
- A stored-shape change has a migration and its test: §5.
- Golden values: no expected value changed; only the fixtures' version number went 23 to 24 and the "newer than current" tests went to 25.
- No look in a component, no string: nothing in `apps/web/src` changed.
- Everything is data: the list, the level and the rest are in the pack file.
- Missing is not broken: a swap of an unmarked part is a refusal, not an error.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1072 files, no fixes; `pnpm typecheck` clean; `pnpm test` 269 files, 3147 passed, 0 failed, 73.6 s (plus 2 passed in the second suite); `pnpm e2e` 164 passed, 0 failed, 2.2 min.

**New tests:** 7 in `engine-cont-104.test.ts`, 1 in `entity-types.test.ts`, 2 in `character.test.ts` (the two migration steps).

**Published schema:** 127,126 bytes, under the 150,000 limit; regenerated.

**Differences from the row:** the swap itself is an action and its mark is stored; the screen that starts it moved to CONT-173 (a button is a screen, and no board draws it).

**Decision for the owner's notice (not a stop):** SRD 5.2.1 says the High Elf knows Prestidigitation. A choice has no default, so a new High Elf now picks its first cantrip from the Wizard list, Prestidigitation included. CONT-173 says whether a default is needed.

**Existing tests edited:** the version numbers in the golden fixtures, `character.test.ts` and `import-character.test.tsx` (23 to 24, newer 24 to 25, lists 22 to 23). No golden expected value changed.

**Found, not fixed:** the button and the Features tab line for a swappable pick; filed as CONT-173.

**Changelog:** one line.

### CONT-96 A feature can make the character immune to a disease

**Hat:** Say a feature's immunity to disease as a note on the condition immunities
**Depends on:** CONT-28 (found it), CONT-39 (the immunity lists)
**Size:** S
**Screen:** No
**SPEC:** §5.4, §8.2

---

#### 1. Where the code lives

**Main files:** `packages/content/mechanics/srd-2014/feature/divine-health.json` — new. `packages/content/test/engine-cont-96.test.ts` — new.

#### 2. What is missing now

SRD 5.1's Divine Health (Paladin 3) says "makes you immune to disease". `defenses.conditionImmune` appends the key of a condition. SRD 5.1 has no disease among its conditions, and a disease is no entity: the imported rules text "Diseases" is a rule (`rules.ts`, topic `conditionsAndDiseases`). So the feature had no mechanics file.

#### 3. What it should look like when done

1. Divine Health has one effect: op `note`, target `defenses.conditionImmune`, text "Immune to disease".
2. The note appends no key, so no `defenses.conditionImmune.<key>` path exists and no `defenseMissing` warning appears.
3. The Paladin has the feature from level 3, not at level 2.

#### 4. How to do it

The row's choice, "a condition or a rule note", is a rule note. A condition named "disease" would be an entity the SRD does not have, and it would need a source and a schema decision. The `note` op is already in the effect schema and the defenses code already lets a note on a defense list through (`defenseWarnings`). No schema change.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Nothing new: no screen reads a `note` effect yet.

#### 7. Tests

- `engine-cont-96.test.ts` — 6 on the real built SRD 5.1 pack: the pack builds with no problem; the file's effect is the note; levels 2, 3 and 5 of the Paladin give no warning and no `defenses.conditionImmune.*` path; the feature is given at level 3 and not at level 2.
- Control value: the SRD text (§8).

#### 8. Checked against the source

5e-database e6edf9a, `5e-SRD-Features.json`, `divine-health`, Paladin level 3: "By 3rd level, the divine magic flowing through you makes you immune to disease."

#### 9. Not in this ticket

- Nature's Ward and Purity of Body, which say the same about disease and also about poison (CONT-174).
- A screen that shows a note.

#### 10. Rake check

- **Everything is data:** one JSON file; no code changed.
- **Content and licensing:** SRD 5.1 (CC-BY-4.0); the note is four words.
- **Missing is not broken:** no key is appended, so nothing refers to a missing entity.
- **Manual overrides win:** nothing computed is added.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` clean (1074 files); `pnpm typecheck` clean; `pnpm test` 270 files, 3153 passed, 0 failed, 71.8 s (and the speed run, 2 passed). `pnpm e2e` not run: `apps/web` is untouched.

**Differences from the row:** none.

**Found, not fixed:** SRD 5.1's Nature's Ward (Druid 10) and Purity of Body (Monk 10) have no mechanics file and say the same about disease and poison; filed as CONT-174. No screen reads a `note` effect (the engine carries it as data).

**Changelog:** no line, a person sees nothing yet.

---

### CONT-83 A spell list picked at each long rest is a choice a pack can say (SRD 5.2.1's Circle of the Land Spells)

**Hat:** The four lands of the Circle of the Land Spells become a one-of choice between land entities
**Depends on:** CONT-16 (the merge), CONT-77 (the bundle entities), CONT-104 (found the swap)
**Size:** M
**Screen:** No
**SPEC:** §5.5 (grants), §6.8 (mechanics); ADR 002, ADR 003

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/classes.ts` — `BUNDLES` now says, for each feature, the grant id, how the bundle's text sits in the feature's, and the names.
- `packages/content/mechanics/srd-2024/feature/land-circle-of-the-land-spells-{arid,polar,temperate,tropical}.json` — new.
- `packages/content/test/engine-cont-83.test.ts` — new. `import-counts.test.ts` — features of SRD 5.2.1 count the four lands.

#### 2. What is missing now

Measured on `68520ad`: `srd-2024:feature/land-circle-of-the-land-spells` is text only, `meta.manual`. A Circle of the Land Druid at level 3 has no pending choice and no circle spell.

#### 3. What it should look like when done

1. The import makes four `feature` entities, `land-circle-of-the-land-spells-<land>`, named "Circle of the Land Spells: Arid" (and Polar, Temperate, Tropical), each with its own table of the SRD text.
2. The feature has an `entity` grant `land`, choose 1 of the four. A level 3 Circle of the Land Druid has the pending choice `srd-2024:feature/land-circle-of-the-land-spells#land`.
3. Each land gives its spells as `alwaysPrepared`: level 3 at Druid level 3, level 5 at Druid level 5. Before a pick nothing applies.

#### 4. How to do it

CONT-77's answer, one more feature: an entity per land, chosen by an ordinary `entity` grant. The text of a land is its block under "<Name> Land" (a different shape from Divine Order's "<Name>. " line), so a bundle set says which of the two it uses. No schema change.

#### 5. Stored data

Nothing stored changes. A pick is stored as any choice is.

#### 6. What a person will see

Not a screen. The built packs (CONT-61) carry it.

#### 7. Tests

- `engine-cont-83.test.ts` — 7: the build (no problem, four entities with the SRD table, the name, mechanized); the pending choice with four options and no land spell before it; for each land, its level 3 list at level 3 and both lists at level 5 (no level 5 spell at level 3); another land shares no spell with the first.
- Control numbers from: the SRD's tables, in §8.

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, `2024/5e-SRD-Features.json`, `land-circle-of-the-land-spells`, read 2026-12-05. Level 3 / level 5: Arid Blur, Burning Hands, Fire Bolt / Fireball. Polar Fog Cloud, Hold Person / Sleet Storm. Temperate Misty Step / Lightning Bolt. Tropical Acid Splash, Ray of Sickness, Web / Stinking Cloud. `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- "Whenever you finish a Long Rest, choose": `swap` is on `spell` grants only; the land is an `entity` grant. CONT-175.
- Levels 7 and 9 of each table, and Natural Recovery reading the circle spells: CONT-176.
- Nature's Ward's resistance by the land (level 10): out of the levels the mechanics cover.

#### 10. Rake check

- No golden value changed. Nothing hardcoded: lands and spells are in files. Missing is not broken: an unmade pick is a pending choice. Ids are stable (`<feature id>-<land>`). Only open content: the SRD's CC-BY-4.0 tables, imported.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1077 files, no fixes; `pnpm typecheck` clean; `pnpm test` 270 files, 3154 passed, 0 failed, 65.3 s. No `pnpm e2e`: `apps/web` is not touched. No golden value moved.

**Decisions (ADR 002, technical):** an entity per land, as CONT-77 did; no schema edit, so no wait for CONT-76's slot.

**Differences from the row:** the "each Long Rest" part is not enforced; the pick is not marked swappable, and the schema edit that would do it moved to CONT-175. Levels 7 and 9 moved to CONT-176.

**Found, not fixed:** CONT-175 and CONT-176.

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-76 A spell that raises the hit point maximum changes the character's maximum

**Hat:** A spell's raised maximum is stored and ends
**Depends on:** CONT-65, CONT-119, CONT-104
**Size:** S
**Screen:** Yes, one button on the cast panel (board V3-Cast, `docs/design/BRIEF.md` Part 5, Cast row); it reuses the panel's secondary button. No new layout.
**SPEC:** §5.8 (migration), §6.1 (breakdown), §6.4

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/hit-points.ts` (`raiseMaxHp`, `endMaxRaise`), `combat.ts` (the maximum's breakdown step), `rests.ts` (long rest), `character.ts` and `pack.ts` (the migration steps), `system.ts` (version 25). `apps/web/src/sheet/panels/CastPanel.tsx` — one button; `apps/web/src/systems.ts` — the two actions.

#### 2. What is missing now

A spell with `healing.kind` `maxHp` (Aid, Heroes' Feast) shows its amount on the cast panel (CONT-65). No action stores it, and the hit point maximum has no place for a spell's part.

#### 3. What it should look like when done

1. `state.hp.raised` is new and optional: a whole number from 1, the hit points spells added to the maximum.
2. `raiseMaxHp` adds the amount to `raised` and to the current hit points, in one entry; two spells add up. From 0 hit points it resets the death saves and ends a knock-out, as healing does.
3. The computed `hp.max` counts `raised`, with a breakdown step "Raised by a spell".
4. A long rest removes `raised` and fills the maximum the character had. A short rest leaves it.
5. `endMaxRaise` removes it and cuts the current hit points to the old maximum; `unchanged` when none was raised.
6. The cast panel of a `maxHp` spell has "Raise maximum": it rolls the healing (typed faces with "I roll myself"), logs the roll and stores the total.

#### 4. How to do it

`raised` sits in `state.hp` beside `current` and `temp`. `combat.ts`'s `hitPoints` pushes one `rule` step `hitPointsRaised` before the multiplier. The version goes 24 to 25 with an identity step in each list of migrations.

#### 5. Stored data

`state.hp.raised`, optional. `FIFTH_EDITION_SCHEMA_VERSION` 24 to 25; step 24 to 25 in `FIFTH_EDITION_CHARACTER_MIGRATIONS` and `FIFTH_EDITION_PACK_MIGRATIONS`, each kept as it is (no version 24 file has the field), tested in `character.test.ts`. `pack.schema.json` regenerated.

#### 6. What a person will see

Cast panel of a spell whose healing is a maximum (360×800): a second secondary button "Raise maximum" after "Healing". i18n: `cast.raiseMax` "Raise maximum"; `breakdown` `hitPointsRaised` "Raised by a spell". No built-in spell is drawn with it in a screenshot: none is cast in a way that shows a different layout, so no screenshot is sent.

#### 7. Tests

- `packages/system-5e/test/cont-76.test.ts` — 11: raise, add up, breakdown step, bad amounts, from 0 hit points, long rest, short rest, `endMaxRaise` twice and unchanged, damage.
- `packages/system-5e/test/character.test.ts` — 2 (the migration step, character and pack).
- `apps/web/test/cast.test.tsx` — 1: the button for a `maxHp` spell, none for plain healing.
- Control numbers: the amounts given to the action (5 and 10, Aid's 5 at slot 2 and 10 at slot 3 as CONT-05 §8 says) against golden A's own maximum before the raise (SPEC §6.7); no value copied from a run.

#### 8. Checked against the source

CONT-05 §8, not read again: Aid and Heroes' Feast raise the hit point maximum and the current hit points by the same amount. Neither SRD says what happens to the hit points when it ends; the row cuts them to the old maximum, as any hit points above the maximum are. Nothing is marked `[ПРОВЕРИТЬ]`.

#### 9. Not in this ticket

- A button to end it by hand and a line saying the maximum is raised: CONT-177.
- A duration in hours: ADR 021 item 4, by hand. A long rest ends it, which is the nearest the sheet tracks.

#### 10. Rake check

- **Everything is data:** no spell is named; the amount is the spell's own healing formula.
- **`compute()` is pure:** the amount is read from the stored character.
- **Manual overrides win:** unchanged; the step is before the multiplier and the `final` phase.
- **A stored-shape change needs a migration:** §5.
- **No string literal:** both strings are i18next keys.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1080 files, no fixes; `pnpm typecheck` clean; `pnpm test` 272 files, 3174 passed, 0 failed, 69.7 s (plus 2 passed in the second suite); `pnpm e2e` 164 passed, 0 failed, 2.1 min.

**New tests:** 11 in `cont-76.test.ts`, 2 in `character.test.ts`, 1 in `cast.test.tsx`.

**Published schema:** regenerated by `pack-schema.test.ts --update`.

**Differences from the row:** none. The maximum's multiplier (2014 exhaustion level 4) also halves the raised part, since it is counted before it.

**Existing tests edited:** the version numbers in the golden fixtures, `character.test.ts` and `import-character.test.tsx` (24 to 25, newer 25 to 26, lists 23 to 24). No golden expected value changed.

**Found, not fixed:** no button ends the raise by hand, the header does not say it is raised, and no e2e test casts a spell with it: CONT-177.

**Changelog:** one line.

---

### CONT-122 The 2024 magic items that are one entity with a table, and the 2014 Dragon Scale Mail colors, have mechanics

**Hat:** The kinds of three SRD 5.2.1 items, and SRD 5.1's Dragon Scale Mail colors, have their mechanics
**Depends on:** CONT-39 (the magic items' mechanics), CONT-120 (closed, read), CONT-119 (closed, read), CONT-82 (closed, read)
**Size:** M
**Screen:** No
**SPEC:** §6.8 (mechanics), §5.4 (effect targets); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/magicItemKinds.ts` — new: an importer that makes an item of each kind of the Belt of Giant Strength, the Ioun Stone and the Dragon Scale Mail of SRD 5.2.1.
- `packages/content/src/import/magicItems.ts` — changes: `rarityOf` and `attunementOf` are exported. `registry.ts` — one line for the new importer.
- `packages/content/mechanics/srd-2024/item/` — new: 6 `belt-of-giant-strength-<giant>`, 7 `ioun-stone-of-<kind>`, 10 `dragon-scale-mail-<color>`. `srd-2014/item/` — new: 10 `dragon-scale-mail-<color>`.
- `packages/content/test/engine-cont-122.test.ts` — new. `import-counts.test.ts` and `import-frame.test.ts` — change: the counts and the list of importers.

#### 2. What is missing now

Measured on `main` after `pnpm fetch-source`:
1. SRD 5.2.1 has the Belt of Giant Strength, the Ioun Stone and the Dragon Scale Mail as one entity each (`srd-2024:item/belt-of-giant-strength`, `ioun-stone`, `dragon-scale-mail`), with the kinds in a table or in paragraphs, all `meta.manual: true`. A character cannot say which kind it carries: an inventory row has an item id and nothing else.
2. SRD 5.1's ten Dragon Scale Mail colors are items (`dragon-scale-mail-black` and nine more) with no mechanics file, so they are `gear` with no armor block: a character wearing one has no armor class from it and no resistance.

#### 3. What it should look like when done

1. The import makes an item of each kind of the three 2024 entities, `meta.variantOf` the entity, as SRD 5.1's are: 6 belts (hill, frost, stone, fire, cloud, storm), 14 ioun stones (Absorption to Sustenance), 10 dragon scale mails (Black to White). The entity stays, as it is. Each kind has its own name, rarity and attunement from the source, and words only of its own kind.
2. The belts put Strength at 21, 23, 23, 25, 27 and 29 and raise the maximum with it; two belts give the larger; not attuned, nothing.
3. The ioun stones of Agility, Fortitude, Insight, Intellect, Leadership and Strength add 2 to their score, to at most 20; Protection adds 1 to AC. Not attuned, nothing.
4. Each Dragon Scale Mail, both rulesets, is medium armor with the base of scale mail (14, Dexterity bonus at most 2, stealth disadvantage), +1, one damage resistance by color (black and copper acid, blue and bronze lightning, brass, gold and red fire, green poison, silver and white cold), and a situational advantage on saves against dragons. Golden A (DEX 10) in one: AC 15, with a shield 17. Golden B (DEX 13, Defense style): 17.
5. `buildEntities` gives 0 problems for both rulesets, and the quality gate is green.

#### 4. How to do it

1. The kinds are read from SRD 5.2.1's own words by an importer of its own, after `magicItems`, so that importer's "one item for each entry of the source" stays true. The belt's table gives a row for each giant (`frost or stone` is two); the ioun stones are the paragraphs that start `Name (Rarity). `; the mail's rows are `Dragon | Resistance`. A kind's words are the general lines before the table (belt, mail) or the first line (stones), and the kind's own.
2. The files are written from one script kept outside the repository, so each value is typed once. The 2014 resistance of each color is read from SRD 5.1's text (`resistance to <type> damage`) and checked against SRD 5.2.1's table: the two agree for all ten.
3. The test builds both rulesets and computes golden A and golden B carrying exactly the items of each case.

Technical choices (ADR 002):
- **A kind is an item of its own, not a pick on one entity.** An inventory row has no field for a pick, and a stored-shape change is another row's slot (CONT-76 held the schema while this ran). SRD 5.1 already has an item for each kind, so both rulesets work the same.
- **The entity stays.** A character that carries the table item keeps it; it is `manual`, as before.
- **The ids** `belt-of-giant-strength-<giant>`, `ioun-stone-of-<kind>`, `dragon-scale-mail-<color>` follow SRD 5.1's. Ids are stable (§5.1).
- **The stones whose words the engine cannot carry stay `manual`**, as SRD 5.1's do (CONT-39).
- **One advantage effect for the dragons**, `roll.save.all` with `situational`, as the Dwarf's save advantage is.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The built-in packs are still the mini-packs until CONT-61.

#### 7. Tests

- `packages/content/test/engine-cont-122.test.ts` — 19: the build (no problem; 30 kinds; the entity stays manual; names, rarity, own words; the stones without effects manual); the belts (six scores, the maximum, nothing unattuned, the larger of two); six stones (+2, unattuned none, the cap of 20); Protection; the colors' resistances in both rulesets; the armor class (15, 17, 17, the cap of 2, unattuned 14 and 16); the situational advantage.
- Mutation: with the 33 new mechanics files moved away, 15 of 19 tests fail.
- Existing tests edited: `import-counts.test.ts` (the item count adds the 30 kinds, 6 + 14 + 10), `import-frame.test.ts` (the importer list has `magicItemKinds`). No golden expected value changed.
- Control numbers worked out by hand: golden A STR 13, DEX 10, CON 16, WIS 16, CHA 12, scale mail 14 + 0, shield +2; golden B STR 17, DEX 13, CON 15, INT 8, WIS 12, CHA 10, scale mail 14 + 1, the Defense style +1.

#### 8. Checked against the source

Read from 5e-database `e6edf9a` (`5e-SRD-Magic-Items.json`, both rulesets) and the entities' own text:
- Belt of Giant Strength (SRD 5.2.1): "your Strength changes to a score granted by the belt … no effect on you if your Strength without the belt is equal to or greater": hill 21 Rare, frost or stone 23 Very Rare, fire 25 Very Rare, cloud 27 Legendary, storm 29 Legendary.
- Ioun Stone (SRD 5.2.1): "Your Dexterity increases by 2, to a maximum of 20" (and the same for Constitution, Wisdom, Intelligence, Charisma, Strength); Protection "+1 bonus to Armor Class".
- Dragon Scale Mail: "+1 bonus to Armor Class, Advantage on saving throws against the breath weapons of Dragons, and Resistance to one damage type" (SRD 5.1 adds the Frightful Presence); the table is the same ten rows in both SRDs. Scale mail: 14, Dexterity bonus at most 2, stealth disadvantage (`5e-SRD-Equipment.json`, both rulesets), 5 minutes to don and 1 to doff in SRD 5.2.1.
- `[ПРОВЕРИТЬ]`: none involved. The two sources do not disagree.

#### 9. Not in this ticket

- The effect on the Ioun Stones of Awareness (advantage on Initiative and Perception) and Mastery (+1 to the Proficiency Bonus), both rulesets: new row CONT-178.
- The Potion of Giant Strength and the Potion of Resistance of SRD 5.2.1 are one entity each with a table, and no potion in either ruleset has mechanics, since an effect that lasts one hour has no path: new row CONT-179. The Horns of Valhalla are four items already in both rulesets.
- Dragon Scale Mail's "discern the distance and direction to the closest dragon": an action once until dawn, with no path; left in the words.
- The 2014 Ioun Stone of Absorption, Reserve and the like: as CONT-39 left them.

#### 10. Rake check

- **Everything is data:** JSON files; the one code addition is an importer that reads a table.
- **Missing is not broken:** a mail or a belt not attuned is dormant, never an error.
- **Ids are stable:** the entity's id is untouched; the kinds have ids of their own.
- **Only open content:** the kinds carry SRD 5.2.1's own words, which are CC-BY-4.0; the mechanics files hold effects and blocks only.
- **No ruleset checks scattered:** the importer reads only SRD 5.2.1's three entries; the two editions' files are separate; no `if (ruleset)` in a rule.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1115 files, no fixes; `pnpm typecheck` clean; `pnpm test` 273 files, 3193 passed, 0 failed, 58.5 s, plus the speed project 2 passed, 0 failed. `pnpm e2e` not run: `apps/web` is untouched.

**Differences from §3:** none. Two things the first runs showed. The first version put the kinds in `magicItems`, and nine CONT-13 and CONT-21 tests, which count one item for each source entry, failed; the kinds are an importer of their own and CONT-21's count has the 30. A hill dwarf (golden A) resists poison already, so the test of a color reads the character's own resistances first.

**Found, not fixed:**
- The Ioun Stones of Awareness and Mastery have no effect in either ruleset: CONT-178.
- The kinds of SRD 5.2.1's Potion of Giant Strength and Potion of Resistance, and the effect of a drunk potion for its hour: CONT-179.

**Changelog:** nothing; the built-in packs do not carry the mechanics until CONT-61.

---

### CONT-151 A roll dialog's switch for a hit's added dice is shown only when the character can use it, names the damage type, and spends the slot

**Hat:** A hit's added-dice switch reads its condition, names its damage type and spends its slot
**Depends on:** CONT-94 (found it), CONT-119 (held the schema slot)
**Size:** M
**Screen:** Yes — the Roll dialog's Situational chips (CONT-94's board; one hint line changes); BRIEF Part 5, P5, sheet 1
**SPEC:** §5.4 (`situational`, `when`), §6.5

---

#### 1. Where the code lives

**Main files:** `packages/schema/src/effect.ts` (two optional fields), `packages/system-5e/src/sheet-roll.ts` (`fifthEditionSituational`), `apps/web/src/sheet/roll.ts` (`withSlotLeft`, `slotSpentBy`), `apps/web/src/shared/RollDialog.tsx`, `apps/web/src/locales/en/roll.json` (one key). Mechanics: `srd-2014/feature/divine-smite.json`. Version step: `packages/system-5e/src/system.ts`, `character.ts`, `pack.ts`; `apps/web/public/schema/5e/pack.schema.json`.

#### 2. What is missing now

`fifthEditionSituational` never read an effect's `when`, so Divine Smite showed five slot levels to a Paladin of level 2 who has only 1st-level slots. Added dice carried no damage type. Switching a chip on spent nothing.

#### 3. What it should look like when done

1. A situational effect with a `when` is offered only while it is true. Divine Smite's five slot chips have `@spell.slots.levelN > 0`: a Paladin of level 2 is offered 2d8 and the undead die 1d8; level 5, 2d8, 3d8 and 1d8; level 9, up to 4d8; level 17, all five.
2. A situational effect may say `damageType` (a key). The chip reads "On a melee hit, expending a 1st-level slot: +2d8 radiant damage".
3. A situational effect may say `spendsSlot` (1 to 9). Rolling the damage with that chip on spends one slot of that level in one logged change, and the chip goes off. A chip is not offered when every slot of its level is spent. A Pact slot is never one of them.
4. Two slot chips are never on together: one roll spends one slot.
5. Both fields belong to a situational effect only (the schema refuses them elsewhere). The sheet's numbers do not change.

#### 4. How to do it

Technical choices (ADR 002): the two fields are on the effect, not in its target path, because the slot a roll spends cannot be derived from the path and a stored id convention would hardcode a game's rule in code. The slot is spent with the damage roll, because Divine Smite is declared after the hit. `when` is evaluated by `evaluateCondition` over the computed values, as the engine does for an applied effect.

#### 5. Stored data

`FIFTH_EDITION_SCHEMA_VERSION` 25 → 26. Both fields are optional, so the step of a character and the step of a pack keep the file as it is. Test: `packages/system-5e/test/cont-151.test.ts`. The published JSON Schema is regenerated.

#### 6. What a person will see

The Roll dialog of a melee attack by a Paladin of SRD 5.1. New key, `roll` namespace: `diceTypedDamageHint` "{{situation}}: {{dice}} {{type}} damage". The built-in packs are not yet the full SRDs (CONT-61), so the chips are not on a built-in character; no screenshot is made.

#### 7. Tests

- `packages/content/test/engine-cont-151.test.ts` — 4, on the real built SRD 5.1 pack: the chips by Paladin level, the damage type, the slot levels.
- `packages/system-5e/test/cont-151.test.ts` — 3: the schema fields, the refusals, the version step.
- `apps/web/test/roll.test.tsx` — 3: a chip is offered while a slot is left and never for a Pact slot; a chip that spends no slot is always offered; the slot a switched-on chip spends.
- Control numbers: SRD 5.1's Paladin table (level 2: two 1st-level slots; level 5: 4/2; level 9: 4/3/2; level 17: all five levels).

#### 8. Checked against the source

SRD 5.1 Paladin table and Divine Smite, as CONT-94 §8 read them. Nothing new.

#### 9. Not in this ticket

- A Pact slot as the payment: CONT-180.
- The damage result and the roll log listing dice by type: CONT-181.

#### 10. Rake check

- Everything is data: two effect fields and a file; the code names no feature and no damage type. Formulas never run code: `when` is the engine's formula.
- A stored-shape change has its migration and its test. No string literal in a component: one key. Golden values: no expected value changed; only the files' version stamps moved.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1117 files, no fixes; `pnpm typecheck` clean; `pnpm test` 275 files, 3203 passed, 0 failed, 76.4 s, plus the speed project 2 passed, 0 failed; `pnpm e2e` 164 passed, 0 failed, 2.3 min.

**Differences from §3:** none. Existing tests changed: CONT-94's Divine Smite test now uses a Paladin of level 17, who has all five slot levels; the version stamps in the tests and the golden character files moved 25 → 26 (a stamp, never an expected value).

**Found, not fixed:** CONT-180 (a Pact slot), CONT-181 (the damage by type). The 1d8 against an undead or a fiend is offered whenever the Paladin has Divine Smite, with or without a slot chip on, because it adds to a smite and no effect says "only with another".

**Changelog:** one line.

---

### CONT-121 A magic weapon or armor of "any" base, or of one of two, takes the base the person picks

**Hat:** A magic weapon or armor takes the base item the person picks
**Depends on:** CONT-39 (the magic items' mechanics), CONT-05 (`baseKey`), CONT-67 (`baseKey` read), CONT-151 (the schema slot)
**Size:** M
**Screen:** Yes — the Gear tab's rows (SHEET-50, board V3-Sheet). No board draws the pick; it is one more row of the same kind as "Kept in", built from the same parts.
**SPEC:** §5.3 (item), §5.8 (migrations), §6.8 (mechanics), §8.2 (missing is not broken); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/equipment.ts` — changes: `equipmentOf` gives an equipped magic item the block of the base its row names (`fitsBase`, `withBase`), and `baseWarnings`.
- `packages/system-5e/src/entity-types.ts` — `magic.base` (`category`, `of`, `kind`); `packages/system-5e/src/character.ts` — an inventory row's `base`; `system.ts`, `character.ts`, `pack.ts` — the version and the two no-op steps.
- `packages/system-5e/src/inventory.ts` — `setRowBase`; `sheet-gear.ts`, `module.ts` — the warning's place.
- `packages/content/mechanics/srd-2014/item/` (9 new: Weapon +1 to +3, Armor +1 to +3, Flame Tongue, Frost Brand, Vorpal Sword) and `srd-2024/item/` (15 new: the same nine, Elven Chain, Dwarven Plate, Oathbow, Hammer of Thunderbolts, and Flame Tongue by kind).
- `apps/web/src/sheet/sections/Items.tsx`, `systems.ts`, `locales/en/gear.json` — the "Base item" pick.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.

#### 2. What is missing now

Measured on `3459c32` after `pnpm fetch-source`:
- In both SRDs the Weapon +1, +2, +3, Armor +1, +2, +3, Flame Tongue, Frost Brand and Vorpal Sword are `gear` with `meta.manual: true`: a character wearing a Weapon +1 has no attack for it, and an Armor +2 changes no armor class. SRD 5.2.1's Elven Chain, Dwarven Plate, Oathbow and Hammer of Thunderbolts are `gear` too (SRD 5.1's four have one base each and were done by CONT-39).
- Nothing in the item schema says "the base is the person's pick", and an inventory row has no place to store one.

#### 3. What it should look like when done

1. An item may say `magic.base`: its `category` (`weapon` or `armor`), the keys it may be (`of`), and for a weapon its `kind` (`melee`). It is `gear` until a base fits.
2. An inventory row may name a `base`, an item id. `compute()` reads an equipped magic item with the base's block: the weapon's group, damage, properties, range and mastery, or the armor's base AC, cap, Strength requirement and stealth. The magic item's own bonus, effects, grants and attunement stay its own.
3. A weapon's key is the magic item's key followed by the base's (`weaponPlusOneLongsword`), and its `baseKey` is the base's, so a proficiency or a mastery by the base's key finds it; two rows of one item on two bases have two attacks. An armor keeps the item's own key, which its training is named by.
4. A row with no base, a base no pack holds, or a base the item may not be, counts as `gear` and warns `baseNeeded` (`unpicked`, `missing`, `notAFit`), shown in amber on the Gear tab. Never an error.
5. Weapon +1 to +3 and Armor +1 to +3 take any weapon or any armor of their edition. SRD 5.1 Flame Tongue and Frost Brand take the five swords, Vorpal Sword the three that deal slashing damage. SRD 5.2.1 Flame Tongue takes any melee weapon, Frost Brand the six and Vorpal Sword the four of its words; Elven Chain takes chain mail or chain shirt, Dwarven Plate half plate or plate, Oathbow the longbow or shortbow, the Hammer of Thunderbolts the maul or warhammer. Vorpal Sword gives +3, Elven Chain +1 and its training, Dwarven Plate +2, the Hammer +1; Frost Brand gives resistance to fire while attuned.
6. The Gear tab has a "Base item" pick on the row of such an item, offering only the items it may be, of its edition, and "Pick one" to take the pick away; a pick that is not an item of any pack shows "Missing: <id>".
7. The module version is 27, with a no-op step for a character and for a pack, each with its test; the published JSON Schema is regenerated (128,844 bytes, under the 150,000 limit).
8. The quality gate is green.

#### 4. How to do it

1. Schema: `magicBaseSchema` (strict; `kind` only for a weapon), refused on an item that is not `gear`; `base: entityIdSchema.optional()` on the row.
2. `equipmentOf` looks the row's `base` up with the finder; `fitsBase` checks category, `of`, `kind`, and that the base is not magic itself; `withBase` returns the item with its category and the base's block. Weapons are one for each item and base, not one for each item.
3. `baseWarnings` read `Equipment.baseNeeded`. `setRowBase` is one change with its Undo, as the other row actions; it does not check the fit, `compute()` warns.
4. The files give each item its key, its bonus and its `magic.base`; the weapon and armor families that need nothing else are the nine; the rest wait (CONT-182).

**Technical choices (ADR 002):**
- **The base is stored on the row, not on the item or in `choices`.** Two rows of one item can have two bases, and `choices` is keyed by entity, not by row.
- **The words of the SRD are the lists.** Each `of` list is the words' own list, read from `5e-SRD-Magic-Items.json`; "any sword" of SRD 5.1 is the five swords of its equipment, and a sword "that deals slashing damage" the three that do.
- **A base is never a magic item.** A Sun Blade is not a base for a Weapon +1.
- **The attack key follows the base; the armor key does not.** Two weapons on two bases need two keys; an armor is worn one at a time and its training grant names the item.

#### 5. Stored data

An inventory row gets the optional `base`; an item gets the optional `magic.base`. Module version 26 → 27; step `26 → 27` in both lists is a copy. Tests: `character.test.ts`, "CONT-121", for each list, with a frozen input.

#### 6. What a person will see

The Gear tab of a character who carries one of these items, at 360×800: under the item's Worn switch, a row "Base item" with a pick that holds "Pick one" and the items it may be. Until one is picked an amber line reads "This magic item has no base yet: pick the weapon or armor it is, and until then it has no attack or armor class." New keys in `gear.json`: `base`, `noBase`, `warn.baseNeeded`.

#### 7. Tests

- `packages/content/test/engine-cont-121.test.ts` — 15, on the real built entities of both rulesets: the build (no problem; the files merged; the lists of the SRD's words); a Weapon +N on three bases (golden B), on a base the character is not trained with and one it is (golden A); two bases of one item; no attack and a warning for each of the four reasons; Armor +N on five bases in both goldens; the named swords in SRD 5.1 and 5.2.1; Frost Brand's fire resistance only when attuned; Elven Chain and Dwarven Plate on their two bases, the Elven Chain's training for a wizard; the Oathbow and the Hammer.
- Mutation: with `equipmentOf` not applying the base, 9 of the 15 fail.
- `packages/system-5e/test/entity-types.test.ts` — 3: what `magic.base` holds, what it refuses (with paths), and that it is `gear`.
- `packages/system-5e/test/character.test.ts` — 3: the row's `base`; the step in each list.
- `packages/system-5e/test/inventory.test.ts` — 3: `setRowBase` names, changes, takes away, is undone as one entry, changes nothing, refuses a row that is not there.
- `apps/web/test/cont-121-base-picker.test.tsx` — 4: the pick offers only the items it may be; a pick shown and a missing one; the amber line until a base fits; no pick on another item.
- `apps/web/e2e/cont-121-base-picker.spec.ts` — 1, at 360×800: the warning, the pick, the attack on the Combat tab (+6), no sideways scroll.
- Changed: `equipment.test.ts` (the new `baseNeeded: []`), `cont-151.test.ts` (it asserted version 26), the version stamps of the tests and golden character files 26 → 27 (a stamp, never an expected value).
- Control numbers worked out by hand: golden B STR +3, DEX +1, proficiency +2, Defense +1 in armor; golden A STR +1, DEX +0, proficiency +2, not trained with the longsword.

#### 8. Checked against the source

`5e-SRD-Magic-Items.json` of both rulesets, at the pinned commit `e6edf9a`:
- SRD 5.1: Weapon +N "Weapon (any)", Armor +N "Armor (light, medium, or heavy)", Flame Tongue and Frost Brand "(any sword)", Vorpal Sword "(any sword that deals slashing damage)", "+3 bonus to attack and damage rolls".
- SRD 5.2.1: Weapon +N "Any Simple or Martial", Armor +N "Any Light, Medium, or Heavy", Flame Tongue "Any Melee Weapon", Frost Brand "Glaive, Greatsword, Longsword, Rapier, Scimitar, or Shortsword", Vorpal Sword "Glaive, Greatsword, Longsword, or Scimitar", Elven Chain "Chain Mail or Chain Shirt" ("+1 bonus to Armor Class", "trained with this armor even if you lack training with Medium or Heavy armor"), Dwarven Plate "Half Plate Armor or Plate Armor" ("+2"), Oathbow "Longbow or Shortbow", Hammer of Thunderbolts "Maul or Warhammer" ("+1").
- Frost Brand: "while you hold the sword, you have resistance to fire damage".
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- The other items that name a base the same way, and the rows of Shield +N and Ammunition +N: CONT-182.
- The extra damage of Flame Tongue (2d6 fire), Frost Brand (1d6 cold) and Vorpal Sword's beheading, the Oathbow's sworn enemy and the Hammer's charges and Giant's Bane: no effect written, as CONT-39 §9 left conditional damage.
- A pick from other editions' items: the pick lists the items of the magic item's own edition.

#### 10. Rake check

- **Everything is data:** the lists are in the files; no item key appears in code. The category, kind and key lists are the schema's.
- **Missing is not broken:** an unpicked, missing or wrong base warns and the item counts as `gear`; nothing throws.
- **A stored-shape change has a migration and its test:** yes, §5.
- **Overrides and breakdown:** the base's numbers are read from the resolved item; the magic bonus stays an `ac` or attack step with the item as its source.
- **No look in a component, no string literal:** token classes and `gear` keys only.
- **Golden values:** no expected value changed; only version stamps.
- **The core names no game:** every change is in `system-5e` and `content`.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1142 files, no fixes; `pnpm typecheck` clean; `pnpm test` 277 files, 3232 passed, 0 failed, 86.0 s, plus the speed project 2 passed, 0 failed; `pnpm e2e` 165 passed, 0 failed, 2.5 min. 360×800 screenshots sent in the chat.

**Differences from §3:** none. One thing the first e2e run showed: the Combat tab's attack list read the gathered entity, not the item with its base, so a weapon on a base had its numbers in `compute()` and no line on the tab. `fifthEditionAttacks` now takes the character and the finder and reads `equipmentOf`; its callers, `sheet-attacks.test.ts` and CONT-142's test changed with it, and one test of CONT-121 holds the list.

**Found, not fixed:** the other magic items that name a base (CONT-182). Two older tests changed with the version: `cont-151.test.ts` asserted version 26 and now asks for 26 or more.

**Changelog:** one line.

---

### CONT-88 Eldritch Invocations are a choice with the class table's count

**Hat:** A choice's count can be a table column, and SRD 5.1's invocations are listed by a tag
**Depends on:** CONT-32 (found it), CONT-71 (the table columns), CONT-87 (the nine spell invocations), CONT-121 (the schema slot, closed)
**Size:** M
**Screen:** No new screen: the existing choices panel and Features tab list the pick
**SPEC:** §5.5 (grants), §5.8 (migrations), §6.1 (gathering); ADR 004

---

#### 1. Where the code lives

**Main files:** `packages/schema/src/grant.ts` (`countFromTableSchema`), `packages/engine/src/gather.ts` (`counted`, `countOf`), `packages/engine/src/compute.ts` (`tableValue`), `packages/system-5e/src/module.ts` (`tableValue`), `packages/content/src/import/classes.ts` (the tag), `packages/content/mechanics/srd-2014/feature/eldritch-invocations.json`, `packages/system-5e/src/{system,character,pack}.ts` (version 28), `apps/web/public/schema/5e/pack.schema.json`.

#### 2. What is missing now

Measured on `414123b`: `choose.count` was a number. The 32 SRD 5.1 invocation features (`eldritch-invocation-*`) had no tag, and the `Eldritch Invocations` feature (level 2) had no grants and `meta.manual`. The class table's `invocationsKnown` (2, 2, 3, 3 at levels 2 to 5) had no reader.

#### 3. What it should look like when done

1. A choice's `count` is a number, or `{ of, column }`: the column of the table of the entity with key `of`, at the level the grant is reached at.
2. A Warlock below level 2 has no invocation choice. At levels 2 and 3 it must pick 2, at levels 4 and 5 it must pick 3, from every SRD 5.1 invocation.
3. A column the module does not give counts 0 and warns `noColumn`; nothing throws.
4. What the picked invocations give (CONT-86, CONT-87) applies.
5. Module version 28, with a no-op step for characters and for packs.

#### 4. How to do it

`gather` resolves a grant's count while it reaches the grant (`counted`), so every later reader (pending choices, the web's `picksOf`) sees a number. The module answers `tableValue(of, column, level)` from the class entity's `levels` row. The import tags features whose index starts `eldritch-invocation-`; the feature `eldritch-invocations` gets a `choose` grant by `{ type: 'feature', tag: 'eldritch-invocation' }`.

**Technical choices (ADR 002):**
- **The count is read at the level the grant is reached at**, which for a feature the class gives is the class level; no second path to the class level is needed.
- **The core never names a class:** `of` is a key and `column` a name; only the module knows they are a class and its table.
- **A prerequisite warns and never blocks:** the options list holds every invocation.
- **The tag is set by the import,** from the source's index; a pack may tag its own features the same way.

#### 5. Stored data

A new optional shape of `choose.count` in a pack's entity. Module version 27 to 28; step `27 → 28` in both lists is a copy. Tests: `character.test.ts`, "CONT-88", for each list, with a frozen input.

#### 6. What a person will see

A Warlock 2 sees a pending choice "Eldritch Invocations: choose 2 more" and the list of invocations; at level 4, one more.

#### 7. Tests

- `packages/content/test/engine-cont-88.test.ts` — 6, on the real built pack: none at level 1; 2 at levels 2 and 3; 3 at levels 4 and 5; every invocation is offered; two picks make it at level 2 and leave one at level 4; picked invocations are had; a missing column counts 0 with `noColumn`.
- `packages/schema/test/cont-88.test.ts` — 3: a number and a column pass; a column with no `of`, an extra field and 0 fail; a number over the list still fails.
- Control numbers: SRD 5.1's Warlock table, by hand (2, 2, 3, 3).

#### 8. Checked against the source

- Built SRD 5.1 Warlock `levels`: `invocationsKnown` 0, 2, 2, 3, 3 at levels 1 to 5 (the table of the SRD: "Invocations Known").
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- SRD 5.2.1's invocations (CONT-183): its import has the feature as one text.
- Replacing an invocation at a level up: no row; the person edits the pick on the choices panel.

#### 10. Rake check

- The core names no game: `of` and `column` are a key and a name.
- A stored-shape change has a migration and its test: §5.
- Golden values: no expected value changed; only version stamps.
- Missing is not broken: a missing column warns and counts 0. Prerequisites warn, never block.
- No look in a component, no string literal added.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1145 files, no fixes; `pnpm typecheck` clean; `pnpm test` 279 files, 3243 passed, 0 failed, 88.6 s, plus the speed project 2 passed; `pnpm e2e` 165 passed, 0 failed, 2.4 min.

**Differences from the row:** the table gives 3 invocations from level 4, not level 5 as the row's note said (2 at levels 2 and 3, 3 at levels 4 and 5, measured). SRD 5.2.1's half moved to CONT-183.

**Published schema:** `pack.schema.json` regenerated.

**Found, not fixed:** SRD 5.2.1's invocations (CONT-183).

**Changelog:** one line.

---

### CONT-84 A language the source lists no entry for has a place in the pack (SRD 5.1's Druidic)

**Hat:** Add SRD 5.1's Druidic to the pack and give it to the Druid
**Depends on:** CONT-25
**Size:** S
**Screen:** No
**SPEC:** §3.2, §6.8

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/smallTypes.ts` — changes: a hand-written list of one language for SRD 5.1. `packages/content/mechanics/srd-2014/feature/druidic.json` — new. Tests: `engine-cont-25.test.ts`, `import-small-types.test.ts`, `import-counts.test.ts`.

#### 2. What is missing now

SRD 5.1's `Languages` file has 16 entries and no Druidic (measured: `common` to `undercommon`). The source's Druid feature `druidic` (level 1) says "You know Druidic, the secret language of druids." and has no mechanics file, so the `language` grant had nothing to name. SRD 5.2.1 has `srd-2024:language/druidic`.

#### 3. What it should look like when done

1. The built SRD 5.1 pack has `srd-2014:language/druidic`, name "Druidic", key `druidic`.
2. The Druid feature `srd-2014:feature/druidic` grants the language proficiency `druidic`, as `srd-2024:feature/druid-druidic` does.
3. A Druid 1 of SRD 5.1 has a language proficiency with key `druidic`.
4. SRD 5.2.1 does not change.

#### 4. How to do it

The owner decided in the chat: a language that SRD 5.1's text names but its source file lacks is added to the SRD 5.1 pack by hand, from the SRD 5.1 text (CC-BY-4.0). The ADR for this decision is written by CONT-111. The small-types importer makes the entity from a one-row table (as it does for sizes), and a mechanics file gives the feature its grant.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The Languages list of a Druid shows Druidic.

#### 7. Tests

- `packages/content/test/engine-cont-25.test.ts` — the Druid 1 of SRD 5.1 knows Druidic; the entity exists with its name and key; the build mechanizes `druidic`.
- `packages/content/test/import-small-types.test.ts`, `import-counts.test.ts` — SRD 5.1 has 17 languages: the file's 16 and Druidic.
- Control numbers: the file's 16 entries, measured.

#### 8. Checked against the source

- Source feature `druidic` (SRD 5.1 Druid, level 1): "You know Druidic, the secret language of druids. You can speak the language and use it to leave hidden messages. You and others who know this language automatically spot such a message. Others spot the message's presence with a successful DC 15 Wisdom (Perception) check but can't decipher it without magic." The name is taken from this text only.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- The ADR for adding a language by hand: CONT-111.
- SRD 5.1's Thieves' Cant stays manual (no language in SRD 5.1's text).

#### 10. Rake check

- Only SRD 5.1 text (CC-BY-4.0) is used; the wording of the entity is its name alone.
- Per-ruleset difference is in data (the importer's table and one mechanics file), no `if (system)` in the core.
- Golden values: none changed. The two count tests changed from 16 to 17 languages, measured.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` clean; `pnpm typecheck` clean; `pnpm test` 279 files, 3244 passed, 0 failed, 60.3 s. `pnpm e2e` not run: `apps/web` is untouched.

**Differences from the row:** none. The row's open question is settled by the owner's decision in the chat, ADR written by CONT-111.

**Found, not fixed:** The local `main` of the cloud container had a different history from `origin/main`; the work was done on a fresh `main` from `origin/main`.

**Changelog:** one line.

---

### CONT-139 The About screen's Support section says "Coming soon" while no support link is set

**Hat:** The Support section says "Coming soon" while no URL is set
**Depends on:** CONT-114
**Size:** XS
**Screen:** Yes — one line in an existing section; no board
**SPEC:** §11; ADR 005 (the Patreon item)

---

#### 1. Where the code lives

**Main file:** `apps/web/src/pages/AboutPage.tsx`
- `apps/web/src/locales/en/aboutApp.json` — the key `support.comingSoon`.
- `apps/web/test/cont-139-support-coming-soon.test.tsx` (new), `apps/web/test/about-app.test.tsx`, `apps/web/e2e/about.spec.ts`.

#### 2. What is missing now

With no support URL set, CONT-114 hides the Support section. The owner wants it shown, frozen, "like coming soon".

#### 3. What it should look like when done

1. The Support heading always shows. With no URL set it holds the line "Coming soon".
2. A set URL shows as a link that opens in a new tab, as CONT-114 built it; then the line is gone.

#### 4. How to do it

The section is always drawn; the line is drawn when the list of set URLs is empty. Same classes the neighbouring cards use.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Key: `aboutApp.support.comingSoon`. States: no URL set (the line); a URL set (its link).

#### 7. Tests

- `cont-139-support-coming-soon.test.tsx` — 2: the line shows with no URL; with both URLs set (module mocked), each link has `target="_blank"` and `rel="noopener noreferrer"` and the line is gone.
- `about-app.test.tsx` — the Support heading and the line show, no Patreon text.
- `about.spec.ts` — the Support heading and the line are visible at 360 px.

#### 8. Checked against the source

Nothing in the SPEC or an SRD is involved.

#### 9. Not in this ticket

- Setting the owner's URLs: CONT-184, after launch.

#### 10. Rake check

- No look in a component, no string literal: key and existing classes.
- No external request, no invented URL.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1146 files, no fixes; `pnpm typecheck` clean; `pnpm test` 280 files, 3246 passed, 0 failed, plus the speed project 2 passed; `pnpm e2e` 165 passed, 0 failed, 2.1 min.

**Replaces a decision of CONT-114:** CONT-114 §3 item 3 said the Support section is not drawn while no URL is set. It is now drawn, with "Coming soon". The owner's answer (2026-12-05): no Patreon yet, links after launch, frozen for now.

**Split:** the row's real work moved to CONT-184 in the new "After launch" section of `BACKLOG.md`, not cancelled.

**Written where it belongs:** `docs/design/BRIEF.md` Part 5 (row "P10 About screen, Support section"), `docs/CHANGELOG.md`.

**Found, not fixed:** nothing.

---

### CONT-111 A proficiency choice can offer a skill or a tool, and SRD 5.1 has Thieves' Cant

**Hat:** A choice's `from` can be a list of filters, and SRD 5.1's pack has the Thieves' Cant language
**Depends on:** CONT-30 (found it), CONT-90 (the schema slot, closed)
**Size:** S
**Screen:** No new screen: the existing choices panel lists the options
**SPEC:** §5.5 (grants), §6.1 (gathering); ADR 003, ADR 023

---

#### 1. Where the code lives

**Main files:** `packages/schema/src/grant.ts` (`chooseOf`, `givesAs`), `packages/engine/src/gather.ts` (`filtersOf`, `keysMatching`, `categoryOfPick`), `packages/system-5e/src/proficient-with.ts`, `packages/content/src/import/smallTypes.ts` (`LANGUAGES_BY_HAND`), `packages/content/mechanics/srd-2014/feature/{rogue-expertise-1,thieves-cant}.json`, `docs/adr/023-*.md`, `apps/web/public/schema/5e/pack.schema.json`.

#### 2. What is missing now

Measured on `ff812d5`: a choice's filter had one `type`, so SRD 5.1's Rogue Expertise offered skills only. The SRD text says "two of your skill proficiencies, or one of your skill proficiencies and your proficiency with thieves' tools". SRD 5.1's `5e-SRD-Languages.json` lists 16 languages, none of them Thieves' Cant (its Features file has the Rogue's `thieves-cant`, level 1), and the 2014 feature had no grant.

#### 3. What it should look like when done

1. A choice's `from` may be a list of 2 to 8 filters; it offers what any one of them finds. A filter's `givesAs` is the category its picks are given as.
2. A SRD 5.1 Rogue is offered its proficient skills and Thieves' Tools for Expertise. A picked skill is given as `skill` level 2, Thieves' Tools as `tool` level 2.
3. A tool the Rogue is not proficient with is used and warns `notAnOption`, as a skill is.
4. SRD 5.1's pack has the language `thieves-cant` (key `thievesCant`, the key SRD 5.2.1 uses) and the Rogue's Thieves' Cant feature gives it.
5. The owner's answer is in ADR 023.

#### 4. How to do it

`filtersOf(from)` reads `from` as one filter, a list of filters, or `undefined` for a list of keys. `keysMatching` and the entity branch match any filter, each with its own classes. `categoryOfPick` finds the first filter with `givesAs` that names the picked key's entry by type, key and tag (what the character is proficient with aside, so the category is known before the proficiencies are all gathered). `isProficientWith` reads a `toolKind` through the `tool` proficiencies, with the Expertise level 2. The language is one row of a table in the import, by ruleset, from the SRD text.

**Technical choices (ADR 002):**
- **`givesAs` on the filter, not a map on the grant:** the category follows the filter that found the pick, and nothing else about proficiency grants changes.
- **Thieves' Tools only:** the second filter names `keys: ["thievesTools"]`, as the SRD text says, not every tool the character has.
- **No stored-shape version bump:** a pack that uses a list of filters or `givesAs` is newer than an old app, but no stored value changes shape; as CONT-90's added field, it needs no `vN → vN+1` step.

#### 5. Stored data

Nothing stored changes: a new optional shape in a pack's entity, a new entity in the SRD 5.1 pack.

#### 6. What a person will see

A Rogue of SRD 5.1 at level 1 sees "Expertise" with its skills and Thieves' Tools, and Thieves' Cant among its languages.

#### 7. Tests

- `packages/content/test/engine-cont-111.test.ts` — 7, on the real built pack: builds with no problem; the options are the four skills and `thievesTools`; a skill and Thieves' Tools are given at level 2 in their own categories; two skills still take; a tool the Rogue lacks warns; the language is an entity; the Rogue gives it.
- `packages/schema/test/cont-111.test.ts` — 3: one filter and two pass; one, none and an empty filter fail; a count over a list of keys fails.
- Control values: the SRD text above, by hand.

#### 8. Checked against the source

- SRD 5.1 Rogue, Expertise (from the SRD's text as quoted above) and the `5e-database` feature `thieves-cant` (level 1, "During your rogue training you learned thieves' cant").
- `5e-SRD-Languages.json` of 2014: 16 entries, no Thieves' Cant. `5e-SRD-Languages.json` of 2024 has `thieves-cant`.
- Licence: SRD 5.1 text is CC-BY-4.0 (ADR 003); the owner approved the addition in the chat (ADR 023).

#### 9. Not in this ticket

- SRD 5.1's Druidic: CONT-84 (it cites ADR 023).
- The Bard's Expertise offers skills only in SRD 5.1: unchanged.
- SRD 5.2.1's Expertise: skills only: unchanged.

#### 10. Rake check

- The core names no game: `givesAs` is a category key; the tool and its type are in the module and the pack.
- Missing is not broken: a pick not offered warns and is used.
- Only open content: the language's name comes from SRD 5.1's text.
- Golden values: none changed. The two counts of the import tests (16 to 18 languages, with CONT-84's Druidic) are the pack's new entities, by ADR 023.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1148 files, no fixes; `pnpm typecheck` clean; `pnpm test` 282 files, 3256 passed, 0 failed, 60.3 s, plus the speed project 2 passed; `pnpm e2e` 165 passed, 0 failed, 2.0 min.

**Differences from the row:** the row asked for a `schemaVersion` bump with a migration; none was made (§4: no stored shape changes, as CONT-90). The existing CONT-30 test now expects Thieves' Tools among the Rogue's options in SRD 5.1.

**Published schema:** `pack.schema.json` regenerated.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

---

### CONT-185 A spell's school or class the entry's own pack lacks is named by another installed pack

**Hat:** Look a spell's school and class up in the other installed packs
**Depends on:** CONT-101
**Size:** M
**Screen:** Yes — the Library's Spells topic (CONT-43's boards; no new board, the text on the card, the window and the filter sheet is the same)
**SPEC:** §7.3, §8.2

---

#### 1. Where the code lives

**Main files:** `apps/web/src/library/list.ts` (new `lookupFor`), `pages/LibraryPage.tsx`, `library/windows/EntryWindow.tsx`. `topics/spells.ts` does not change: it already looks a key up in the entries it is given.

#### 2. What is missing now

CONT-101 named a school or class from the entry's own pack only; a key it lacked read `Missing: <key>`. A homebrew spell that says `evocation` in a pack with no schools showed "Missing: evocation" although SRD 5.1 is installed. The owner's answer (2026-12-05), to the question CONT-101 §9 left open: yes, look the key up in the other installed packs when the entry's own pack lacks it.

#### 3. What it should look like when done

1. A spell's school and class show the name from its own pack when that pack has the key.
2. When it does not, they show the name from another installed pack.
3. A key found in no pack still shows `Missing: <key>` and never throws (CLAUDE.md "Missing is not broken").
4. The same on the card, the window's type line, the school heading and both filters.

#### 4. How to do it

1. `lookupFor(pack)` in `list.ts`: the pack's own entries first, then the entries of every other pack in `installedPacks()`. Cached per pack and per installed list.
2. The page (card, filter sheet), `sectionsOf` / `narrowed` (headings, filtering) and the window pass `lookupFor(pack)` where they passed `pack.pack.entities`.
3. Technical choice (ADR 002): the topic's hooks keep their argument; the first match wins, so the own pack's name wins. Packs are tried in installed order; the entry's edition is not considered.

#### 5. Stored data

Nothing stored changes. No schema edit.

#### 6. What a person will see

The same texts as before for the built-in packs. A homebrew spell with a key only another pack holds shows that pack's name instead of `Missing: <key>`. No new English keys.

#### 7. Tests

- `apps/web/test/cont-185-spell-names-other-packs.test.ts` — two made-up installed packs: own name first, other pack's name, a class from another pack, and `Missing:` for a key in none.
- `cont-101-spell-names.test.ts` and `cont-43-spells.test.ts` — unchanged, still green.

#### 8. Checked against the source

Nothing to check.

#### 9. Not in this ticket

- Picking the copy of the same key by edition (a 2014 spell reading the 2014 school first). Both SRDs name their schools alike today.

#### 10. Rake check

- **Missing is not broken:** a key in no pack shows `Missing: <key>`.
- **No user-facing string literal in a component:** no text added.
- **No ruleset checks:** nothing reads the edition.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1148 files, no fixes; `pnpm typecheck` clean; `pnpm test` 281 files, 3249 passed, 0 failed, 73.1 s, then speed 2 passed; `pnpm e2e` 165 passed, 0 failed, 2.0 min.

**What it did:** `lookupFor` gives the topic the own pack's entries first, then every other installed pack's, so the first match is the own name. The hooks and `spells.ts` did not change.

**Differences from the row:** none.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-60 Every feature of levels 1 to 5 is mechanized or marked manual

**Hat:** A check over the built packs shows each feature without effects or a manual mark
**Depends on:** CONT-22 to 40 and every other mechanics row of phase 3 (all closed)
**Size:** S
**Screen:** No
**SPEC:** §6.8

---

#### 1. Where the code lives

**Main file:** `packages/content/test/cont-60-check.test.ts` — new. Eleven files in `packages/content/mechanics/` change (a `meta.manual` mark). `engine-cont-27.test.ts` and `engine-cont-150.test.ts` change by a few lines each.

#### 2. What is missing now

`mergeMechanics` marks every entity with no mechanics file `manual`, so no feature is left with nothing. Nothing checks the rest: a feature whose file holds only `activation` (a use label) has no number and no switch, and is not marked manual. Measured on the build from `.source` (5e-database `e6edf9a`): SRD 5.1 has 446 features, 321 manual, 125 with a file; SRD 5.2.1 has 305, 194 manual, 111 with a file. Of those with a file, 61 and 61 have no `effects`. 22 of them have no `grants` either, only a label.

#### 3. What it should look like when done

1. For both rulesets, `buildEntities` returns no problem.
2. No feature is without all of effects, grants, a use label and a manual mark.
3. Each feature that is not manual and has neither effects nor grants is in `LABEL_ONLY`, with an open BACKLOG row. The list and the build agree both ways.
4. Each mechanized entity (any type) is named by some test, or is in `UNTESTED` with an open row. The list and the build agree both ways.
5. A row that closes makes the check fail until it takes its ids out of the list.

#### 4. How to do it

Read the build with `buildEntities`. Classify each feature. Read all `*.test.ts(x)` once (this file excluded) and look for the id, `type/slug`, the slug, the slug without its last word, or `name.en`. Read the open rows from the BACKLOG table. For the 11 label-only features whose rules give neither a number nor a switch, add `"meta": { "manual": true }` to their file.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/cont-60-check.test.ts` — 8 tests, 4 per ruleset, as §3 lists.
- No golden value is touched.

#### 8. Checked against the source

Nothing to check. The rule is SPEC §6.8 item 4: what is not a number, a resource or a spell a feature gives stays text with `meta.manual: true`.

#### 9. Not in this ticket

- A number or a switch for the 10 label-only features: CONT-131, CONT-152, CONT-186, CONT-187, CONT-188.
- A test for each of the 33 entities no test names: CONT-189.
- The effect-less features that carry `grants` (40 of SRD 5.1, 55 of SRD 5.2.1) are accepted as mechanized by their grants (uses, proficiencies, spells, choices). They were not read one by one. Second Wind is one of them whose part is missing, and CONT-155 covers it.

#### 10. Rake check

- **Never change a golden value:** none changed.
- **Never lower the check:** the check demands more than the SPEC (every feature, not only levels 1 to 5), and two earlier tests changed only for the four ids this row marks manual.
- **No rules text without a license:** the test holds ids, no text.

#### 11. What came out of it

**Gate, 2026-12-05:** `pnpm lint` 1152 files, no fixes; `pnpm typecheck` clean; `pnpm test` 284 files, 3267 passed, 0 failed, 59.5 s, then speed 2 passed. `pnpm e2e` not run: `apps/web` is untouched.

**Measured:** 751 features checked (446 + 305), every level, so the levels 1 to 5 are inside it. 43 gaps shown: 10 label-only (CONT-131 one, CONT-152 two, CONT-186 four, CONT-187 two, CONT-188 one) and 33 mechanized entities no test names (CONT-189). 0 gaps with no row. 11 features got `meta.manual: true`: Turn Undead, Turn the Unholy, Fighting Style: Protection (two files), Flurry of Blows, Patient Defense, Giant Killer, Horde Breaker, Primeval Awareness, and Cunning Action in both rulesets.

**Differences from the row:** the row says levels 1 to 5; the check covers every feature of the build. The unit-test half of the row is a text search over the test files, and it counted 33 unnamed after counting the id, slug, family and name; it does not run the tests.

**Changed tests of other rows:** `engine-cont-150.test.ts` no longer demands "no manual mark" on the two Protection files; `engine-cont-27.test.ts` no longer demands it on Flurry of Blows and Patient Defense. Their other checks stand.

**Found, not fixed:** CONT-186 (damage a reaction takes off), CONT-187 (Preserve Life's pool), CONT-188 (Colossus Slayer), CONT-189 (33 untested entities).

**Changelog:** nothing for the changelog (no person can see the change).

---

### CONT-161 SRD 5.2.1's Two-Weapon Fighting feat adds the ability modifier to the off-hand attack's damage · XS

**Hat:** The feat `two-weapon-fighting` of SRD 5.2.1 offers the ability modifier on an off-hand attack's damage
**Where:** `packages/content/mechanics/srd-2024/feat/two-weapon-fighting.json`
**Depends on:** CONT-91 (found it), CONT-144 (situational effects)
**Screen:** No (a switch in the weapon damage roll dialog, as CONT-91's)

**What it should look like when done:**
1. A character with the feat is offered a situational `add` of `max(@abilities.<stat>.mod, 0)` on `damage.weapon.stat.str.bonus` and `.dex.bonus`. STR 16 gives 3, DEX 8 gives 0, DEX 14 gives 2.
2. No sheet number changes. The feat loses `meta.manual`.

**Tests:** `packages/content/test/engine-cont-161.test.ts` (4 tests); `engine-cont-37.test.ts` now counts the feat among the fifteen mechanized ones and two manual ones. Control numbers: modifiers worked by hand; the rule is the feat's text in the fetched 5e-database file: "you can add your ability modifier to the damage of that attack if you aren't already adding it to the damage" (extra attack with a Light weapon).

**What came out of it:** Gate, 2026-12-06: `pnpm lint` clean; `pnpm typecheck` clean; `pnpm test` 285 files, 3271 passed, 0 failed, 83.65 s (unit) and 2 passed (speed). No `apps/web` file changed, so no e2e. Differences from the row: none. Found, not fixed: nothing.

### CONT-163 The cast panel's hint for a granted spell says what the feature spends · XS

**Hat:** Word the cast panel's switch hint for each kind of granted spell
**Where:** `apps/web/src/sheet/panels/CastPanel.tsx`, `apps/web/src/locales/en/cast.json`
**Depends on:** CONT-87
**Screen:** No new screen; one line of text in the cast panel (`docs/design/mockups/` unchanged)

**What it should look like when done:**
1. A spell a feature gives at will (`cast: 'atWill'`): the hint under "Don't use a spell slot" reads "this feature gives the spell at will: it spends nothing".
2. A spell with `cast: 'pactSlot'`: "to spend one use of the feature that gives this spell, and one Pact slot".
3. A granted spell with uses of its own: the old text, "to spend one use of the feature that gives this spell".
4. A spell not given by a feature keeps "for a free cast from a feature or an item".

**Tests:** `apps/web/test/cast.test.tsx` (`CONT-163`) — three granted spells on a made-up feat, one per kind; control numbers: the texts above, taken from CONT-87's grant kinds.
**What came out of it:** see below.

**Gate, 2026-12-06:** `pnpm lint` 1152 files, no fixes; `pnpm typecheck` clean; `pnpm test` 284 files, 3270 passed, 0 failed, 80.9 s, then speed 2 passed; `pnpm e2e` 165 passed, 0 failed, 2.3 min.

**Differences from the row:** none. The hint reads the grant's `cast` from `system.spells(...).granted`, found by `part`. No screenshot: the change is one line of text, and the built-in packs hold no invocation that opens it, so the test uses a made-up feat.

**Found, not fixed:** nothing.

**Changelog:** one line.

### CONT-129 A starting-equipment item keeps the note the SRD prints after it

**Hat:** An option's item carries the source's note
**Depends on:** CONT-71
**Size:** S
**Screen:** No
**SPEC:** §3 (both SRDs), §5.7 (the published JSON Schema), §5.8 (migrations); ADR 003, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/system.ts` — changes: `startingOptionSchema`'s `items` entry gets an optional `note`; version 28 → 29.
- `packages/system-5e/src/character.ts`, `pack.ts` — the 28 → 29 step.
- `packages/content/src/import/startingEquipment.ts` — fills `note` from the source.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.

#### 2. What is missing now

Measured 2026-12-06 on 5e-database at `e6edf9a`: an item of a starting package is `{ id, qty }`; the source's `of.note` is dropped. Only the two 2024 backgrounds' Book carries a note.

#### 3. What it should look like when done

1. An option's `items` entry may say `note` (a non-empty string); the schema and the published JSON Schema accept it.
2. SRD 5.2.1's Acolyte Book has note "Prayers" and the Sage's Book "History"; no other item of either ruleset has one.
3. Version 28 → 29, a step for a character and for a pack, each tested.

#### 4. How to do it

Schema first, then the 28 → 29 steps, then the importer (`of.note` onto the item), then tests, then `pack-schema.test.ts --update`.

#### 5. Stored data

`FIFTH_EDITION_SCHEMA_VERSION` 28 → 29. The change is additive, so both steps return the file as it is. Tests: `character.test.ts`, "CONT-129".

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/system-5e/test/character.test.ts` — the two version steps.
- `packages/content/test/import-cont-71.test.ts` — the notes of both rulesets.
- Control numbers: measured from the source file by script (§8).

#### 8. Checked against the source

5e-database at `e6edf9a`, 2024 `Backgrounds`, read by script 2026-12-06: `of.note` is set on two items, `book` "Prayers" (Acolyte) and `book` "History" (Sage). 2014 and 2024 `Classes`: none. The row's earlier text named "Parchment (10 sheets)" too; in the source that is `count: 10` with no note, so it is already the quantity.

#### 9. Not in this ticket

- Showing the note on a screen: the creation wizard (phase 4).

#### 10. Rake check

- **A stored-shape change has a migration and its test:** §5.
- **Golden values:** no expected value changed; the fixtures' version number went 28 → 29.
- **No rules text in a test:** ids and one-word notes from the source.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` and `pnpm typecheck` clean; `pnpm test` 285 files, 3275 passed, 0 failed, 80.8 s, then speed 2 passed; line coverage 99.75 %. `pnpm e2e`: 165 passed, 0 failed, 2.2 min. The published `pack.schema.json` gained the `note` field and version 29.

**Differences from the row:** only the Book of two backgrounds has a note (§8); Parchment's "10 sheets" is its quantity.

**Found, not fixed:** nothing.

**Changelog:** nothing for the changelog; a person sees nothing yet.

---

### CONT-153 SRD 5.2.1's Druidic Warrior is two Druid cantrips the Ranger learns instead of a fighting style feat

**Hat:** The Ranger's Fighting Style file grants two Druid cantrips
**Depends on:** CONT-95
**Size:** S
**Screen:** No
**SPEC:** §5.5 (grants, choose)

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/srd-2024/feature/ranger-fighting-style.json` — changes: a second grant.
- Test: `packages/content/test/engine-cont-153.test.ts` — new.

#### 2. What is missing now

The Ranger's Fighting Style (SRD 5.2.1) had only the feat choice. A Ranger of level 2 had no cantrip choice.

#### 3. What it should look like when done

1. A Ranger of SRD 5.2.1 at level 2 has a pending choice `srd-2024:feature/ranger-fighting-style#druidic-warrior` of two, offering the eleven Druid cantrips; at level 1 none.
2. The grant is cast with Wisdom (`ability: wis`).
3. Two picks leave no pending choice and no warning, and both are granted spells.

#### 4. How to do it

The grant has the shape of Blessed Warrior (CONT-95): `kind: spell`, `classList: "druid"`, `level: 0`.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen. The Ranger's Features tab lists a second pending choice at level 2, Druidic Warrior.

#### 7. Tests

- `content/test/engine-cont-153.test.ts` (3): the build has no problem; eleven options at level 2, none at level 1; two picks give two granted spells and no pending choice.
- Control values: the Druid's level 0 spells in `5e-SRD-Spells.json` (5e-database e6edf9a): druidcraft, elementalism, guidance, mending, message, poison-spray, produce-flame, resistance, shillelagh, spare-the-dying, starry-wisp.

#### 8. Checked against the source

SRD 5.2.1, Ranger, Fighting Style, read from `5e-SRD-Features.json` `ranger-fighting-style`: "Instead of choosing one of those feats, you can choose the option below. Druidic Warrior. You learn two Druid cantrips of your choice ... The chosen cantrips count as Ranger spells for you, and Wisdom is your spellcasting ability for them."

#### 9. Not in this ticket

- "Instead of": the choice is offered beside the feat, as for Blessed Warrior: CONT-154.
- Replacing a cantrip at a Ranger level: editing the pick.

#### 10. Rake check

- Everything is data: class key, level and ability are in the file.
- Missing is not broken: no new code path.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` and `pnpm typecheck` clean; `pnpm test` 286 files, 3281 passed, 0 failed, 64.2 s. `pnpm e2e` not run: `apps/web` is untouched.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-174 The Druid's Nature's Ward and the Monk's Purity of Body give their immunities

**Hat:** Give two level 10 features their immunities
**Depends on:** CONT-96 (found it), CONT-39 (the poison pattern)
**Size:** S
**Screen:** No
**SPEC:** §5.4, §8.2

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/srd-2014/feature/natures-ward.json` and `purity-of-body.json` — new.
`packages/content/test/engine-cont-174.test.ts` — new.

#### 2. What is missing now

Both features had no mechanics file: a Monk or Land Druid of level 10 had no poison immunity on the sheet.

#### 3. What it should look like when done

1. Purity of Body at level 10: `defenses.immune.poison` 1, `defenses.conditionImmune.poisoned` 1, and a note "Immune to disease".
2. Nature's Ward at level 10: the same three, plus a note "Can't be charmed or frightened by elementals or fey".
3. At level 9 neither feature is held and both values are 0.

#### 4. How to do it

Copy the shape of the Periapt of Proof against Poison (CONT-39) for poison, and of Divine Health (CONT-96) for the disease note.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/engine-cont-174.test.ts` — the effects of each feature, and the values at levels 9 and 10.
- Control numbers from: the feature texts in 5e-database e6edf9a (SRD 5.1).

#### 8. Checked against the source

`5e-SRD-Features.json`, `natures-ward` (Druid, Land, level 10): "you can't be charmed or frightened by elementals or fey, and you are immune to poison and disease." `purity-of-body` (Monk, level 10): "immune to disease and poison."

#### 9. Not in this ticket

- The charmed and frightened immunity is a note, not a key: it holds only against elementals and fey.

#### 10. Rake check

- Everything is data: effects only, no code. Missing is not broken: no key is invented for disease.

#### 11. What came out of it

Both features work as in §3. The new test passes with 7 tests.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-152 A hit's effect has a path: Cunning Strike's save and condition, Uncanny Dodge's halving, Steady Aim's Speed 0

**Hat:** A feature's effect on a hit, or on a hit taken, has a path the sheet reads
**Depends on:** CONT-110 (found it), CONT-151, CONT-146 (`unless`)
**Size:** M
**Screen:** Yes — the Roll dialog's Situational chips (CONT-144's board) and the hit points pad (SHEET-40); BRIEF Part 5, P5, sheet 1; one new line each
**SPEC:** §5.4 (effects, `situational`), §6.1, §6.5

---

#### 1. Where the code lives

**Main files:** `packages/schema/src/effect.ts` (`with`, `onHit`), `packages/engine/src/effects.ts` (`with` in `activeEffects`), `packages/system-5e/src/hit-rider.ts` (new: `hit.dc.*`, `damage.taken.halve`, `halvedDamage`), `packages/system-5e/src/{attacks,sheet-roll,hit-points,sheet-hit-points,module,system,character,pack}.ts`, `apps/web/src/shared/RollDialog.tsx`, `apps/web/src/sheet/{roll.ts,panels/NumberPad.tsx}`, `apps/web/src/systems.ts`, locale keys in `roll.json` and `numberPad.json`. Mechanics: `srd-2024/feature/rogue-cunning-strike.json`, `rogue-steady-aim.json`, `rogue-uncanny-dodge.json`, `rogue-sneak-attack.json`, `srd-2014/feature/uncanny-dodge.json`, `sneak-attack.json`.

#### 2. What is missing now

CONT-110 gave Sneak Attack's dice and Cunning Strike's die cost a path. Cunning Strike's save and condition, Uncanny Dodge's halving and Steady Aim's Speed 0 had none: the two Uncanny Dodge files held `{ "activation": "reaction" }` (CONT-60's `LABEL_ONLY`), and Steady Aim's switch gave advantage only. Sneak Attack's melee chip targeted `damage.weapon.melee.dice`, so a longsword was offered it.

#### 3. What it should look like when done

1. Cunning Strike's Poison and Trip chips, switched on, add an "On a hit" line to the roll dialog: "Constitution saving throw, DC 12. A failed save: Poisoned." (Trip: Dexterity, Prone). Withdraw names its move in words. DC = 8 + Dexterity modifier + proficiency bonus, a number `hit.dc.cunningStrike` with a breakdown.
2. Uncanny Dodge (both SRDs, level 5) gives `damage.taken.halve` = 1; the hit points pad offers "Uncanny Dodge: halve this hit (reaction)"; on, 9 damage is 4 taken. Without the feature the switch is not offered and the request is ignored.
3. Steady Aim's one switch also makes `speed.all.mul` 0: Speed 0 with the switch on, the Speed back with it off, the breakdown naming Steady Aim.
4. Sneak Attack's melee dice are offered for a weapon with Finesse only (`damage.weapon.finesse.dice`); ranged unchanged.

#### 4. How to do it

Technical choices (ADR 002):
- **`with`**: the opposite of `unless`: an effect applies while another effect's switch is on. One switch then turns advantage and Speed 0 on together.
- **`onHit`** on a situational effect: `save` (ability key and the path of the DC), `condition` (key) and `text`. The DC is a number path, so it has a breakdown; `hitRiderSteps` gives each `hit.dc.<name>` an effect names a step, as `aimedBonusSteps` does.
- **Halving is the module's** (`applyDamage` with `halve`), before the defenses: the attack's damage is halved, then resistance applies. A hit of 1 halves to 0 and is refused (`halvedAway`).
- **A weapon property is a path of its own**: a weapon with Finesse offers `damage.weapon.finesse.dice` (`damagePropertyDicePath`), so no chip has to name a property in words. This also closes the gap CONT-165 records for Sneak Attack's Finesse; the reroll chip of Great Weapon Fighting is not changed.
- The condition and the move of a failed save are shown as words. No condition is applied to anyone: the sheet has no creature to apply it to.

#### 5. Stored data

`FIFTH_EDITION_SCHEMA_VERSION` 29 → 30. `with` and `onHit` are optional, so the characters' and the packs' steps return the file as it is. Tests: `packages/system-5e/test/character.test.ts` (both steps, the version, the "newer" refusals at 31). The pack JSON Schema is regenerated; golden characters changed only in `systemSchemaVersion`.

#### 6. What a person will see

The roll dialog, with a Cunning Strike chip on: a section "On a hit" under the chips, 360 wide. The hit points pad, in Damage mode: a switch "Uncanny Dodge: halve this hit (reaction)" and, with a number typed, "Halved, rounded down: 9 becomes 4." New keys: `roll` `onHit`, `riderSave`, `riderFail`; `numberPad` `halve`, `halved`. Screenshots from `roll-rider.spec.ts` sent in the chat.

#### 7. Tests

- `packages/content/test/engine-cont-152.test.ts` — 13, on the real built packs: the DC 12 (golden B: Dexterity 13 is +1, proficiency +3 at level 5 → 8 + 1 + 3), the riders of Poison, Trip and Withdraw, no DC at level 4 or in SRD 5.1; `damage.taken.halve` 1 at level 5 and 0 at level 4 in both SRDs; 9 damage takes 4 and the switch off takes 9; the pad's offer; the refusal at 1; Steady Aim's Speed; Sneak Attack on the finesse path and not on melee.
- `packages/schema/test/mechanics.test.ts` — `with` and `onHit` and their refusals.
- `packages/system-5e/test/character.test.ts` — the two version steps.
- `apps/web/test/roll.test.tsx` — `hitRiders` lists switched-on riders only.
- `apps/web/e2e/roll-rider.spec.ts` — 1: the dialog line "Constitution saving throw, DC 13" (golden B: Strength +3, proficiency +2) and the pad's 12 → 8 hit points, page 360 wide.
- `engine-cont-110.test.ts` moved to the finesse path; `cont-60-check.test.ts` lost the two Uncanny Dodge entries.

#### 8. Checked against the source

5e-database `e6edf9a`. SRD 5.2.1 Cunning Strike: "the DC equals 8 plus your Dexterity modifier and Proficiency Bonus"; Poison: Constitution save, Poisoned for 1 minute, a Poisoner's Kit; Trip: Dexterity save, Prone if Large or smaller; Withdraw: move up to half the Speed without Opportunity Attacks; each costs 1d6. Steady Aim: "your Speed is 0 until the end of the current turn" and "only if you haven't moved". Uncanny Dodge, both SRDs: halve the attack's damage (SRD 5.2.1: round down). Sneak Attack: a Finesse or a Ranged weapon.

#### 9. Not in this ticket

- Applying Poisoned or Prone to a creature, and Withdraw's move: the sheet has no target (CONT-156 owns the move).
- Steady Aim's "you did not move" check, and Improved Cunning Strike's second effect (level 11).
- Opening the DC's breakdown from the dialog: CONT-190.
- Deflect Missiles' and Slow Fall's reductions by a roll: CONT-186.

#### 10. Rake check

- Everything is data: the code names no feature; `hit.dc.*` and the halving are paths. Manual overrides win: the DC and the Speed are ordinary numbers an override replaces.
- No string literal in a component: five keys. No look in a component: existing `Switch`, `SwitchRow` and text styles.
- A stored-shape change has a migration: version 30 with tests. Golden values: untouched. Content: labels and numbers, short paraphrase, no SRD text copied.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 1161 files, no fixes; `pnpm typecheck` clean; `pnpm test` 288 files, 3305 passed, 0 failed, 59.2 s; `pnpm e2e` 166 passed, 0 failed, 1.9 min. No golden value changed (only their `systemSchemaVersion` field, 29 → 30). The checkout was a detached HEAD naming no development branch, so the push goes to `main` only.

**What differs from §3:** nothing in the behaviour. The built-in packs are not yet the full SRDs, so the e2e uses a made-up feat with the effects of the files.

**Found, not fixed:** CONT-190 (the DC in the dialog cannot open its breakdown). SRD 5.1's Hunter feature Superior Hunter's Defense (level 15) repeats Uncanny Dodge's text; it is beyond the mechanics' level 5 and has no row yet.

**Changelog:** one line.

---

---

### CONT-61 The built-in packs are the full SRDs

**Hat:** Put the full SRD 5.1 and SRD 5.2.1 built packs in `BUILT_IN_PACKS`
**Depends on:** CONT-16, CONT-60, ADR 003, ADR 024
**Size:** M
**Screen:** No new screen. The Library, Quick rules and Sources show the content; the boards are the existing ones
**SPEC:** §3, §5.7, §6.8; ADR 003 items 7 and Part B, ADR 024

---

#### 1. Where the code lives

**Main file:** `packages/content/src/build/packs.ts` — new: builds each pack (the SHEET-08 header plus `buildEntities`) and writes it as a file, one entity to a line.
`packages/content/built/srd-2014.json` and `srd-2024.json` — new, committed. `packages/content/src/index.ts` — `BUILT_IN_PACKS` is the two files; `FIXTURE_PACKS` and the mini-packs `srd2014`, `srd2024` stay. `apps/web/vite.config.ts`, `apps/web/playwright.config.ts`, `apps/web/e2e/real-packs.spec.ts` — the second build and the specs on the full packs. Golden keys: `characters-2024.ts`, `level-twenty.ts`, `gate.spec.ts`. `docs/adr/024-…` — the licence answer.

#### 2. What is missing now

`BUILT_IN_PACKS` is `[srd2014, srd2024]`, the mini-packs: 86 and 78 entities. The Library shows 2 spells and the Quick rules page says "No rules are installed yet." Measured on `main` at `0cd8018`: the build (CONT-16) makes 2058 and 2013 entities with 0 problems, and nothing writes them to a file.

#### 3. What it should look like when done

1. `BUILT_IN_PACKS` holds two files that open at the current versions, 2058 and 2013 entities, loading into one index with nothing refused or warned.
2. Each pack's license metadata and attribution text are what SHEET-09 wrote, word for word; both are `redistributable: true` (ADR 024).
3. A test fails when a file differs from a fresh build; `GRIMOIRE_WRITE_PACKS=1` rewrites the files.
4. The golden values do not change; on the full packs every non-zero number the fixtures give a golden character is the same, and golden B has no pending Origin feat (CONT-117 covered).
5. The size, the first frame and the offline start are measured with real commands (§11).

#### 4. How to do it

1. `packs.ts`: header from the mini-pack, entities from `buildEntities`, a problem fails; `packFileText` writes one entity to a line. Files are committed so the app's build needs no network; `built-packs.test.ts` compares them with a fresh build.
2. `index.ts` imports the two files; `BUILT_IN_PACKS` is them. The tests that count mini-pack entries pass `FIXTURE_PACKS` to `installBuiltInPacks`.
3. Rename the key `srd-2024:feature/versatile#feat` to `#origin-feat` in the golden characters (the key only), and give the mini-pack's Versatile the same part name.
4. The e2e specs that count list entries run on a second build with the mini-packs; `real-packs.spec.ts` runs on the public build.
5. Write ADR 024.

#### 5. Stored data

Nothing stored changes. The built packs are read at start; a person's characters name the same pack ids and entity ids.

#### 6. What a person will see

Not a new screen. The Library, Quick rules, Sources and the sheet read the full packs. Screenshots at 360×800 of the Quick rules topics, a topic window, a rule window, a spell window and the offline Library were sent in the chat.

#### 7. Tests

- `packages/content/test/built-packs.test.ts` — each file equals a fresh build.
- `packages/content/test/built-in.test.ts` — opens as it is, 2058 + 2013, license text, own entities only, one index with nothing refused.
- `packages/content/test/built-golden.test.ts` — golden A, B, B4, C 2014, C 2024 and D on the full packs; golden B has no pending `versatile` choice.
- `apps/web/e2e/real-packs.spec.ts` — 4 tests: the index rows 2058 and 2013, Sources counts 319 and 339 spells and a spell opens, Quick rules topic and rule windows, the full packs open offline.
- Control numbers from: the build's own counts (measured) and SPEC §6.7 golden values (unchanged).

#### 8. Checked against the source

- SRD 5.1 legal page (`SRD_CC_v5.1.pdf`, sha256 `2504d2a0abb0a4d491a939be4f17910a2dde0312570ab8d208080225ccf0a1f0`, page 1): CC-BY-4.0 only, the attribution the pack carries, "Please do not include any other attribution regarding Wizards". A search of the whole document for Open Game, OGL, Section 15 and 1.0a finds nothing. SRD 5.2.1: `srd-5.2.1/LICENSE.md` equals the pack's text.
- The OGL line is in the source repository's README only. ADR 024 records the owner's answer.

#### 9. Not in this ticket

- Rewriting the 32 e2e specs for the full packs: CONT-191. The first frame's cost: CONT-192. The OGL texts, if the owner gets them: CONT-193.
- CONT-117's row is closed by the next chat; this row covers its key rename.

#### 10. Rake check

- **Golden values:** none changed; only a part name in the golden characters' choices.
- **Licensing:** both packs keep the attribution text from the SRD legal pages; no pack with `redistributable: false`; no "D&D" or Wizards name added to the UI.
- **Ids stable:** the built ids equal the mini-pack ids (the golden tests find every entity they name).
- **Stored units, schema:** unchanged; no migration.

#### 11. What came out of it

**Gate, 2026-12-06 (after the rebase on CONT-152, 153, 161, 163, 174 and 129, which moved the schema to 30 and made the built files be written again):** `pnpm lint` 1166 files, no fixes; `pnpm typecheck` clean; `pnpm test` 290 files, 3315 passed, 0 failed, 90.0 s, then speed 2 passed; `pnpm e2e` 170 passed, 0 failed, 2.1 min (166 on the mini-pack build, 4 new on the full packs).

**Measured, same machine and commands, before → after** (`pnpm --filter @grimoire/web build`, `vite preview`, Chromium Pixel 7 at 360×800, 3 runs each, the page's first element in `#root` and the first contentful paint):
- `apps/web/dist`: 1,709,280 → 5,550,563 bytes. Main script: 1,102.17 kB (328.97 kB gzip) → 4,943.46 kB (1,063.59 kB gzip). Service worker precache: 22 entries, 1524.92 KiB → 5276.18 KiB. The packs' files: 2,216,946 and 1,916,174 bytes.
- First frame, first visit: root drawn at 221, 198, 231 ms → 626, 547, 520 ms (mean 217 → 564 ms); first contentful paint mean 204 → 509 ms.
- Second visit: root drawn mean 134 → 429 ms.
- Offline start (service worker, network off, reload): root drawn mean 134 → 420 ms; the page loads from the worker (`fromServiceWorker()` true in `real-packs.spec.ts`) and the library lists 319 and 339 spells offline.

**Differences from §3:** the first frame costs about 350 ms more on this machine (CONT-192). Workbox's 2 MiB file limit would have dropped the main script from the precache and the build refused; `maximumFileSizeToCacheInBytes` is 8 MiB and `json.stringify` is on.

**The licence:** ADR 024 records the owner's answer (she delegated the choice to the safe option). The OGL text she asked to honour is not in the publisher's SRD 5.1, so none was written; CONT-193 holds it open.

**CONT-117 covered:** the golden key `#feat` is `#origin-feat` in `characters-2024.ts`, `level-twenty.ts` and `gate.spec.ts` (keys only, no expected value); `built-golden.test.ts` shows golden B with no pending `versatile` choice. Golden B on the full packs still has three pending choices the mini-packs did not have: the Soldier's languages and two starting-equipment choices. The next chat closes CONT-117 with a note.

**Changed tests of other rows:** 17 files of `apps/web/test` pass `FIXTURE_PACKS` (they count mini-pack entries). `engine-cont-35/36/37` leave golden B's Origin feat pick out of their baseline (it now finds Alert, which added +2 to initiative they measure without). `built-in.test.ts` counts the full packs.

**Windows waiting for the built packs:** CONT-127's topic and rule windows, seen in a browser for the first time: they open on `quick-rules?topic=move` and `&rule=srd-2014:rule/movement-and-position`, screenshots sent. CONT-60's check reads the same build and still passes.

**Found, not fixed:** CONT-191 (32 specs on mini-pack counts; real packs add pending choices; the initiative formula and speed differ in two specs, causes not measured), CONT-192 (the first frame), CONT-193 (the OGL texts).

**Changelog:** one line.

---

### CONT-189 The 33 mechanized features no test names get a test of their own

**Hat:** Each mechanized feature CONT-60 found unnamed by any test gets a test with the SRD's values
**Depends on:** CONT-60 (found it)
**Size:** M
**Screen:** No
**SPEC:** §6.8

---

#### 1. Where the code lives

**Main file:** `packages/content/test/engine-cont-189.test.ts` — new. `packages/content/test/cont-60-check.test.ts` — `UNTESTED` is emptied.

#### 2. What is missing now

The check `has a test that names each mechanized entity, or an open row that writes it` listed 33 ids in `UNTESTED`, all owned by CONT-189: SRD 5.1's four Song of Rest dice, two Flexible Casting options and nine Eldritch Invocations; SRD 5.2.1's five Draconic Breath Weapons, five Draconic Resistances, five Giant Ancestry options and three Fiendish Legacy resistances.

#### 3. What it should look like when done

1. Each of the 33 ids is named by a test, and its expected values are read from the SRD text carried by the entity.
2. `UNTESTED` in `cont-60-check.test.ts` is empty, and the check passes in both directions.

#### 4. How to do it

One new test file over `buildEntities`, in `it.each` tables keyed by the full feature slug, so the CONT-60 check finds each id. No mechanic changes.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/content/test/engine-cont-189.test.ts` — Song of Rest (the `rest.shortBonusDie` effect reads `songOfRestDie`; the text names 1d6, 1d8 at 9, 1d10 at 13, 1d12 at 17); Flexible Casting (costs 2, 3, 5, 6, 7 for slots 1 to 5; slot to sorcery points); the nine invocations (spell, Charisma, at will, or once per long rest on a pact slot, Mire the Mind and Sign of Ill Omen needing Warlock 5); the five breath weapons (1d10 of the type, Proficiency Bonus uses, long rest); the five resistances; the five Giant Ancestry boons (Proficiency Bonus uses, activation, the numbers in the text); the three Fiendish Legacy resistances.

#### 8. Checked against the source

5e-database `e6edf9a` for SRD 5.1; the SRD 5.2.1 text carried by the built entities. Every expected value is the entity's own SRD text.

#### 9. Not in this ticket

- A compute run of each feature on a character: the shapes are covered by the engine's own tests (CONT-79 for Song of Rest's die).

#### 10. Rake check

Test only. No golden value changed. No rules text copied into a test beyond short phrases from the SRD used as match strings.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 1167 files, no fixes; `pnpm typecheck` clean; `pnpm test` 291 files, 3350 passed, 0 failed, 82.7 s; `pnpm e2e` not run (`apps/web` untouched).

**What differs from §3:** the four Song of Rest entities share one effect (the die comes from the class table), so the test shows the same effect for each and the text's four steps.

**Found, not fixed:** nothing.

**Changelog:** none (no visible change).

---

### CONT-188 Colossus Slayer adds 1d8 to a hit on a creature below its hit point maximum, once a turn

**Hat:** Colossus Slayer gives a weapon hit its extra 1d8 chip
**Depends on:** CONT-151, CONT-60 (found it)
**Size:** S
**Screen:** No — the chip is the existing Situational chip of the roll dialog (CONT-144's board); no component changes.
**SPEC:** §5.4 (effects, `situational`)

---

#### 1. Where the code lives

**Main files:** `packages/content/mechanics/srd-2014/feature/hunters-prey-colossus-slayer.json`, `packages/content/test/engine-cont-188.test.ts`, `packages/content/test/cont-60-check.test.ts`.

#### 2. What is missing now

Colossus Slayer carried only its use label (`oncePerTurn`), so a Hunter's damage roll offered no chip.

#### 3. What it must do

1. A Hunter of SRD 5.1 who picked Colossus Slayer is offered "Colossus Slayer", 1d8, on a melee and on a ranged weapon damage roll.
2. The chip's line says when it applies: on a weapon hit against a creature below its hit point maximum.
3. A Hunter who picked another Hunter's Prey option is offered nothing.

#### 4. How to do it

Two situational `add` effects on `damage.weapon.melee.dice` and `damage.weapon.ranged.dice`, the same shape as Sneak Attack's (CONT-110). The sheet has no target creature, so the condition is words in the chip's line, as CONT-152 does for Sneak Attack's advantage. The once-a-turn limit stays the use label. No code, no schema change.

#### 5. Stored data

No change.

#### 6. What a person will see

The roll dialog of a weapon's damage lists a Colossus Slayer switch with 1d8.

#### 7. Tests

- `packages/content/test/engine-cont-188.test.ts` — 4, on the real built pack: builds with no problem; melee and ranged each offer 1d8 with the line; no chip when the pick is not Colossus Slayer.
- `cont-60-check.test.ts` lost the CONT-188 entry of `LABEL_ONLY`.

#### 8. Checked against the source

5e-database `e6edf9a`, Hunter's Prey: Colossus Slayer: "the creature takes an extra 1d8 damage if it's below its hit point maximum. You can deal this extra damage only once per turn."

#### 9. Not in this ticket

- Checking the target's hit points: the sheet has no target.

#### 10. Rake check

Everything is data; no string literal in a component (no component touched); no look written; golden values untouched; short paraphrase of the SRD.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 1162 files, clean; `pnpm typecheck` clean; `pnpm test` 292 files, 3354 passed, 0 failed, 84.5 s. `pnpm e2e` 170 passed, 0 failed, 2.0 min (the built pack file changed).

**What differs from §3:** nothing.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-117 The golden characters' Versatile pick uses the real import's part name

**Hat:** Golden B's Origin feat key matches the real import
**Depends on:** CONT-36 (found it), CONT-61 (covered it)
**Size:** XS
**Screen:** No
**SPEC:** §6.7

---

#### 11. What came out of it

**Covered by CONT-61, commit 70ec1cf.** No code changed in this chat. Verified by reading: `characters-2024.ts:34`, `level-twenty.ts:125` and `gate.spec.ts:84` use `srd-2024:feature/versatile#origin-feat`; `#feat` remains only on the Fighting Style keys, which the real import names that way. `characters-mixed.ts` carries no Versatile key.

**Gate, 2026-12-06:** `pnpm lint` clean; `pnpm typecheck` clean; `pnpm test` 292 files, 3354 passed, 0 failed, 128.6 s (after `pnpm fetch-source`, which the content tests read). `pnpm e2e` not run: `apps/web` is untouched. `built-golden.test.ts` (CONT-117 case) passes: golden B has no pending `versatile` choice on the built packs and 3 pending choices in all.

**Golden values:** untouched.

**The 3 pending choices** (Soldier's languages, two starting-equipment choices) are already CONT-191's: it holds the owner's decision on the create form's gear step. No new row.

**Found, not fixed:** nothing.

**Changelog:** none; nothing a person sees.

---

### CONT-156 A feature lets the character move without provoking: Tactical Shift and Remarkable Athlete's half-Speed move

**Hat:** The move without provoking opportunity attacks is a computed sheet number
**Depends on:** CONT-97 (found it), CONT-26 (the Fighter's files), CONT-61 (the built packs)
**Size:** S
**Screen:** No (the number has a breakdown; showing it is CONT-199)
**SPEC:** §5.4 (effects), §6.1 (breakdown); ADR 002

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/combat.ts` (`SHIFT_GRANT_PATH`, `SHIFT_PATH`, `shiftOf`).
- `packages/content/mechanics/srd-2024/feature/fighter-tactical-shift.json` (new), `champion-remarkable-athlete.json` (edited), `packages/content/built/srd-2024.json` (written again), `apps/web/src/locales/en/breakdown.json` (labels).
- Test: `packages/content/test/engine-cont-156.test.ts` (new).

#### 2. What is missing now

Tactical Shift had text only and `meta.manual`; Remarkable Athlete had only its two advantages. No sheet number was the move.

#### 3. What it should look like when done

1. `speed.shift` is 0 until a feature adds to `speed.shift.grant`, then half `speed.walk`, rounded down, with a breakdown (the walking speed, then the halving).
2. Tactical Shift (Fighter 5) and Remarkable Athlete (Champion 3) each add 1 to the grant.

#### 4. How to do it

Technical choices (ADR 002):
- **A derived number, not a roll or a note.** The two features say "up to half your Speed", which is a number that follows the Speed, so it belongs in `Computed` with a breakdown.
- **The conditions (after Second Wind; after a critical hit) are not modelled.** The number is what the character may move when the condition holds.
- No schema change, no migration.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Nothing new on the screen yet: the number is in the breakdown only (CONT-199 shows it).

#### 7. Tests

- `engine-cont-156.test.ts` (4): builds with no problem and both features mechanized; 0 at Fighter 4, 15 at Fighter 5 (Speed 30); 0 at Fighter 3 and 15 for a Champion 3; Speed 25 by override gives 12.
- Control values: SRD text "move up to half your Speed"; 30 / 2 = 15 and 25 / 2 = 12.5 → 12 worked by hand.

#### 8. Checked against the source

SRD 5.2.1 Tactical Shift: "you can move up to half your Speed without provoking Opportunity Attacks." Remarkable Athlete: "immediately after you score a Critical Hit, you can move up to half your Speed without provoking Opportunity Attacks." Read from the built pack's text.

#### 9. Not in this ticket

- Showing the number on the sheet: CONT-199.

#### 10. Risks

None found.

#### 11. What was learned

**Done:** 1 source file edited, 2 mechanics files, the built pack written again, 1 locale file, 1 new test file.

**Gate, 2026-12-06:** `pnpm lint` 1217 files, no fixes; `pnpm typecheck` clean; `pnpm test` 298 files, 3400 passed, 0 failed, 94.05 s, then speed 2 passed; `pnpm e2e` 172 passed, 0 failed, 2.1 m.

**Found, not fixed:** CONT-199 (no screen shows `speed.shift`).

**Changelog:** none; no person can see the change yet.

---

### CONT-155 A feature's use heals: Second Wind rolls 1d10 plus the Fighter level and the hit points come back

**Hat:** A feature's heal is data, and the Features tab's use button rolls it and applies it
**Depends on:** CONT-97 (the split), CONT-26 (the Fighter's files), CONT-61 (the built packs)
**Size:** M
**Screen:** Yes, one new button on the Features tab (no new layout)
**SPEC:** §5.4 (effects), §6.8 (mechanics); ADR 002

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/feature-heal.ts` (new: `healPath`, `featureHealOf`, `healFormula`), `packages/system-5e/src/index.ts`, `apps/web/src/systems.ts`, `apps/web/src/sheet/sections/FeatureList.tsx` (`Uses`), `apps/web/src/locales/en/features.json`, `packages/content/mechanics/srd-2024/feature/fighter-second-wind.json`, `packages/content/mechanics/srd-2014/feature/second-wind.json`, `packages/content/built/*.json` (written again).
- `packages/content/test/engine-cont-155.test.ts` (new), `apps/web/test/features.test.tsx` and `apps/web/e2e/real-packs.spec.ts` (updated).

#### 2. What is missing now

Measured on `2895958`: Second Wind had only its uses. Spending one changed the count and nothing else; the hit points came back by hand.

#### 3. What it should look like when done

1. Second Wind (both SRDs) has two effects on `heal.secondWind`: `1d10` and `@classes.fighter.level`.
2. The Features tab shows "Use and heal 1d10 + N" beside the use button of a resource that has such effects.
3. One press rolls the dice (the roll is logged), spends one use, and applies the total as healing, never past the maximum.

#### 4. How to do it

Technical choices (ADR 002):
- **The heal is situational effects on `heal.<resource>`**, a path no sheet number reads and no roll offers. No schema change, so no version bump and no migration.
- **Dice and numbers are separate effects**: a value with dice is rolled, any other is read from the sheet and summed. `featureHealOf` skips dormant and suppressed effects, as the roll dialog does.
- **Two changes, each with its Undo**: the spent use, then the healing. A character at the maximum still spends the use; the healing refusal is not an error.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

On the Features tab of a Fighter, under Second Wind's uses: a button "Use and heal 1d10 + 1" (the number is the Fighter level) and, after it, "Healed N hit points".

#### 7. Tests

- `engine-cont-155.test.ts` — 5: the build has no problem; the formula is `1d10 + level` at levels 1, 5 and 11 (2024) and 4 (2014); a resource with no heal has none; no `heal.` path enters the sheet's numbers.
- `features.test.tsx` — 1: the button text on golden B.
- `real-packs.spec.ts` — 1: from 1 hit point, the press spends one use and the hit points reach at least 3.
- Expected values come from the SRD words (§8).

#### 8. Checked against the source

- SRD 5.1 Second Wind: "you can use a bonus action to regain hit points equal to 1d10 + your fighter level."
- SRD 5.2.1 Second Wind: "As a Bonus Action, you can use it to regain Hit Points equal to 1d10 plus your Fighter level." Both read from the fetched source's feature text.
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- "I roll myself" typed faces for this button: CONT-194.
- Tactical Shift's and Remarkable Athlete's move: CONT-156.

#### 10. Risks

None found.

#### 11. What was learned

**Done:** 1 new source file, 6 edited, 1 new test file, the two built packs written again. The e2e is in `real-packs.spec.ts`: the other specs run on the mini-packs, which have no heal effects (they stay fixtures, CONT-61).

**Gate, 2026-12-06:** `pnpm lint` 1170 files, no fixes; `pnpm typecheck` clean; `pnpm test` 293 files, 3360 passed, 0 failed, 89.8 s; `pnpm e2e` 171 passed, 0 failed, 2.1 m.

**Found, not fixed:** CONT-194 ("I roll myself" is not honoured by the button).

**Changelog:** one line.

---

### CONT-172 The Druid's Primal Order is a choice between two bundles

**Hat:** Primal Order's two bundles
**Depends on:** CONT-77
**Size:** S
**Screen:** No
**SPEC:** §5.7, §6.8

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/classes.ts` — changes: `BUNDLES` gets the entry `druid-primal-order`.
`packages/content/mechanics/srd-2024/feature/druid-primal-order-magician.json` and `druid-primal-order-warden.json` — new. `packages/content/built/srd-2024.json` — written again.

#### 2. What is missing now

`srd-2024:feature/druid-primal-order` is one feature with no choice: the sheet asks for nothing and gives nothing from it. The pack has 2013 entities in 2024.

#### 3. What it should look like when done

1. The feature offers a one-of choice `order` between `druid-primal-order-magician` and `druid-primal-order-warden`, each an entity holding its SRD sentences.
2. Warden grants Martial weapons and Medium armor proficiency.
3. Magician grants one Druid cantrip (cast with Wisdom) and adds max(1, Wisdom modifier) to Arcana and Nature.
4. The 2024 pack has 2015 entities.

#### 4. How to do it

Add the entry to `BUNDLES` (same shape as Divine Order), write the two mechanics files after the Divine Order ones, write the built packs again, update the measured counts.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

A level 1 Druid of SRD 5.2.1 is asked to pick Magician or Warden on the Features tab.

#### 7. Tests

- `packages/content/test/engine-cont-172.test.ts` — 5, on the real built pack: builds with no problem; the choice is pending until picked; Warden's proficiencies with their source parts; Magician's cantrip list (the eleven Druid cantrips) and pick; Magician's bonus at Wisdom 8, 12 and 18, on Arcana and Nature only.
- `import-counts.test.ts`, `built-in.test.ts`, `apps/web/test/packs.test.ts`, `apps/web/e2e/real-packs.spec.ts`: 2013 became 2015.

#### 8. Checked against the source

5e-database `e6edf9a`, `druid-primal-order`: "Magician. You know one extra cantrip from the Druid spell list. In addition ... a bonus to your Intelligence (Arcana or Nature) checks. The bonus equals your Wisdom modifier (minimum bonus of +1). Warden. ... proficiency with Martial weapons and training with Medium armor." The cantrips are the eleven Druid level 0 spells of `5e-SRD-Spells.json`.

#### 9. Not in this ticket

Nothing.

#### 10. Rake check

Everything is data; no component touched; golden values untouched; short paraphrase of the SRD.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 1173 files, clean; `pnpm typecheck` clean; `pnpm test` 294 files, 3365 passed, 0 failed, 84.4 s. `pnpm e2e` 170 passed, 0 failed, 2.0 min (run before the last rebase, which changed no built pack).

**What differs from §3:** nothing.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-182 The other magic weapons and armors that name a base item take the base the person picks

**Hat:** The magic weapons and armors that name their base in words take the base picked
**Depends on:** CONT-121 (`magic.base`, the row's `base`)
**Size:** S
**Screen:** No — the Gear tab's pick (CONT-121) already offers the items an item may be.
**SPEC:** §5.3 (item), §6.8 (mechanics); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/srd-2014/item/` (18 new files) and `srd-2024/item/` (19 new files): each gives the item its `key`, its `magic.bonus` and its `magic.base`.
- `packages/content/built/srd-2014.json`, `srd-2024.json` — written again.
- `packages/content/test/engine-cont-182.test.ts` — new; `engine-cont-121.test.ts` — one line (the item it used as "still manual").

#### 2. What is missing now

Measured on `1d881d0` after `pnpm fetch-source`: in both SRDs these items are `gear` with `meta.manual: true`, so a character who carries one has no attack or no armor class from it: Dancing Sword, Defender, Dragon Slayer, Giant Slayer, Holy Avenger, Luck Blade, Nine Lives Stealer, the Swords of Life Stealing, Sharpness and Wounding, Berserker Axe, Vicious Weapon, Adamantine Armor, Armor of Resistance, Armor of Vulnerability, Armor of Invulnerability, Demon Armor, Plate Armor of Etherealness, and in SRD 5.2.1 Weapon of Warning.

#### 3. What it should look like when done

1. Each of those items has `magic.base` with the SRD's own list of bases (§8), and its bonus where the SRD gives one: Defender +3, Dragon Slayer +1, Giant Slayer +1, Holy Avenger +3, Luck Blade +1, Nine Lives Stealer +2, Berserker Axe +1, Demon Armor +1.
2. A row of one of them with a base that is in the list has the attack or the armor class of the base plus the bonus; a base outside the list warns `baseNeeded` (CONT-121).
3. SRD 5.2.1's Armor of Invulnerability gives resistance to bludgeoning, piercing and slashing damage.
4. The quality gate is green.

#### 4. How to do it

One file for each item and ruleset, in the shape CONT-121 set. No code and no schema change.

**Technical choices (ADR 002):**
- **The words of the SRD are the lists**, as in CONT-121. SRD 5.1's "any sword" is the five swords, "any axe" the battleaxe, greataxe and handaxe, and Adamantine Armor's "medium or heavy, but not hide" the eight armors left.
- **Mithral Armor stays manual.** It takes away the Strength requirement and the stealth disadvantage of its base, and a base block would keep both: a wrong number, not a missing one.
- **The rows with no number stay manual**: the families' own rows (Weapon, Armor, Shield, Ammunition "+1, +2, or +3"), whose bonus is the rarity's, and the +1 to +3 rows already done.

#### 5. Stored data

No change. Module version stays 27.

#### 6. What a person will see

The Gear tab's "Base item" pick (CONT-121) on these 37 items, and their attacks and armor class on the Combat tab.

#### 7. Tests

- `engine-cont-182.test.ts` — 12, on the real built entities: the build, the lists of the SRD's words, the bonus of each weapon on golden A (STR +1, not trained with martial weapons) and golden B (STR +3, DEX +1, proficiency +2), the refusals, the armors on both goldens (plate 18 + 1 = 19 on golden A; leather 11 + 1 + 1 + 1 = 14 and plate 18 + 1 + 1 = 20 on golden B), the three resistances.
- Mutation: with SRD 5.2.1's Defender file taken away, 4 of the 12 fail.
- Changed: `engine-cont-121.test.ts` named SRD 5.1's Sword of Sharpness as the item "with no number, still manual"; it now names Mithral Armor.

#### 8. Checked against the source

`5e-SRD-Magic-Items.json` of both rulesets, at the pinned commit `e6edf9a`: the bracket of each item's first line ("Weapon (any sword)", "Weapon (any axe or sword)", "Weapon (any sword that deals slashing damage)", "Armor (medium or heavy, but not hide)", "Armor (plate)"; in SRD 5.2.1 the named lists, "Any Melee Weapon", "Any Simple or Martial", "Any Light, Medium, or Heavy", "Half Plate Armor or Plate Armor"), and the bonus in each text. `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Shield +N, Shield of Missile Attraction and Ammunition +N: `magic.base` takes only `weapon` and `armor`, so they need a schema change (CONT-195).
- Mithral Armor, whose effect has no place to go yet (CONT-196).
- The parts of these items that are not a number on the sheet: Defender's move of the bonus to armor class, Holy Avenger's and Dragon Slayer's extra dice and Holy Avenger's aura, Luck Blade's +1 to saving throws, Berserker Axe's hit points, Demon Armor's Abyssal and claws, the extra damage and charges of the others, Armor of Resistance's and Vulnerability's damage types, Armor of Invulnerability of SRD 5.1 ("nonmagical damage"). As CONT-39 §9 left conditional damage.
- The families' own rows ("Weapon", "Armor" and the like, whose bonus is the rarity's): no number to give; the +1 to +3 rows are the items.

#### 10. Rake check

- **Everything is data:** only files; no key in code.
- **Missing is not broken:** a wrong base warns and the item counts as `gear`.
- **Stored-shape change:** none.
- **Golden values:** no expected value changed.
- **The core names no game:** nothing outside `packages/content`.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 1211 files, no fixes; `pnpm typecheck` clean; `pnpm test` 295 files, 3377 passed, 0 failed, 87.1 s, plus the speed project 2 passed, 0 failed; `pnpm e2e` not run, since `apps/web` is not touched.

**Differences from §3:** none.

**Found, not fixed:** Shield +N and Ammunition +N need the schema (CONT-195); Mithral Armor needs an effect on a base's numbers (CONT-196).

**Changelog:** one line.

---

---

### CONT-186 A reaction takes a number off the damage the character takes (Deflect Missiles, Deflect Attacks, Slow Fall)

**Hat:** A reduction of the damage taken is data the hit points pad rolls
**Depends on:** CONT-152 (the pad's reaction switch), CONT-155 (a feature's roll as situational effects)
**Size:** S
**Screen:** Yes, one more row on the Damage pad (no new layout)
**SPEC:** §5.4 (effects), §6.8 (mechanics); ADR 002
### CONT-176 The Circle of the Land's lands give their spells of Druid levels 7 and 9, and Natural Recovery reads the prepared circle spells

**Hat:** The land tables run to Druid level 9, and Natural Recovery has its use
**Depends on:** CONT-83
**Size:** S
**Screen:** No
**SPEC:** §5.5 (grants), §6.8 (mechanics); ADR 003

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/damage-reduce.ts` (new), `packages/system-5e/src/hit-points.ts` (`DamageAsk.reduce`, `DamageOutcome.reduced`, refusal `reducedAway`), `apps/web/src/sheet/panels/NumberPad.tsx`, `apps/web/src/systems.ts`, `apps/web/src/locales/en/numberPad.json`.
- Mechanics: `deflect-missiles.json`, `slow-fall.json` (SRD 5.1), `monk-deflect-attacks.json`, `monk-slow-fall.json` (SRD 5.2.1); the two built packs are written again.
- Tests: `packages/content/test/engine-cont-186.test.ts` (new), `apps/web/e2e/roll-rider.spec.ts`, `packages/content/test/cont-60-check.test.ts` (the four ids leave `LABEL_ONLY`).
- No schema edit.

#### 2. What is missing now

The four features carried only `activation: reaction`. No path said "damage taken is reduced by", and the pad could only halve a hit (Uncanny Dodge).

#### 3. What it should look like when done

1. A Monk of level 3 or more has a reduction `deflect` of `1d10 + Dexterity modifier + Monk level`; at level 4 or more also `slowFall` of five times the Monk level. Level 2 has neither.
2. The Damage pad shows one button for each reduction; it rolls the formula, logs the roll, and takes the total off the typed damage before the halving and the defenses.
3. A line says "Reduced by N: A becomes B." A reduction that leaves 0 is refused (`reducedAway`).
4. No sheet number changes.

#### 4. How to do it

Technical choices (ADR 002):
- **Situational `add` effects on `damage.taken.reduce.<key>`, as CONT-155's `heal.<resource>`.** One `<key>` is one reduction the person chooses on its own; no schema change.
- **The pad rolls, the action stays pure.** The roll happens in the pad; `applyDamage` takes the total as `ask.reduce`.
- **Reduction first, then the halving, then the defenses.** The SRDs do not order a reaction that reduces and one that halves; this order is the plain reading and is one place (`applyDamage`).
- **Slow Fall is offered on every hit.** The pad has no fall damage type; the person uses it for a fall.
`packages/content/mechanics/srd-2024/feature/land-circle-of-the-land-spells-{arid,polar,temperate,tropical}.json` (two grants added each), `land-natural-recovery.json` (new), `packages/content/test/engine-cont-176.test.ts` (new), `packages/content/built/srd-2024.json` (rebuilt).

#### 2. What is missing now

Measured on `f2e0ec9`: each land file has grants for levels 3 and 5 only; `srd-2024:feature/land-natural-recovery` is text only.

#### 3. What it should look like when done

1. Each land has an `alwaysPrepared` spell grant at Druid level 7 and at level 9.
2. At Druid level 6 the sheet has a Natural Recovery resource, one use, back on a Long Rest.

#### 4. How to do it

Two more `spell` grants per land file, as CONT-83 wrote levels 3 and 5. Natural Recovery is a `resource` grant, the shape the 2014 file `natural-recovery.json` already uses. No schema change.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

On the Damage pad of a Monk: "Deflect Missiles: roll 1d10 + 6 and take it off" (and the same for Slow Fall); after a roll, "Reduced by N" with Clear, and the summary line shows the hit points after the reduction. Screenshot at 360 wide: `reduce.png` of the e2e (scroll width 360).

#### 7. Tests

- `engine-cont-186.test.ts` — 10, five for each SRD: the formula, five times the level, nothing at level 2 and no sheet number, the reduction applied, a reduction to 0 refused.
- `roll-rider.spec.ts` — the pad rolls a reduction of 4 off 9 damage: 12/12 → 7/12.
- Expected values come from the SRD words (§8) and the character's own Dexterity modifier, not from a run.

#### 8. Checked against the source

- SRD 5.1 Deflect Missiles (level 3): "the damage you take from the attack is reduced by 1d10 + your Dexterity modifier + your monk level." Slow Fall (level 4): "reduce any falling damage you take by an amount equal to five times your monk level."
- SRD 5.2.1 Deflect Attacks: "The reduction equals 1d10 plus your Dexterity modifier and Monk level." Slow Fall: "reduce any damage you take from the fall by an amount equal to five times your Monk level."
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Catching the missile and the Focus Point redirect: not mechanized; they stay text.
- Limiting Deflect to ranged attacks (SRD 5.1) or to a damage type (SRD 5.2.1): the pad does not know the attack.

#### 10. Rake check

Pure engine (no UI import); every string through i18next; no look in a component beyond the existing `Part` tokens; no rules text beyond the SRD.

#### 11. What came out of it

**Done:** as §3. 4 mechanics files, 1 new engine file, pad row, 1 test file, 1 e2e.

**Gate, 2026-12-06:** `pnpm lint` clean (2 warnings, also on main); `pnpm typecheck` clean; `pnpm test` 296 files, 3387 passed, 0 failed, 87.3 s; `pnpm e2e` 172 passed, 0 failed, 2.0 m.

**Found, not fixed:** nothing.

**Changelog:** one line.
The built SRD 5.2.1 pack carries it; no screen changes.

#### 7. Tests

`engine-cont-176.test.ts`, 6: the build is clean and mechanizes the feature; for each land its level 7 spell is absent at 5, present at 7, its level 9 spell present only from 9; the resource is absent at level 5 and present once at level 6.

#### 8. Checked against the source

5e-bits/5e-srd-api at `e6edf9a`, `2024/5e-SRD-Features.json`, `land-circle-of-the-land-spells`, `land-natural-recovery`, read 2026-12-06. Level 7 / level 9: Arid Blight / Wall of Stone. Polar Ice Storm / Cone of Cold. Temperate Freedom of Movement / Tree Stride. Tropical Polymorph / Insect Plague. The SRD gives one spell per land at each of the two levels; the backlog note listed more, and the SRD text won. `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- The cast without a slot: no grant can say "cast one prepared spell without a slot" yet, so Natural Recovery is a counted use only. Short Rest slot recovery is not modelled either. New row CONT-197.

#### 10. Rake check

No golden value changed. Nothing hardcoded. Only open content (SRD 5.2.1, CC-BY-4.0).

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 1215 files, no fixes; `pnpm typecheck` clean; `pnpm test` 297 files, 3393 passed, 0 failed, 92.7 s (speed project: 2 passed). No `pnpm e2e`: `apps/web` is not touched. No golden value moved.

**Differences from the row:** Natural Recovery does not yet read the prepared circle spells (see §9).

**Found, not fixed:** CONT-197.

**Changelog:** nothing.


### CONT-165 A roll record keeps the faces a reroll replaced, and a switch is offered only for a weapon with the property it names

**Hat:** A rolled term lists the faces a reroll replaced, and a reroll path names a weapon property
**Depends on:** CONT-150 (the reroll), CONT-152 (the property path for dice)
**Size:** M
**Screen:** No — the roll dialog is unchanged; the log's record gains data
**SPEC:** §5.4 (`situational`), §6.5

---

#### 1. Where the code lives

**Main files:** `packages/schema/src/roll.ts` (`replaced` on a rolled term, `ROLL_LOG_SCHEMA_VERSION` 1 → 2), `packages/system-5e/src/{attacks,sheet-roll}.ts` (`damageRerollPath(kind, property)`), `apps/web/src/sheet/roll.ts` (`Rerolls.dice`, `withReplaced`), `apps/web/src/shared/RollDialog.tsx`. Mechanics: `srd-2014/feature/fighter-fighting-style-great-weapon-fighting.json` and `fighting-style-great-weapon-fighting.json`; both built packs rewritten.

#### 2. What is missing now

CONT-150 rerolled low dice but the roll record held only the new faces. Its chip said "two-handed or versatile" in words and targeted every melee weapon, so a dagger was offered it.

#### 3. What it should look like when done

1. A damage roll with a reroll switched on keeps, on the term, each die that was rolled again and the face it showed first: `replaced: [{ die, face }]`.
2. Great Weapon Fighting's switch is offered to a melee weapon with the `twoHanded` property or with `versatile`, and to no other.

#### 4. How to do it

Technical choices (ADR 002):
- **`replaced` is optional** on a rolled term, so a version 1 row is already a version 2 row: the roll log's step 1 → 2 returns the file as it is.
- **The engine is not changed.** The dialog's `rerollingDie` notes which die (by order asked) it rolled again; `withReplaced` writes them into the record's first entry, term by term.
- **A reroll path may name a property**: `damage.weapon.<kind>.<property>.reroll`. A weapon offers the paths of its own properties, as it does for `damagePropertyDicePath`. The path without a property stays.
- The two properties are two effects with the same rule; no weapon of the SRDs has both.

#### 5. Stored data

`ROLL_LOG_SCHEMA_VERSION` 1 → 2 (an identity step, `replaced` being optional). `FIFTH_EDITION_SCHEMA_VERSION` is not changed: a character's stored shape does not change.

#### 6. What a person will see

Nothing new on screen: the chip is now offered to fewer weapons.

#### 7. Tests

- `packages/schema/test/roll.test.ts`: `replaced` is checked against the term's dice and faces; a version 1 row opens at 2; version 3 is refused as newer.
- `apps/web/test/roll.test.tsx`: the record keeps the replaced face of the die that was rerolled, and still passes the schema.
- `packages/content/test/engine-cont-150.test.ts`: offered with `twoHanded` or `versatile`, not with finesse and light, not with no property, not to a ranged two-handed weapon.
- `packages/system-5e/test/sheet-roll.test.ts`: the greatsword's damage targets list its properties' reroll paths.

#### 8. Checked against the source

SRD 5.1 Great Weapon Fighting (as read for CONT-150): "The weapon must have the two-handed or versatile property". Weapon property keys read from the built pack: `twoHanded`, `versatile`.

#### 9. Not in this ticket

- The roll log screen does not show the replaced faces yet.
- "Held in two hands" for a versatile weapon is still the person's word, as in CONT-150.

#### 10. Rake check

- Everything is data: two effect paths. The core imports no system module. A stored-shape change has a version step and a test.

#### 11. What came out of it

Gate: 3400 passed, 0 failed, 89.9 s (unit); 173 passed (e2e, 2.0 m); lint and typecheck clean.

**Differences from §3:** none.

**Found, not fixed:** `packages/content/test/engine-cont-182.test.ts` has two unused imports that `pnpm lint` warns about (another row's file); the warnings do not fail the lint. A row for the log screen showing replaced faces is filed as CONT-198 in `BACKLOG.md`.

**Changelog:** one line.

---

### CONT-187 Preserve Life's pool of hit points is divided among the creatures it heals

**Hat:** A feature's pool of hit points is data, and the use button asks how much of it the character takes
**Depends on:** CONT-155 (a feature's heal as situational effects), CONT-60 (the label-only list), CONT-61 (the built packs)
**Size:** S
**Screen:** Yes, one row of controls on the Features tab (no new layout)
**SPEC:** §5.4 (effects), §6.8 (mechanics); ADR 002

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/{feature-heal,sheet-features}.ts` (`featurePoolOf`, `poolShareLimit`), `apps/web/src/sheet/sections/FeatureList.tsx`, `apps/web/src/systems.ts`, `apps/web/src/locales/en/features.json`. Mechanics: `srd-2014/feature/channel-divinity-preserve-life.json`, `srd-2024/feature/life-preserve-life.json`; both built packs rewritten. The two ids left `LABEL_ONLY` in `packages/content/test/cont-60-check.test.ts`.

#### 2. What is missing now

Preserve Life carried only a use label. CONT-155 heals the character who uses a feature; it does not share a pool out.

#### 3. What it should look like when done

1. The feature has one effect on `pool.channelDivinity`: five times the Cleric level.
2. Its row on the Features tab shows the Channel Divinity uses, a "Hit points to you" number (limit: up to half the maximum, never below the current hit points) and "Use and share N hit points".
3. The button spends a use and gives the character its part; the rest is for creatures the app does not track.

#### 4. How to do it

Technical choices (ADR 002):
- **`pool.<resource>` beside CONT-155's `heal.<resource>`**: situational `add` effects, no schema change. The feature's row lists the resource of every `pool.` effect it has, since the use is another feature's grant.
- **The limit is half the maximum, as the SRDs say for each creature**; the number is clamped, not refused.

#### 5. Stored data

None.

#### 6. What a person will see

A Life cleric's Preserve Life row: "Use and share 10 hit points" (level 2).

#### 7. Tests

- `packages/content/test/engine-cont-187.test.ts`: the pool is 5 x level at levels 3, 5 and 11 in both SRDs; none for another resource; the share limit.
- `apps/web/e2e/real-packs.spec.ts`: the button spends the use and reports the share.
- `cont-60-check.test.ts`: the two ids no longer count as label-only.

#### 8. Checked against the source

Both texts are in the built packs: "a number of hit points equal to five times your cleric level ... no more than half of its hit point maximum".

#### 9. Not in this ticket

- Creatures other than the character are not tracked; the undead and construct exclusion (SRD 5.1) and the Bloodied rule (SRD 5.2.1) stay the person's word.

#### 10. Rake check

- Everything is data: one effect path. The core imports no system module. No stored shape changes.

#### 11. What came out of it

Gate: 3400 passed, 0 failed, 89.9 s (unit); 173 passed (e2e, 2.0 m); lint and typecheck clean.

**Differences from §3:** none.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

---

### CONT-175 A pick of an `entity` grant can be swapped after a long rest

**Hat:** `swap` on the `entity` grant
**Depends on:** CONT-104, CONT-83
**Size:** S
**Screen:** No
**SPEC:** §5.5 (grants), §5.8 (migrations)

---

#### 1. Where the code lives

**Main files:** `packages/schema/src/grant.ts` (the core `entity` grant gets `swap`, its values the system's `swapEvents`), `packages/schema/src/system.ts` (`systemListsOf` takes `swapEvents`, optional), `packages/system-5e/src/{system,pack,character,swap-choice}.ts`, `packages/content/src/import/classes.ts` (the land bundle's grant). Written again: `apps/web/public/schema/5e/pack.schema.json`, `packages/content/built/srd-20{14,24}.json`.

#### 2. What is missing now

`swap` (CONT-104) is on a `spell` grant only. The Circle of the Land Spells' land is an `entity` grant, so its pick can be changed at any time and no long rest marks it.

#### 3. What it should look like when done

1. An `entity` grant takes `swap`, only with `choose`; the value is one of the system's swap events (fifth edition: `long`). A system with no `swapEvents` allows none.
2. `srd-2024:feature/land-circle-of-the-land-spells` has the grant `land` with `swap: 'long'`.
3. A long rest marks the land's part in `state.swapReady`; `swapChoice` then reopens the choice.

#### 4. How to do it

Technical choices (ADR 002):
- **The core names no game.** `swap` on the core grant is typed by a list the system gives (`swapEvents`); the core's own `grantSchema` has none (`never`). Fifth edition lists `['long']`, as its spell grant does.
- `swappableParts` reads `spell` and `entity` grants alike.
- The import's `BUNDLES` entry for the land says `swap: 'long'`; the grant copies it.

#### 5. Stored data

`FIFTH_EDITION_SCHEMA_VERSION` 30 → 31. Step 30 → 31 is an identity step in both lists (the field is optional), with the version checks in `character.test.ts` and the golden fixtures' version tags updated. No golden expected value changes.

#### 6. What a person will see

Not a screen.

#### 7. Tests

- `packages/system-5e/test/entity-types.test.ts`: `swap: 'long'` on an `entity` grant with `choose`; refused with `fixed` only; `short` refused.
- `packages/content/test/engine-cont-175.test.ts`: the built land grant; refused before a rest, marked by a long rest, reopened by `swapChoice`.
- `packages/system-5e/test/character.test.ts`: version 31, 30 steps, newer files refused.

#### 8. Checked against the source

SRD 5.2.1 Circle of the Land Spells (as read for CONT-83): "Whenever you finish a Long Rest, you can change the land you chose."

#### 9. Not in this ticket

- The button that replaces a pick: CONT-173.

#### 10. Rake check

- Core imports no system module; the event list is the system's. A stored-shape change has a version step and a test. No golden value is changed.

#### 11. What came out of it

Unit: 3407 passed, 0 failed, 89.9 s (300 files, after the last rebase); e2e: 172 passed, 0 failed, 2.1 min; lint and typecheck clean.

**Differences from §3:** none.

**Found, not fixed:** nothing.

**Changelog:** one line.

### CONT-178 The Ioun Stones of Awareness and Mastery have effects in both rulesets

**Hat:** Give the Ioun Stones of Awareness and Mastery their mechanics
**Depends on:** CONT-122
**Size:** S
**Screen:** No
**SPEC:** §5.6 (effects), §6.5 (roll modes)

---

#### 1. Where the code lives

**Main files:** `packages/content/mechanics/srd-2024/item/ioun-stone-of-awareness.json` (new), `.../srd-2024/item/ioun-stone-of-mastery.json` (new), `.../srd-2014/item/ioun-stone-of-mastery.json` (new). `packages/content/built/srd-2014.json` and `srd-2024.json` are rebuilt. `packages/content/test/engine-cont-122.test.ts` changes one test (Awareness is no longer manual).

#### 2. What it does

- **Awareness (SRD 5.2.1)**: `roll.init` and `roll.skill.perception` advantage effects, no schema change.
- **Mastery (both SRDs)**: an `add 1` effect on the existing `prof` path.

#### 5. Stored data

None.

#### 6. What a person will see

An attuned Ioun Stone of Mastery shows Proficiency Bonus +3 at level 1; an attuned Ioun Stone of Awareness (SRD 5.2.1) shows advantage on Initiative and Perception.

#### 7. Tests

- `packages/content/test/engine-cont-178.test.ts`: Proficiency Bonus 2 → 3 attuned, 2 not attuned, both rulesets; `init.mode` and `skills.perception.mode` 1 attuned, 0 otherwise; no problem in either build.
- `engine-cont-122.test.ts`: Awareness leaves the manual list; Absorption and Greater Absorption stay on it.

#### 8. Checked against the source

SRD 5.2.1: "you have Advantage on Initiative rolls and Wisdom (Perception) checks"; "Your Proficiency Bonus increases by 1". SRD 5.1: Mastery reads "Your proficiency bonus increases by 1".

#### 9. Not in this ticket

- SRD 5.1's Awareness is "You can't be surprised", not advantage as the row said. No path says a character cannot be surprised, so it stays manual.

#### 10. Rake check

Everything is data: effects on existing paths. No stored shape changes.

#### 11. What came out of it

Gate: 3412 passed, 0 failed, 93.2 s (unit); lint and typecheck clean; no e2e (apps/web untouched).

**Differences from §3:** the row said Awareness has an effect in both rulesets; SRD 5.1's text is different (cannot be surprised), so only SRD 5.2.1's has one.

**Found, not fixed:** SRD 5.1's Awareness (can't be surprised) has no path; filed as a new row.

**Changelog:** one line.

---

### CONT-164 SRD 5.2.1's Great Weapon Fighting feat treats a 1 or 2 on a two-handed or versatile melee weapon's damage die as a 3

**Hat:** A weapon's damage path can name a floor, and the feat's file uses it
**Depends on:** CONT-150 (the reroll), CONT-165 (the property path and `replaced`)
**Size:** S
**Screen:** No new layout: one more switch in the existing roll dialog
**SPEC:** §5.4 (`situational`), §6.5

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/{attacks,sheet-roll}.ts` (`damageFloorPath`, `isFloorPath`, `SituationalFloor`), `apps/web/src/sheet/roll.ts` (`situationalFloor`, `flooringDie`), `apps/web/src/shared/RollDialog.tsx`, `apps/web/src/locales/en/roll.json`. Mechanics: `srd-2024/feat/great-weapon-fighting.json`; `srd-2024.json` rewritten.

#### 2. What is missing now

The feat had no mechanics file (it was `manual`). Its rule is not a reroll, so CONT-150's path did not fit.

#### 3. What it should look like when done

1. The feat has two effects, for the two-handed and the versatile property, on `damage.weapon.melee.<property>.floor`, op `max`, value `3`.
2. A melee weapon with either property is offered the switch; no other weapon is.
3. Switched on, a face below 3 on the weapon's own dice counts as 3, with no second roll. The record keeps the face that stood and, in `replaced`, the face it was; the dialog lists "Counted as a higher face: ...".

#### 4. How to do it

Technical choices (ADR 002):
- **A floor is a path, not an op**: no schema change. `damage.weapon.<kind>[.<property>].floor`, read only by the roll dialog, as `.reroll` is.
- **`flooringDie` wraps the die source** beside `rerollingDie`; the faces it raised use CONT-165's `Rerolls` shape, so `withReplaced` writes them.
- **The SRD text says "a 1 or 2"**; the row's title said "a 1". The text is the source, so the floor is 3.

#### 5. Stored data

None.

#### 6. What a person will see

The roll dialog of a greatsword's damage lists "With a two-handed or versatile melee weapon held in two hands: a die below 3 counts as 3". After the roll, "Counted as a higher face: 1".

#### 7. Tests

- `packages/content/test/engine-cont-164.test.ts`: offered with `twoHanded` or `versatile`; not with finesse and light, no property, ranged, or no feat; no sheet number moves; builds with no manual mark.
- `apps/web/test/roll.test.tsx`: `flooringDie` raises 1 and 2 to 3 on the first N dice only, keeps the faces in `replaced`, passes the schema; `situationalFloor`.
- `packages/system-5e/test/sheet-roll.test.ts`: the greatsword's targets list its floor paths.
- `apps/web/e2e/roll-reroll.spec.ts`: the switch turns on and the damage is 9 at least (2d6 + 3), page 360 wide.
- `engine-cont-37.test.ts`: the feat moves from the manual list to the mechanized list (16 feats).

#### 8. Checked against the source

Built pack text of SRD 5.2.1: "When you roll damage for an attack you make with a Melee weapon that you are holding with two hands, you can treat any 1 or 2 on a damage die as a 3. The weapon must have the Two-Handed or Versatile property to gain this benefit."

#### 9. Not in this ticket

"Held in two hands" for a versatile weapon stays the person's word, as in CONT-150.

#### 10. Rake check

- Everything is data: one file; the code names no feat. Golden values, ids, units: untouched.

#### 11. What came out of it

Gate: 3413 passed, 0 failed, 91.0 s (unit); 174 passed (e2e, 2.0 m); lint and typecheck clean.

**Differences from §3:** the row's title said a 1; the SRD text says a 1 or 2, and the row is built to the text.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-131 A speed path holds a jump distance and an encumbered speed (Boots of Striding and Springing)

**Hat:** Count a jump and a load against a speed
**Depends on:** CONT-120 (closed, read)
**Size:** S
**Screen:** No
**SPEC:** §5.4 (effects), §6.1; ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/jump.ts` — new: `jump.mul`, `jump.long`, `jump.high`, `jump.leap`, `jump.leap.cost`.
- `packages/system-5e/src/combat.ts` — new `speed.loadReduction` and `speed.loadReduction.ignore`; the speed subtracts the load.
- `packages/content/mechanics/` — the Boots (both rulesets), the Jump spell (both), the 2014 Monk's Step of the Wind.
- `packages/content/test/engine-cont-131.test.ts` — new. `cont-60-check.test.ts` — its label-only list is now empty.

#### 2. What is missing now

1. No path computes a jump distance, so the Boots' tripled jump and the Jump spell have nowhere to write.
2. The app counts no carried weight against a speed, so "your speed isn't reduced by a load" means nothing.

#### 3. What it should look like when done

1. `jump.long` is the Strength score, `jump.high` is 3 plus the Strength modifier (at least 0), both times `jump.mul` (1 unless an effect multiplies it). A standing jump is half, which the screen will do.
2. SRD 5.1 Boots, attuned: `jump.mul` ×3. Jump spell, switch on: ×3. SRD 5.1 Step of the Wind, switch on: ×2.
3. SRD 5.2.1 Boots, attuned, and Jump, switch on: `jump.leap` 30, `jump.leap.cost` 10.
4. House rule `variant` encumbrance: a load above 5 times the Strength score takes 10 feet from every speed, above 10 times takes 20. The Boots set `speed.loadReduction.ignore`, so the load takes 0. Under `simple` and `none` nothing changes.

#### 4. How to do it

Jump paths are derived steps like `senses.*`. The load is summed from the inventory rows with the same weight rule as the Gear list. The speed adds a `speed.loadReduction` step only when it is above 0, so no existing breakdown changes. Under the variant the armor's Strength column is ignored, as the SRD says.

#### 5. Stored data

Nothing stored changes. The built packs were written again (`GRIMOIRE_WRITE_PACKS=1`).

#### 6. What a person will see

Not a screen. The numbers are on the computed character; the sheet's jump line is not in this row.

#### 7. Tests

`packages/content/test/engine-cont-131.test.ts` — every number of §3 on the real built entities; the load limits at 50, 60, 110 and 120 pounds for a score of 11.

#### 8. Checked against the source

- SRD 5.1 Rules "Jumping": long jump up to the Strength score with a 10-foot run, standing is half. SRD 5.2.1 "Long Jump", "High Jump": 3 plus Strength modifier, minimum 0.
- SRD 5.1 Jump spell: "jump distance is tripled". SRD 5.2.1 Jump: "jump up to 30 feet by spending 10 feet of movement" once on each turn.
- Boots, both rulesets: as in CONT-120 §8, plus the jump and the load halves.
- SRD 5.1 "Variant: Encumbrance": more than 5 times Strength, speed drops 10; more than 10 times, drops 20; "ignore the Strength column of the Armor table".
- SRD 5.1 Step of the Wind: "your jump distance is doubled for the turn".

#### 9. Not in this ticket

- A jump line on the sheet; "once on each of your turns" for the 30-foot leap; the standing-jump halving.
- The SRD's own rule that pushing or dragging more than the carrying capacity drops speed to 5.
- The heavily encumbered disadvantage on checks.

#### 10. Rake check

- **Everything is data:** items, the spell and the feature write to paths; no id in code.
- **Manual overrides always win:** unchanged, the final phase still applies.
- **Each system's rules live in its module:** `system-5e`.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` no fixes; `pnpm typecheck` clean; `pnpm test` 303 files, 3429 passed, 0 failed, 87.0 s, plus the speed project 2 passed, 0 failed. `pnpm e2e` not run: `apps/web` is untouched.

**Decisions (ADR 002):** the load is the variant's, tied to the house rule, because the SRD's simple rule never reduces a carried speed. The 2024 Boots' leap uses two paths (distance and cost) instead of one.

**Differences from the row:** the Monk's Step of the Wind is also done, because `cont-60-check` listed it under this row.

**Found, not fixed:** the jump line and the heavily-encumbered disadvantage have no screen or roll yet; written as CONT-201.

### CONT-157 A choice of "another" proficiency leaves out what the character already has, without dropping its own pick (Primal Knowledge's skill) · S

#### 1. Where the code lives

**Main files:** `packages/engine/src/gather.ts` (`ignoringOwn`, `chosenFor`, the pending-choice options). Mechanics: `srd-2024/feature/barbarian-primal-knowledge.json`, `srd-2024/feature/ranger-deft-explorer.json`; `srd-2024.json` rewritten.

#### 2. What is missing now

A filter `proficient: false` is read after the walk, when the pick itself has made the character proficient, so the pick dropped out of its own options and warned `notAnOption`. `expertise: false` (CONT-90) had the same trouble.

#### 3. What it should look like when done

1. While a choice's options and its picks are checked, the proficiencies that same choice gave are left out of what the filters read.
2. Primal Knowledge's skill filter says `proficient: false`; Deft Explorer's Expertise filter adds `expertise: false`.
3. A skill the character already has is not offered; the pick made stays, with no warning.

#### 4. How to do it

Technical choices (ADR 002):
- **No schema change.** The engine reads the options as they were before the choice's own pick; `ignoringOwn(part, read)` sets the part whose proficiencies the module's `proficientWith` does not see.
- Other choices' proficiencies still count, so two such choices do not offer each other's picks twice.

#### 5. Stored data

None.

#### 6. What a person will see

Primal Knowledge's skill list is the Barbarian's list minus the skills held. After picking, the pick is shown with no warning.

#### 7. Tests

- `engine-cont-98.test.ts`: the options at level 3 leave out Athletics and Intimidation (given by the golden character's Soldier background); a pick has no warning and is no longer pending.
- `engine-cont-29.test.ts`: Deft Explorer's Expertise pick has no warning.

#### 8. Checked against the source

SRD 5.2.1 Primal Knowledge: "You gain proficiency in another skill of your choice from the skill list available to Barbarians at level 1." The golden character's Soldier skills are named in `fixtures-2024.test.ts`.

#### 9. Not in this ticket

Nothing narrowed.

#### 10. Rake check

- No game named in the engine; golden values, ids, units: untouched.

#### 11. What came out of it

Gate: see the commit's closing line in the chat; lint and typecheck clean.

**Differences from §3:** none.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-149 A short rest takes the Song of Rest roll of a friendly Bard who is not on the sheet

**Hat:** A short rest takes the extra die of a friendly Bard the person names
**Depends on:** CONT-79 (`bonusRoll`, `rest.shortBonusDie`), CONT-148 (the panel's extra roll)
**Size:** S
**Screen:** Yes — the Rest panel, short frame (board V3-Rest in `docs/design/mockups/G-Rest.dc.html`; `docs/design/BRIEF.md` Part 5, row P6)
**SPEC:** §6.4 (rests), §9 (strings); ADR 004
---

### CONT-167 A feat's choice can be a skill or a tool proficiency (SRD 5.2.1's Skilled)

**Hat:** Skilled's choice offers skills and tools together
**Depends on:** CONT-111 (a choice's `from` is a list of filters with `givesAs`)
**Size:** S
**Screen:** No new screen: the existing choices panel lists the options
**SPEC:** §5.5 (grants), §6.1 (gathering); ADR 023
---

### CONT-177 A raised hit point maximum can be ended by hand, and the sheet says it is raised

**Hat:** The sheet shows and ends a raised maximum
**Depends on:** CONT-76
**Size:** S
**Screen:** Yes. A marker on the hit point bar in the dock and one row on the hit point pad (boards V3-Sheet and V3-Keypad, `docs/design/BRIEF.md` Part 5, P4 and P6 rows); both reuse existing looks.
**SPEC:** §6.1 (breakdown), §7.2

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/rests.ts` — changes: `shortRest` takes `partyBonusDie`; refusal `badPartyDie`.
`packages/system-5e/src/short-rest-bonus.ts` — changes: `PARTY_BONUS_DIE_FACES`.
`packages/system-5e/src/sheet-rest.ts` — changes: `fifthEditionRestBonusDie` takes the party die.
`apps/web/src/sheet/panels/RestPanel.tsx`, `apps/web/src/locales/en/rest.json` — the choice.
`packages/content/test/engine-cont-149.test.ts` — new. `apps/web/e2e/sheet.spec.ts` — one new test.

#### 2. What is missing now

Song of Rest helps every friendly creature that hears the Bard, but `rest.shortBonusDie` is read only from the sheet's own features. A character with no Bard of their own got `noBonusDie` and no extra roll row.

#### 3. What it should look like when done

1. The short frame has a choice "A friendly Bard sang": No, or Yes with a d6, d8, d10 or d12 (the faces SRD 5.1 gives the die, 6 at Bard level 2, 8 at 9, 10 at 13, 12 at 17).
2. With a die named and a hit die spent, the "Extra roll" row appears for any character, in both editions.
3. The die used is the larger of the sheet's own and the named one; the extra roll is added once.
4. `shortRest(..., { partyBonusDie })` refuses a die that is not a whole number of 1 or more as `badPartyDie`; the other refusals of CONT-79 are unchanged.
5. Changing the choice takes back an extra roll already made.

#### 4. How to do it

**Technical choices (ADR 002):** the party Bard's die is part of the rest's ask, not stored on the sheet. It is true of one rest only (the Bard sings during that rest), so no stored field, no migration and no schema slot. The table link is not built: it carries nothing for this row, and the person names the die on the device that rests. If the owner wants the link to carry it, that is a later row.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The short frame at 360×800: the choice "A friendly Bard sang", then, with a die named and a hit die spent, "Extra roll" and "Roll the extra d8".

#### 7. Tests

- `packages/content/test/engine-cont-149.test.ts` — both editions with no own die (hand-worked: 12 + 6 + 5 = 23; 1 + 3 + 4 = 8), the larger die wins once, the refusals.
- `apps/web/e2e/sheet.spec.ts` ("CONT-149 …") — golden B: no row, the choice, the roll, the line, 360 wide, the choice back to No.

#### 8. Checked against the source

SRD 5.1 Song of Rest, as read in CONT-79 §8: each creature that spends Hit Dice during the short rest "regains an extra 1d6 hit points", the die rising with Bard level. `[ПРОВЕРИТЬ]`: none.

#### 9. Not in this ticket

The table link carrying the Bard's die: not built (owner's to say). Two Bards do not add.

#### 10. Rake check

- Rules live in `system-5e`; the panel names no die but the module's list. Strings go through `rest` keys. No golden value changes.

#### 11. What came out of it

Gate: see the commit message and the report; lint and typecheck clean.

**Differences from §3:** none.
**Main files:** `packages/content/mechanics/srd-2024/feat/skilled.json`.

#### 2. What is missing now

Measured on `282c783`: Skilled's grant `skills` had one filter, `{ "type": "skill" }`, so the 18 skills were offered and no tool. The SRD text says "proficiency in any combination of three skills or tools of your choice".

#### 3. What it should look like when done

1. Skilled offers the 18 skills and the 37 tool kinds of SRD 5.2.1's pack.
2. Three picks, in any mix. A skill is given as `skill`, a tool as `tool`.

#### 4. How to do it

**Technical choices (ADR 002):**
- **No schema change:** CONT-111's list of filters with `givesAs` already spans two categories. Skilled's `from` becomes `[{ "type": "skill" }, { "type": "toolKind", "givesAs": "tool" }]`. No `proficient` filter, as the feat gives new proficiencies.
- **No stored-shape version bump and no migration:** no stored value changes shape.

#### 5. Stored data

Nothing stored changes. A saved Skilled pick of skills opens unchanged.

#### 6. What a person will see

Skilled's choice lists tools after the skills.

#### 7. Tests

- `packages/content/test/engine-cont-167.test.ts` — 3, on the real built pack: builds with no problem; 18 + 37 options; a mix of two skills and Thieves' Tools is given in its own categories with no warning.
- `engine-cont-37.test.ts` (Skilled twice) stays green.

#### 8. Checked against the source

SRD 5.2.1, Skilled: "proficiency in any combination of three skills or tools of your choice". Counts from the built pack.

#### 9. Not in this ticket

Nothing.

#### 10. Rake check

Core names no game; only open content; no golden value changed.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` and `pnpm typecheck` clean; `pnpm test` 305 files, 3437 passed, 0 failed, 96.0 s, plus the speed project 2 passed; `pnpm e2e` not run (apps/web untouched). `packages/content/built/srd-2024.json` regenerated.

**Differences from the row:** none. The row asked how a choice spans two categories: CONT-111's list of filters already does; only the feat's data changed. The schema slot was not used.

**Found, not fixed:** nothing.

**Changelog:** one line.

---
`packages/system-5e/src/sheet-header.ts` (`HeaderHitPoints.raised`), `apps/web/src/sheet/SheetDock.tsx`, `apps/web/src/sheet/panels/NumberPad.tsx`, `apps/web/src/locales/en/sheet.json` and `numberPad.json`.

#### 2. What is missing now

`endMaxRaise` (CONT-76) has no button, and nothing on the sheet says the maximum is raised.

#### 3. What it should look like when done

1. The dock's hit point bar shows "(+N max)" next to the maximum while `state.hp.raised` is set, and its spoken label says the same.
2. The hit point pad shows "The maximum is raised by N by a spell." and an "End the raise" button; the button runs `endMaxRaise` as one change with its Undo toast and closes the pad.
3. Neither shows when nothing is raised.

#### 4. How to do it

`fifthEditionHitPoints` returns `raised` only when stored. The screens read it from `system.hitPoints`; no hit point rule is in a component.

#### 5. Stored data

None. No schema edit, no migration.

#### 6. What a person will see

Dock (360x800): "12 / 17 (+5 max)". Pad: one text line and a secondary button above the keys. i18n: `sheet.hp.raised`, `sheet.hp.raisedSummary`, `numberPad.raised`, `numberPad.endRaise`.

#### 7. Tests

- `sheet-header.test.ts`: 1, the amount is carried only when stored.
- `number-pad.test.tsx`: 1, the row and the button show only when raised.
- `e2e/sheet.spec.ts`: 1, raise from the cast panel, the marker, end it from the pad.

#### 8. Checked against the source

CONT-76 §8: neither SRD says what happens to the hit points when it ends; the cut to the old maximum stays. Nothing is marked `[ПРОВЕРИТЬ]`.

#### 9. Not in this ticket

A duration in hours: ADR 021 item 4.

#### 10. Rake check

No look in a component (existing tokens and parts); no string literal; no rule in a component; no stored-shape change.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 1231 files, no fixes; `pnpm typecheck` clean; `pnpm test` 305 files, 3439 passed, 0 failed, 92.5 s (plus 2 passed in the second suite); `pnpm e2e` 176 passed, 0 failed, 2.1 min.

**Difference from the row:** the end button is on the hit point pad, not the cast panel, since the raise outlives the cast panel. **Found, not fixed:** nothing. The e2e test uses a made-up spell with Aid's healing, since a level 3 Paladin has no level 2 slot.

---

### CONT-173 A pick that a long rest made swappable has a button to swap it, and a High Elf can start with Prestidigitation

**Hat:** The choices panel starts a swap
**Depends on:** CONT-104, CONT-175
**Size:** S
**Screen:** Yes. A section in the existing "What needs choosing" panel (boards V3-Sheet P4 row of `docs/design/BRIEF.md` Part 5); it reuses the panel's headings, the option row and the badge, with no new look.
**SPEC:** §5.5 (grants), §6.4 (rests), §7.2
### CONT-154 A feature's "instead of" alternative is one choice, not two pending choices

**Hat:** A grant says it is taken instead of another grant
**Depends on:** CONT-95, CONT-153
**Size:** S
**Screen:** No
**SPEC:** §5.5 (grants, choose), §8.2

---

#### 1. Where the code lives

**Main file:** `apps/web/src/sheet/panels/ChoicesPanel.tsx` — changes. `SheetHeader.tsx` (the badge counts swappable picks), `systems.ts` (`swappable`, `swapChoice` on the sheet system), `locales/en/choices.json` and `sheet.json`, `e2e/real-packs.spec.ts`.

#### 2. What is missing now

Measured on `27312c8`: `state.swapReady` is set by a long rest and `swapChoice` reopens a pick, but nothing on a screen calls it or says a pick can be swapped.

#### 3. What it should look like when done

1. A character with a part in `state.swapReady` has the choices badge, labelled "N choices to make or picks to swap".
2. The panel lists each such part: the entry's name, "A long rest made this pick swappable: <picks>." and a "Swap this pick" button.
3. The button runs `swapChoice` as the player (one entry, with its Undo toast); the pick is then pending, with its normal list.
4. Prestidigitation is on that list, so a High Elf can pick it first or again.

#### 4. How to do it

`system.swappable(character)` reads `state.swapReady`; the panel calls `perform(character, stamp => system.swapChoice(...))`. Technical choice (ADR 002): no default pick is stored for the High Elf. A default would need a schema field; the pick list holds Prestidigitation, and the person picks it in one tap.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Panel at 360x800 opened from the badge. Keys: `choices.swapSection`, `choices.canSwap`, `choices.swap`, `choices.swapButton`, `sheet.choicesSwap`.

#### 7. Tests

- `e2e/real-packs.spec.ts` — 1, on the full SRD 5.2.1 pack: a High Elf with Light marked swappable; the badge opens the panel; the button reopens the pick; Prestidigitation is picked; the swap section and the pending choice are gone. 360 px wide with no horizontal scroll.
- Prestidigitation on the list: `packages/content/test/engine-cont-104.test.ts` (existing).

#### 8. Checked against the source

SRD 5.2.1, High Elf: "You know the Prestidigitation cantrip. Whenever you finish a Long Rest, you can replace this cantrip with a different cantrip from the Wizard spell list." Nothing is marked `[ПРОВЕРИТЬ]`.

#### 9. Not in this ticket

A "can be swapped" line on the Features tab; a short-rest swap.

#### 10. Rake check

No look in a component (existing parts and classes); every string is an i18n key; no rule in a component (`swapChoice` is in `system-5e`); no stored-shape change.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` no errors (5 warnings in other rows' files); `pnpm typecheck` clean; `pnpm test` 305 files, 3439 passed, 0 failed, 96.7 s; `pnpm e2e` 177 passed, 0 failed, 2.2 min.

**Differences from the row:** no default pick; Prestidigitation is picked from the list. The button is in the choices panel, not the Features tab, which gets no extra line (not filed; the badge says it). The e2e test is in `real-packs.spec.ts` because the mini-packs hold no High Elf.

**Found, not fixed:** nothing. `pnpm lint` shows 5 warnings in other rows' files (`engine-cont-122.test.ts`, `engine-cont-176.test.ts`).
**Main file:** `packages/schema/src/grant.ts` — `grantBaseSchema` gains `insteadOf`.
- `packages/engine/src/gather.ts` — `reach` sets one grant aside; `PendingChoice` gains `insteadOf`.
- `packages/content/mechanics/srd-2024/feature/paladin-fighting-style.json`, `ranger-fighting-style.json`.
- `apps/web/src/sheet/SheetHeader.tsx` — the count of what needs choosing; `apps/web/public/schema/5e/pack.schema.json` — regenerated; `packages/content/built/srd-2024.json` — rebuilt.
- Tests: `packages/engine/test/cont-154.test.ts`, `packages/content/test/engine-cont-154.test.ts`.

#### 2. What is missing now

The Paladin's Blessed Warrior and the Ranger's Druidic Warrior are taken "instead of choosing one of those feats". Each file gives two grants, so a level 2 character had both pending and could fill both.

#### 3. What it should look like when done

1. A grant may say `insteadOf: <id of another grant of the same entity>`.
2. A pick in the alternative sets the other grant aside; else a pick in the other sets the alternative aside. A grant set aside is not pending and gives nothing.
3. With no pick in either, both are offered, and the alternative's pending choice carries `insteadOf` (the part it replaces).
4. The header counts that pair once.

#### 4. How to do it

`insteadOf` is a core field of every grant (the core names no game). `reach` reads the stored picks of the entity's take before it walks the grants.

#### 5. Stored data

A new optional field of a grant inside a pack; no stored value changes meaning, so no `schemaVersion` bump. The JSON Schema is regenerated.

#### 6. What a person will see

Not a new screen. Picking either side makes the other disappear from the choices panel, and the header's number counts the pair once.

#### 7. Tests

- `engine/test/cont-154.test.ts` (4): both offered with the alternative marked; the alternative set aside by a pick in the grant; the grant set aside by a pick in the alternative; picks in both leave nothing pending and no warning.
- `content/test/engine-cont-154.test.ts` (1 + 3 each for Paladin and Ranger): the build has no problem; both offered; feat picked leaves none; a cantrip picked leaves only the cantrips.

#### 8. Checked against the source

SRD 5.2.1, Paladin and Ranger, Fighting Style: "Instead of choosing one of those feats, you can choose the option below" (Blessed Warrior; Druidic Warrior), as read in CONT-95 and CONT-153.

#### 9. Not in this ticket

Nothing else.

#### 10. Rake check

- Everything is data: the pairing is in the pack file; no class name in code.
- Missing is not broken: a pick in both is not an error; the alternative wins silently.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` clean (5 existing warnings); `pnpm typecheck` clean; `pnpm test` 307 files, 3451 passed, 0 failed, 101.6 s; `pnpm e2e` 177 passed, 0 failed, 2.2 min (after the last rebase).

**Decisions:** if both grants have picks, the alternative wins and the other's picks are ignored, without a warning. The alternative's pending choice stays visible beside the feat's (the person must see both to choose); only the header count skips it.

**Found, not fixed:** nothing.

---

### CONT-181 The damage result lists the dice of a hit by damage type

**Hat:** A damage roll lists the dice of a hit by damage type
**Depends on:** CONT-151 (the damage type of added dice), CONT-165 (the roll record)
**Size:** S
**Screen:** Yes, one line under the damage total (the Roll dialog; BRIEF Part 5, P5, sheet 1)
**SPEC:** §5.4 (`situational`), §6.5

---

#### 1. Where the code lives

**Main files:** `apps/web/src/sheet/roll.ts` (`damageDice`, `damageParts`, `withTypedDamage`), `apps/web/src/shared/RollDialog.tsx`, `apps/web/src/locales/en/roll.json` (two keys).

#### 2. What is missing now

A damage roll with Divine Smite's 2d8 radiant switched on rolled one formula (`2d6 + 2d8 + 3`) with one breakdown entry and one total. The result and the roll log did not say how much of it was radiant.

#### 3. What it should look like when done

1. The added dice that name a damage type sit side by side in the damage formula, after the weapon's dice and the untyped added dice, one group for each type.
2. The roll record's breakdown has one entry for the weapon's damage (its dice, the untyped added dice, the bonus) and one entry for each damage type, labelled "Damage, radiant". The entries add up to the record's total.
3. The result shows "Of it, 18 radiant" under the total, one line for each type. Nothing shows when no typed dice are on.

#### 4. How to do it

Technical choices (ADR 002): the dice are still rolled as one formula, so the reroll, the floor, the critical doubling and "I roll myself" work as before; the record is split after the roll. No stored shape changes, because a breakdown already holds any number of labelled entries. Dice that take dice away (a minus sign) stay with the weapon's.

#### 5. Stored data

Nothing stored changes. A roll log row of version 2 holds the split entries as it holds any entries.

#### 6. What a person will see

New keys, `roll` namespace: `damageOfType` "Of it, {{total}} {{type}}", `damageOfTypeLabel` "Damage, {{type}}". The built-in packs are not yet the full SRDs for a Paladin, as CONT-151 §6 says; no screenshot is made.

#### 7. Tests

- `apps/web/test/roll.test.tsx`, 4: the grouping and the formula order; the split's entries, values and total, checked by the record schema; a record with no typed dice is returned as it is; a critical hit keeps the number of dice terms.
- Control numbers: faces typed by hand (2, 3, 4, 5, 6, 7, 2 and +3), so radiant is 5 + 6 + 7 = 18, fire 2, the weapon's 12.

#### 8. Checked against the source

Nothing to check: no rules fact.

#### 9. Not in this ticket

- The roll log screen listing the entries by type: the log keeps them; CONT-198 is the screen.
- A damage type for the weapon's own damage: the weapon's entry is not typed.

#### 10. Rake check

- Everything is data: the type is the effect's `damageType`; the code names no type. No string literal in a component: two keys. No stored shape changed.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 5 warnings (other rows' files), 0 errors; `pnpm typecheck` clean; `pnpm test` 307 files, 3455 passed, 0 failed, 98.6 s, plus the speed project 2 passed; `pnpm e2e` 177 passed, 0 failed, 2.2 min.

**Differences from §3:** none.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-170 A staff's charge cost can grow with the level a spell is cast at

**Hat:** A spell grant's cost that follows the level the spell is cast at, and the two staffs that use it
**Depends on:** CONT-119 (built the staff charges, closed)
**Size:** S
**Screen:** No
**SPEC:** §5.5 (grants), §5.8 (migrations); ADR 002, ADR 004, ADR 014 item 7

---

#### 1. Where the code lives

**Main files:** `apps/web/src/sheet/roll.ts` (`damageDice`, `damageParts`, `withTypedDamage`), `apps/web/src/shared/RollDialog.tsx`, `apps/web/src/locales/en/roll.json` (two keys).

#### 2. What is missing now

A damage roll with Divine Smite's 2d8 radiant switched on rolled one formula (`2d6 + 2d8 + 3`) with one breakdown entry and one total. The result and the roll log did not say how much of it was radiant.

#### 3. What it should look like when done

1. The added dice that name a damage type sit side by side in the damage formula, after the weapon's dice and the untyped added dice, one group for each type.
2. The roll record's breakdown has one entry for the weapon's damage (its dice, the untyped added dice, the bonus) and one entry for each damage type, labelled "Damage, radiant". The entries add up to the record's total.
3. The result shows "Of it, 18 radiant" under the total, one line for each type. Nothing shows when no typed dice are on.

#### 4. How to do it

Technical choices (ADR 002): the dice are still rolled as one formula, so the reroll, the floor, the critical doubling and "I roll myself" work as before; the record is split after the roll. No stored shape changes, because a breakdown already holds any number of labelled entries. Dice that take dice away (a minus sign) stay with the weapon's.

#### 5. Stored data

Nothing stored changes. A roll log row of version 2 holds the split entries as it holds any entries.

#### 6. What a person will see

New keys, `roll` namespace: `damageOfType` "Of it, {{total}} {{type}}", `damageOfTypeLabel` "Damage, {{type}}". The built-in packs are not yet the full SRDs for a Paladin, as CONT-151 §6 says; no screenshot is made.

#### 7. Tests

- `apps/web/test/roll.test.tsx`, 4: the grouping and the formula order; the split's entries, values and total, checked by the record schema; a record with no typed dice is returned as it is; a critical hit keeps the number of dice terms.
- Control numbers: faces typed by hand (2, 3, 4, 5, 6, 7, 2 and +3), so radiant is 5 + 6 + 7 = 18, fire 2, the weapon's 12.

#### 8. Checked against the source

Nothing to check: no rules fact.

#### 9. Not in this ticket

- The roll log screen listing the entries by type: the log keeps them; CONT-198 is the screen.
- A damage type for the weapon's own damage: the weapon's entry is not typed.

#### 10. Rake check

- Everything is data: the type is the effect's `damageType`; the code names no type. No string literal in a component: two keys. No stored shape changed.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 5 warnings (other rows' files), 0 errors; `pnpm typecheck` clean; `pnpm test` 307 files, 3455 passed, 0 failed, 98.6 s, plus the speed project 2 passed; `pnpm e2e` 177 passed, 0 failed, 2.2 min.

**Differences from §3:** none.

**Found, not fixed:** nothing.

**Changelog:** one line.

---
**Main file:** `packages/system-5e/src/casting.ts` — changes: `CastAsk.level`, the scaled cost, the refusal `badCostLevel`.
- `packages/system-5e/src/system.ts` — the grant's `scaling`; module version 31 to 32; `character.ts`, `pack.ts` — the two no-op steps.
- `packages/content/mechanics/srd-{2014,2024}/item/staff-of-{healing,power}.json` — `scaling` on the cure wounds grant and on the fireball and lightning bolt grant.
- `packages/content/built/srd-*.json`, `packages/content/src/packs/srd-*.ts`, `apps/web/public/schema/5e/pack.schema.json` — rewritten for the new version.

#### 2. What is missing now

Measured on `f649990`: a cast through a grant spends `grant.cost` (CONT-119), and `CastAsk` has no level. Cure Wounds is fixed at 1 charge, Fireball and Lightning Bolt at 5.

#### 3. What it should look like when done

1. A spell grant may say `scaling` with `from`, `perLevel` and `max`, only with `cost`. `cost` is the cost at level `from` (the spell's own level when left out); each level above adds `perLevel` (1 when left out), up to level `max` (9 when left out). `max` may not be below `from`.
2. `castSpell` takes `level`. With no level a scaled grant is cast at `from`. A level below `from` or above `max` is refused as `badCostLevel` (with `grant`, `level`, `from`, `max`) and spends nothing. A grant without `scaling` ignores the level.
3. Cure Wounds (Staff of Healing): from 1, max 4, so 1, 2, 3, 4 charges. Fireball and Lightning Bolt (Staff of Power): from 5, so 5 to 9 charges. Both rulesets.
4. A scaled cost larger than the charges left is refused as `noUseLeft` with that cost.
5. The module version is 32, with a no-op step for characters and for packs, each tested.

#### 4. How to do it

`scaling` beside `cost` in the grant, refined to need `cost` (and `dependentRequired` in the JSON Schema). `spendingUse` computes `cost + (level - from) * perLevel`.

**Technical choices (ADR 002):**
- **Base cost plus a step, not a table:** one rule covers "1 charge per spell level" (cost 1, from 1) and "5th-level version, one more per level" (cost 5, from 5).
- **No level means the base level,** so every existing caller keeps its cost.
- **The refusal is its own code,** so a screen can say the range.

#### 5. Stored data

A new optional grant field only; no stored field of a character changes. Module version 31 to 32; step `31 → 32` in both lists is a copy.

#### 6. What a person will see

Not a screen. `CastPanel` sends no level yet (CONT-202).

#### 7. Tests

- `packages/system-5e/test/cont-170.test.ts` — 4: `scaling` parses; levels outside 1 to 9, a max below from, a zero step and a stray field refused; `cost` needed; the step 31 to 32 keeps a file.
- `packages/content/test/engine-cont-170.test.ts` — 6, on the real built entities: no build problem; cure wounds 1, 2, 3, 4 (and 1 with no level); refused at 5 and 0; fireball and lightning bolt 5, 6, 9, refused at 4; an upcast refused with too few charges left (14 of 20 spent: level 6 passes, level 7 costs 7 and does not); levitate costs 2 whatever the level.
- Control numbers: Cure Wounds at level L costs 1 + (L - 1) = L; Fireball at level L costs 5 + (L - 5) = L.

#### 8. Checked against the source

From CONT-119's §8, 5e-database `e6edf9a`: Staff of Healing "cure wounds (1 charge per spell level, up to 4th)"; Staff of Power "fireball (5th-level version, 5)" and "lightning bolt (5th-level version, 5)". `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- A level pick in the cast panel and the cost shown (CONT-202).

#### 10. Rake check

- **Golden tests are the truth:** no expected value changed; the fixtures' version number went 31 to 32.
- **Everything is data:** the levels are in the pack files; no item is named in code.
- **A stored-shape change has a migration and its test:** §5.
- **Only open content:** the files hold ids and numbers.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` clean (5 existing warnings); `pnpm typecheck` clean; `pnpm test` 309 files, 3461 passed, 0 failed, 86.7 s (plus 2 passed in the second suite); `pnpm e2e` 177 passed, 0 failed, 2.0 min. New tests: 4 in `cont-170.test.ts`, 6 in `engine-cont-170.test.ts`; the version numbers of the fixtures and of the newer-file tests went up by one.

**Differences from §3:** none. The Fireball grant also gives Lightning Bolt (one grant, both spells), so one `scaling` covers both.

**Found, not fixed:**
- The cast panel has no level pick (new row CONT-202).

**Changelog:** nothing; the built-in packs show no screen change.

### CONT-158 The cast panel rolls a spell's damage options, its later damage and an option's growth, and the Library card lists them

**Hat:** The cast panel and the Library read a spell's `damageOptions` and `laterDamage`
**Depends on:** CONT-78 (the fields), CONT-65 (the cast panel)
**Size:** M
**Screen:** Yes (the cast panel and the spell window)
**SPEC:** §5.7, §6.8, §7.3; ADR 002, ADR 010, ADR 015

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/spell-dice.ts` — `spellDice` reads the two fields.
- `apps/web/src/sheet/panels/CastPanel.tsx`, `apps/web/src/locales/en/cast.json` — the option chips, the later lines and their roll.
- `apps/web/src/library/topics/spells.ts`, `apps/web/src/locales/en/libSpells.json` — the damage rows of the window.
- `apps/web/src/shared/optionName.ts` (new) — an option's key as words.
- Tests: `packages/content/test/spell-dice-cont-158.test.ts` (new), `apps/web/test/cont-158-spell-damage.test.ts` (new), `apps/web/test/cast.test.tsx`, `apps/web/test/cont-100-spell-properties.test.ts`.

#### 2. What is missing now

Measured on `f649990`: `spellDice` reads `damage` and `scaling` only. Prismatic Spray has no `damage`, so its cast panel rolls nothing; Fire Shield rolls fire only; Acid Arrow's later 2d4 and Arcane Hand's two growths are nowhere. The Library window lists no damage at all.

#### 3. What it should look like when done

1. `SpellCast` takes `option`; `SpellDice` gives `options` (who picks, every key, the keys used) and `later`.
2. A caster's pick and a random one use the option the cast names (the first when none, or an unknown name); `each` uses every option.
3. An option's `damage` replaces the spell's `damage`; its `growth` joins its first damage once for each slot level above the spell's own.
4. `laterDamage` of the spell and of the used options come back with their `growth` joined the same way, and `@mod` written in.
5. The cast panel shows a chip for each option (not for `each`, not for one option), the later lines, and a "Later damage" roll button, which counts typed faces as the other rolls do.
6. The Library window lists the spell's damage, each option (with who picks and its growth) and its later damage.

#### 4. How to do it

Technical choices (ADR 002):
- **The spell's `scaling` is not joined when an option gave the damage**: the option's own growth already grows it, and a second growth would count twice (Conjure Elemental of SRD 5.2.1).
- **The later damage does not take `damage.spell.bonus`**: those bonuses join the damage the spell does when it takes effect (CONT-86 §8).
- **An option has no name, only a key**, so its words are the key split at capitals (`optionName`); a pack's own key reads the same way.
- **Growth counts slot levels above the spell's own whole, with no `every`**, as the fields' words say "for each slot level"; a cantrip and a cast with no slot grow 0.

#### 5. Stored data

Nothing. No `schemaVersion` bump.

#### 6. What a person will see

The cast panel of Prismatic Spray, Fire Shield, Arcane Hand, Acid Arrow and the like rolls what the words say. The spell window of the Library has damage rows.

#### 7. Tests

- `spell-dice-cont-158.test.ts` — 8, on the real imported spells: the random color named, an unknown name, each layer of the Wall, the shield, Arcane Hand's two growths in both editions, Conjure Elemental's two dice, Acid Arrow, Weird, Vitriolic Sphere, Tsunami, a spell with neither field.
- `cont-158-spell-damage.test.ts` — 3: the window rows of Arcane Hand, the Prismatic pair, Acid Arrow, Tsunami, Storm of Vengeance.
- `cast.test.tsx` — 3: chips of a random pick, one option draws no chips, later line and button.
- `cont-100-spell-properties.test.ts` — the count of four or five rows now counts the base rows only.
- Control values are the spells' words (CONT-78 §8): Arcane Hand 4d8 at 5th, +2d8 for each level, `@mod + 2d6` with +2d6; Acid Arrow 2d4 +1d4; Prismatic 10d6 and 12d6.

#### 8. Checked against the source

The fields' rolls, types and growths are CONT-78 §8's. No `[ПРОВЕРИТЬ]` involved.

#### 9. Not in this ticket

- A screenshot and a browser test of the new lines: the built-in mini-packs of the e2e run hold two spells (Bless, Cure Wounds), none with the fields. The render is covered by `cast.test.tsx` and the rows by the topic test.
- Bestow Curse's other curses.

#### 10. Rake check

- **No look in a component:** the chips use the existing `chip` part and tokens.
- **No string literal:** every line is an i18next key.
- **Missing is not broken:** an unknown option name reads the first; a formula that does not parse is kept as written, with a warning.
- **Golden tests:** none touched.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 1236 files, 0 errors (5 warnings in other files); `pnpm typecheck` clean; `pnpm test` 309 files, 3465 passed, 0 failed (unit) and 2 passed (speed), 98.1 s; `pnpm e2e` 177 passed, 0 failed, 2.2 m. 14 new tests.

**Differences from §3:** none.

**Found, not fixed:** the damage rows of the window do not show the spell's `scaling` (a growth by slot level of `damage`), and the window shows no browser test with a real spell until a mini-pack holds one. New row CONT-203 for the growth rows.

**Changelog:** one line.

---

---

### CONT-159 Elemental Affinity adds Charisma to damage of the character's chosen type

**Hat:** Elemental Affinity adds Charisma to the damage of the type the character picked
**Depends on:** CONT-86 (`damage.spell.type.<type>.bonus`), CONT-77 (the bundle entities)
**Size:** M
**Screen:** No
**SPEC:** §5.4, §6.8; ADR 002, ADR 021

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/classes.ts` — changes: `BUNDLES` gets the five damage types of SRD 5.2.1's Elemental Affinity, and `bundleText` a third text style, `type`.
- `packages/content/mechanics/srd-2014/feature/dragon-ancestor-<color>-<type>-damage.json` (10 new) and `srd-2024/feature/draconic-sorcery-elemental-affinity-<type>.json` (5 new).
- `packages/content/built/srd-2014.json`, `srd-2024.json` — written again.
- Tests: `packages/content/test/engine-cont-159.test.ts` (new), `import-counts.test.ts` (five more features in SRD 5.2.1).

#### 2. What is missing now

Measured on `ac588ce`: a Sorcerer's `damage.spell.type.<type>.bonus` is 0 for every type. SRD 5.1's Dragon Ancestor already offers ten sub-features (the pick), but none has an effect. SRD 5.2.1's Elemental Affinity offers no choice: the five types are in one sentence of its text.

#### 3. What it should look like when done

1. SRD 5.1: with a Draconic Sorcerer of level 6 or more who picked an ancestor, `damage.spell.type.<type>.bonus` is the Charisma modifier for that dragon's type and 0 for the other four; at level 5, or before the pick, it is 0.
2. SRD 5.2.1: Elemental Affinity offers a one-of choice among five features (Acid, Cold, Fire, Lightning, Poison); the picked one gives resistance to its type and the Charisma modifier as `damage.spell.type.<type>.bonus`.
3. A spell of that type has the bonus in its first damage of the type (CONT-86).
4. The quality gate is green.

#### 4. How to do it

1. Read both features in the fetched source (§8).
2. Add the five types to `BUNDLES` with the `type` text style; write the 15 mechanics files; write the built packs again.
3. Test on the built packs, with a level 6 Sorcerer made from a golden character.

Technical choices (ADR 002):
- **SRD 5.1 puts the effect on the ancestor sub-feature, gated by `@classes.sorcerer.level >= 6`.** The type is only known there, and the level gate stands for the level at which the Elemental Affinity feature itself arrives. The feature `elemental-affinity` stays without a file.
- **SRD 5.2.1 puts both numbers on the type feature.** Its text says the pick gives resistance and the bonus together.
- **SRD 5.1's resistance is not written.** It costs 1 sorcery point for 1 hour; a timed, paid effect has no row yet.

#### 5. Stored data

No stored shape changes. Nothing to migrate. A character that has Elemental Affinity of SRD 5.2.1 has a new pending choice (`srd-2024:feature/draconic-sorcery-elemental-affinity#type`); it is not an error.

#### 6. What a person will see

Not a screen. The Features tab lists the choice with the generic choice panel.

#### 7. Tests

- `engine-cont-159.test.ts` — 21, on the built packs: each of the ten ancestors gives +1 (golden A's Charisma 12) to its own type only at level 6; level 5 and no pick give 0; Fireball's first fire damage carries the bonus; the ten ancestors are mechanized; the five options are offered as one pick; each type gives its resistance and the Charisma modifier to its own type only, at least +2 (golden C 2024's Charisma 14); no pick gives 0; the option's words name the type.
- `import-counts.test.ts` — SRD 5.2.1 has 2020 entities, five more.
- Expected values come from the golden scores (SPEC §6.7) and the dragon table of the SRD, not from a run.

#### 8. Checked against the source

- SRD 5.1 (fetched `5e-SRD-Features.json`, `e6edf9a`): Elemental Affinity, "Starting at 6th level, when you cast a spell that deals damage of the type associated with your draconic ancestry, you can add your Charisma modifier to one damage roll of that spell"; the damage type of each dragon is in the names of the ten Dragon Ancestor sub-features (black acid, blue lightning, brass fire, bronze lightning, copper acid, gold fire, green poison, red fire, silver cold, white cold).
- SRD 5.2.1 (fetched `5e-SRD-Features.json`): "Choose one of those types: Acid, Cold, Fire, Lightning, or Poison. You have Resistance to that damage type, and ... add your Charisma modifier to one damage roll of that spell."
- `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- SRD 5.1's resistance for 1 sorcery point (a timed, paid effect): written in §11.
- "One damage roll of that spell": the first damage of the type, as CONT-86 chose.
- SRD 5.2.1's Agonizing Blast, Blessed Strikes and Elemental Fury (CONT-160).

#### 10. Rake check

- **Everything is data:** the type is a key in a path and an id in a file, never a name in code.
- **Missing is not broken:** an unmade pick is a pending choice and adds nothing.
- **Golden tests:** none touched; the golden characters are used with a new class by hand, in the test only.
- **Licensing:** only SRD text; the option's words are the SRD line with the type's name in it.
- **Stored data:** none.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` and `pnpm typecheck` clean; `pnpm test` 312 files, 3500 passed, 0 failed, 101.8 s (unit) and 2 passed (speed); `pnpm e2e` 177 passed, 0 failed, 2.1 min. 21 new tests. The tests that count the entities of SRD 5.2.1 (`import-counts`, `built-in`, `apps/web/test/packs`, `real-packs.spec`) moved from 2015 to 2020: the five types.

**Differences from §3:** none.

**Found, not fixed:** SRD 5.1's sorcery-point resistance of Elemental Affinity is not an effect yet (§4); filed as CONT-204. Flame Strike-like spells with two damages of one type take the first, as CONT-86 found.

**Changelog:** one line.

### CONT-162 A spell can make a weapon magical and change a weapon roll's stat (Shillelagh's rest)

**Hat:** A named weapon can have its stat, its magic and its damage type changed by an effect
**Depends on:** CONT-142
**Size:** S
**Screen:** No
**SPEC:** §5.4, §6.1 step 5

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/attacks.ts` — changes. `module.ts` adds the key paths;
`sheet-attacks.ts` and `sheet-roll.ts` read them; `mechanics/srd-*/spell/shillelagh.json` use them.

#### 2. What is missing now

Shillelagh wrote the Wisdom minus Strength difference as a bonus. The weapon's roll mode targets and
Rage's `damage.weapon.stat.str.bonus` still read Strength. Nothing marks the weapon magical, and
SRD 5.2.1's Force damage was not written.

#### 3. What it should look like when done

1. `attack.weapon.key.<key>.stat.<stat>` set to 1 makes the weapon's hit, damage, roll mode targets and stat bonus path read that stat.
2. `attack.weapon.key.<key>.magical` set to 1 gives the attack `magical: true`.
3. `attacks.<key>.damageType` is a key path an effect can set; the attack shows it.
4. SRD 5.1 Shillelagh: Wisdom swap and magical. SRD 5.2.1: Wisdom swap and a "Force damage" switch.
5. Golden A's club hit is 3, and 5 with the spell; damage 1, and 3 (as CONT-142).

#### 4. How to do it

New path functions; `statOf` takes the swapped stat; `attackKeys` gives the damage type key paths; the two spell files drop the bonus differences.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The same numbers. Not a screen.

#### 7. Tests

- `packages/content/test/engine-cont-142.test.ts` — magical, Force, and the roll targets of the swapped stat. Control numbers from the SRD text and golden A.

#### 8. Checked against the source

- SRD 5.1 Shillelagh (5e-database `e6edf9a`): "The weapon also becomes magical, if it isn't already."
- SRD 5.2.1 Shillelagh: "it can be Force damage or the weapon's normal damage type (your choice)". It does not say the weapon becomes magical.

#### 9. Not in this ticket

- The Combat tab showing "magical": CONT-205.

#### 10. Rake check

- **Everything is data:** the stat is a key in a path, never `wis` in code.
- **Golden tests:** none changed.
- **Stored data:** none.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` and `pnpm typecheck` clean; `pnpm test` 312 files, 3503 passed, 0 failed, 98.5 s (unit) and 2 passed (speed). `pnpm e2e` not run: `apps/web` is untouched. 3 new tests.

**Differences from §3:** none.

**Found, not fixed:** the Combat tab does not show `magical` (CONT-205). The Heavy property still reads the weapon kind's stat, not a swapped one.

**Changelog:** one line.

---

### CONT-171 The sheet rolls a staff's dawn recovery, shows its roll, and rolls the d20 when the last charge goes

**Hat:** A resource's recovery roll and last-use die on the Features tab
**Depends on:** CONT-119 (found it, closed), CONT-159 (the schema slot, closed)
**Size:** M
**Screen:** Yes, the Features tab (`docs/design/BRIEF.md` Part 5, the Features row); no new board, the controls sit under the use row
**SPEC:** §5.3 (`UsesDef`), §5.8 (migrations), §6.4 (rests); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `apps/web/src/sheet/sections/ResourceRolls.tsx` (new): the dawn roll and the last-use die.
- `apps/web/src/sheet/sections/FeatureList.tsx`: the recovery line shows the roll; the two controls are drawn under the use row.
- `packages/schema/src/grant.ts`: `depletion` on `UsesDef`. `packages/engine/src/trackers.ts`: `depletionOf`, `depletionOutcome`, `regainByDepletion`; `regainByRoll` shares one helper with it.
- `packages/system-5e/src/{character,pack,system}.ts`: module version 32 to 33, a no-op step in each list.
- `packages/content/mechanics/srd-{2014,2024}/item/staff-of-{fire,healing,power}.json`: the outcomes.
- `apps/web/public/schema/5e/pack.schema.json` regenerated; `apps/web/src/locales/en/features.json` strings.

#### 2. What is missing now

Measured on `b946ce1`: `regainByRoll` exists but nothing on the sheet calls it. `Recovery` draws the computed average (7.5 floors to 7) as "7 back at dawn". No data says what the last charge's d20 does: `UsesDef` is `{ max, recovery }` only.

#### 3. What it should look like when done

1. The recovery line of a rolled recovery reads "1d6 + 4 back at dawn" (`recovery.roll.<event>`), not the average.
2. Each rolled recovery has a "Roll 1d6 + 4" button, which rolls it, logs the roll and gives back that many uses, and a field with "Use total" for a total rolled at the table. A total the dice cannot make says "The dice give a total from 5 to 10" and changes nothing.
3. `UsesDef.depletion` is `{ die, outcomes: [{ on, effect: destroyed | stripped | regain, regain? }] }`: a face at most once, never above the die, `regain` only with a roll.
4. While no use is left, a "Roll the d20 for the last use" button rolls the die, logs it and says what happened. A face with `regain` also rolls its formula and gives those uses back. `destroyed` and `stripped` are said in words; the item is not removed (§9).
5. Fire and Healing: 1 destroyed. Power: 1 stripped, 20 regains "1d8 + 2" (3 to 10). Both rulesets.

#### 4. How to do it

`depletion` is a field of the core's `UsesDef`, not of a module: it names a die and a face, no game. `regainByDepletion` checks the total against the outcome's own formula with the helper `regainByRoll` uses. The component rolls with `rollWith` as the heal button does, and calls the engine action through `perform`, so each change has its Undo.

**Technical choices (ADR 002):**
- **The die is offered while no use is left, not forced by the last spend,** so it works however the last charge went (a cast, a Use button, a typed edit).
- **Nothing is removed from the inventory,** because a person's saved items are theirs; the sheet says so in words.

#### 5. Stored data

No stored field of a character changes; `depletion` is a new optional pack field. Module version 32 to 33; step `32 to 33` in both lists is a copy, tested in `cont-171.test.ts` with a frozen input.

#### 6. What a person will see

The Features tab at 360 x 800, under a resource's use row. Keys in `features.json`: `recovery.roll.*`, `rollButton` "Roll {{roll}}", `rollTyped` "Or enter the total", `rollUseTotal` "Use total", `rollBad`, `rollRegained`, `rollNone`, `rollNothingSpent`, `depletionButton` "Roll the d{{die}} for the last use", `depletion.destroyed|stripped|regain`, `depletionNothing`. The spell list shows events only, so it is unchanged.

#### 7. Tests

- `packages/content/test/engine-cont-171.test.ts`, 6, on the real built entities: the outcomes of all three staffs in both rulesets, the outcome of a face, a regain of 7 from 20 spent in both rulesets, the bounds 3 and 10, no regain on faces 1 and 10 or on a staff without one, the dawn roll unchanged.
- `packages/system-5e/test/cont-171.test.ts`, 4: the schema and the migration step.
- `apps/web/test/features.test.tsx`, 4: the text "1d6 + 4 back at dawn", the buttons, the empty state, the d20 only at 0 left.
- `apps/web/e2e/cont-171-roll-recovery.spec.ts`: 360 x 800; a total of 11 refused, 6 taken; the roll button gives all 3 back.
- Control numbers worked out by hand: 1d8 + 2 is 3 to 10; 1d6 + 4 is 5 to 10; 20 spent less 7 is 13.

#### 8. Checked against the source

5e-database `e6edf9a`, `5e-SRD-Magic-Items.json`: Fire 2014 "On a 1, the staff blackens, crumbles into cinders, and is destroyed" (2024 the same in short); Healing "vanishes in a flash of light, lost forever"; Power "On a 1, the staff retains its +2 bonus to attack and damage rolls but loses all other properties. On a 20, the staff regains 1d8 + 2 charges", both rulesets. `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Removing a destroyed staff, or taking the powers off a stripped one, by itself: the sheet says it; the person edits the inventory.
- The cast panel's level pick (CONT-202).

#### 10. Rake check

- **Everything is data:** the faces and formulas are in the pack files; no item named in code.
- **`compute()` is pure:** the rolls are actions; the average stays the computed value.
- **Stored shape:** version 33 with a tested step.
- **No look in a component, no literal string:** classes are the existing tokens; every text is an i18n key.
- **No ruleset checks:** the two rulesets have their own files.
- **Only open content:** ids, faces and numbers.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` no errors; `pnpm typecheck` clean; `pnpm test` 314 files, 3517 passed, 0 failed, 95.6 s (plus 2 passed in the second suite); `pnpm e2e` 178 passed, 0 failed, 2.1 min. New tests: 6 in `engine-cont-171.test.ts`, 4 in `cont-171.test.ts`, 4 in `features.test.tsx`, 1 e2e; the version numbers of the fixtures and of the newer-file tests went up by one, and `built/` was written again (version only). `pack.schema.json` regenerated.

**Differences from §3:** none. The engine has `Depletion` in the core schema instead of the module, as in §4.

**Found, not fixed:**
- The d20 stays offered at 0 left after a "destroyed" roll, and can be rolled again; the sheet has nowhere to store that it was rolled. Filed as CONT-206.

**Changelog:** one line.

---

### CONT-180 A Pact slot can pay a hit's added dice (Divine Smite of a Paladin who is also a Warlock)

**Hat:** A Pact slot pays the slot a hit's chip names
**Depends on:** CONT-151
**Size:** S
**Screen:** Yes — the roll dialog's hit chips (no new element; the chips and their layout are CONT-151's)
**SPEC:** §6.1, §9

---

#### 1. Where the code lives

**Main file:** `apps/web/src/sheet/roll.ts` — changes `withSlotLeft` and `slotSpentBy`.
`apps/web/src/shared/RollDialog.tsx` — passes the slot rows to `slotSpentBy` and spends the Pact slot.
`apps/web/test/roll.test.tsx` — the unit tests.

#### 2. What is missing now

`withSlotLeft` skipped every row whose `slot` was `'pact'`, so a chip with `spendsSlot: 1` to `5` was
offered only while an ordinary slot of that level was left. A Paladin who is also a Warlock, with only
Pact slots left, saw no Divine Smite chip.

#### 3. What it should look like when done

1. A chip naming level N is offered while an ordinary slot of level N or the Pact slot of level N is left.
2. The roll spends the ordinary slot first; only with none of that level left does it spend the Pact slot.
3. A chip whose level is not the Pact level is not paid by the Pact slot.

#### 4. How to do it

An effect names a slot by its level (`spendsSlot`, 1 to 9), and the Pact slot is a slot of one level
(the Pact level). So no new way to name a Pact slot is needed: the chip of that level is paid by the Pact
slot. `slotSpentBy` takes the slot rows and says `pact: true` when it must be the Pact slot; the dialog
then asks `spendSlot` for `'pact'`, which already exists.

#### 5. Stored data

Nothing stored changes. The schema is not edited (`spendsSlot` stays 1 to 9).

#### 6. What a person will see

The same chips as CONT-151. No new key.

#### 7. Tests

- `apps/web/test/roll.test.tsx` — the Pact slot offers and pays the chip of its level, an ordinary slot
  is spent first, the Pact slot of another level pays nothing, a spent Pact slot offers nothing.

#### 8. Checked against the source

Nothing to check.

#### 9. Not in this ticket

- Paying a chip of a level below the Pact level with a higher Pact slot (Divine Smite lets the person
  spend a higher slot for more dice, and the 1st to 5th chips already cover each level).

#### 10. Rake check

No look and no string in a component changes. No rule is hardcoded for a class.

#### 11. What came out of it

Decision (technical, ADR 002): no schema edit, because naming the Pact slot by its level is enough.
Result: lint and typecheck clean, 3518 passed, 0 failed, 101.0 s (unit), e2e 178 passed, 0 failed, 2.2 min. Found, not fixed: nothing.
Changelog: one line.

---

### CONT-183 SRD 5.2.1's Eldritch Invocations are entities, and the Warlock's pick lists them

**Hat:** The 28 invocation options of SRD 5.2.1 are tagged features, and the Warlock's feature offers them by its table's column
**Depends on:** CONT-88 (found it), CONT-73 (the PDF reader)
**Size:** M
**Screen:** No new screen: the existing choices panel and Features tab list the pick
**SPEC:** §3 (sources), §5.5 (grants); ADR 003, ADR 004

---

#### 1. Where the code lives

**Main files:** `packages/content/src/source/srd-pdf.ts` (`invocationsOfPdf`), `srd-pdf-cli.ts`, `fetch-source.ts`, `pin.ts` (`DERIVED_INVOCATIONS_PATH`), `packages/content/src/import/classes.ts`, `packages/content/mechanics/srd-2024/feature/warlock-eldritch-invocations.json`.

#### 2. What is missing now

Measured on `b946ce1`: the fetched `5e-SRD-Features.json` of 2024 holds the feature "Eldritch Invocations" as one text; the words "Agonizing Blast" and "Armor of Shadows" are in no 2024 data file. The options are in the SRD 5.2.1 PDF.

#### 3. What it should look like when done

1. The fetch derives `2024/5e-SRD-Eldritch-Invocations.json` from the pinned PDF: 28 entries in the shape of SRD 5.1's invocations.
2. The importer makes each a `feature` named "Eldritch Invocation: <name>" with the tag `eldritch-invocation`, its text and its prerequisites (a Warlock level; another invocation).
3. `srd-2024:feature/warlock-eldritch-invocations` offers them as a choice counted by the column `eldritchInvocations`.

#### 4. How to do it

**Technical choices (ADR 002):** the director's answer (a technical choice, ADR 007) was to read two more pages of the PDF the importer already pins; no new source and no licence change. The reading step takes the words between the headings "Eldritch Invocation Options" (page 72) and "Warlock Spell List" (page 74), an option's name by its size (12), a paragraph by its indent or gap, as the two existing parts do. It throws when a heading is not on the pages. A fetch made before this row has no derived file, so it is made again. A prerequisite the schema has no kind for ("a Warlock Cantrip That Deals Damage") stays in the text, which keeps the "Prerequisite:" line whole; prerequisites warn and never block.

#### 5. Stored data

No stored shape changes: the pack gains entities. `built/srd-2024.json` written again.

#### 6. What a person will see

A Warlock of SRD 5.2.1 sees "Eldritch Invocations: choose 1" at level 1 and "choose 3" at level 2, and the 28 options.

#### 7. Tests

- `packages/content/test/engine-cont-183.test.ts` — 4, on the real built pack: the count by level (1, 3, 3, 5, 6 at levels 1, 2, 4, 5, 7); 28 tagged options offered; Eldritch Smite's name, text and prerequisites; three picks make the choice at level 2.
- `packages/content/test/srd-pdf.test.ts` — 3 more, on made-up pages: names, prerequisites and paragraphs; the next part's heading stops it; a missing heading throws.
- Control numbers: SRD 5.2.1's Warlock Features table, read by hand (1, 3, 3, 3, 5, 5, 6, 6); 28 headings counted by hand on pages 72 to 74.

#### 8. Checked against the source

SRD 5.2.1 PDF (`8974902`, CC-BY-4.0, the pin the fetch already checks): the options are on PDF pages 72 (from "Eldritch Invocation Options"), 73 and 74 (to "Warlock Spell List"). No attribution or licence data changes: the same PDF, the same statement. `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- What the options do (the spells, the Charisma additions): CONT-207.

#### 10. Rake check

- The core names no game; the grant is data in a mechanics file.
- Only open content: SRD 5.2.1's text, from its own PDF.
- Golden values: none changed.
- No look in a component, no string literal added.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 1260 files, no fixes; `pnpm typecheck` clean; `pnpm test` 315 files, 3525 passed, 0 failed, 106.9 s (plus 2 passed in the second suite); `pnpm e2e` 178 passed, 0 failed, 2.3 min.

**Counts moved:** the 2024 pack 2020 to 2048 entities, the source's 2024 files 25 to 26 and its entries 4428 to 4456 (`built-in`, `import-frame`, `import-counts`, `apps/web` `packs.test.ts` and `real-packs.spec.ts`); each number is the old one plus the 28 options, counted from the derived file. The test "no feature has a prerequisite" of SRD 5.2.1 now says only the invocation options have one.

**Differences from the row:** the row said the fetched source might hold the text; it does not, so the PDF reader grew a third part (the director's answer, above).

**Found, not fixed:** the options have no mechanics (CONT-207).

**Changelog:** one line.


---

### CONT-160 A damage bonus follows a chosen cantrip or option

**Hat:** SRD 5.2.1's Agonizing Blast, Blessed Strikes and Elemental Fury give the picked option's damage bonus
**Depends on:** CONT-86 (`damage.spell.id.<spell>.bonus`, `damage.spell.cantrip.<class>.bonus`), CONT-77 (bundle entities), CONT-183 (the invocation options)
**Size:** M
**Screen:** No new screen: the generic choice panel lists the picks
**SPEC:** §5.4, §5.5, §6.8; ADR 002, ADR 021
---

### CONT-179 The kinds of SRD 5.2.1's Potion of Giant Strength and Potion of Resistance are items, and a drunk potion's effect lasts its hour

**Hat:** The two potion families have kinds and a drunk potion's effect ends
**Depends on:** CONT-122 (closed, read), CONT-124 (ADR 021, closed, read)
**Size:** M
**Screen:** Yes — one switch on a Gear tab row (board V3-Sheet; the same `SwitchRow` as "Worn")
**SPEC:** §5.4 (`toggle`), §6.8 (mechanics); ADR 002, ADR 004, ADR 021

---

#### 1. Where the code lives

**Main file:** `packages/content/src/import/classes.ts`: `BUNDLES` gets three sets, a `ruleset` field and a `spell` text style; `bundleSet` reads a set for one import; `bundlesOf` also reads the `Eldritch-Invocations` file.
- `packages/content/mechanics/srd-2024/feature/`: `cleric-blessed-strikes-potent-spellcasting`, `druid-elemental-fury-potent-spellcasting`, `eldritch-invocation-agonizing-blast-{chill-touch,eldritch-blast,poison-spray}` (5 new).
- `packages/content/built/srd-2024.json` written again.
- Tests: `packages/content/test/engine-cont-160.test.ts` (new); counts in `import-counts`, `built-in`, `apps/web/test/packs.test.ts`, `apps/web/e2e/real-packs.spec.ts`; `engine-cont-183.test.ts` counts by tag.

#### 2. What is missing now

Measured on `cc6d7a8`: SRD 5.2.1's Agonizing Blast, Blessed Strikes and Elemental Fury have no entity for the character's choice, so `damage.spell.id.<spell>.bonus` and `damage.spell.cantrip.<class>.bonus` have nothing to read.

#### 3. What it should look like when done

1. Agonizing Blast offers a one-of choice among the Warlock cantrips that deal damage; the picked one adds Charisma to that spell's damage.
2. Blessed Strikes (Cleric) and Elemental Fury (Druid) offer their two options; Potent Spellcasting adds Wisdom to the class's cantrips, the other option adds nothing here.
3. SRD 5.1 is untouched.

#### 4. How to do it

Technical choices (ADR 002):
- **Bundles, as CONT-77 and CONT-159.** Each option is a feature entity made by the importer from the SRD line, and the effect sits on that entity.
- **Agonizing Blast's eligible cantrips are the three in the pack** (Warlock, level 0, with damage: Chill Touch, Eldritch Blast, Poison Spray); a test compares the list with the pack. The pick is of the cantrip, not limited to cantrips the character knows.
- **The set is for the 2024 import only.** SRD 5.1's invocation has the same index and stays fixed on Eldritch Blast (CONT-86).
- **Divine Strike and Primal Strike are options with no effect** (their extra weapon dice are not in the row's hat).

#### 5. Stored data

No stored shape changes. A character with these features has a new pending choice; it is not an error.

#### 6. What a person will see

The Features tab lists the choice with the generic choice panel.

#### 7. Tests

`engine-cont-160.test.ts`, 20 tests on the built pack: the offers, the eligible list against the pack, each cantrip's bonus on its own spell only, the formula of the picked cantrip's damage, nothing before a pick, each class's Potent Spellcasting on its own class only, and SRD 5.1's invocation unchanged. Control numbers: golden C 2024's Charisma and golden B 2024's Wisdom (SPEC §6.7), compared with the computed modifier.

#### 8. Checked against the source

SRD 5.2.1 (derived invocation file from the pinned PDF page 72, and `5e-SRD-Features.json` at `e6edf9a`): Agonizing Blast "Choose one of your known Warlock cantrips that deals damage. You can add your Charisma modifier to that spell's damage rolls"; Blessed Strikes and Elemental Fury "Potent Spellcasting. Add your Wisdom modifier to the damage you deal with any [Cleric/Druid] cantrip". `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

Divine Strike, Primal Strike and the Improved features; Agonizing Blast's repeat.

#### 10. Rake check

Everything is data (cantrip and class are keys in a path); missing is not broken (no pick adds nothing); no golden value changed; no string in a component.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` and `pnpm typecheck` clean; `pnpm test` 316 files, 3546 passed, 0 failed, 97.6 s (plus 2 passed in the second suite); `pnpm e2e` 178 passed, 0 failed, 2.4 min.

**Counts moved:** the 2024 pack 2048 to 2055 entities (2 + 2 + 3 new features); `engine-cont-183` now counts the 28 options by their tag, because the new cantrip features share the id prefix.

**Differences from the row:** none.

**Found, not fixed:** (1) Agonizing Blast is repeatable in the SRD (a different cantrip each time); an invocation can be picked once, so a second cantrip is not modelled. (2) The pick is not limited to cantrips the character knows. (3, CONT-208) Divine Strike, Primal Strike and the Improved Blessed Strikes and Improved Elemental Fury effects have no mechanics.

**Changelog:** one line.

---

### CONT-166 Magic Initiate's cantrips come from one list, and a second take names a different list

**Hat:** A choice keeps to the list its own earlier picks share, and a later take leaves out the list an earlier take settled on
**Depends on:** CONT-107
**Size:** S
**Screen:** No
**SPEC:** §5.5 (grants, choose)

---

#### 1. Where the code lives

- `packages/schema/src/grant.ts` — the choice filter gains `classListNew`.
- `packages/engine/src/gather.ts` — `ChooseFilter.classListNew`; `classesPicked` reads a take's picks (`commonOf`) and takes out the list an earlier take settled on.
- `packages/content/mechanics/srd-2024/feat/magic-initiate.json` — the cantrips filter says `classListFrom: "cantrips"` and `classListNew: true`.
- `packages/system-5e/src/{system,pack,character}.ts` — `FIFTH_EDITION_SCHEMA_VERSION` 33 → 34 and the two steps.
- `apps/web/public/schema/5e/pack.schema.json` — regenerated.
- Tests: `packages/content/test/engine-cont-166.test.ts` (5), `packages/system-5e/test/character.test.ts` (2 steps).

#### 2. What is missing now

Magic Initiate (SRD 5.2.1) offered the 24 cantrips of the three lists for both picks, so a Cleric cantrip and a Wizard cantrip were both accepted. A second take could name the list of the first.

#### 3. What it should look like when done

1. Each cantrip pick narrows the next to the classes all picks so far share, within Cleric, Druid and Wizard.
2. Two cantrips with no class in common give `notAnOption` for each.
3. A later take's cantrips leave out the class an earlier take settled on. A take settles on a class only when its picks share exactly one class within the three; otherwise it leaves nothing out.

#### 4. How to do it

Technical choices (ADR 002): no grant picks a bare list, so the list is still read from the cantrips (as CONT-107 did). `classListFrom` may now name the filter's own grant, so no new "one list" field is needed. `classListNew` is the one new field. A take whose picks still share several classes (Guidance alone is Cleric and Druid) leaves nothing out, so a warning is never given for a list the person did not settle on.

#### 5. Stored data

`classListNew` is optional in a pack's entities: version 33 → 34 with the pure steps `(file) => ({ ...file })` in `pack.ts` and `character.ts`, tested in `character.test.ts`. No stored character value changes.

#### 6. What a person will see

Not a new screen. At level 4 and 8, the second cantrip of Magic Initiate offers cantrips of the list the first is on; the second take offers no cantrip of the list the first settled on.

#### 7. Tests

- `content/test/engine-cont-166.test.ts` (5): 24 cantrips before a pick; after Guidance, Light is offered and Fire Bolt and Mage Hand are not; Guidance + Fire Bolt warn twice, Guidance + Light and Fire Bolt + Mage Hand do not; take 1 Guidance + Light (Cleric) then take 2 Fire Bolt + Mage Hand is clean, and take 2 Guidance + Light warns twice and Sacred Flame is not offered; take 1 Guidance alone leaves 24.
- `system-5e/test/character.test.ts` (2): the 33 → 34 steps of a character and of a pack.
- Control values: the `classes` in `5e-SRD-Spells.json` (5e-database e6edf9a): guidance Cleric, Druid; light Bard, Cleric, Sorcerer, Wizard; sacred-flame Cleric.

#### 8. Checked against the source

SRD 5.2.1, Magic Initiate (as CONT-107 §8): the cantrips are "from the Cleric, Druid, or Wizard spell list" and "you must choose a different spell list each time".

#### 9. Not in this ticket

Nothing split off.

#### 10. Rake check

Everything is data (the three classes are in the file); a missing pick or class narrows nothing and does not fail; a stored-shape change has its steps and tests; no golden value changed; only fixtures' version numbers moved.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 1267 files, no fixes; `pnpm typecheck` clean; `pnpm test` 317 files, 3553 passed, 0 failed, 107.2 s (plus 2 passed in the second suite); `pnpm e2e` 178 passed, 0 failed, 2.4 m. Built packs rewritten (`built/*.json`, version number only).

**Existing tests edited:** version numbers 33 → 34 in the golden fixtures and `character.test.ts`; the "newer" cases 34 → 35 (`character.test.ts`, `import-character.test.tsx`). No expected golden value changed.

**Found, not fixed:** `import-frame.test.ts` (CONT-04) fails two tests without this change: the fetched source holds 27 files for 2024, the test expects 25 (5e-database e6edf9a). Not this row's.

**Changelog:** one line.

---
**Main files:** `packages/content/src/import/magicItemKinds.ts` (two more families), `packages/system-5e/src/item-switches.ts` (new), `module.ts` (one line in `entities`), `rests.ts` (both rests), `apps/web/src/sheet/sections/Items.tsx`, `apps/web/src/systems.ts`.
Mechanics: `srd-2014/item/` and `srd-2024/item/`, 16 new files each (6 `potion-of-giant-strength-<giant>`, 10 `potion-of-resistance-<type>`). `packages/content/built/` regenerated.
Tests: `packages/content/test/engine-cont-179.test.ts`, `apps/web/test/cont-179-potion-switch.test.tsx`, `import-counts.test.ts` (16 more items).

#### 2. What is missing now

SRD 5.2.1 has the two potions as one entity each with a table, so a character cannot say which kind it carries. No potion of either ruleset has mechanics: no path says an item's effect ends after an hour.

#### 3. What it should look like when done

1. The import makes 6 potions of giant strength (hill to storm) and 10 potions of resistance (Acid to Thunder) of SRD 5.2.1, `variantOf` the entity, with the table's rarity.
2. All 32 potions (both rulesets) have a toggled effect: the Strength score (and its maximum) at the giant's score, or resistance to the type. Not drunk, nothing.
3. A carried potion has a switch on the Gear tab, off at first. Turning it on is the drink.
4. A short rest or a long rest switches it off.

#### 4. How to do it

Technical choices (ADR 002; no schema change, `toggle` and `state.toggles` exist):
- **The effect is a switch, as a spell's is (ADR 021).** A carried item whose switch is on is had (`switchedItems`, named in `entities`); an equipped one is named by `equipmentOf` already and is not named twice.
- **The end is a rest.** Both SRDs make a short rest at least an hour, so the effect of a one-hour potion is over at any rest. A person can also end it by hand. No round counting (ADR 021 item 4).
- **Drinking does not take the potion from the row.** The quantity is the person's, one tap, as before; one change per tap keeps Undo simple.
- The giant potions' maximum follows the score by `with: "str"`, so one switch turns both on.

#### 5. Stored data

Nothing stored changes: `state.toggles` already holds the switches.

#### 6. What a person will see

A row of a potion in the Gear tab gets a switch "Drunk: its effect lasts 1 hour". The label is the item's data.

#### 7. Tests

- `engine-cont-179.test.ts` — 15 (golden B STR 17, maximum 20; golden A STR 13): the build and kinds; six scores and the maximum drunk or not; 20 raised to 21 and two potions giving the larger; ten resistances in both rulesets; the switch listed, drunk, undone, refused; both rests end it; a worn potion named once.
- `cont-179-potion-switch.test.tsx` — 2: the switch off and on.

#### 8. Checked against the source

5e-database `e6edf9a`, both rulesets: SRD 5.2.1 "your Strength score changes for 1 hour … no effect on you if your Strength is equal to or greater than that score"; "Resistance to one type of damage for 1 hour"; the table's scores 21, 23, 25, 27, 29 and ten damage types. SRD 5.1's ten potions of resistance and six of giant strength are items already. `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

Taking a potion out of the row when it is drunk; counting the hour in minutes.

#### 10. Rake check

Everything is data except one small module file; no ruleset check; only SRD words; no string literal in a component (the label is data); no golden value changed.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 1295 files, no fixes; `pnpm typecheck` clean; `pnpm test` 319 files, 3570 passed, 0 failed, 101.2 s, plus the speed project 2 passed; `pnpm e2e` 178 passed, 0 failed, 2.1 min (the first run had one `real-packs` count to move: SRD 5.2.1 now has 2071 entities). The counts in `built-in.test.ts`, `packs.test.ts` and `import-counts.test.ts` moved by the 16 kinds (a count, never a golden value).

**Differences from §3:** none.

**Found, not fixed:** nothing new.

**Changelog:** one line.

### CONT-209 The Heavy weapon property reads the swapped stat

**Hat:** The Heavy property judges the stat the attack uses
**Depends on:** CONT-162 (found it, closed)
**Size:** S
**Screen:** No
**SPEC:** §5.4, §6.1 step 5; ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/attacks.ts` — changes (`heavySources`, one caller). `packages/system-5e/test/rolls.test.ts` — one new test.

#### 2. What is missing now

`heavySources` read `abilities.<stat>.score` of the weapon kind's stat (`ATTACK_STATS[weapon.kind]`). A weapon whose stat an effect swapped (CONT-162, Shillelagh) kept being judged Heavy by Strength. Measured before the change: the new test fails.

#### 3. What it should look like when done

1. Under a ruleset whose Heavy rule is by score (2024), a Heavy weapon is judged by the score of the stat its attack uses, the swapped one when an effect swapped it.
2. Golden B (STR 17, DEX 13), a maul swapped to Dexterity: with DEX 13 no step; with DEX 12 `rule heavyWeapon -1 -1`. With base STR 10 (score 12) swapped to Dexterity: no step.
3. 2014 (Heavy by size) and unswapped weapons give the same modes as before.

#### 4. How to do it

`heavySources` takes the attack's stat (`statFor(read)`, the same value the hit, damage and roll targets use) instead of reading the kind's stat. No other code changes.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The same numbers, except a swapped weapon's Heavy disadvantage now follows the swapped stat.

#### 7. Tests

- `packages/system-5e/test/rolls.test.ts` — "CONT-209: 2024: an effect that swaps the weapon stat makes the swapped score the one judged". The scores are golden B's bases (STR 15 + 2, DEX 13) and the 2024 rule's minimum of 13 (`rulesets`), not a run's output.

#### 8. Checked against the source

The Heavy minimum of 13 is the existing `heavyWeapon` rule of the 2024 ruleset; not changed.

#### 9. Not in this ticket

Nothing.

#### 10. Rake check

- **Everything is data:** the stat is a name read from the swap path, never written in code.
- **Golden tests:** none changed.
- **Stored data:** none.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` and `pnpm typecheck` clean; `pnpm test` 319 files, 3571 passed, 0 failed, 103.2 s (unit) and 2 passed (speed). `pnpm e2e` not run: `apps/web` is untouched. 1 new test; it fails without the change.

**Differences from §3:** none.

**Found, not fixed:** nothing new.

**Changelog:** one line.

---

---

### CONT-199 The sheet shows the move without provoking (`speed.shift`, CONT-156) beside the Speed for a character that has it

**Hat:** The Main tab names the move without provoking when the character has one
**Depends on:** CONT-156 (computes `speed.shift`, closed)
**Size:** S
**Screen:** Yes, one chip on the Main tab (BRIEF Part 5, P4, sheet 1; the chip is the senses chip's, CONT-141)
**SPEC:** §6.1 (breakdown), §9

---

#### 1. Where the code lives

**Main files:** `packages/system-5e/src/sheet-shift.ts` (`fifthEditionShift`), `apps/web/src/sheet/sections/Shift.tsx`, `apps/web/src/sheet/tabs.ts`, `apps/web/src/systems.ts`, `apps/web/src/locales/en/checks.json` (`movement`, `shift`).

#### 2. What is missing now

CONT-156 computes `speed.shift` with a breakdown, and no screen shows it.

#### 3. What it should look like when done

1. A character with `speed.shift` above 0 sees a "Movement" section on the Main tab, with one chip "Move without provoking" and the distance. A long press opens the breakdown.
2. A character with 0 sees no section.

#### 4. How to do it

Technical choices (ADR 002):
- **A Main-tab section after the Skills, before the Senses, not a sixth header cell.** The header's stats row is five fixed cells on the board `V3-Sheet`; a sixth for a number most characters lack would crowd every character's header. The chip is the senses chip's, the same `SheetNumber`.
- **A module function names the path** (`fifthEditionShift`, in its own file), as `fifthEditionSenses` does, so the web code asks no rule.
- No schema change, no migration.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Two new keys, `checks` namespace: `movement`, `shift`. No new look: the section reuses the senses chip's parts and tokens. No screenshot: no built-in character has the number (it needs Fighter 5 or Champion 3); the markup is checked by a test.

#### 7. Tests

- `packages/system-5e/test/cont-199.test.ts` (2): the path at 15; nothing at 0 or when missing.
- `apps/web/test/cont-199-shift.test.tsx` (2): golden B draws nothing; with `speed.shift` set to 15 by a manual edit (30-foot Speed halved, SRD 5.2.1 Tactical Shift), "Movement", "Move without provoking", "15 ft" and `data-path="speed.shift"`.

#### 8. Checked against the source

Nothing new: no rules fact beyond CONT-156's.

#### 9. Not in this ticket

- A line of the move on the Turn tab: not asked.

#### 10. Rake check

- No string literal in a component; no look written in it; no rule in it. No stored shape changed.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 0 errors (5 warnings in other rows' files); `pnpm typecheck` clean; `pnpm test` 323 files, 3587 passed, 0 failed, 105.2 s, plus the speed project 2 passed; `pnpm e2e` 178 passed, 0 failed, 2.1 min. `sheet.test.tsx` counted the Main-tab section files (15); it counts 16 now, one new section.

**Differences from §3:** none.

**Found, not fixed:** nothing.

**Changelog:** one line.

### CONT-198 The roll log shows the faces a reroll replaced

**Hat:** The dice of a roll show the face a reroll replaced
**Depends on:** CONT-165 (keeps the replaced faces in the roll record, closed)
**Size:** XS
**Screen:** Yes, one small line under a die (the Roll dialog and the Dice page's last roll; BRIEF Part 5, P5, sheet 1)
**SPEC:** §6.5

---

#### 1. Where the code lives

**Main files:** `apps/web/src/shared/DicePanel.tsx` (`facesOf`, `Faces`), `apps/web/src/locales/en/dice.json` (one key, `was`).

#### 2. What is missing now

CONT-165 stores, in a term's `replaced`, each die a reroll gave a new face and the face it showed first. No screen read it, so a rerolled 1 vanished from the result.

#### 3. What it should look like when done

1. A die whose face a reroll replaced shows "was 2" under it. The die keeps the new face.
2. A die that was not rerolled shows nothing extra.

#### 4. How to do it

Technical choices (ADR 002): `Faces` is the one component that draws a roll's dice (last roll, Roll dialog, formula roll), so the line is added there and every place that shows dice gets it. `facesOf` carries `was` for the die at that index of the term's `results`. The Dice page's history lists only a label, a time and a total, so it has no dice to mark.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

New key, `dice` namespace: `was` "was {{face}}". The line uses the muted text token and the 12 px size token; no look is written in the component beyond them. No screenshot: a reroll needs a Fighter with Great Weapon Fighting and typed faces, which no board shows; the markup is checked by a test.

#### 7. Tests

- `apps/web/test/dice.test.ts`, 1: `facesOf` gives `was` 2 for the second die of a term whose `replaced` lists die 1, face 2; none on a record without `replaced`; the record passes the schema.
- `apps/web/test/dice-replaced.test.tsx`, 1: `Faces` writes one "was 2" line, and none for a record with no reroll.

#### 8. Checked against the source

Nothing to check: no rules fact.

#### 9. Not in this ticket

- A roll log screen listing every record: none exists yet; the Dice page's history shows label, time and total only.

#### 10. Rake check

- No string literal in a component: one i18next key. Everything is data: the face comes from the record. No stored shape changed.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 0 errors (other rows' warnings); `pnpm typecheck` clean; `pnpm test` 320 files, 3573 passed, 0 failed, 106.3 s, plus the speed project 2 passed; `pnpm e2e` 178 passed, 0 failed, 2.3 min.

**Differences from §3:** none.

**Found, not fixed:** `pnpm lint` warns about unused variables in `packages/content/test/engine-cont-122.test.ts` and `engine-cont-176.test.ts` (other rows' files).

**Changelog:** one line.

### CONT-195 Shield +N, Shield of Missile Attraction and Ammunition +N take the shield or ammunition the person picks

**Hat:** A magic shield or ammunition names its base as a magic weapon or armor does
**Depends on:** CONT-121 (`magic.base`, the row's `base`), CONT-182
**Size:** S
**Screen:** No — the Gear tab's pick (CONT-121) already offers the items an item may be.
**SPEC:** §5.3 (item), §5.8 (migrations), §6.8 (mechanics); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/entity-types.ts` — `magic.base.category` takes `shield` and `ammunition`; the item's own category may be the base's.
- `packages/system-5e/src/equipment.ts` — a shield with a picked base is worn as a shield and its base is named too; an item with no fitting base counts as `gear`.
- `packages/system-5e/src/training.ts` — the base shield's AC effects are suppressed with the shield's when it is worn untrained.
- `packages/system-5e/src/system.ts`, `pack.ts`, `character.ts` — schema version 34 → 35 with a step each; `apps/web/public/schema/5e/pack.schema.json` and `packages/content/built/*.json` written again.
- `packages/content/mechanics/srd-2014/item/` (4 files) and `srd-2024/item/` (7 files).
- Tests: `packages/content/test/engine-cont-195.test.ts` (new), `packages/system-5e/test/entity-types.test.ts`, `character.test.ts`.

#### 2. What is missing now

`magic.base.category` is `weapon` or `armor`, so Shield +1 to +3 (SRD 5.2.1), Shield of Missile Attraction and Ammunition +1 to +3 (both SRDs) have no base to name. Measured after `pnpm fetch-source`: they are `manual` and a Shield +1 gives no armor class.

#### 3. What it should look like when done

1. A magic shield or ammunition may say `magic.base` with category `shield` or `ammunition`, and keep its own category, which is the importer's.
2. Golden B (2024) with Shield +1 on the Shield: armor class 14 (11 + 2 + 1); +2: 15; +3: 16. A Shield alone: 13.
3. Golden A (2014) with a Shield of Missile Attraction on the Shield: 12, attuned or not.
4. No base, or a base of another category, warns `baseNeeded` and the item is `gear`: armor class 11.
5. Ammunition +1 to +3 on an arrow or bolts warns of nothing; with no base, `baseNeeded` `unpicked`.

#### 4. How to do it

A shield's armor class is an effect of the shield item, not a block, so `equipmentOf` names the picked shield as well as the magic one, with no `dormant` mark: the shield's own benefits are not magic. The magic bonus is the existing `ac.bonus` step. The category of an item whose base does not fit becomes `gear`, so it is not worn. A weapon or armor base still needs the item to be `gear` (CONT-121's test stands).

#### 5. Stored data

`FIFTH_EDITION_SCHEMA_VERSION` 34 → 35. A step in the character and the pack chains, each pure and tested: no stored field changes, so a file is kept as it is.

#### 6. What a person will see

Not a screen. The Gear tab's base pick (CONT-121) offers the shields or the ammunition.

#### 7. Tests

- `engine-cont-195.test.ts` — 6 tests: the build, the armor classes of §3, one shield at a time, the warnings.
- `entity-types.test.ts`, `character.test.ts` — the schema rule and the two migration steps.

#### 8. Checked against the source

SRD 5.2.1 and SRD 5.1 text in the fetched 5e-database: Shield +N ("a +N bonus to Armor Class, in addition to the Shield's normal bonus to AC"), Ammunition +N, Shield of Missile Attraction (Armor (shield)). The Shield is +2 AC.

#### 9. Not in this ticket

- Resistance to ranged weapon damage and the curse of Shield of Missile Attraction: no effect can say "from ranged weapon attacks"; the file keeps `meta.manual: true`.
- Ammunition's bonus to the attack that fires it: ammunition is named, not yet read by the attack.

#### 10. Rake check

- **Never change a golden value:** none changed; only `systemSchemaVersion` in the fixtures.
- **Stored-shape change:** migration 34 → 35 with a test, both chains.
- **No rules text without a license:** the tests hold numbers and ids.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` no fixes; `pnpm typecheck` clean; `pnpm test` 321 files, 3582 passed, 0 failed, 111.3 s; `pnpm e2e` 178 passed, 0 failed, 2.2 min.

**Differences from §3:** none.

**Found, not fixed:** the ammunition bonus does not reach the attack (CONT-213); Shield of Missile Attraction's resistance to ranged weapon attacks (CONT-212) and its curse (§9).

**Changelog:** one line.

---

### CONT-190 A number in the roll dialog's "On a hit" line opens its breakdown

**Hat:** The DC in a hit's save line opens its breakdown
**Depends on:** CONT-152
**Size:** S
**Screen:** Yes — the roll dialog (BRIEF Part 5 sheet 1, board V3-Roll); the breakdown sheet it opens is SHEET-33's
**SPEC:** §6.1 (a number shown has a breakdown), §7.2

---

#### 1. Where the code lives

**Main file:** `apps/web/src/shared/RollDialog.tsx` — changes. `apps/web/e2e/roll-rider.spec.ts` — one more step in the CONT-152 test.

#### 2. What is missing now

The "On a hit" line says "Constitution saving throw, DC 13." as plain words. `HitRider.save.path` (`hit.dc.cunningStrike`) already carries the path, and `compute()` has a breakdown for it, but nothing in the dialog opens it.

#### 3. What it should look like when done

1. The DC in the line is a button named by its number. Tapping it opens the breakdown sheet of its path over the roll dialog.
2. Escape or the close button closes the breakdown only; the roll dialog and its switches stay as they were.
3. The line reads the same as before: "Constitution saving throw, DC 13. A failed save: Poisoned."

#### 4. How to do it

Decision: the dialog keeps its own `shownPath` and draws `BreakdownSheet` after its own sheet. The sheet's `open` state allows one panel at a time, so going through `sheet.breakdown(path)` would close the dialog and lose the switches. The translation `riderSave` is split around a marker (`%DC%`) so a translation keeps its own word order and the number is still one string key.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

At 360 px, the DC is bold and underlined inside the line. No new i18n key.

#### 7. Tests

- `apps/web/e2e/roll-rider.spec.ts` — Golden B: tapping DC `13` opens the breakdown ("Rider save DC" in it), Escape closes it, the on-hit line is still there.

#### 8. Checked against the source

Nothing to check.

#### 9. Not in this ticket

- Other numbers inside dialogs (the damage bonus, the d20 bonus): not asked for here.

#### 10. Rake check

- **A number shown has a breakdown:** this row is that rule for the DC.
- **No user-facing string in a component:** the text stays in `roll.json`; the only literal is the internal marker.
- **No look in a component:** classes only.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` no fixes; `pnpm typecheck` clean; `pnpm test` 3582 passed, 0 failed, 106.8 s; `pnpm e2e` 178 passed, 0 failed, 2.2 min.

**Differences from §3:** none.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-205 The Combat tab marks a magical weapon · XS

**Hat:** The Combat tab says "Magical" on an attack whose weapon the sheet computes as magical
**Where:** `apps/web/src/sheet/sections/Attacks.tsx`, `apps/web/src/locales/en/attacks.json`
**Depends on:** CONT-162 (closed: it computes `AttackShown.magical`)
**Screen:** Yes, one word in an existing row: the weapon-kind line of the attack row on the Combat tab (BRIEF P4, "the greatsword attack row"); no new board.

**What it should look like when done:**
1. An attack with `magical: true` reads "Melee · Magical" (or "Ranged · Magical") in its row, before the mastery part.
2. The damage type shown is the one the sheet computes (`damage.type`, already read from `attacks.<key>.damageType`), so Shillelagh's Force in SRD 5.2.1 shows as Force.
3. An attack that is not magical shows no word.

**Tests:** `apps/web/test/attacks.test.tsx` — Golden A (SRD 5.1 cleric 1) with a club and Shillelagh on shows `Club|Melee · Magical` and Bludgeoning; off shows `Club|Melee` and no "Magical". Control values: SRD 5.1 Shillelagh text ("The weapon also becomes magical, if it isn't already"), checked in CONT-162 §8.
**What came out of it:** Damage type needed no change: the row already shows the computed type. The word goes in the kind line, as one more part joined by the existing separator, from a new `magical` key in `attacks.json`. Nothing stored changes. Found, not fixed: nothing. Phone-width screenshot: not taken, the row gains one word in an existing line.

### CONT-194 A feature's heal honours "I roll myself"

**Hat:** The Features tab's use-and-heal button counts the faces the person types
**Depends on:** CONT-155, SHEET-74
**Size:** S
**Screen:** Yes, a field row on the Features tab (the cast panel's typed-faces fields, reused); no new board
**SPEC:** §6.5

---

#### 1. Where the code lives

**Main file:** `apps/web/src/sheet/sections/FeatureList.tsx` — changes (`Uses`).
- `apps/web/e2e/real-packs.spec.ts` — one new test.

#### 2. What is missing now

With "I roll myself" on, the cast panel's healing counts the typed faces (SHEET-74). The Features tab's "Use and heal" button called `panelDie()` always, so Second Wind rolled the fair die.

#### 3. What it should look like when done

1. With "I roll myself" on, a feature's heal shows one number field per die of its formula, above the button.
2. The button is disabled until every die has a face inside its range.
3. The heal counts the faces typed: hit points 1, a typed 7, Fighter level 1 gives 9.
4. With the setting off, nothing changes: no fields, the fair die.

#### 4. How to do it

`Uses` reads `rollMyself` from `useSettings`, builds the fields with `diceFields` from the parsed heal formula, and draws the shared `TypedFaces`. `healWithUse` takes `typedDie(typedNumbers(...))` when the setting is on, and clears the fields after the roll.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The fields reuse the dice panel's `typed` and `typedDie` strings (namespace `dice`). No new key.

#### 7. Tests

- `apps/web/e2e/real-packs.spec.ts` — CONT-194: Second Wind at 1 hit point with "I roll myself" on: button disabled, 7 typed, uses 1 of 2 left, hit points 9 of 12.
- `apps/web/test/features.test.tsx` — the existing static render still passes with the setting off.
- Control numbers from: the SRD 5.2.1 Second Wind formula (1d10 + Fighter level), as CONT-155.

#### 8. Checked against the source

Nothing to check.

#### 9. Not in this ticket

- The Preserve Life share (CONT-187) rolls nothing, so it has no faces to type.

#### 10. Rake check

- **No user-facing string in a component:** the labels are the existing `dice` keys.
- **No look in a component:** the fields are the shared `TypedFaces`.
- **Never change a golden value:** none touched.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` clean (no errors); `pnpm typecheck` clean; `pnpm test` 321 files, 3582 passed, 0 failed, 108.4 s; `pnpm e2e` 179 passed, 0 failed, 2.3 min.

**Differences from §3:** none.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

---

### CONT-196 Mithral Armor takes away the Strength requirement and the stealth disadvantage of the armor it is made of

**Hat:** A magic armor's base can clear two numbers of the armor it is made of
**Depends on:** CONT-121 (`magic.base`), CONT-182
**Size:** S
**Screen:** No — the Gear tab's base pick (CONT-121) already offers the items an item may be.
**SPEC:** §5.3 (item), §5.8 (migrations), §6.8 (mechanics); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/entity-types.ts` — `magic.base.clears`, new.
- `packages/system-5e/src/equipment.ts` — `withBase` leaves the cleared fields out of the base armor's block.
- `packages/system-5e/src/system.ts`, `pack.ts`, `character.ts` — schema version 35 → 36 with a step each; `apps/web/public/schema/5e/pack.schema.json` and `packages/content/built/*.json` written again.
- `packages/content/mechanics/srd-2014/item/mithral-armor.json`, `srd-2024/item/mithral-armor.json` — new.
- Tests: `packages/content/test/engine-cont-196.test.ts` (new), `engine-cont-182.test.ts` (one line), `packages/system-5e/test/entity-types.test.ts`, `character.test.ts`.

#### 2. What is missing now

Measured on `dbb1ce1` after `pnpm fetch-source`: Mithral Armor is `gear` with `meta.manual: true` in both SRDs. A character who wears one has no armor class from it. A base block alone would keep the base's Strength requirement (speed lost) and stealth disadvantage, which the item removes.

#### 3. What it should look like when done

1. `magic.base` may say `clears`: a list of `strRequirement` and `stealthDisadvantage`, each once, at least one; only on an armor base.
2. Mithral Armor of both SRDs names the eight armors (medium and heavy, not hide) and clears both.
3. Golden B (2024 fighter 1) with Strength set to 10: plate alone gives speed 20, disadvantage on Stealth, armor class 19; Mithral Armor on plate gives speed 30, no disadvantage, armor class 19.
4. No base, or hide armor, warns `baseNeeded` (CONT-121).

#### 4. How to do it

**Technical choices (ADR 002):**
- **A list on the base, not an effect.** Both numbers are read from the worn armor's block (`rolls.ts`, `combat.ts`), and `withBase` already builds that block, so removing the fields there fixes the speed, the stealth mode and the breakdown steps together. An effect would need a new target for each.
- **The names are the block's own field names**, so a later field joins the list in one place.
- The base armor entity is not changed; only the block of the item made of it.

#### 5. Stored data

`FIFTH_EDITION_SCHEMA_VERSION` 35 → 36. A step in the character and the pack chains, each pure and tested: `clears` is optional, so a file is kept as it is.

#### 6. What a person will see

Not a screen. A worn Mithral Armor no longer slows a weak character or gives disadvantage on Stealth.

#### 7. Tests

- `engine-cont-196.test.ts` — 6: the build, the base's own numbers in the SRD, plate alone against Mithral Armor on plate, a chain shirt, the warnings.
- `entity-types.test.ts`, `character.test.ts` — the schema rule and the two migration steps.
- Mutation: with `withoutCleared` taken out of `withBase`, the Mithral plate test fails.

#### 8. Checked against the source

Both SRDs' Mithral Armor text at the pinned commit `e6edf9a`: "If the armor normally imposes disadvantage on Dexterity (Stealth) checks or has a Strength requirement, the mithral version of the armor doesn't." SRD 5.1: "Armor (medium or heavy)"; SRD 5.2.1: "Any Medium or Heavy, Except Hide Armor". SRD 5.1 gives no exclusion of hide, but its Hide Armor is medium, so the list follows SRD 5.2.1 and CONT-182's Adamantine Armor lists. `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

- Wearing the armor "under normal clothes": no number.

#### 10. Rake check

- **Never change a golden value:** none changed; only `systemSchemaVersion` in the fixtures.
- **Stored-shape change:** migration 35 → 36 with a test, both chains.
- **Everything is data:** only files and a schema list.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 1318 files, no fixes; `pnpm typecheck` clean; `pnpm test` 322 files, 3592 passed, 0 failed, 109.3 s; `pnpm e2e` 179 passed, 0 failed, 2.3 min. `engine-cont-121.test.ts` named Mithral Armor as the manual item; it now names Ammunition.

**Differences from §3:** none.

**Differences from the text of SRD 5.1:** its Mithral Armor says "medium or heavy" with no exclusion, so hide armor (medium) is a fit by the letter. The file excludes it, as SRD 5.2.1 does and as CONT-182 did for Adamantine Armor. Decided here as a technical choice; a mismatch only changes which bases the pick offers.

**Found, not fixed:** none.

**Changelog:** one line.

---

### CONT-201 The sheet shows a jump line and the heavily-encumbered disadvantage is rolled

**Hat:** Show a jump and roll a heavy load
**Depends on:** CONT-131 (closed, read: §11 "Found, not fixed")
**Size:** S
**Screen:** Yes (a chip row on the Main tab; no board of its own, see §11)
**SPEC:** §6.5 (roll modes), §7.2 (breakdown); ADR 004

---

#### 1. Where the code lives

**Main files:** `apps/web/src/sheet/sections/Jump.tsx` (new), `packages/system-5e/src/sheet-senses.ts` (`fifthEditionJump`), `packages/system-5e/src/combat.ts` (`load.heavy`), `packages/system-5e/src/rolls.ts` (`loadSources`), `packages/system-5e/src/attacks.ts`.
- `apps/web/src/systems.ts`, `apps/web/src/sheet/tabs.ts`, `apps/web/src/locales/en/checks.json`, `breakdown.json`.
- `apps/web/test/cont-201-jump-load.test.tsx` — new.

#### 2. What is missing now

1. `jump.long`, `jump.high`, `jump.leap` are computed (CONT-131) and no screen shows them.
2. `speed.loadReduction` is computed and nothing gives the disadvantage SRD 5.1 attaches to a heavy load.

#### 3. What it should look like when done

1. The Main tab has a "Jumping" section after the senses: chips "Long jump" and "High jump" (feet, breakdown on long press), a line that a standing jump goes half as far, and chips "Leap" and "Leap cost" only while `jump.leap` is above 0.
2. Under the house rule `variant` encumbrance, a load above 10 times Strength (and not spared by `speed.loadReduction.ignore`) gives disadvantage on checks, saves, skills, initiative and weapon attacks that use Strength, Dexterity or Constitution. Exactly 10 times gives none. The breakdown names "Heavily encumbered".
3. Under `simple` and `none`, nothing changes.

#### 4. How to do it

`load.heavy` is 1 when `speed.loadReduction` is the heavy tier (20). `loadSources` reads it and adds one rule source of value −1 for the three stats, next to the untrained-armor sources. The section is the Senses chip row; its paths come from the module (`system.jump`).

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The Main tab's Jumping section (long jump 17 ft, high jump 6 ft on golden B). A d20 test of Strength, Dexterity or Constitution rolls two d20 and keeps the lower while the load is heavy.

#### 7. Tests

`apps/web/test/cont-201-jump-load.test.tsx` — 17 and 6 on golden B; no leap; leap and cost chips; the load at 170 lb (no disadvantage) and 171 lb (disadvantage on STR/DEX/CON, none on WIS); the breakdown step; `simple` does nothing.

#### 8. Checked against the source

- SRD 5.1 "Variant: Encumbrance": "If you carry weight in excess of 10 times your Strength score, up to your maximum carrying capacity, you are heavily encumbered, which means your speed drops by 20 feet and you have disadvantage on ability checks, attack rolls, and saving throws that use Strength, Dexterity, or Constitution."
- SRD 5.1 "Jumping": a standing jump goes half as far. SRD 5.2.1 "Long Jump", "High Jump".

#### 9. Not in this ticket

- Spell attack rolls (their stat is the casting stat, and the SRD's "attack rolls that use Strength, Dexterity or Constitution" are weapon attacks in play).
- A number for the standing jump; it is said in words.

#### 10. Rake check

- **Everything is data:** the three stats are a list in the module; the jump paths come from the module.
- **Missing is not broken:** a missing path draws no chip.
- **No user-facing literal in a component:** every string is an i18next key.
- **No look in a component:** the chips are the Senses chips (tokens, `Part`).

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` no fixes; `pnpm typecheck` clean; `pnpm test` 325 files, 3603 passed, 0 failed, 107.2 s; `pnpm e2e` 179 passed, 0 failed, 2.3 min, plus `e2e/cont-201-jump.spec.ts` 1 passed, 0 failed, 7.3 s.

**Decisions (ADR 002):** the heavy tier is read from `speed.loadReduction`, so the Boots that spare the speed also spare the disadvantage, and the variant check lives in one place. No board in `docs/design/mockups/` draws a jump line, so the Senses chip row of CONT-141 is reused; no new look was invented.

**Differences from the row:** none.

**Found, not fixed:** spell attacks ignore the heavy load (see §9).

**Changelog:** one line.

---

### CONT-203 The spell window lists a spell's growth by slot level (its `scaling`) beside its damage rows

**Hat:** The Library's spell window lists a spell's `scaling`
**Depends on:** CONT-158 (the damage rows)
**Size:** S
**Screen:** Yes (the spell window)
**SPEC:** §5.7, §7.3; ADR 010, ADR 015

---

#### 1. Where the code lives

**Main file:** `apps/web/src/library/topics/spells.ts` — `scalingRow`, called from `damageRows`.
- `apps/web/src/locales/en/libSpells.json` — `property.growth` and the `growth.*` lines.
- Test: `apps/web/test/cont-158-spell-damage.test.ts` (2 new tests).

#### 2. What is missing now

The window lists `damage`, options and later damage (CONT-158) but not the `scaling` that grows `damage`.

#### 3. What it should look like when done

A "Growth" row after the damage rows: `+1d6 for each slot level above`; a cantrip: `+1d10 at character levels 5, 11 and 17`; with `every` N: `for every N slot levels above`; with `damageTypes`: the types in brackets, or "your choice of" when `pickOne`.

#### 4. How to do it

Technical choice (ADR 002): the cantrip levels come from the engine's `CANTRIP_LEVELS` (exported by `system-5e`, already a dependency of `apps/web`), so the window and the roll cannot disagree.

#### 5. Stored data

Nothing. No `schemaVersion` bump.

#### 6. What a person will see

A Growth row in the spell window.

#### 7. Tests

2 new: Fireball (1d6 per slot level, SRD 5.1 words) and Fire Bolt (1d10 at levels 5, 11, 17).

#### 8. Checked against the source

Both spells' growth is the SRD text; no `[ПРОВЕРИТЬ]` involved.

#### 9. Not in this ticket

A browser test with a real spell (the e2e mini-packs hold no spell with `scaling`); the window needs one, as CONT-158 §11 said.

#### 10. Rake check

No look in a component; every string is an i18next key; no golden value touched.

#### 11. What came out of it

**Gate, 2026-12-06:** lint 0 errors; typecheck clean; `pnpm test` 325 files, 3605 passed, 0 failed, 106.3 s (and 2 passed, speed); `pnpm e2e` 180 passed, 0 failed, 2.2 m. 2 new tests.

**Differences from the row:** the row says "by slot level"; the row also covers a cantrip's growth by character level, since `scaling` has both kinds.

**Found, not fixed:** none.

**Changelog:** one line.

---

### CONT-202 The cast panel asks for the level of a staff's cast and shows its charges

**Hat:** Pick the level of a staff cast
**Depends on:** CONT-170 (closed, read: §11 "Found, not fixed")
**Size:** S
**Screen:** Yes (a chip row and a line in the cast panel; no board of its own, see §11)
**SPEC:** §6.4; ADR 010 item 10, ADR 011 item 2

---

#### 1. Where the code lives

**Main files:** `apps/web/src/sheet/panels/CastPanel.tsx`, `packages/system-5e/src/sheet-spells.ts` (`GrantedSpell`), `apps/web/src/locales/en/cast.json`, `apps/web/test/cast.test.tsx`.

#### 2. What is missing now

`castSpell` takes a `level` and spends a grant's scaled cost, but the panel sends none: a staff cast always costs its base.

#### 3. What it should look like when done

1. A spell cast through a grant with `scaling` shows a "Cast at level" chip row from `scaling.from` (the spell's level when absent) to `scaling.max` (9 when absent); each chip reads "Level N · M charges".
2. A line "This cast spends M charge(s)." shows the cost of the picked level before the cast, and for a grant with a `cost` and no scaling.
3. The `badCostLevel` refusal reads as a string of the panel's locale.

#### 4. How to do it

`GrantedSpell` carries the grant's `cost` and `scaling`; the panel works the cost out the way `spendingUse` does (`cost + (level - from) * perLevel`) and sends `level` in the ask.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

Cure Wounds from the Staff of Healing: levels 1 to 4, 1 to 4 charges. Fireball from the Staff of Power: levels 5 to 9, 5 to 9 charges.

#### 7. Tests

`apps/web/test/cast.test.tsx` — the chips and costs of a staff grant (1 to 4), of a grant with its own `from` (5 to 7), and the line for the base cost.

#### 8. Checked against the source

The cost rule is `spendingUse` in `packages/system-5e/src/casting.ts` (CONT-170); the chips repeat its range.

#### 9. Not in this ticket

The dice of the spell at the level picked (the panel's dice follow the slot level only).

#### 10. Rake check

- **Everything is data:** the range and the cost come from the grant.
- **No user-facing literal in a component:** every string is an i18next key (with plural forms).
- **No look in a component:** the chips are the slot chips (tokens, `Part`).

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` no fixes; `pnpm typecheck` clean; `pnpm test` 325 files, 3605 passed, 0 failed, 108.7 s; `pnpm e2e` 180 passed, 0 failed, 2.3 min.

**Decisions (ADR 002):** `GrantedSpell` gets `cost` and `scaling` (a module type, not the stored schema, so no migration). The panel repeats the cost sum instead of asking the engine, because the preview needs it before a level is chosen. No board draws this row, so the slot chip row is reused; no 360x800 screenshot was taken.

**Differences from the row:** none.

**Found, not fixed:** the spell's dice in the panel do not follow the level picked for a staff cast (§9); filed as CONT-214 in the backlog.

**Changelog:** one line.

### CONT-204 Elemental Affinity of SRD 5.1 can be switched on: resistance to the ancestor's damage type

**Hat:** Each Dragon Ancestor sub-feature offers a resistance switch for its damage type
**Depends on:** CONT-159 (closed)
**Size:** S
**Screen:** No
**SPEC:** §5.4, §6.8; ADR 002

---

#### 1. Where the code lives

**Main files:** `packages/content/mechanics/srd-2014/feature/dragon-ancestor-<color>-<type>-damage.json` (10, one effect each); `packages/content/built/srd-2014.json`, written again; test `packages/content/test/engine-cont-159.test.ts`.

#### 2. What is missing now

A Draconic Sorcerer of SRD 5.1 has the Charisma bonus (CONT-159) but no way to take the resistance of Elemental Affinity.

#### 3. What it should look like when done

1. Each ancestor feature has a switch, off by default. On, from Sorcerer level 6, `defenses.resist.<type>` is 1 for the ancestor's type only.
2. Off, or below level 6, it is 0.
3. The quality gate is green.

#### 4. How to do it

One `toggle` effect on each of the ten files, `defenses.resist` `append` the type, `when` level 6 or more, as Rage does.

Technical choices (ADR 002):
- **A switch, not a paid effect.** The schema has no way to spend a resource when a switch is turned on (`spendsSlot` is for slots only). The switch label says "1 sorcery point, 1 hour"; the person spends the point on the Sorcery Points tracker, as Rage's use is spent by hand. No schema edit.

#### 5. Stored data

No stored shape changes. Nothing to migrate.

#### 6. What a person will see

Not a new screen: a switch in the existing effect switches list.

#### 7. Tests

`engine-cont-159.test.ts`, one new test: off gives 0; on at level 6 gives fire resistance for a red dragon and none for cold; on at level 5 gives 0.

#### 8. Checked against the source

SRD 5.1 Elemental Affinity (fetched `5e-SRD-Features.json`, `e6edf9a`), as CONT-159 §8: the 1 point and 1 hour come from that row's note. `[ПРОВЕРИТЬ]`: none.

#### 9. Not in this ticket

Spending the sorcery point and the 1-hour timer by the switch: filed as CONT-215.

#### 10. Rake check

Everything is data (type in a file and a path); an unpicked ancestor adds nothing; no golden touched; SRD text only; no stored data.

#### 11. What came out of it

**Gate, 2026-12-06:** lint, typecheck clean; `pnpm test` 325 files, 3608 passed, 0 failed, 99.1 s.

**Differences from the row:** the point and the hour are a label, not enforced (§4).

**Found, not fixed:** a switch cannot spend a resource or expire; filed as CONT-215.

**Changelog:** one line.

---

### CONT-210 SRD 5.2.1's Agonizing Blast can be picked again for a different cantrip, and a pick is limited to cantrips the character knows

**Hat:** A repeatable feature picked twice from one choice is taken twice
**Depends on:** CONT-160 (the bundles), CONT-66 (takes), CONT-71 (`hasIds`)
**Size:** S
**Screen:** No new screen: the generic choice panel lists the picks
**SPEC:** §5.5 (grants, choose), §5.8 (migrations); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/engine/src/gather.ts` (an item listed twice in one choice is a new take; a repeatable entity stays on offer).
- `packages/schema/src/character.ts`: a stored choice may list an id twice.
- `packages/system-5e/src/{entity-types,system,character,pack}.ts`: `repeatable` on a feature; `FIFTH_EDITION_SCHEMA_VERSION` 36 to 37 and the two steps.
- `packages/content/src/import/classes.ts`: Agonizing Blast is `repeatable`; each cantrip bundle has the prerequisite "knows that spell".
- `apps/web/src/sheet/panels/ChoicesPanel.tsx`: a pick listed twice has two chips with distinct keys.
- `apps/web/public/schema/5e/pack.schema.json`, `packages/content/built/*.json`, the version in the fixtures: written again.
- Tests: `packages/content/test/engine-cont-210.test.ts` (new, 6), `system-5e/test/character.test.ts` (the step), `schema/test/character.test.ts` (one expectation).

#### 2. What is missing now

Measured on `49bbb59`: a character's choice refused an id twice (`Holds an item twice`), so Agonizing Blast could be picked once, and a second cantrip was not modelled. The bundles did not say a cantrip must be known: any of the three could be picked.

#### 3. What it should look like when done

1. Agonizing Blast listed twice in the Eldritch Invocations choice is taken twice; the second take asks for its own cantrip (`...#cantrip-take-2`) and does not offer the cantrip of the first take.
2. Each picked cantrip gets the Charisma bonus on its own spell; the effects stay single per bundle.
3. A cantrip the character does not know gives an `unmetPrerequisite` warning and still applies.
4. Taken once, one cantrip choice. SRD 5.1 is untouched.

#### 4. How to do it

Technical choices (ADR 002):
- **A take is a new origin or a repeat in one list.** CONT-66 made a repeatable entity given from a new place a new take. The same grant listing the id twice is now the same: the step carries `again`.
- **The choice file keeps no uniqueness rule.** Gathering says what is offered; the stored list is data. The panel offers a repeatable entity again after it is picked.
- **"Limited to known cantrips" is a prerequisite, not a block** (CLAUDE.md: prerequisites warn, never block). The bundle's `entity` prerequisite reads `hasIds`, which holds the known and prepared spells (CONT-71). No new filter field was needed.
- **`repeatable` on a feature**, as on a feat; optional.

#### 5. Stored data

`FIFTH_EDITION_SCHEMA_VERSION` 36 to 37: `repeatable` on a feature is optional and a choice may list an id twice, which only loosens a rule; both steps are `(file) => ({ ...file })`, tested in `character.test.ts`.

#### 6. What a person will see

The Features tab: after one Agonizing Blast is picked, it is offered again in the invocations choice; a second take asks for a different cantrip. A cantrip not known shows the prerequisite warning.

#### 7. Tests

`engine-cont-210.test.ts` (6): repeatable and the bundle prerequisite; Charisma on two cantrips (golden C 2024's modifier, SPEC §6.7) and 0 on the third; the second choice offers the other two; one take, one choice; the invocation offered again; an unknown cantrip warns and applies.

#### 8. Checked against the source

SRD 5.2.1, Agonizing Blast: "Choose one of your known Warlock cantrips that deals damage" and "Repeatable. You can select this invocation more than once. Each time, choose a different cantrip" (the pinned invocation file, CONT-183). `[ПРОВЕРИТЬ]`: none involved.

#### 9. Not in this ticket

Offering only known cantrips in the list (the row gives a warning, as every prerequisite does); Divine Strike and Primal Strike (CONT-208).

#### 10. Rake check

Everything is data; missing is not broken (a cantrip not known warns); a stored-shape change has its version and steps; no golden value changed.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` and `pnpm typecheck` clean; `pnpm test` 3615 passed, 0 failed, 115.9 s (plus 2 passed in the second suite); `pnpm e2e` 180 passed, 0 failed, 2.4 min.

**Existing tests edited:** version numbers 36 to 37 (fixtures, `character.test.ts`, `import-character.test.tsx`); `schema/test/character.test.ts` expected a refusal of a twice-listed pick and now expects it accepted (the rule changed on purpose).

**Differences from the row:** "limited to cantrips the character knows" is a warning (prerequisite), not a hiding of options, by CLAUDE.md "Prerequisites warn; they never block".

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-211 Superior Hunter's Defense of SRD 5.1 halves one hit when Uncanny Dodge is the pick

**Hat:** Give the Uncanny Dodge pick of SRD 5.1's Superior Hunter's Defense its effect
**Depends on:** CONT-152 (found it)
**Size:** S
**Screen:** No
**SPEC:** §5.4, §6.1
### CONT-206 A staff's last-charge die is rolled once: the sheet remembers it was rolled until a charge is back

**Hat:** A rolled end of a resource is stored on the character
**Depends on:** CONT-171 (found it, closed), CONT-210 (the schema slot, closed)
**Size:** S
**Screen:** Yes, the Features tab (`docs/design/BRIEF.md` Part 5, the Features row); no new board, one line replaces the die's button
**SPEC:** §5.8 (`state`, migrations), §6.4; ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/content/mechanics/srd-2014/feature/superior-hunters-defense-uncanny-dodge.json` — new. `packages/content/built/srd-2014.json` — rebuilt. `packages/content/test/engine-cont-211.test.ts` — new.

#### 2. What is missing now

The Hunter's level 15 feature offers three picks: Evasion, Stand Against the Tide, Uncanny Dodge. The Uncanny Dodge pick was `meta.manual`: `damage.taken.halve` stayed 0, so the hit points pad offered no halving.

#### 3. What it should look like when done

1. A Hunter of level 15 who picks `superior-hunters-defense-uncanny-dodge` has `damage.taken.halve` = 1, and the pad offers a switch labelled "Superior Hunter's Defense: Uncanny Dodge".
2. The Evasion and Stand Against the Tide picks, and level 14 with no pick, give 0.

#### 4. How to do it

The mechanics file is the Rogue's `uncanny-dodge.json` (reaction, one `damage.taken.halve` effect) with its own label. No code changes: CONT-152's path and pad serve it. Evasion and Stand Against the Tide stay manual: Evasion needs a save-result path and the other a reaction against another creature's attack; neither exists yet.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The hit points pad's halve switch for a level 15 Hunter with that pick. No new screen, no new key.

#### 7. Tests

`packages/content/test/engine-cont-211.test.ts` — 5: builds with no problem and lists the feature as mechanized; value 1 and the pad's offer with the pick; 0 with each of the other two picks; 0 at level 14.

#### 8. Checked against the source

5e-database text of the three picks in `built/srd-2014.json`: the Uncanny Dodge pick reads "halve the attack's damage against you", the same as the Rogue's.

#### 9. Not in this ticket

Mechanics for Evasion and Stand Against the Tide.

#### 10. Rake check

Everything is data. Manual overrides still win. No string literal in a component. Golden values untouched. No rules text copied.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` clean; `pnpm typecheck` clean; `pnpm test` 327 files, 3620 passed, 0 failed, 108.2 s. No `apps/web` file changed, so no e2e. The first run failed only on the built-pack check (the committed `built/srd-2014.json` was stale); it was rewritten with `GRIMOIRE_WRITE_PACKS=1`.

**What differs from §3:** nothing.
**Main files:** `packages/schema/src/character.ts` (`state.depleted`), `packages/engine/src/trackers.ts` (`markDepleted`, the mark taken away), `apps/web/src/sheet/sections/ResourceRolls.tsx`, `apps/web/src/locales/en/features.json`, `packages/system-5e/src/{system,character,pack}.ts` (version 37 to 38).

#### 2. What is missing now

Measured on `3f33b08`: the d20 button shows whenever `uses.left` is 0. A roll of 1 on a staff is only said in words (`setSaid`); nothing is stored, so the button stays and can be rolled again.

#### 3. What it should look like when done

1. A rolled `destroyed` or `stripped` is stored as `state.depleted[<resource key>]`.
2. While it is stored, the Features tab shows "{{name}} is destroyed. Remove it from the inventory." (or the stripped line) in place of the die button.
3. Any use given back (a regain, a rolled regain, a rest) takes the mark away, in the same log entry, so Undo puts it back.
4. A face with `regain` or no outcome stores nothing.

#### 4. How to do it

**Technical choices (ADR 002):**
- **`depleted` is an optional field of the core's `state`,** next to `resources`, because the die is the core's (`UsesDef.depletion`); a module field could not be read by the engine.
- **The mark is data on the character, not derived,** because a destroyed or stripped result is a roll the person made, not a number the rules give.
- **Version 38 with a copy step,** as CONT-210 did: the field is optional, so no file changes.
- **A log path needs its parent,** so the first mark sets the whole map; later marks set one key.

#### 5. Stored data

`state.depleted?: Record<resourceKey, 'destroyed' | 'stripped'>`. Module version 37 to 38; step `37 to 38` in both lists is a copy, tested with a frozen input.

#### 6. What a person will see

Keys `depletion.ended.destroyed` and `depletion.ended.stripped` in `features.json`.

#### 7. Tests

`engine-cont-206.test.ts` (4): the two marks on the real Fire and Power; a refused 10, 20 and a repeated mark; the mark gone on a regain, with the rolled regain; the mark gone on a dawn rest. `character.test.ts` (2): the step and the field. `features.test.tsx` (1): the line replaces the button.

#### 8. Checked against the source

Fire, Healing and Power item text of both SRDs, as read by CONT-171 §8; no new rules text.

#### 9. Not in this ticket

Removing the item from the inventory (CONT-171 §9).

#### 10. Rake check

Everything is data; stored-shape change has its version and step; no ruleset check; every text is an i18n key; no golden value changed.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` no errors; `pnpm typecheck` clean; `pnpm test` 3631 passed, 0 failed, 110.9 s (plus 2 passed in the second suite); `pnpm e2e` 180 passed, 0 failed, 2.2 min.

**Existing tests edited:** version numbers 37 to 38 (fixtures, `character.test.ts`, `import-character.test.tsx`, `import-equipment-values.test.ts`); `built/` and `pack.schema.json` written again.

**Differences from the row:** none.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-213 An ammunition's bonus counts in the attack of the weapon that fires it: Ammunition +1 to +3

**Hat:** An equipped magic ammunition adds its bonus to the weapon that fires it
**Depends on:** CONT-195
**Size:** S
**Screen:** No — the attack's hit and damage numbers and their breakdown already show on the sheet.
**SPEC:** §6.8 (mechanics), §6.1 (a number has a breakdown); ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/attacks.ts` — `ammunitionPart` adds the bonus to `.hit` and `.damage`.
- `packages/system-5e/src/equipment.ts` — `Equipment.ammunition`: each equipped ammunition, with the base picked.
- Test: `packages/content/test/engine-cont-213.test.ts` (new).

#### 2. What is missing now

An Ammunition +N with its base picked is equipped and named, but `attacks.ts` reads only the weapon's own `magic.bonus`, so a longbow with Ammunition +2 still hits at the plain number.

#### 3. What it should look like when done

1. A ranged weapon with the Ammunition property adds the bonus of an equipped magic ammunition to its hit and its damage; the breakdown has the ammunition as a step.
2. A weapon that names its ammunition (SRD 5.2.1) takes only the ammunition on that base: a longbow takes arrows, not bolts. A weapon that only has the property (SRD 5.1) takes any.
3. A weapon without the property, or an ammunition with no base picked, gets nothing.

#### 4. How to do it

`equipmentOf` lists each equipped ammunition. The first in inventory order that fits the weapon and whose magic works gives one `entity` step, the same step a weapon's own bonus gives. No schema edit: `weapon.ammunition` and `magic.base` already exist.

#### 5. Stored data

None.

#### 6. What a person will see

The attack's hit and damage numbers rise by N with the ammunition equipped.

#### 7. Tests

`engine-cont-213.test.ts` — 4 tests, hand-computed from Golden A (shortbow hit 2, damage 0) and Golden B (longbow hit 3, damage 1; longsword 5/3): +1 to +3, the breakdown, arrows against bolts, and no property or no base.

#### 8. Checked against the source

SRD 5.1 and SRD 5.2.1 Ammunition +1, +2, +3: the bonus applies to attack and damage rolls made with it. SRD 5.2.1 weapons name their ammunition in the fetched 5e-database; SRD 5.1 weapons do not.

#### 9. Not in this ticket

- The ammunition does not make the attack count as magical (`magical` on the sheet's attack) and is not spent.
- One ammunition per attack: with two fitting ones equipped, the first counts.

#### 10. Rake check

- **Never change a golden value:** none changed.
- **Stored-shape change:** none.
- **No rules text without a license:** the tests hold numbers and ids.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` no errors; `pnpm typecheck` clean; `pnpm test` 328 files, 3624 passed, 0 failed, 109.1 s, after the last rebase; `pnpm e2e` 180 passed, 0 failed (run before it; `apps/web` untouched, so not required).

**Differences from §3:** none.

**Found, not fixed:** nothing.

**Changelog:** one line.

---

### CONT-214 The cast panel shows the spell's dice at the level picked for a staff cast

**Hat:** Pass the picked level to the dice
**Depends on:** CONT-202 (closed, read: §11 "Found, not fixed")
**Size:** S
**Screen:** Yes (a number in an existing line; no board of its own)
**SPEC:** §6.4; ADR 010 item 10, ADR 014 item 6

---

#### 1. Where the code lives

**Main files:** `apps/web/src/sheet/panels/CastPanel.tsx`, `apps/web/test/cast.test.tsx`.

#### 2. What is missing now

The panel calls `spellDice` with the slot level only. A cast through a staff grant uses no slot, so the dice show the spell at its own level.

#### 3. What it should look like when done

A cast through a grant with a scaling shows the spell's dice at the level picked for the charges: Cure Wounds at 3 charges shows 3d8, not 1d8.

#### 4. How to do it

When the cast uses no slot, comes from a grant and the spell is above level 0, the panel passes the level it sends in the ask (`castLevel`) as `slot` to `spellDice`.

#### 5. Stored data

Nothing stored changes.

#### 6. What a person will see

The healing or damage line follows the chip row of CONT-202.

#### 7. Tests

`apps/web/test/cast.test.tsx`: a 3rd-level spell whose grant starts at level 5 shows `Healing: 3d8`. It failed before the change and passes after.

#### 8. Checked against the source

The scaling rule is `spellDice` in `packages/system-5e/src/spell-dice.ts` (ENG-50): the formula joins once per level above the spell's own.

#### 9. Not in this ticket

Nothing.

#### 10. Rake check

- **No rule in a component:** the engine's `spellDice` does the sum.
- **No user-facing literal:** none added.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 0 errors; `pnpm typecheck` clean; `pnpm test` 329 files, 3632 passed, 0 failed, 107.0 s (+ speed 2 passed); `pnpm e2e` 180 passed, 0 failed, 2.2 min.

**Decisions (ADR 002):** the level is the one already sent in the ask, so the dice and the cost follow one pick.

**Differences from the row:** none.

**Found, not fixed:** nothing.

**Changelog:** one line.


---

### CONT-191 The e2e specs that count list entries run on the full SRD packs, and the second build goes

**Hat:** Rewrite the e2e counts for the full packs
**Depends on:** CONT-61 (closed, read: §11 "Found, not fixed")
**Size:** M
**Screen:** No (tests and build configuration)
**SPEC:** §3, §12 stage 3; ADR 003

#### 1. Where the code lives

**Main file:** `apps/web/playwright.config.ts` — one project, one build, one server (port 4173).
- `apps/web/vite.config.ts` and `packages/content/src/index.ts` — the `GRIMOIRE_FIXTURE_PACKS` switch, `dist-fixture` and `__GRIMOIRE_FIXTURE_PACKS__` are gone; `FIXTURE_PACKS` stays for the unit tests.
- `apps/web/e2e/`: `gate`, `library`, `library-backgrounds`, `library-conditions`, `library-entry`, `library-feats`, `library-prefer`, `library-species`, `library-spells`, `quick-rules`, `real-packs`, `sheet`, `storage` `.spec.ts`.

#### 2. What is missing now

32 specs count the mini-packs' entries and run on a second build with those packs.

#### 3. What it should look like when done

Every spec runs on the one build with the full SRD 5.1 and SRD 5.2.1 packs; `pnpm e2e` builds once. The owner's answer of 2026-12-06 stays: the SRD starting-equipment choices and the form's manual gear step both stay, and the specs expect both.

#### 4. How to do it

Ran the suite on the one build, took each failure, and wrote the expected value from the pack files (`packages/content/built/*.json`) or the SRD text. Where a spec needs an entry, it takes it by `data-entry` id, not by position.

#### 5. Stored data

None.

#### 6. What a person will see

Nothing.

#### 7. Tests

13 spec files rewritten; 32 failing tests fixed; the CONT-41 index count moved to storage.spec (2058 and 2071), and its duplicate in real-packs.spec is gone.

#### 8. Checked against the source

Counts measured on the built packs: 658 spells (319 + 339), 63 enchantment, 43 Paladin non-concentration, 241 Bard, 373 with a material component; 24 classes (12 each); 18 species; 5 backgrounds; 30 conditions; 18 feats (4 origin, 2 general, 4 fighting style, 7 epic boon, 1 without category); 18 distinct rule topic keys. SRD 5.2.1 Incapacitated: "If you're Incapacitated when you roll Initiative, you have Disadvantage on the roll."

#### 9. Not in this ticket

- The Turn tab's once-per-turn and always-on groups (CONT-216).

#### 10. Rake check

- **Never change a golden value:** none changed. The gate specs only answer the extra choices.
- **Stored-shape change:** none.
- **No rules text without a license:** none added.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` no errors (9 warnings, none in this ticket's files); `pnpm typecheck` clean; `pnpm test` 329 files, 3632 passed, 0 failed (+ the 2 speed tests); `pnpm e2e` 179 passed, 0 failed, 3.8 min, after the last rebase.

**Measured causes the row's note left open:**
- Golden A's badge: `!10` = the old 4 (dwarf subrace, tool, Acolyte languages, Cleric skills) and 6 more (the Acolyte's item choice and the Cleric's 5 starting-equipment slots). The gate picks them all.
- Golden B's badge: `!11` = the old 8 and 3 more (Soldier languages, Soldier and Fighter starting-equipment choices). Soldier option A opens a second question, the gaming set. Gold and gear values of the SPEC stay as the golden shows them.
- Tool names are now "Playing Cards" and "Mason's Tools" (the pack's), not the mini-pack's.
- SHEET-39: the roll reads `2d20kl1 + 3` because the character at 0 hit points carries Incapacitated, and SRD 5.2.1's text gives Disadvantage on Initiative. Not a bug.
- SHEET-68: speed read `30 ft` because the Settings choice is saved after it shows and the spec left at once (the CONT-132 race, slower with the full packs). The spec waits for the stored row.
- A "Fighting Style" feat filter shows the 4 feats and also Grappler of SRD 5.1, which has no category: the filter keeps an entry with no value. Left as it is; the spec says so.
- An empty topic no longer exists on the full packs; the "says so" check switches both books off on the Sources page.

**Differences from §3:** none.

**Found, not fixed:** the full pack's feats carry no `activation`, so the Turn tab shows no once-per-turn and no always-on group (CONT-216; SHEET-49 dropped those assertions, the unit test holds them).

**Changelog:** none (no change a person sees).
### CONT-207 SRD 5.2.1's invocation options that give a spell, a sense or a speed have mechanics

**Hat:** Write the mechanics of the invocation options the engine's effects can express
**Depends on:** CONT-183 (the 28 options), CONT-87 (`cast: atWill`), CONT-160 and CONT-210 (Agonizing Blast, closed)
**Size:** M
**Screen:** No new screen: the spell list and the sheet's senses and speeds show the result
**SPEC:** §5.4, §5.5, §6.8; ADR 002, ADR 004, ADR 025

---

#### 1. Where the code lives

**Main files:** `packages/content/mechanics/srd-2024/feature/eldritch-invocation-<slug>.json` (13 new: armor-of-shadows, ascendant-step, fiendish-vigor, gift-of-the-depths, mask-of-many-faces, master-of-myriad-forms, misty-visions, one-with-shadows, otherworldly-leap, pact-of-the-chain, visions-of-distant-realms, whispers-of-the-grave, witch-sight); `packages/content/built/srd-2024.json` written again; test `packages/content/test/engine-cont-207.test.ts` (new, 15).

#### 2. What is missing now

Measured on `e1a6312`: of the 28 options, only Agonizing Blast (3 bundles) has a mechanics file; the others are text.

#### 3. What it should look like when done

1. Eleven options give their spell, cast at will (`cast: atWill`, Charisma): Armor of Shadows (Mage Armor), Ascendant Step (Levitate), Fiendish Vigor (False Life), Mask of Many Faces (Disguise Self), Master of Myriad Forms (Alter Self), Misty Visions (Silent Image), One with Shadows (Invisibility), Otherworldly Leap (Jump), Pact of the Chain (Find Familiar), Visions of Distant Realms (Arcane Eye), Whispers of the Grave (Speak with Dead).
2. Gift of the Depths gives Water Breathing once until a Long Rest and a Swim Speed equal to the Speed.
3. Witch Sight gives Truesight 30 feet.
4. SRD 5.1 is untouched.

#### 4. How to do it

Technical choices (ADR 002):
- **Same shape as SRD 5.1's rows** (CONT-86, CONT-87): a `spell` grant with `ability: cha` and `cast: atWill`.
- **"Without expending a spell slot" is `atWill`.** The SRD names no use limit for these; the casting time and components stay the spell's own.
- **Gift of the Depths's Water Breathing is a grant with `uses` (1, long rest) and no `cast`**: the cast spends the use, as CONT-87 built it. The Swim Speed is `speed.swim.match` (CONT-103).
- **One with Shadows's condition (Dim Light or Darkness) is not checked**; the grant lists the spell, as the SRD 5.1 invocation rows do for their own conditions.
- **Not built, filed as CONT-217:** the options that act on a weapon, a cantrip or a roll with no effect target today (§9).

#### 5. Stored data

No stored shape changes: mechanics files and the built pack only.

#### 6. What a person will see

A Warlock with one of the eleven options sees the spell in the spell list, cast with no slot. Gift of the Depths shows a Swim Speed and a one-use Water Breathing; Witch Sight shows Truesight 30 ft.

#### 7. Tests

`engine-cont-207.test.ts` (15, on the real built pack): each of the eleven spells listed as `atWill` (11); an at-will cast spends no slot and no use; Water Breathing once, refused a second time, back after a Long Rest; the Swim Speed equals the computed Speed and is 0 without the option; Truesight 30 and 0. Expected values come from the option texts, not from a run.

#### 8. Checked against the source

SRD 5.2.1 invocation texts in the derived file from the pinned PDF (`8974902`, CONT-183). Each spell name was read from the option's text; each spell exists in the 2024 pack. `[ПРОВЕРИТЬ]`: none involved. ADR 025: the PDF is the only source.

#### 9. Not in this ticket

Pact of the Blade (Charisma for the pact weapon, a weapon bond), Thirsting Blade and Devouring Blade (Extra Attack for the pact weapon only), Eldritch Smite and Lifedrinker (extra damage on a pact weapon hit), Eldritch Spear and Repelling Blast (an effect on one chosen cantrip), Devil's Sight (sees in magical Darkness; the senses have no such kind), Eldritch Mind (no path names a concentration save), Lessons of the First Ones, Gaze of Two Minds, Pact of the Tome, Gift of the Protectors, Investment of the Chain Master, Lifedrinker: CONT-217 (the ones with a possible effect). Divine Strike and Primal Strike: CONT-208.

#### 10. Rake check

- Everything is data; no ruleset check in code.
- Missing is not broken: a spell not in a pack shows `Missing: <id>`.
- No golden value changed; no string in a component.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 0 errors; `pnpm typecheck` clean; `pnpm test` 330 files, 3647 passed, 0 failed, 116.2 s (+ 2 passed in the second suite); `pnpm e2e` 180 passed, 0 failed, 2.3 min (not required, run because the built pack changed).

**Differences from the row:** the row also named "the Charisma additions and the passive effects". Of those, the only Charisma addition among the 28 is Pact of the Blade's (a weapon bond: no effect today) and Agonizing Blast's (CONT-160). The passive effects the engine can hold are Gift of the Depths's Swim Speed and Witch Sight; the others went to CONT-217.

**Found, not fixed:** CONT-217 (the options with no effect target). `cont-60-check` names an entity by its full slug, so the test uses the full `eldritch-invocation-<slug>` ids.

**Changelog:** one line.

---

### CONT-212 A damage resistance can name the kind of attack it holds against

**Hat:** A resistance names the kind of attack it holds against
**Depends on:** CONT-195 (its §11 found the gap), SHEET-15, SHEET-16
**Size:** S
**Screen:** Yes, a switch on the hit points pad (CONT-152's pad); `docs/design/BRIEF.md` Part 5 has no new board, the row is the pad's existing damage mode.
**SPEC:** §5.4 (`defenses.*`), §6.8 (mechanics); ADR 002, ADR 004

---

#### 1. Where the code lives

**Main file:** `packages/system-5e/src/defenses.ts` — a fifth defense list `resistFrom`, and `defendedDamage` takes the kinds of the attack.
- `packages/system-5e/src/hit-points.ts` — `DamageAsk.from`, passed to the defenses.
- `packages/system-5e/src/sheet-hit-points.ts` — `attackKindsOffered`, the kinds the pad offers.
- `apps/web/src/sheet/panels/NumberPad.tsx`, `systems.ts`, `locales/en/numberPad.json` — one switch per kind.
- `packages/content/mechanics/srd-2014|2024/item/shield-of-missile-attraction.json` — the effect.
- Tests: `packages/content/test/engine-cont-212.test.ts` (new), `apps/web/e2e/resist-from.spec.ts` (new).

#### 2. What is missing now

`defenses.resist` holds damage-type keys only. Both SRDs' Shield of Missile Attraction: "resistance to damage from ranged weapon attacks". No effect could say it; the file had only `magic.base`.

#### 3. What it should look like when done

1. An effect `defenses.resistFrom` + `append` + a key gives path `defenses.resistFrom.<key>` (1 or 0, with a breakdown step), like the other lists.
2. Damage typed with `from: ['rangedWeapon']` against that path is halved, rounded down: 9 piercing becomes 4. Without `from`, or with another kind: 9.
3. A resistance to the type and one to the kind count once: 10 becomes 5. With a vulnerability after the kind's resistance: 10 → 5 → 10. Immunity still takes it all.
4. The shield gives it attuned, in both SRDs; not attuned: no change.
5. The pad shows "<item>: this hit is a ranged weapon attack" for each kind the character resists, and the result line "Resistant to damage from a ranged weapon attack: 9 becomes 4."

#### 4. How to do it

A key of `resistFrom` names no entity type (`DEFENSE_LISTS.resistFrom` is `null`; no `defenseMissing` warning). The kinds are not a list in code: the pad offers the keys the character's own paths hold, and an i18n key `attackKind.<key>` names one (the key itself when none). Keys are camelCase (`entityKeySchema`), so `rangedWeapon`.

#### 5. Stored data

Nothing stored changes: the new list is an effect target string and the ask is not saved. No `schemaVersion` bump, no migration. The built packs are written again (`GRIMOIRE_WRITE_PACKS=1`).

#### 6. What a person will see

The damage pad, 360 px wide: a switch row per attack kind resisted, off by default; with it on and a damage type picked, the defended line. i18n keys `attackFrom`, `defenseFrom`, `attackKind.rangedWeapon`.

#### 7. Tests

- `engine-cont-212.test.ts` — 7 tests: the built shield of both SRDs (4 from 9; 9 without the kind, with another kind, or unattuned), the once-only halving, the vulnerability order, immunity.
- `resist-from.spec.ts` — the pad switch, 9 → 4, 360 px.
- Control numbers: SRD text (resistance halves, rounded down), worked by hand.

#### 8. Checked against the source

SRD 5.1 and SRD 5.2.1 Shield of Missile Attraction text in the fetched 5e-database: "While holding this shield, you have resistance to damage from ranged weapon attacks" (2024: "attacks made with Ranged weapons"). Resistance applies once, then vulnerability (SHEET-16 §8).

#### 9. Not in this ticket

- The curse (the attack is redirected to the wearer): still text; the files keep `meta.manual: true`.
- Immunity or vulnerability to a kind of attack: no item needs it.
- The pad does not know whether a hit was a ranged weapon attack: the person switches it.

#### 10. Rake check

- **Everything is data:** no list of attack kinds in code; keys come from effects.
- **No user-facing string literal:** three i18n keys.
- **Stored-shape change:** none.
- **Never change a golden value:** none changed.

#### 11. What came out of it

**Gate, 2026-12-06:** `pnpm lint` 0 errors (9 warnings, none new); `pnpm typecheck` clean; `pnpm test` 331 files, 3654 passed, 0 failed, 107.9 s; `pnpm e2e` 180 passed, 0 failed, 3.6 min. `defenses.test.ts` gained `resistFrom: []` in two expected shapes (the list is new; no value changed).

**Differences from §3:** none. A key such as `ranged-weapon` is refused (`defenseNotAKey`): keys are camelCase, so the key is `rangedWeapon`.

**Found, not fixed:** nothing.

**Changelog:** one line.
