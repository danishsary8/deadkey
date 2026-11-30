# CLAUDE.md: DEADKEY

You are continuing work on DEADKEY, a browser typing survival game (zombies walk in from the right along five lanes, like Plants vs. Zombies, while the soldier guards the left; the player types words to shoot them; typing a shared prefix hits every zombie starting with it, and the next letter decides the fork). Read `docs/dev/HANDOFF.md` first: it says exactly where the work stands.

## The user and how to work with them

- The user wants this built perfectly, with no time limit: phase by phase, step by step, one task at a time. Never rush, never skip a stage gate.
- Keep replies short and readable. Plain language. No jargon dumps.
- Be honest: if something in the design is weak, say so and propose a fix.
- The user also has other AI agents (Codex, Gemini, Replit). One main builder at a time; others review, make art or word lists. Use git branches so agents don't overwrite each other.

## Workflow (superpowers skills)

- The design is approved: `docs/superpowers/specs/2026-11-30-deadkey-design.md`. Do not re-brainstorm it. Changes to the design go back to the user first.
- The implementation plan is `docs/superpowers/plans/2026-11-30-deadkey.md`. Execute it with `superpowers:executing-plans` (or `superpowers:subagent-driven-development`), strictly in order, one task at a time, test first (TDD), one commit per task.
- Before claiming any task done, run `npm test` and show it passing (`superpowers:verification-before-completion`).
- Stop at the GATE in Task 6 and ask the user to play-test before continuing.
- After each task, tick its checkboxes in the plan and update `HANDOFF.md` (status, decisions, next task).

## Project rules

- No runtime dependencies, no audio or image files. Plain canvas, ES modules, Web Audio, Node's `node --test` for tests.
- Everything in `src/core/` is pure (no DOM, no `window`, no `localStorage`).
- Keep files small with one job each. Follow the file layout in the plan.
- Look reference: `docs/design/*.dc.html` (static layouts of the three screens). Neon cyan and green on a dark street. Characters are drawn in code behind the swappable `SpriteProvider` interface.
