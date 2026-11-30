# DEADKEY

**A top-down zombie survival game where your keyboard is the weapon.**
Type a zombie's word to kill it. Typing the first letters of a word *locks on to every zombie that shares them*, and your next key decides which one you finish. That fork is the whole game.

Built from scratch with plain JavaScript and HTML5 canvas. No frameworks, no runtime dependencies, no image or audio files. Every character is drawn in code and every sound is synthesized.

![Title screen with difficulty choice](docs/screenshots/menu.jpg)

## Why it is different

- **Prefix-fork combat.** Every keystroke narrows the set of zombies whose word starts with what you typed. Lit zombies get lasers and knockback; only finishing a word kills. Shared prefixes are generated on purpose, so every wave contains real decisions, not just fast typing.
- **It trains you while you play.** The game tracks per-key speed and accuracy, finds your weak keys, and makes them appear more often as gold words worth double. After each run you get a keyboard map showing which keys were smooth, slower or weak, and how your speed changed.
- **Fair for everyone.** Beginner, Normal and Hard modes, a short first-run tutorial, and adaptive pressure that follows your rolling WPM. A headless bot simulation verifies the difficulty curve (see below).
- **Between-wave mutations.** You pick upgrades by *typing their name*: Chain Arc, Prefix Magnet, Overclock, Slow Field, Jam Guard, Long Shot.

| Gameplay | Mutation pick |
|---|---|
| ![Gameplay](docs/screenshots/gameplay.jpg) | ![Mutations](docs/screenshots/mutations.jpg) |

## Learn mode

A guided course for beginners: 12 lessons that teach the keyboard row by row (home row, top row, bottom row), then short words, longer words, forks and speed. Each lesson shows an on-screen keyboard with finger colours, highlights the next key, and awards up to 3 stars (finish, 85% accuracy, 95% accuracy at the target WPM). Finish a lesson to unlock the next. Progress is saved in the browser.

## How to play screen

The title screen has a **How to play** page (shown automatically before the first lesson):
1. **Hand guide:** an animated keyboard with ghost hands resting on A S D F and J K L ;. The fingers reach out and type DEADKEY, and each step names the finger to use (for example "e: left middle finger, reach up").
2. **Rules:** six short cards covering typing words, forks, jams, the wall, Overdrive and clearing input.

During lessons, the bottom bar names the finger for the next key. Streaks of correct keys get a cheer (Nice!, Great!, On fire!, ...).

## Difficulty levels (Survive)

| Level | Speed | Wall | Twist |
|---|---|---|---|
| Chill | x0.4 | 15 | Short easy words, no jam |
| Beginner | x0.55 | 12 | Easy words, no jam |
| Easy | x0.75 | 10 | Medium words, 150 ms jam |
| Normal | x1 | 10 | The intended challenge |
| Hard | x1.25 | 8 | Quick spawns, 300 ms jam |
| Nightmare | x1.5 | 6 | Starts at wave 3, 400 ms jam |
| Hardcore | x1.6 | 3 | Every typo also breaks the wall |

Your best wave on each level is saved. Bot check (first wave a perfect typist loses half the wall): Chill 10 wpm ~14; Beginner 15 wpm ~13; Easy 25 wpm ~10; Normal 40 wpm ~12; Hard 55 wpm ~9; Nightmare 70 wpm ~7; Hardcore 70 wpm ~6.

## Fair play rules

- **3-2-1 countdown** before every run and lesson (and a short one after resuming), so nobody is caught cold.
- **Fair speed cap:** a zombie never crosses the field faster than a typist at the level's target speed could read and type its word (`minTravelSec` in `src/game/movement.js`).
- **Screen cap:** each level limits how many zombies can be alive at once (Chill 3 up to 7 on the top levels).
- **Wall repair:** clearing a wave gives one wall point back.
- **Lessons** always use the standard 10-point wall, whatever survival level was picked.

## Play

Open `index.html` through any static server, for example:

```bash
npx serve .      # or: python3 -m http.server
```

| Key | Action |
|---|---|
| Letters | Type zombie words |
| Backspace | Clear what you typed |
| Esc | Pause menu: Resume, Restart, Quit (every screen also has clickable Back / action buttons) |
| Space | Fire OVERDRIVE (charges after 25 correct keys in a row) |
| Enter | Start, resume, try again, play the selected lesson |
| Arrow keys / 1 / 2 | Title screen: pick Learn or Survive, change difficulty; lesson map: move |
| 1 / 2 / 3 or Left / Right | Pick difficulty on the title screen |
| F2 | Sound on/off |

## Tests

```bash
npm test         # 140+ tests, Node's built-in runner, no dependencies
```

## How it is built

```
src/
  core/    pure logic, no DOM: matcher, word generator, scoring, difficulty,
           training profile, mutations, modes, report
  game/    simulation: state, enemies, movement, waves, flow, overdrive, tutorial
  render/  canvas drawing: renderer, characters (swappable SpriteProvider), HUD, effects, screens
  audio/   Web Audio synthesis
  data/    curated word lists (easy / medium / hard)
tools/     headless bot used to tune difficulty
tests/     unit, property-style (200 seeds), and curve tests
docs/      design spec, implementation plan, mockups, case study
```

Highlights:

- **Pure core.** `src/core` never touches the DOM, so the matcher, generator and scoring are testable with plain Node.
- **Seeded determinism.** One small PRNG (mulberry32) drives spawning and word choice, so any bug or balance result is reproducible by seed.
- **Invariants tested across seeds.** The word generator guarantees uppercase A-Z, no duplicates, and *no word that is a prefix of another* on screen, verified over 200 seeds and every tier.
- **Fixed-timestep loop** with capped catch-up, so physics are the same at 60 Hz or 144 Hz, and the game pauses on window blur.
- **Swappable art.** The renderer depends only on a `SpriteProvider` interface; real sprite art can replace the code-drawn characters without touching game logic.
- **Difficulty verified by simulation.** `tools/bot.js` plays a wave as a perfect typist at a given WPM. Results on the shipped tuning: 25 WPM hits a wall around wave 7, 40 WPM around 12, 55 WPM around 15, 70 WPM around 20. Beginner mode lets a 15 WPM typist clear wave 5 on every seed.

## Documentation

- [`docs/CASE-STUDY.md`](docs/CASE-STUDY.md): the story of the project, decisions and trade-offs.
- [`docs/superpowers/specs/2026-11-30-deadkey-design.md`](docs/superpowers/specs/2026-11-30-deadkey-design.md): design spec.
- [`docs/superpowers/plans/2026-11-30-deadkey.md`](docs/superpowers/plans/2026-11-30-deadkey.md): the task-by-task build plan.
- [`HANDOFF.md`](HANDOFF.md): status, rulings and how another person or session continues the work.

## Roadmap

- Khmer typing mode (language packs with a physical-key map; see HANDOFF).
- Real sprite art and a sound pass.
- Online leaderboard.

## License

Not chosen yet. Add one before publishing (MIT is a common choice for portfolio projects).
