# DEADKEY case study

## The problem
Typing games are usually either a flashcard with a timer or a clone of a classic where you type a word and the target dies. I wanted a game that was fun for its own sake *and* made people faster, with a mechanic that only exists in a typing game.

## The idea that changed the design
The first proposal was target-lock typing: pick a zombie, type its word. An honest critique showed the weakness: once you lock on, the decision is over and typing is the only skill. The fix was **prefix-fork combat**: every key narrows the set of zombies whose word starts with your buffer. Shared prefixes light up several zombies at once, and the next letter decides which to finish. Now the player makes a tactical choice on every keystroke, and the generator can design those choices deliberately.

## Key decisions and why
| Decision | Why |
|---|---|
| Plain JS + canvas, no framework, no assets | Zero dependencies means it runs anywhere, loads instantly and every part is understandable. |
| Pure `core/` logic separate from rendering | Testable in plain Node; the renderer can change without risk. |
| Seeded PRNG everywhere | Reproducible bugs and reproducible balance numbers. |
| Typo keeps your progress (red flash + 0.25 s jam) | Found by playtesting: resetting the whole word felt punishing and taught nothing. |
| Gold words capped at about a third of a wave | Found in the browser: weak keys that are common letters made every word gold, which cancelled the reward. |
| Mute on F2, not M | Every letter is used for typing. |
| Code-drawn characters behind a `SpriteProvider` | Ship a complete look now; swap in real art later without touching logic. |
| Difficulty modes + tutorial | The same game must work for a first-time typist and a 90 WPM player. |

## How difficulty was tuned
A headless bot (`tools/bot.js`) types perfectly at a fixed WPM and plays one wave. Running it over 20 seeds gave a measurable curve, and one constant (`speedPerWave`) tuned it. The tests assert the shape (25 WPM cannot clear wave 10; 70 WPM can on most seeds), so balance regressions fail the build.

## Testing
141 tests with Node's built-in runner. Besides ordinary unit tests: invariants checked across 200 seeds (word generator), bad-input tests (corrupted saved profile, storage that throws), and curve tests built on the simulation.

## Process
Designed with a written spec, a 19-task plan and a ledger of every deviation ("rulings"). Built task by task with tests first. Because the work had to survive switching accounts, the repository carries its own handoff (`CLAUDE.md`, `HANDOFF.md`, the plan and the spec), so a fresh session can continue with the same context.

## What I would do next
Khmer typing mode, real sprite art, a leaderboard, and a longer playtest with real beginners to tune Beginner mode with data instead of a simulated typist.

## Learn mode (added after playtesting feedback)
Beginners found raw survival too fast. I added a 12-lesson course that reuses the same combat engine: lessons restrict the allowed letters, slow the zombies, and show an on-screen keyboard with finger colours and the next key highlighted. Stars reward accuracy and speed, and each lesson unlocks the next. The UI was also simplified to a flat, readable style after the first pixel-art font hurt legibility.
