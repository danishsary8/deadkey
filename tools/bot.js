// Headless simulation: a perfect typist (no errors) at a fixed speed plays ONE wave
// from a full perimeter. Used to tune difficulty; not part of the shipped game.
import { applyKey, createState } from '../src/game/state.js';
import { stepZombies } from '../src/game/movement.js';
import { separate } from '../src/game/separation.js';
import { createWaveDirector, createWavePicker } from '../src/game/waves.js';
import { pressure } from '../src/core/difficulty.js';
import { createRng } from '../src/core/rng.js';
import { CONFIG } from '../src/config.js';

const DT = 1 / 60;
const MAX_SIM_SEC = 400;

/** Plays wave `wave` with a perfect typist at `wpm`. Returns whether the perimeter held and what is left. */
export function runBot({ wpm, wave, seed, mode = 'normal' }) {
  const rng = createRng(seed);
  const state = createState(mode);
  state.wave = wave;
  state.pressure = pressure(wpm, wave);
  const director = createWaveDirector({
    rng,
    startWave: wave,
    makePicker: (r, spec, w) => createWavePicker(r, spec, w, { onScreen: state.zombies.map((z) => z.word), mode: state.mode }),
  });
  const keyEveryMs = 60000 / (wpm * 5);
  let nowMs = 0;
  let nextKeyAt = 0;
  let target = null;
  let cleared = false;

  const nearest = (list) => {
    let best = null;
    for (const z of list) {
      const d = Math.hypot(z.x - CONFIG.turret.x, z.y - CONFIG.turret.y);
      if (!best || d < best.d) best = { z, d };
    }
    return best && best.z;
  };

  for (let t = 0; t < MAX_SIM_SEC && !state.over && !cleared; t += DT) {
    nowMs += DT * 1000;
    state.runMs = nowMs;
    const ev = director.update(DT * 1000, state).event;
    if (ev === 'waveClear') cleared = true;
    stepZombies(state, DT);
    separate(state.zombies, 36, DT);
    while (nowMs >= nextKeyAt && state.zombies.length && !state.over) {
      if (!target || !state.zombies.includes(target) || !target.word.startsWith(state.buffer)) {
        const live = state.buffer ? state.zombies.filter((z) => z.word.startsWith(state.buffer)) : state.zombies;
        target = nearest(live);
        if (!target) {
          applyKey(state, 'Escape', nowMs);
          continue;
        }
      }
      applyKey(state, target.word[state.buffer.length], nowMs);
      nextKeyAt += keyEveryMs;
    }
    if (!state.zombies.length) nextKeyAt = Math.max(nextKeyAt, nowMs);
  }
  return { survived: cleared && state.perimeter > 0, perimeterLeft: state.perimeter };
}
