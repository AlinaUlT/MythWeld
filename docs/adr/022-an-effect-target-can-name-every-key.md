# ADR 022 — An effect target can name every key at once

**Status:** accepted · **Date:** 2026-12-04 · **Decided by:** Technical choice, ADR 002 (CONT-81)

## Context

An effect has one target (SPEC §5.4). Jack of All Trades was 18 effects on the skills and, in SRD
5.1, 6 more on the checks (CONT-23). A skill or a stat the person makes up did not get it, and a
pack that adds a skill would have had to edit the feature.

## Decision

1. **A target may hold one `*` step between named steps:** `skills.*.prof`, `checks.*.total`. It
   stands for every key the character has at that place, in any pack or of its own.
2. **It is matched when a path is finished**, against the paths the system computes. An effect
   with such a target applies to each path that matches, in the order effects already apply (phase,
   priority, then gathering order), and shows in each path's breakdown under its own label.
3. **Only a number or a key:** `add`, `mul`, `max`, `min`, `set`. A list, a roll or a note names one
   place, so the schema refuses a `*` there.
4. **No match is a warning, not an error:** `noTarget`, as for any target the character has no
   value for.
5. **Overrides and formulas still name one path.** A `*` is for an effect's `target` only.

## What this changes

| Where | Was | Now |
|---|---|---|
| `effectTargetSchema` (new) | an effect's target was `computedPathSchema` | the same, plus one `*` step |
| `phasesOf` | an effect reached the path it named | also every path its pattern matches |
| Jack of All Trades, both SRDs | 18 + 6 effects, named one by one | one effect on the skills, and in SRD 5.1 one on the checks |

Nothing stored changes: every earlier target is still valid.
