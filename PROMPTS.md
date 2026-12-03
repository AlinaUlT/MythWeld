# Prompts for a new chat

Copy-paste texts for starting a Claude Code chat on Grimoire. Replace the parts in `<…>`.
Every prompt starts from `CLAUDE.md`, because a new chat remembers nothing.

---

Prompt 1 (the very first chat, on an empty repository) was used once and is removed. The
numbers of the others stay, because ADR 006 and ADR 007 cite them.

---

## 2 · Expand and build a ticket — one chat

This is the normal shape.

```
Grimoire project. Read CLAUDE.md before doing anything.

The ticket is <ID>, size <XS/S/M>. It is a row in docs/tickets/BACKLOG.md. Read that row,
and the theme header in docs/tickets/<AREA>_TICKET.md. Leave the neighbouring tickets alone.
Read only the SPEC sections the row points at.

git pull --rebase first. Then expand <ID> from docs/tickets/TEMPLATE.md into the theme file,
in number order. Check the plan against the code as it is now, not against the row. If they
disagree, fix §4 and say so in §11.

Then build it without stopping: do §4 → the quality gate green → fill §11 → move the ticket to
docs/archive/tickets/ → ✅ and the date in BACKLOG.md → one commit starting with <ID> → push.
Show me the test count and the time from the gate. If the ticket changes a screen, build it
from its boards in docs/design/mockups/ and its row in docs/design/BRIEF.md Part 5, and show
me the screenshots next to those boards.

Stop only for a decision that is mine (ADR 007): a golden value that looks wrong, the SPEC and
the SRD disagreeing, licensing, a feature or scope change, money. Anything marked [ПРОВЕРИТЬ] is
checked against the source before it is built, in §8.
Short answers, plain language, no analogies. Everything new is in English.
```

Every size runs the same way (ADR 007).

---

## 3 · Continue — the blocker is gone

```
Grimoire project. Read CLAUDE.md and docs/tickets/<AREA>_TICKET.md, ticket <ID> — the file,
not a memory of it. The blocker (<what it was>) is gone: <what changed>.
git pull --rebase, then continue from §4. Do not re-plan what is already done.
```

---

## 4 · Close and commit only

When the work is done and only the closing steps are left.

```
Grimoire project. Read CLAUDE.md and ticket <ID> in docs/tickets/<AREA>_TICKET.md.
Run the quality gate and show me the result. If it is green: fill §11 from what the ticket
did (measured numbers, differences from §3, found-not-fixed), move the ticket to
docs/archive/tickets/, ✅ and the date in BACKLOG.md,
one line in docs/CHANGELOG.md if a person can see the change, then one commit starting with
<ID> and push.
```

---

## 5 · What is the next ticket?

```
Grimoire project. Read CLAUDE.md, then git pull --rebase, then docs/tickets/BACKLOG.md.
Tell me the next ticket by the Order section, in three lines: its id and hat, why it is next,
and what it needs from me (an account, a decision, nothing). Do not start it.
```

---

## 6 · Open the next phase — cut it into rows

```
Grimoire project. Read CLAUDE.md and docs/tickets/BACKLOG.md. Phase <N-1> is closed.
Read SPEC §12 stage <N> and the SPEC sections it depends on. Cut phase <N> into rows of size
XS, S or M, each with a hat of one phrase without "and", in the same table form as phases
0 and 1. Name the phase's last row: its §11 will carry the proof of the stage gate. A row that
builds a screen names its boards in docs/design/mockups/.
Write them into BACKLOG.md and commit. Stop first only if a row adds or drops a feature
compared with SPEC §12 and the ADRs (ADR 007).
```

---

## 7 · A number looks wrong

```
Grimoire project. Read CLAUDE.md. On the character <which one>, <the number> shows <what you
see> and I expect <what you expect>.
Do not change any code yet. Show me the breakdown of that number, then the SRD rule it should
follow (section and what it says), then whether a golden test in SPEC §6.7 covers it. Tell me
which of the three is wrong: the code, the golden value, or my expectation.
```

---

## 8 · Several rows in one chat

For rows of one wave, or of waves in a row, that one chat builds one after another.

```
Grimoire project. Read CLAUDE.md before doing anything.

Build these tickets in this chat, one after another, in this order: <ID, ID, ID>.
<What is already done and pushed, and the last commit. Start with `git pull --rebase`, and check
that `git log --oneline` shows "<the last closed ticket's commit line>". If node_modules is
missing, run `pnpm install --frozen-lockfile`. In the cloud container e2e runs as
`PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium pnpm e2e`. If the session names a development
branch, push every commit to `main` and to that branch.>

For each ticket, run the normal steps from CLAUDE.md. Read only that ticket's row in
docs/tickets/BACKLOG.md and the theme header in docs/tickets/<AREA>_TICKET.md, and only the SPEC
sections and ADRs the row points at. Expand the row from docs/tickets/TEMPLATE.md (the short form
for XS), build it, get the quality gate green (add pnpm e2e when apps/web is touched), fill §11,
move the ticket to docs/archive/tickets/, put ✅ and the date in BACKLOG.md and delete the row's
note under the table, add one line to docs/CHANGELOG.md, make one commit starting with the ticket
id, push. For a screen ticket, build from its boards in docs/design/mockups/ and its row in
docs/design/BRIEF.md Part 5.

<Pieces the closed tickets made, to reuse: the files to read, not the old tickets.>

Rules for the run:
- One ticket = one commit. Never mix two tickets in one commit.
- Never start the next ticket until the previous one is pushed and its gate is green.
- If the gate fails, fix it. Do not skip a test. Do not change a golden value.
- Expected values come from SPEC §6.7, the SRD or the packs' source, never from a run's output.
- Stop the whole run only for a decision that is mine (ADR 007). Otherwise go straight on.
- Anything found outside a ticket's hat is not fixed: write it in §11 and as a new BACKLOG row.
- Between tickets, write at most 2 lines in the chat: the id, the gate line (for example
  "1501 passed, 0 failed, 29.7 s"), the commit hash. Do not retell the ticket.
- After the last ticket, write one short report: ids with commit hashes, anything found and not
  fixed, and the screenshots for the screen tickets (send each one as a file).
- If the chat gets heavy before the end, stop after a pushed commit and tell me the next id.

<Notes for this batch: what a row decides, what it must not touch.>
Short answers, plain language, no analogies. Everything new is in English.
```

---

## 9 · A pack of rows, run by sub-chats in stages

For a long list of rows. This chat only directs: it starts one sub-chat for each row, in stages.
The rows of a stage own different files, so they run at the same time; the next stage starts when
every row of the one before is closed on `main`. Replace the pack below with the next one. The
stages come from the waves in `docs/tickets/BACKLOG.md` (phase 3, "Running rows at the same
time") and from what each row's note says it needs.

```
Grimoire project. Read CLAUDE.md, then the phase 3 section of docs/tickets/BACKLOG.md (the wave
table, "Running rows at the same time", and the notes of the rows below). You are the director of
this run. You build no ticket yourself. You start sub-chats, watch them, and check their work.

THE PACK, in stages. A stage starts only when every row of the stage before it is closed (✅ in
BACKLOG.md on main, and `git log origin/main --grep="^<ID>"` shows its commit).

Stage 1 (wave 2's last rows, at the same time):
  CONT-19, CONT-65
Stage 2 (wave 3 opens; every row is independent of the others in this stage):
  Import and schema: CONT-68, CONT-70, CONT-72
  Class mechanics: CONT-22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33
  Other mechanics: CONT-34, 35, 37, 38, 40
  Screens and pages: CONT-41, 43, 45, 46, 47, 48, 50, 51, 53, 57, 59
Stage 3 (needs stage 2):
  CONT-20 (needs 68), CONT-69 (needs 68 and 70), CONT-36 (needs 37), CONT-39 (needs 70),
  CONT-44 (needs 43 and 19), CONT-49 (needs 70), CONT-54 (needs 53), CONT-58 (needs 57)
Stage 4 (needs stage 3):
  CONT-21 (needs 20, 69, 70, 72), CONT-42 (needs 41, 19, 54), CONT-52 (needs 20),
  CONT-55 (needs 19, 54)
Stage 5 (needs stage 4):
  CONT-56 (needs 55)
After this: wave 4 (CONT-60, 61, 71), then wave 5 (CONT-62). They are not in this run.

HOW TO RUN A STAGE
1. git pull --rebase. Read the row of each ticket of the stage in BACKLOG.md, so you know what
   it touches.
2. For each ticket, start one sub-chat with create_session, on this same repository and
   environment, with the text under "WHAT EACH SUB-CHAT GETS" below. Start the rows of a stage
   at the same time, but never more than 6 sub-chats at once: keep the rest in a queue, and start
   the next one each time a sub-chat finishes. Inside a stage the order does not matter; start
   the M rows and the rows that change schemas or importers first.
3. Watch them with get_session (status_bucket) and list_events (kinds "result"). Do not poll in a
   tight loop. When a sub-chat has finished its turn, read its last result: the id, the gate
   line, the commit hash.
4. A sub-chat that failed, or ended with the gate red, gets a send_message saying what to fix.
   Do not start the next stage over a red gate, and do not fix a ticket yourself.
5. When a stage's rows are all pushed: git pull --rebase, run pnpm lint && pnpm typecheck &&
   pnpm test (and pnpm e2e if a row of the stage touched apps/web) on main, and write the gate
   line. Many chats pushed to one branch, so this is the first run of all their work together.
   If it is red, start one repair sub-chat for it before the next stage.
6. Then the next stage.

WHAT EACH SUB-CHAT GETS (fill <ID> and the row's size):
  Grimoire project. Read CLAUDE.md before doing anything.
  The ticket is <ID>, size <XS/S/M>. Read its row and note in docs/tickets/BACKLOG.md and the
  theme header in docs/tickets/CONT_TICKET.md. Read only the SPEC sections and ADRs the row
  points at. Other chats are building other rows at the same time: touch only the files your
  row owns.
  Run the normal steps of CLAUDE.md: git pull --rebase, expand the row from
  docs/tickets/TEMPLATE.md, build it, get the quality gate green (add pnpm e2e when apps/web is
  touched; in the cloud container it runs as PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium
  pnpm e2e; if node_modules is missing run pnpm install --frozen-lockfile), fill §11, move the
  ticket to docs/archive/tickets/, put ✅ and the date in BACKLOG.md and delete the row's note,
  add a line to docs/CHANGELOG.md if a person can see the change, one commit whose first line
  starts with <ID>, push to main and to the session's development branch. No attribution line in
  the commit. For a screen, build from its boards in docs/design/mockups/ and its row in
  docs/design/BRIEF.md Part 5, and send the 360×800 screenshots as files.
  If the push is rejected, another chat pushed first: git pull --rebase, keep both sides in
  BACKLOG.md, CONT_TICKET.md, the archive and CHANGELOG.md, run the gate again, push again.
  The gate must be green before the commit. Do not skip a test. Never change a golden value.
  Expected values come from the SRD, SPEC §6.7 or the packs' source, never from a run's output.
  Anything found outside the row's hat is not fixed: write it in §11 and as a new BACKLOG row.
  Stop only for a decision that is the owner's (ADR 007). Then end your turn with one line that
  starts "STOP:", saying the question and what happens after each answer. Do not guess.
  Your last message: the id, the gate line (for example "2097 passed, 0 failed, 30.7 s"), the
  commit hash, anything found and not fixed. Nothing else.

STOPS THAT ARE LIKELY (the owner's decisions, not yours and not the sub-chat's):
- A source and an SRD text that disagree (ADR 020 settled one case only: the 2024 Rogue's
  weapons). CONT-39 may meet one: the Hammer of Thunderbolts' attunement.
- CONT-72 wants a pinned second source in CONT-01's fetch: that is licensing.
- CONT-59 checks the attribution texts word for word against each SRD's legal page.
- A row that would edit the fifth-edition schemas outside CONT-70: a wave holds only one such
  row, and CONT-71 is wave 4's. CONT-69 must use an item or a rule, not a schema change.
When a sub-chat stops, the other rows go on. Only the rows that need it wait. Collect every STOP
and ask me once, in one message: each question in one sentence, with what happens after each
answer. Write my answers into the repository through the sub-chat that asked, as CLAUDE.md says.

RULES FOR YOU
- You never commit code. You may only run git pull, git log and the quality gate.
- One ticket = one sub-chat = one commit. Never put two tickets in one sub-chat.
- Between stages write at most 3 lines: the stage, the ids with commit hashes, the gate line.
- If this chat gets heavy, stop after a closed stage and tell me the next stage and which ids of
  it are already done.
- At the end: one short report with ids and hashes by stage, every gate line, every
  "found, not fixed" and every new BACKLOG row the sub-chats added, and what is left of the pack.
Short answers, plain language, no analogies. Everything new is in English.
```

If you load another pack, keep the same shape: list the rows of each stage, and write next to
each row of a later stage which rows it needs. Rows that edit the same file never share a stage;
a wave holds at most one row that edits the fifth-edition schemas (BACKLOG, phase 3).

---

## Which prompt reads what

| Prompt | Number | Reads |
|---|---|---|
| Expand and build | 2 | `CLAUDE.md`, one row, one theme header, the SPEC sections it names |
| Continue | 3 | `CLAUDE.md`, one ticket |
| Close and commit | 4 | `CLAUDE.md`, one ticket |
| Next ticket | 5 | `CLAUDE.md`, `BACKLOG.md` |
| Open a phase | 6 | `CLAUDE.md`, `BACKLOG.md`, SPEC §12 and what it names |
| A number looks wrong | 7 | `CLAUDE.md`, SPEC §6.7, the SRD |
| Several rows in one chat | 8 | `CLAUDE.md`, then for each row: its row, the theme header, what the row names |
| A pack of rows, run by sub-chats | 9 | `CLAUDE.md`, the phase's section of `BACKLOG.md`; each sub-chat reads as prompt 2 |
