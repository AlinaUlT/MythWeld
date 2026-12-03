# ADR 020 — The SRD text decides the SRD 5.2.1 Rogue's weapons

**Status:** accepted · **Date:** 2026-12-03 · **Decided by:** The owner, in the chat of CONT-75

## Context

SRD 5.2.1's Rogue is proficient with "Simple weapons and Martial weapons that have the Finesse or
Light property" (class table, "Weapon Proficiencies"). The 5e-database entry of the class lists six
named weapons: `longsword`, `rapier`, `scimitar`, `shortsword`, `whip`, `hand-crossbow`. The
longsword has neither property in SRD 5.2.1's weapons table, so the source and the SRD text
disagree. The disagreement was found by CONT-64 and held back as the owner's decision (ADR 002,
"Still the owner's": a rules source against the text).

## Decision

1. **The SRD text wins for this class.** The 2024 Rogue's weapon proficiencies are "simple" and the
   martial weapons that have the Finesse or Light property.
2. **The weapons are read from the imported items**, not written by hand: a martial weapon whose
   `properties` hold `finesse` or `light`. A later correction of an item's properties moves the
   class with it.

## What this changes

| Where | Was | Now |
|---|---|---|
| The 2024 Rogue's `weapons` grant | `simple`, `longsword`, `rapier`, `scimitar`, `shortsword`, `whip`, `handCrossbow` (the source) | `simple` and the martial weapons with Finesse or Light |

## What does not change

- SRD 5.1's Rogue: its text names its weapons one by one, and the source agrees.
- Every other class's weapon proficiencies, and every golden value.
- The rule for any other disagreement between a source and the SRD text: it is still the owner's
  decision, asked each time. This ADR decides one class.
