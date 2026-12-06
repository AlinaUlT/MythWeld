# ADR 024 — The built packs carry the SRD licenses as the publisher prints them

**Status:** accepted · **Date:** 2026-12-06 · **Decided by:** the owner, answering the licence question of CONT-01 for CONT-61

## Context

CONT-01 §11 and `docs/RUNNING.md` held back one question for CONT-61, the row that puts the full
SRD packs into the public build. The source data (5e-bits/5e-srd-api at `e6edf9a`) says in its
README that "the underlying material is released using the Open Gaming License Version 1.0a". The
packs carry the CC-BY-4.0 attribution of the SRD documents.

The owner could not judge the question herself and **delegated the choice to the safe option**:
honour the notices of both licences for SRD 5.1, with the texts read from the publisher's own
document, never from memory.

Measured on 2026-12-06: the publisher's SRD 5.1 document (`SRD_CC_v5.1.pdf`, sha256
`2504d2a0abb0a4d491a939be4f17910a2dde0312570ab8d208080225ccf0a1f0`, fetched from
`media.dndbeyond.com`) has no OGL text and no Section 15 notice. Its legal page offers CC-BY-4.0
only, gives the attribution statement the pack already carries, and says "Please do not include any
other attribution regarding Wizards other than that provided above." A search of the whole
document for "Open Game", "OGL", "Section 15" and "1.0a" finds nothing.

## Decision

1. **Both built packs carry the CC-BY-4.0 attribution text exactly as each SRD's legal page prints
   it**, word for word as the packs have it (SHEET-09). It is not changed.
2. **No OGL 1.0a text and no Section 15 notice is written into a pack or the Sources screen.** No
   such text exists in the publisher's SRD 5.1 document, and a notice written from memory is not
   a text anyone can check. The publisher's own instruction not to add other attribution
   regarding Wizards is followed.
3. **If the owner later gets the OGL text of SRD 5.1 from the publisher**, it is added in a row of
   its own, to the pack's license metadata and the Sources screen, read from that file.
4. The packs' `license.redistributable` stays `true` for both; the rest of ADR 003 is unchanged.

## What this changes

Nothing in the packs' license metadata: it is what SHEET-09 wrote. It closes the question
CONT-01 §11 left open (`docs/RUNNING.md`, "Fetch the import source").
