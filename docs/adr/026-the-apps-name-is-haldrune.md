# ADR 026 — The app's name is Haldrune

**Status:** accepted · **Date:** 2026-12-07 · **Decided by:** the owner

## Context

"Grimoire" was a working name (`CLAUDE.md`), and the repository name "MythWeld" was a test name.
The owner wants a name she can legally hold: one she can buy as a domain and publish under in the
App Store, Google Play and other stores, with as little chance of a trademark dispute as she can get.

Names were checked on 2026-12-07 with the tools the work environment has. The searches are listed
under "What was measured". Nothing here is legal advice.

## Decision

1. **The app's name is Haldrune.** It is a coined word and has no meaning of its own, so the owner
   gives it one. Its parts are easy to read:
   - *hald*: in Icelandic a noun for "grip, hold", from *halda*, "to hold"; the Danish *hold*
     comes from the same Old Norse word. In German *Halde* is a slope or a spoil heap, a different
     sense.
   - *rune*: the letter and the sign of magic.
2. **"Grimoire" stops being the working name.** Reasons, measured in the United States trademark
   register (USPTO):
   - GRIMOIRE is a pending filing in class 9 (software and games), by another company;
   - GRIMOIRE appears inside nine more live marks in classes 9, 41 and 42, among them two games'
     titles from large publishers;
   - an app called "Grimoire: Spellbook 5e" is already in the App Store, in the same field.
3. **The name is a working choice until the owner's own steps below are done.** The code, the
   package names, the app's path and the docs are not renamed by this ADR. The rename is row
   OPS-44.
4. **What is unchanged:** "5E compatible" is still the only allowed phrase for fifth edition
   (`CLAUDE.md`, "Content and licensing"), and no publisher's name or logo goes into the name.

## What was measured (2026-12-07)

| Check | Result for "Haldrune" |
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

- **The ending "rune".** RUNE is a live registered mark of Jagex (classes 9, 36 and 41); two
  more RUNE filings are pending in class 9 and 42. Haldrune is a different overall word, but a
  shared ending can be read as a link. Only a trademark lawyer can weigh it.
- **Not checked:** other countries and the European and international registers (EUIPO, WIPO),
  the state register, `.io`, `.co`, `.org` and other domain zones, social-network handles, search
  inside Steam and itch.io, sound-alikes in other languages, and the meaning of the word in
  languages other than the Nordic ones, German and Dutch (no standalone Dutch word *hald* was
  found, which is unverified).
- A search that finds nothing does not prove that nothing exists. A filing not yet in the register,
  or a name used without a filing, cannot be seen from here.

## What is the owner's next (money and accounts, ADR 002)

These are hers to do or to approve; the repository work does not wait for them, but a release does:
1. Buy `haldrune.com` (and, if she wants, `.app`) and take the same handle on the networks she
   will use.
2. File an intent-to-use trademark application with the USPTO, for software (class 9), online
   services (class 42) and games and entertainment (class 41). The fee is per class; the current
   figure is on the USPTO's own fee page.
3. Show the name to a trademark lawyer before the first public release.

## What this changes

| Where | Was | Now |
|---|---|---|
| ADR 001, "What this ADR does not decide" | A custom domain: not planned | A domain becomes planned once the owner buys one. Moving off the GitHub Pages address is a technical task for a later row |
| `CLAUDE.md`, line 3 | "Grimoire (working name)" | Replaced by row OPS-44, which renames every place |

## What does not change

- The hard invariants in `CLAUDE.md`, the golden tests and the quality gate.
- The ticket ids, the area codes and the `@grimoire/*` package names until OPS-44 runs.
- The licensing rules of ADR 003.
