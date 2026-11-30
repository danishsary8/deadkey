# DEADKEY

**Learn to type by stopping zombies.** A browser typing game where every word you type is a shot, built from scratch with plain JavaScript and HTML5 canvas.

[![Play now](https://img.shields.io/badge/play-deadkey--game.netlify.app-22e6ff?style=for-the-badge)](https://deadkey-game.netlify.app)
[![tests](https://github.com/danishsary8/deadkey/actions/workflows/test.yml/badge.svg)](https://github.com/danishsary8/deadkey/actions/workflows/test.yml)
![game dependencies](https://img.shields.io/badge/game_dependencies-0-39ff88)
![license](https://img.shields.io/badge/license-MIT-ffd166)

![Gameplay: typing "lo" locks on to the zombie whose word is "long"](docs/screenshots/gameplay.jpg)

Zombies walk in from the right along five lanes, Plants vs. Zombies style. Type the word above a zombie to stop it. Every key you press **narrows the zombies whose word starts with what you typed**, and when two words share a beginning, your next letter decides which one you finish. That fork turns typing practice into a stream of small decisions.

## Features

- **Learn mode for beginners.** 12 short lessons teach the keyboard one row at a time, then words, forks and speed. Each lesson awards up to 3 stars for finishing, accuracy and speed, and unlocks the next.
- **Animated hand guide.** Outline hands rest on A S D F and J K L ; and type a demo word, naming the finger for every key ("e: left middle finger, reach up"). During lessons the game names the finger for your next key.
- **Survive mode with 7 difficulty levels**, from Chill (slow zombies, big wall) to Hardcore (every typo breaks the wall). Your best wave on each level is saved.
- **Fair by design.** Spawns are paced by how much typing is already on screen (scaled to your measured speed), a mistake never eats the keys you type next, zombies about to reach the wall flash red, a speed cap always leaves time to type the word, there is a 3-2-1 countdown, and every cleared wave repairs the wall.
- **Trains your weak keys.** The game measures per-key speed and accuracy, then shows your weakest keys more often as gold words worth double. The end-of-run report colours your keyboard by how each key went.
- **Boss waves.** Every 5th wave a giant zombie carries a short phrase. Each word you finish breaks one piece of its armour.
- **Daily challenge.** One fixed run a day (5 waves and a boss), the same zombies for everyone, with a day streak.
- **Armory.** Unlock soldier colours, laser colours and titles by earning stars, reaching waves, beating bosses and keeping a daily streak.
- **Progress screen.** Lifetime totals, speed and accuracy charts over your recent runs, and a one-click practice lesson built from your slowest keys.
- **Online leaderboard.** Scores for each level and for today's daily, stored with a Netlify Function and Netlify Blobs.
- **Perfect words.** A word typed with no mistake scores 25% more, so accuracy always pays.
- **Juice.** Every correct key fires (recoil and muzzle flash), zombies break apart, a combo meter grows with your streak, and synthesized music speeds up as danger rises.
- **Settings.** Sound, music, screen shake, reduce motion, colour-blind colours, bigger words, and keyboard layouts (QWERTY, AZERTY, QWERTZ, Dvorak) that also change the lessons and finger guide.
- **Installable and offline.** A web app manifest and a service worker let you install it and play without a connection.
- **Upgrades between waves.** Pick a mutation (Chain Arc, Prefix Magnet, Slow Field and more) by typing its name.
- **Minimal, clean interface.** A sparse title screen, quiet lowercase labels and one solid button per screen, so the words stay the focus.
- **Works with mouse or keyboard.** Every screen has clickable buttons with their keyboard shortcut shown; Esc opens a pause menu.
- **No assets, no dependencies.** Every character is drawn in code and every sound is synthesized with Web Audio.

| Learn mode | Hand guide |
|---|---|
| ![A lesson with the on-screen keyboard and finger hint](docs/screenshots/lesson.jpg) | ![Animated hand-placement guide](docs/screenshots/hand-guide.jpg) |
| **Title screen** | **Difficulty levels** |
| ![Title screen](docs/screenshots/menu.jpg) | ![Seven difficulty levels](docs/screenshots/difficulty.jpg) |
| **Armory** | |
| ![Unlockable cosmetics](docs/screenshots/armory.jpg) | |

## Controls

| Key | Action |
|---|---|
| Letters | Type zombie words |
| Backspace | Clear what you typed |
| Space | Fire Overdrive (after 25 correct keys in a row) |
| Esc | Pause menu (Resume, Restart, Quit) / go back |
| Enter | Confirm the highlighted button |
| Arrow keys, 1-7 | Move through menus, lessons and levels |
| F2 / F3 | Sound / screen shake on or off |

## Tech

- **Plain JavaScript (ES modules) + HTML5 canvas + Web Audio.** No framework, no build step, no runtime dependencies.
- **230 tests** with Node's built-in test runner, run on every push by GitHub Actions.
- **Netlify** hosting: `tools/build.js` copies only the game files into `dist/`, and `netlify/functions/scores.mjs` is the leaderboard API (each score is its own blob, so writes never overwrite each other).

```
src/
  core/    pure logic, no DOM: prefix matcher, word generator, scoring, lessons,
           difficulty levels, keyboard/finger map, training profile, mutations
  game/    simulation: state, lanes and movement, waves, lessons, screen flow
  render/  canvas drawing: battlefield, HUD, buttons, menus, hand guide, reports
  audio/   synthesized sound effects
  data/    curated word lists (easy / medium / hard)
tools/     headless bot that plays at a fixed WPM to tune difficulty
tests/     unit, property-style (200 seeds) and balance tests
docs/      case study, design spec, build plan, mockups
```

Engineering highlights:

- **Pure core.** `src/core` never touches the DOM, so the game rules are tested in plain Node.
- **Seeded randomness.** One small PRNG drives spawns and word choice, so every bug and balance number is reproducible.
- **Invariants across seeds.** The word generator never puts a word on screen that is a prefix of another live word, checked over 200 seeds.
- **Balance checked by simulation.** `tools/humanBot.js` plays like a real person (set speed, some typos, a reaction delay, targets the most urgent zombie). `npm run balance` prints how far it gets on each level: a 25 WPM typist clears 10 waves of Easy, 35 WPM reaches about wave 9 on Normal, 60 WPM about wave 8 on Hard. `tools/bot.js` is the perfect-typist version used by the tests.
- **Fixed-timestep game loop**, so the game plays the same at 60 Hz or 144 Hz.

## Run it locally

```bash
git clone https://github.com/danishsary8/deadkey.git
cd deadkey
npm start        # serves on http://localhost:8080 (uses Python's built-in server)
npm test         # runs the test suite (Node 20+)
npm run balance  # simulated typists on each difficulty level
```

Any static file server works; the game is just `index.html` and `src/`.

## Documentation

- [Case study](docs/CASE-STUDY.md): the problem, the idea, decisions and trade-offs.
- [Design spec](docs/superpowers/specs/2026-11-30-deadkey-design.md) and [build plan](docs/superpowers/plans/2026-11-30-deadkey.md).
- [Playtest guide](docs/PLAYTEST.md): how to run a 15-minute playtest and what to watch for.
- [Developer notes](docs/dev/HANDOFF.md): status, decisions and how to continue the work.

## Roadmap

- Khmer typing mode (language packs with a physical-key map).
- Hand-drawn sprite art and a music track.

## License

[MIT](LICENSE) © 2026 Sary Danish
