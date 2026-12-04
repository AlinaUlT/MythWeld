# ADR 021 — A cast spell turns its effects on by itself

**Status:** accepted · **Date:** 2026-12-04 · **Decided by:** The owner, in the chat of CONT-38

## Context

The engine names the spells a character knows or has prepared, but does not have them
(`module.ts`, `namedIds`): a spell's own `effects` never apply. A mechanics file for Mage Armor,
Shield, Longstrider or Shillelagh would be data nothing reads. CONT-38 found it. How a person turns
such an effect on is what the app does for a person, so it is the owner's (ADR 007 item 1).

## Decision

1. **A spell's effects count while their switch is on.** The switch is the toggle the Features tab
   already keeps in `state.toggles`. A known spell with its switch off is not had.
2. **Casting a spell turns its switches on**, in the same log entry as the slot it spends, so the
   numbers on the sheet change at once and the breakdown says where they came from.
3. **The switch goes off by itself** at a long rest, and, for a concentration spell, when the
   concentration ends. The person can also turn it off by hand, on the sheet, where "Active:
   <spell>" is shown.
4. **No duration in rounds.** A spell that ends sooner than a rest and has no concentration
   (Shield, "until the start of your next turn") is turned off by hand. Counting rounds is a later
   row, if the owner wants it.

## What this changes

| Where | Was | Now |
|---|---|---|
| `fifthEditionModule.entities` | names no spell | names a spell whose switch is on (CONT-123) |
| the cast action, rests, concentration | change slots, uses and the concentration only | also change the spell's switches (CONT-124) |
| CONT-38 | writes spell mechanics at once | runs after those two rows |

## What does not change

- The stored shape: `state.toggles` already exists, so there is no migration.
- A spell with no effects: casting it changes nothing more than it does today.
- Manual overrides still win (SPEC §6.1 step 7).
