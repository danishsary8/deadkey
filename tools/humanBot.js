// Headless "human" typist for balance checks: types at a set speed with some mistakes,
// takes a moment to react to each new word, targets the zombie that will reach the wall first,
// and keeps typing through jams (held keys replay afterwards). Not part of the shipped game.
import { applyKey, createState, pressKey, releaseHeld } from '../src/game/state.js';
import { stepZombies } from '../src/game/movement.js';
import { separate } from '../src/game/separation.js';
import { createWaveDirector, createWavePicker } from '../src/game/waves.js';
import { createRng } from '../src/core/rng.js';
import { CONFIG } from '../src/config.js';

const DT = 1 / 60;
const REACTION_MS = 350;
const NOTICE_MS = 300;

/** Plays `waves` waves of a survival level. Returns the wave reached and the wall left. */
export function runHuman({ wpm, acc, mode, seed, waves = 10 }) {
  const rng = createRng(seed);
  const hand = createRng(seed * 31 + 7);
  const state = createState(mode);
  const director = createWaveDirector({
    rng,
    startWave: state.mode.startWave,
    makePicker: (r, s, w) => createWavePicker(r, s, w, { onScreen: state.zombies.map((z) => z.word), mode: state.mode }),
  });
  const keyMs = 60000 / (wpm * 5);
  const eta = (z) => (z.x - CONFIG.breachX) / Math.max(1, -z.vx || 1);
  const first = state.wave;
  let now = 0;
  let next = 0;
  let target = null;
  let idx = 0;
  let desyncAt = null;
  for (let t = 0; t < 900 && state.perimeter > 0; t += DT) {
    now += DT * 1000;
    state.runMs = now;
    director.update(DT * 1000, state);
    state.wave = director.wave;
    if (director.wave - first >= waves) break;
    stepZombies(state, DT);
    separate(state.zombies, CONFIG.laneGapPx, DT);
    releaseHeld(state, now);
    while (now >= next && state.zombies.length && state.perimeter > 0) {
      if (!target || !state.zombies.includes(target)) {
        const pool = state.buffer ? state.zombies.filter((z) => z.word.startsWith(state.buffer)) : state.zombies;
        if (!pool.length) {
          applyKey(state, 'Backspace', now);
          continue;
        }
        target = pool.reduce((a, b) => (a && eta(a) < eta(b) ? a : b), null);
        idx = state.buffer.length;
        next = now + REACTION_MS;
        break;
      }
      if (state.buffer.length !== idx && !state.held.length) {
        desyncAt ??= now;
        if (now - desyncAt >= NOTICE_MS) {
          idx = state.buffer.length;
          desyncAt = null;
          if (!target.word.startsWith(state.buffer)) {
            applyKey(state, 'Backspace', now);
            idx = 0;
          }
        }
      }
      let key = target.word[idx] ?? target.word.at(-1);
      if (hand() > acc) key = [...'QZXJ'].find((k) => !state.zombies.some((z) => z.word.startsWith(state.buffer + k))) ?? 'Q';
      else idx++;
      const r = pressKey(state, key, now);
      if (r.kind === 'kill' || r.kind === 'armor' || !state.zombies.includes(target)) target = null;
      next += keyMs;
    }
    if (!state.zombies.length) next = Math.max(next, now);
  }
  return { reached: state.wave, wall: state.perimeter };
}
