# HANDOFF: DEADKEY

Last updated: 2026-11-30. Update this file after every task.

## Where we are

- [x] Concept reviewed and strengthened (original proposal was a Z-Type-style shooter; now prefix-fork combat).
- [x] Design doc written and **approved by the user** (`docs/superpowers/specs/2026-11-30-deadkey-design.md`).
- [x] Interface mockups made: `docs/design/Main.dc.html` (battle), `Upgrade.dc.html`, `Report.dc.html`.
- [x] Implementation plan written (`docs/superpowers/plans/2026-11-30-deadkey.md`, 19 tasks in 9 stages).
- [ ] **Next: Task 1 (scaffold and fixed-step loop).** No game code exists yet.

## Decisions made (do not reopen without asking the user)

- Prefix-fork combat (option C). Lasers only knock back; only completing a word kills.
- Plain canvas and JavaScript, no Phaser, no dependencies.
- Characters drawn in code first; sprite art later behind `SpriteProvider`.
- Weak-key training and adaptive difficulty are core features, not extras.
- Training data in `localStorage` only. Desktop and English only for version 1.

## Open questions for the user

- Final game name (DEADKEY or an alternative)?
- Sound on or off at start?
- Run ends at perimeter zero only, or also a fixed final wave?
- Real sprite art later: who makes it (artist, asset pack, generated)?

## Tools the user has

Claude (this work), Codex, Gemini (AI Studio, Antigravity), Replit, others. Suggested roles: Claude Code as the main builder; Codex as a second reviewer of each stage; Gemini for the curated English word list (Task 10) and concept art; Netlify for hosting.

## How to resume in a new Claude chat or Claude Code session

1. Put this folder in the project (unzip it, or clone it from the user's repo). In Claude Code, open the folder so `CLAUDE.md` loads automatically. In claude.ai, upload the zip or paste the contents of `CLAUDE.md`, `HANDOFF.md`, the spec and the plan.
2. Paste this as the first message:

> You are continuing the DEADKEY project. Read CLAUDE.md, HANDOFF.md, the design spec and the implementation plan in this folder, then continue at the next unchecked task. Work one task at a time, test first, commit each task, verify before claiming done, keep replies short, and stop at the play-test gate in Task 6. The user wants it built perfectly with no time limit.

## Session log

- 2026-11-30: brainstormed, designed, mocked up the three screens, wrote the plan and these handoff files. Original chat was on a free-trial account that ends Dec 3, 2026.
