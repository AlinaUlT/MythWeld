# ADR 026 — The app's name is HaldRune, served from haldrune.com

**Status:** accepted · **Date:** 2026-12-29 · **Decided by:** the owner

The name and its checks were first written on 2026-12-07 in her chat about the name, on a branch that
never reached `main` (commit `d010312`). This ADR brings that text to `main` and adds the domain
decision. Where it differs from the draft, the owner's later words win: the spelling is **HaldRune**
(capital R), and the domain is **haldrune.com**, at the root of the domain.

## Context

"Grimoire" was a working name (`CLAUDE.md`), the app's visible name in the code was "GrimoireMancer",
and the repository name "MythWeld" was a test name. The owner wants a name she can legally hold: one she
can buy as a domain and publish under in the App Store, Google Play and other stores, with as little
chance of a trademark dispute as she can get.

Names were checked on 2026-12-07 with the tools the work environment has. The searches are listed under
"What was measured". Nothing here is legal advice.

## Decision

1. **The app's public name is HaldRune.** It is a coined word and has no meaning of its own, so the owner
   gives it one. Its parts are easy to read:
   - *hald*: in Icelandic a noun for "grip, hold", from *halda*, "to hold"; the Danish *hold* comes
     from the same Old Norse word. In German *Halde* is a slope or a spoil heap, a different sense.
   - *rune*: the letter and the sign of magic.
2. **The domain is `haldrune.com`, served at the root of the domain.** The app's path is `/`
   (`APP_BASE_PATH`, ADR 001 item 4). The host stays GitHub Pages (ADR 001 item 3); only the address
   changes, in the repository's Pages settings (a `CNAME` file does not set it, because GitHub Pages
   ignores it when a workflow publishes; corrected by OPS-46). The old address,
   `https://alinault.github.io/MythWeld/`, stops being the public link.
3. **"Grimoire" stops being the working name.** It stays in one place only: the package scope
   `@grimoire/*` and the repository, as a working name for the code. Reasons, measured in the United
   States trademark register (USPTO) on 2026-12-07:
   - GRIMOIRE is a pending filing in class 9 (software and games), by another company;
   - GRIMOIRE appears inside nine more live marks in classes 9, 41 and 42, among them two games'
     titles from large publishers;
   - an app called "Grimoire: Spellbook 5e" is already in the App Store, in the same field.
4. **The short name** (the label under the icon on a phone's home screen) is a technical choice, made
   in the ticket (ADR 002), not the owner's.
5. **"5E compatible"** is still the only allowed phrase for fifth edition, and no publisher's name or
   logo goes into the name (`CLAUDE.md`, "Content and licensing").

## What was measured (2026-12-07, for the spelling "Haldrune"; registers ignore capitals)

| Check | Result |
|---|---|
| Domains | `haldrune.com`, `.net`, `.app`, `.dev`, `.page` all unregistered |
| USPTO, exact mark | no result |
| USPTO, 15 searches of spellings, sound-alikes and prefixes | no result, except HALDRYN (a pending filing in class 10, medical goods) |
| USPTO, "Haldir" prefix (a Tolkien name that sounds close) | no result |
| App Store | no app with the name |
| Google Play | no app with the name |
| Package names | free on npm (also the `@haldrune` scope), PyPI and crates.io |
| GitHub users | none with the name |
| Web search for the name, with and without "game", "app", "brand" | no page uses it |

## Known risk, and what is not checked

- **The ending "rune".** RUNE is a live registered mark of Jagex (classes 9, 36 and 41); two more RUNE
  filings are pending in class 9 and 42. HaldRune is a different overall word, but a shared ending can
  be read as a link. Only a trademark lawyer can weigh it.
- **Not checked:** other countries and the European and international registers (EUIPO, WIPO), the
  state register, `.io`, `.co`, `.org` and other domain zones, social-network handles, search inside
  Steam and itch.io, sound-alikes in other languages, and the meaning of the word in languages other
  than the Nordic ones, German and Dutch (no standalone Dutch word *hald* was found, which is
  unverified).
- A search that finds nothing does not prove that nothing exists. A filing not yet in the register, or
  a name used without a filing, cannot be seen from here.

## What is the owner's next (money and accounts, ADR 002)

These are hers to do or to approve. The repository work does not wait for them, but a public release
does:
1. Own `haldrune.com` and point its DNS at GitHub Pages (the exact steps are in the ticket's §11, in
   `docs/archive/tickets/OPS_TICKET.md`). If she wants `haldrune.app` too, and the same handle on the
   networks she will use, that is her purchase.
2. File an intent-to-use trademark application with the USPTO, for software (class 9), online services
   (class 42) and games and entertainment (class 41). The fee is per class; the current figure is on
   the USPTO's own fee page.
3. Show the name to a trademark lawyer before the first public release.

## What this changes

| Where | Was | Now |
|---|---|---|
| ADR 001 item 3, the address | `https://alinault.github.io/MythWeld/` | `https://haldrune.com/`, same host (GitHub Pages) |
| ADR 001, "What this ADR does not decide" | A custom domain: not planned | Planned and decided here |
| `APP_NAME`, `APP_SHORT_NAME` | GrimoireMancer, GM | HaldRune, HaldRune |
| `APP_BASE_PATH` | `/MythWeld/` | `/` |
| The web manifest, the page title, the start page | The old name; `start_url` and `scope` `/MythWeld/` | The new name; `start_url` and `scope` `/` |
| What the deploy publishes | The build only | The build and a `CNAME` file holding `haldrune.com` (Pages ignores the file, OPS-46) |
| `CLAUDE.md`, the first lines | "Grimoire (working name)" | "HaldRune"; "Grimoire" kept in one sentence for the package scope and the repository |
| `docs/RUNNING.md` | The old address and path | The new address and path |

## What does not change

- The IndexedDB database name and every stored key. A stored name is a person's saved data (ADR 002,
  "Still the owner's"); a change is her decision, asked in the ticket's §11.
- The character export and import format identifiers and file names the code already writes.
- Pack ids and entity ids (ADR 001: ids are stable, SPEC §5.1).
- The package scope `@grimoire/*` and the repository name.
- `docs/SPEC.md`, the owner's Russian document, and the design mockups under `docs/design/mockups/`
  (history).
- The hard invariants in `CLAUDE.md`, the golden tests and the quality gate.
- The licensing rules of ADR 003.
