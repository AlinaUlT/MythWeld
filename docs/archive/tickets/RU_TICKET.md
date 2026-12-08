# RU — The Russian phase

**Why this theme:** The app reads in Russian next to phase 4: the interface, the glossary check, Russian names and the overlays of the SRD texts.
**SPEC:** §5.2, §5.7, §9, Appendix B; ADR 000, 003, 024.
**Order and status:** [`BACKLOG.md`](../../tickets/BACKLOG.md) — never repeated here.
**Theme is closed when:** every row from RU-01 to RU-71 is ✅ or ❌.
**Read before starting:** `CLAUDE.md`, `docs/tickets/README.md`, the phase RU section of `BACKLOG.md`.
**This file:** the theme's closed tickets, moved here as each one closed. Open tickets are in
[`docs/tickets/RU_TICKET.md`](../../tickets/RU_TICKET.md).

---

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
