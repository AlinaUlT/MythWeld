# ADR 025 — Two source decisions of phase 3: the SRD text decides Great Weapon Fighting, and the pinned PDF's pages may grow

**Status:** accepted · **Date:** 2026-12-06 · **Decided by:** the owner, who delegated both to the director ("decide optimally"), for CONT-164 and CONT-183

## Context

Two rows of phase 3 met a source that did not say what the row said.

1. **CONT-164.** The row's hat said a 1 on a two-handed or versatile melee weapon's damage die counts
   as a 3. SRD 5.2.1's text of the Great Weapon Fighting feat says a 1 or 2. The row and the text
   disagree (ADR 002, "Still the owner's": a rules source against the text).
2. **CONT-183.** SRD 5.2.1's 28 Eldritch Invocation options are not in the fetched database. The
   fetched `5e-SRD-Features.json` holds one text for "Eldritch Invocations". The options are only in
   the pinned SRD 5.2.1 PDF (CC-BY-4.0), on pages 72 to 74. Reading more of a PDF is a source
   question (ADR 003), so the page range needs a decision.

## Decision

1. **The SRD text decides Great Weapon Fighting.** A 1 or 2 counts as 3. The floor is 3 and the
   record keeps the face that stood. It is the same principle as ADR 020: where a row and the SRD
   text disagree, the text wins. Built in commit `496d487` (CONT-164 §11, "Differences from §3").
2. **The PDF import reads the Warlock invocation options pages of the pinned PDF.** The import read
   two page ranges of the SRD 5.2.1 PDF; it now reads a third, PDF pages 72 to 74, from the heading
   "Eldritch Invocation Options" to "Warlock Spell List". Built in commit `cc6d7a8` (CONT-183 §4, §8
   and §11).
3. **No new source and no new licence.** It is the same PDF, the same pin, the same CC-BY-4.0
   statement. Only the page range grew.
4. **Any further growth of the page ranges of the same pinned PDF is a technical choice** (ADR 002),
   made in the ticket and reported as done. **A second source stays the owner's** (ADR 003), and so
   does a change of the pin's licence statement.

## What this changes

| Where | Was | Now |
|---|---|---|
| SRD 5.2.1 Great Weapon Fighting | The row's hat: a 1 counts as 3 | The SRD text: a 1 or 2 counts as 3 |
| The PDF reader's page ranges (`srd-pdf.ts`) | Two ranges | Three: plus the Warlock invocation options, pages 72 to 74 |
| SRD 5.2.1 pack | No invocation options | 28 tagged features (CONT-183) |

## What does not change

- The rule for any other disagreement between a source and the SRD text: it is still the owner's
  decision, asked each time, unless she delegates it as here. This ADR decides one feat.
- The pinned PDF, its licence statement, attribution and the pack's license metadata.
- Every golden value.
