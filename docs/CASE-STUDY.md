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
228 tests with Node's built-in runner, run on every push by GitHub Actions. Besides ordinary unit tests: invariants checked across 200 seeds (word generator), bad-input tests (corrupted saved profile, storage that throws), and curve tests built on the simulation.

## Process
Designed with a written spec, a 19-task plan and a ledger of every deviation ("rulings"). Built task by task with tests first. Because the work had to survive switching accounts, the repository carries its own handoff (`docs/dev/CLAUDE.md`, `docs/dev/HANDOFF.md`, the plan and the spec), so a fresh session can continue with the same context.

## What I would do next
Khmer typing mode, real sprite art, a leaderboard, and a longer playtest with real beginners to tune Beginner mode with data instead of a simulated typist.

## Learn mode (added after playtesting feedback)
Beginners found raw survival too fast. I added a 12-lesson course that reuses the same combat engine: lessons restrict the allowed letters, slow the zombies, and show an on-screen keyboard with finger colours and the next key highlighted. Stars reward accuracy and speed, and each lesson unlocks the next. The UI was also simplified to a flat, readable style after the first pixel-art font hurt legibility.

## From a ring to lanes
The first layout had zombies closing in from every direction around a central turret. Players said it was hard to read, so the field became five lanes with the soldier on the left, like Plants vs. Zombies. Words now line up in rows and the eye scans in one direction.

## Making it fair
Playtesting the hardest levels showed deaths that no typist could prevent. Four rules fixed that, each covered by tests:
- a zombie can never cross the field faster than a typist at the level's target speed could read and type its word;
- each level caps how many zombies are alive at once;
- every run starts with a 3-2-1 countdown (and resuming from pause gives a short one);
- clearing a wave repairs one wall point.

## Accessibility of the interface
Every screen has clickable buttons that also show their keyboard shortcut, so the game works for mouse-first and keyboard-first players. A bug found in the browser shaped this: on some hosts the Esc key moved keyboard focus out of the game, so the game now keeps Esc and Enter for itself.

## Fair compared with other typing games
Playtesters said the game felt less fair than other typing games. Instead of guessing, I wrote a simulated *human* typist (`tools/humanBot.js`): it types at a set speed, makes mistakes, needs a moment to react to each new word and keeps typing through mistakes, like a person does. It showed three problems:

1. **Mistakes ate keys.** After a typo the gun jammed and every key pressed during the jam was thrown away, so one mistake by a fast typist caused a chain of mistakes. Now those keys are held and replayed when the jam ends.
2. **Runners broke the wall while you were busy.** Fast zombies in another lane arrived before a player could switch. Runners are now slower (1.6x a walker instead of 2x), the field moves a little slower, and zombies under two seconds from the wall flash red so players know when to switch.
3. **Too much typing at once.** Spawning now waits while the letters on screen exceed what you can type in a few seconds at your own measured speed.

Result: a 35 WPM typist with 94% accuracy went from losing every Normal run by wave 6 to reaching about wave 9, and 25 WPM now clears 10 waves of Easy.

## Making it worth coming back to
Typing sites like Monkeytype keep people practising with clear feedback and small goals. DEADKEY borrows that idea in game form:
- **Boss waves** give each run a climax. A boss is a phrase, and finishing each word breaks one piece of armour, which reuses the same prefix-fork matcher.
- **A daily challenge** seeds the game from the date, so everyone gets the same zombies that day; random upgrades are turned off to keep it fair.
- **The Armory** turns progress (stars, waves, bosses, streaks) into cosmetic rewards.
- **The progress screen** charts speed and accuracy over recent runs (two charts, never one chart with two axes) and offers a practice lesson built from the player's slowest keys.
- **An online leaderboard** runs on a Netlify Function with Netlify Blobs. Each score is its own blob whose key encodes the score, so the top ten comes from listing keys, with no read-modify-write on shared data.
