# ADR 023 — A language the SRD text names is added by hand

**Status:** accepted · **Date:** 2026-12-05 · **Decided by:** the owner, answering the question of CONT-111

## Context

SRD 5.1's text names languages that its source file (`5e-SRD-Languages.json`) does not list. The
Rogue's Thieves' Cant is one: "During your rogue training you learned thieves' cant, a secret mix
of dialect, jargon, and code". The Druid's Druidic is another (CONT-84). SRD 5.2.1's file lists
Thieves' Cant as `thievesCant`. A feature that gives a language the pack lacks gives a key that
names nothing.

## Decision

1. **A language that SRD 5.1's text names but its source file lacks is added to the pack by hand
   from the SRD text.** The text is CC-BY-4.0 (ADR 003). It is a table in the import (ADR 002: how
   it is built is a technical choice), one row per language, the way the sizes are.
2. **Only what the SRD text names.** A language no SRD sentence names is not added.
3. **The key is the one SRD 5.2.1 uses** (`thievesCant`), so a character that moves between the
   two rulesets keeps it.
4. **A language SRD 5.2.1's file already lists is not added again.**

## What this changes

| Where | Was | Now |
|---|---|---|
| SRD 5.1 pack, `language` entities | 16, all from the source file | 18: plus Thieves' Cant (CONT-111) and Druidic (CONT-84, which cites this ADR) |

Nothing else changes: no stored shape, no schema.
