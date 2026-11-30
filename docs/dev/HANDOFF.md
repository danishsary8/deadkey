# HANDOFF: DEADKEY

Last updated: 2026-11-30. Update this file after every task.

## Where we are

- [x] Concept reviewed and strengthened (original proposal was a Z-Type-style shooter; now prefix-fork combat).
- [x] Design doc written and **approved by the user** (`docs/superpowers/specs/2026-11-30-deadkey-design.md`).
- [x] Interface mockups made: `docs/design/Main.dc.html` (battle), `Upgrade.dc.html`, `Report.dc.html`.
- [x] Implementation plan written (`docs/superpowers/plans/2026-11-30-deadkey.md`, 19 tasks in 9 stages).
- [x] Tasks 1 to 6 built on branch `build` (35 tests passing): loop, matcher, input, state, spawning/movement, prefix-fork rendering.
- [ ] **GATE (Task 6): waiting for the user to play-test the prototype and say whether forking is fun.** Do not start Task 7 until they say to continue.
- Next after the gate: Task 7 (enemy types and bomber explosion). Progress ledger: `.superpowers/sdd/2026-11-30-deadkey/progress.md` (git-ignored; if missing, trust `git log` and the plan checkboxes).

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

## Rulings made while building (Tasks 1 to 6)

- Test script is `node --test "tests/**/*.test.js"` (the plan's `node --test tests/` fails on Node 22).
- Knockback is pending outward displacement in px, spent with an ease-out and snapped to 0 under 0.5 px.
- Plan's movement test distance changed from 200 px to 400 px (200 px is already inside the 290 px breach line).
- Typed keys during a jam are dropped and not counted in accuracy.
- USER CHANGE after play-test: a typo keeps the typed progress (flashes the wrong letter red, resets combo, 0.25 s jam). It no longer clears the buffer.
- Browser check is not possible from the build sandbox; the user plays the published prototype at the gate.

## Session log

- 2026-11-30: brainstormed, designed, mocked up the three screens, wrote the plan and these handoff files. Original chat was on a free-trial account that ends Dec 3, 2026.
- 2026-11-30: built Tasks 1 to 6 (branch `build`), published a playable prototype for the Task 6 gate.


## Progress update
Tasks 1-11 complete (Stages 1-5), 62 tests passing. Next: Task 12 (mutations, Stage 6). Ledger: .superpowers/sdd/2026-11-30-deadkey/progress.md (git-ignored; git log is the record).

## Future: Khmer typing mode (user request, 2026-11-30)
Not in v1. Keep v1 ready for it:
- Words/keys are handled as "units" (one typed key = one unit), never assumed to be A-Z outside `normalizeKey` and `src/data/words.js`.
- A future language pack = { words by tier, keyMap (physical `event.code` -> unit), keyLabel }. Use `event.code` so it works on any OS layout.
- Khmer clusters (subscripts, vowels) mean a word is a sequence of key units, not a string of letters; the prefix-fork matcher already works on sequences, so only generator/word data and rendering (Khmer font, key labels) change.
- Needs: a vetted Khmer word list by difficulty (native speaker review), a Khmer font, and the on-screen keyboard map in the run report.


## Status: ALL 22 TASKS COMPLETE (19 core + Stage 10: modes, tutorial, README)
- 132 tests pass (`npm test`). Browser smoke test passed (menu, play, mutation screen). Playable build: https://claude.ai/artifact/Qd5VLV2UNJRPZLL8SPnLXw
- Difficulty (bot sim, tools/bot.js): 25 WPM hits a wall near wave 7, 40 WPM ~12, 55 WPM ~15, 70 WPM ~20.
- NOT done yet: human playtest notes (slow + fast typist), Netlify deploy (needs user approval), final independent review by a fresh reviewer (only a self-review was done).
- Controls: Enter start/restart/resume, Space overdrive, Esc/Backspace clear buffer, F2 sound.
- Open decisions: final game name, sound default, run end condition, sprite art source, Khmer mode.


## Update 2026-11-30 (UI + Learn mode)
- UI is now flat, clean sans-serif, minimalist, with slim HUD strips (TOP_H 56, bottom bar) so zombies stay visible. Zombie words display lowercase (logic stays uppercase).
- New Learn mode: `src/core/lessons.js` (12 lessons, stars, progress in localStorage `deadkey.lessons.v1`), `src/core/keyboard.js`, `src/game/lesson.js` (reuses the wave runner), `src/render/lessonScreens.js`, `src/render/keyboard.js`. Flow: menu -> lessons -> intro -> playing -> lessonResult. 163 tests pass.
- Title screen: "Learn to type" and "Survive" rows. Verified in Chrome: menu, lesson map, intro, in-lesson HUD, kills.
- Not yet browser-checked: lesson result screen with stars; a full lesson playthrough; balance of lesson speeds.
- Khmer mode: a lesson set per language pack would reuse `keyboard.js` (needs a Khmer key layout).

## Update 2026-11-30 (lane layout)
- Layout changed from a 360-degree ring to lanes: soldier at the left (`CONFIG.turret`), 5 lanes (`CONFIG.laneYs`), zombies enter at `CONFIG.spawnX` and walk left; crossing `CONFIG.breachX` costs a perimeter point. Soldier glides to the locked zombie's lane (render-only). Overdrive pushes zombies back to the right edge. Walk speed is scaled by `CONFIG.laneSpeedScale` (2). Same-lane spacing: `CONFIG.laneGapPx`. Bot balance unchanged (25 wpm ~wave 6, 40 ~12, 55 ~15, 70 ~17). 165 tests pass.

## Update 2026-11-30 (How to play + hand guide)
- New `howto` flow state (menu row 3, H on a lesson intro, auto-shown once before the first lesson; seen flag `deadkey.howto.v1`). Page 1: animated hand-placement guide drawn in code (`src/render/howto.js`, demo timing in `src/core/howto.js`). Page 2: rule cards.
- `fingerName` / `fingerHint` / `HOME_KEYS` in `src/core/keyboard.js`; lessons show the finger for the next key. Streak cheers at 10/25/50/75/100 (`streakCallout`). 172 tests pass.

## Update 2026-11-30 (7 difficulty levels)
- `src/core/modes.js`: chill, beginner, easy, normal, hard, nightmare, hardcore. New fields: `wall` (start perimeter), `startWave`, `typoCost` (hardcore), `color`. Best wave per mode saved (`deadkey.best.v1`).
- New `modes` flow state + `src/render/modeSelect.js` chooser (Survive -> chooser). Wall bar scales to any wall size (label now "WALL").
- Bug fixed: `mode.spawn` was never applied; the wave runner now multiplies the spawn interval by it. 179 tests pass.

## Update 2026-11-30 (fair play + buttons everywhere)
- Fairness: per-mode `targetWpm` + `maxAlive`; `minTravelSec` speed cap; `repairWall` after each wave; 3-2-1 `readyMs` countdown (1.8 s start, 1.2 s after resume); hardcore wall 5; nightmare/hardcore toned down (bot: 70 wpm reaches wave ~12 on Nightmare, 90 wpm ~13 on Hardcore). Lessons always get the standard wall (bug fixed).
- `src/render/buttons.js`: `buttonsFor(screen, info)` gives every screen clickable buttons (Back/Menu, Play, Hand guide, Retry, Next, Pause, Resume/Restart/Quit, Sound/Shake toggles); main.js `press(id)` handles both clicks and keyboard shortcuts.
- Esc now opens the pause menu (Backspace clears typing). Esc/Enter are `preventDefault`ed: on claude.ai the host page otherwise steals keyboard focus on Esc. 193 tests pass.

## Update 2026-11-30 (portfolio release)
- Branch is now `main` (build merged). Commits authored as Sary Danish (GitHub no-reply email).
- Added LICENSE (MIT), netlify.toml (static, publish "."), GitHub Actions test workflow, favicon, meta/Open Graph tags, new screenshots, portfolio README.
- AI working notes moved to docs/dev/ (CLAUDE.md, HANDOFF.md). In Claude Code, copy docs/dev/CLAUDE.md to the repo root (or point the session at it) to load it automatically.
- Live: https://deadkey-game.netlify.app  Repo: https://github.com/danishsary8/deadkey

## Update 2026-11-30 (fairness pass 2)
- `pressKey`/`releaseHeld` (state.js): keys typed during a jam are held (max 8) and replayed; main.js and the bots use them.
- `src/core/pacing.js`: `lettersOnScreen` + `letterBudget` (mode `budgetSec` x measured `rollingWpm`, floor 60% of `targetWpm`); the wave runner waits while over budget.
- Runner speed 120 -> 96, `laneSpeedScale` 2 -> 1.6, `speedPerWave` 0.07 -> 0.05. Danger badges (red pulse) when a zombie is < 2 s from the wall (`dangerLevel` in renderer.js).
- `tools/humanBot.js` + `npm run balance`: realistic typist. Results: Beginner 15 wpm and Easy 25 wpm clear 10 waves; Normal 35 wpm ~wave 9, 42 wpm ~10; Hard 60 wpm ~8.
- Ruling: spec said runner >= 1.8x walker and "25 WPM perfect bot cannot clear wave 10"; both relaxed (1.5x; wave 16) because the human simulation showed they made the game unfair. 199 tests pass.
- Still pending from the portfolio setup: create the GitHub repo, push, link Netlify (deadkey-game), check visitor access.

## Update 2026-11-30 (big feature pass)
- Boss waves (`src/data/bosses.js`, waves.js, state.js `armor` result), juice (debris, corpses, combo meter, flash, music in audio.js), settings screen (`src/core/settings.js`, keyboard layouts in `src/core/keyboard.js` with `localizeLessons`, theme.js), daily challenge (`src/core/daily.js`), history (`src/core/history.js`), unlocks/Armory (`src/core/unlocks.js`, armoryScreen.js), progress + practice (progressScreen.js, `practiceLesson`), leaderboard (`netlify/functions/scores.mjs`, `lib/scoreboard.mjs`, client `src/core/leaderboard.js`, scoresScreen.js, nameScreen.js), PWA (manifest, sw.js, icons; SW registers only top-level https), build to dist (`tools/build.js`), docs/PLAYTEST.md. 228 tests pass.
- Netlify: build command `node tools/build.js`, publish `dist`; needs `@netlify/blobs` (in package.json dependencies, installed by Netlify). Leaderboard only works on the deployed site.
- Storage keys: deadkey.settings.v1, deadkey.history.v1, deadkey.daily.v1, deadkey.cosmetics.v1 (plus earlier ones).
- Not yet verified in a browser: the progress charts with real data, a full daily run to the boss, posting a score online (needs the live site).

## Update 2026-11-30 (minimal restyle)
- Title screen redesigned (overlays.js): text-only list with an accent bar, header text links (buttons.js `kind: 'link'`, `links()`), one description line, faint walking zombie. Buttons are flat; only the primary action is solid cyan. pixelPanel has no drop shadow by default.
- HUD labels lowercase and quieter; softer lanes and soldier zone; thin wave progress line.
- Gameplay: perfect word bonus x1.25 (`state.wordClean`, result `perfect`), recoil + muzzle flash (`state.lastShotMs`). 230 tests pass.
