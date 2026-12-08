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
