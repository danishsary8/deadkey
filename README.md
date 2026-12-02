<div align="center">

# ☠️ DEADKEY

### Learn to type by stopping zombies.

A browser typing game where every word you type is a shot. Built from scratch with plain JavaScript and HTML5 canvas: no framework, no build step, no dependencies.

<br>

<a href="https://deadkey-game.pages.dev/">
  <img src="https://img.shields.io/badge/%E2%96%B6%20%20PLAY%20NOW%20%E2%80%94%20FREE%20IN%20YOUR%20BROWSER-22e6ff?style=for-the-badge&labelColor=0b0f1a" alt="Play DEADKEY now" height="56">
</a>

<sub>No install, no sign-up. Works with keyboard or mouse. Opens at <a href="https://deadkey-game.pages.dev/">deadkey-game.pages.dev</a></sub>

<br>

[![tests](https://github.com/danishsary8/deadkey/actions/workflows/test.yml/badge.svg)](https://github.com/danishsary8/deadkey/actions/workflows/test.yml)
![game dependencies](https://img.shields.io/badge/game_dependencies-0-39ff88)
![license](https://img.shields.io/badge/license-MIT-ffd166)

<img src="docs/screenshots/gameplay.jpg" alt="Gameplay: typing lo locks on to the zombie whose word is long" width="860">

</div>

---

## 🎮 How it plays

Zombies walk in from the right along five lanes, Plants vs. Zombies style. **Type the word above a zombie to stop it.**

Every key you press narrows the zombies whose word starts with what you typed. When two words share a beginning, your next letter decides which one you finish. That fork turns typing practice into a stream of small decisions.

<div align="center">

<a href="https://deadkey-game.pages.dev/"><b>▶ Try it now</b></a>

</div>

## ✨ Features

| | |
| --- | --- |
| 🎓 **Learn mode** | 12 short lessons teach the keyboard one row at a time, then words, forks and speed. Up to 3 stars per lesson unlocks the next. |
| 🖐️ **Hand guide** | Animated hands rest on home row and type a demo word, naming the finger for every key. During lessons the game names the finger for your next key. |
| 🧟 **Survive mode** | 7 difficulty levels, from Chill to Hardcore (every typo breaks the wall). Your best wave on each level is saved. |
| ⚖️ **Fair by design** | Spawns follow how much typing is on screen, a mistake never eats your next keys, zombies about to reach the wall flash red, and every cleared wave repairs the wall. |
| 🎯 **Trains weak keys** | Measures per-key speed and accuracy, then shows your weakest keys more often as gold words worth double. The end-of-run report colours your keyboard. |
| 👹 **Boss waves** | Every 5th wave a giant zombie carries a short phrase; each word you finish breaks a piece of its armour. |
| 📅 **Daily challenge** | One fixed run a day (5 waves and a boss), the same zombies for everyone, with a day streak. |
| 🏆 **Leaderboard** | Online scores for each level and for the daily run. |
| 🧰 **Armory and progress** | Unlock soldier colours, laser colours and titles. Charts of speed and accuracy, plus a one-click practice lesson from your slowest keys. |
| ⌨️ **Layouts and settings** | QWERTY, AZERTY, QWERTZ and Dvorak (lessons and finger guide follow). Sound, music, screen shake, reduce motion, colour-blind colours, bigger words. |
| 📴 **Installable, offline** | A web app manifest and service worker let you install it and play without a connection. |
| 🎨 **No assets** | Every character is drawn in code and every sound is synthesized with Web Audio. |

## 📸 Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/menu.jpg" alt="Title screen"><br><sub>Title screen</sub></td>
    <td align="center"><img src="docs/screenshots/lesson.jpg" alt="Learn mode"><br><sub>Learn mode</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/hand-guide.jpg" alt="Hand guide"><br><sub>Hand guide</sub></td>
    <td align="center"><img src="docs/screenshots/difficulty.jpg" alt="Difficulty levels"><br><sub>Difficulty levels</sub></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src="docs/screenshots/armory.jpg" alt="Armory" width="50%"><br><sub>Armory</sub></td>
  </tr>
</table>

## ⌨️ Controls

| Key | Action |
| --- | --- |
| Letters | Type zombie words |
| Backspace | Clear what you typed |
| Space | Fire Overdrive (after 25 correct keys in a row) |
| Esc | Pause menu / go back |
| Enter | Confirm the highlighted button |
| Arrow keys, 1-7 | Move through menus, lessons and levels |
| F2 / F3 | Sound / screen shake on or off |

## 🛠️ Tech and engineering

- Plain JavaScript (ES modules), HTML5 canvas and Web Audio. No framework, no build step, no runtime dependencies.
- **230 tests** with Node's built-in test runner, run on every push by GitHub Actions.
- **Pure core:** `src/core` never touches the DOM, so the game rules are tested in plain Node.
- **Seeded randomness:** one small PRNG drives spawns and word choice, so every bug and balance number is reproducible.
- **Invariants across seeds:** the word generator never puts a word on screen that is a prefix of another live word (checked over 200 seeds).
- **Balance checked by simulation:** `tools/humanBot.js` plays like a real person (set speed, some typos, reaction delay). `npm run balance` shows how far it gets on each level.
- **Fixed-timestep game loop**, so it plays the same at 60 Hz or 144 Hz.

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

## 🚀 Run it locally

```bash
git clone https://github.com/danishsary8/deadkey.git
cd deadkey
npm start        # serves on http://localhost:8080
npm test         # runs the test suite (Node 20+)
npm run balance  # simulated typists on each difficulty level
```

Any static file server works; the game is just `index.html` and `src/`.

## 📚 Documentation

- [Case study](docs/CASE-STUDY.md): the problem, the idea, decisions and trade-offs
- [Design spec and build plan](docs/design)
- [Playtest guide](docs/PLAYTEST.md): how to run a 15-minute playtest
- [Developer notes](docs/dev)

## 🗺️ Roadmap

- Khmer typing mode (language packs with a physical-key map)
- Hand-drawn sprite art and a music track

## License

MIT © 2026 Sary Danish
