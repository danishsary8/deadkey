import { startLoop } from './game/gameLoop.js';
import { attachInput } from './game/input.js';
import { applyKey, createState } from './game/state.js';
import { stepZombies } from './game/movement.js';
import { separate } from './game/separation.js';
import { createWaveDirector, createWavePicker } from './game/waves.js';
import { createRng } from './core/rng.js';
import { drawFrame } from './render/renderer.js';
import { drawReportScreen } from './render/reportScreen.js';
import { drawUpgradeScreen } from './render/upgradeScreen.js';
import { applyMagnet, applyMutation, createPick, offerMutations, onWaveStart, pickKey } from './core/mutations.js';
import { buildReport } from './core/report.js';
import { accuracy, wpm } from './core/scoring.js';
import { deserializeProfile, loadProfile, saveProfile, serializeProfile, weakKeys } from './core/training.js';
import { CONFIG } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const REPORT_LOCK_MS = 800; // ignore keys right after game over so fast typing can't skip the report

const rng = createRng(Date.now());
const storage = (() => {
  try {
    return window.localStorage;
  } catch {
    return { getItem: () => null, setItem() {} };
  }
})();
const profile = loadProfile(storage);
const makePicker = (r, spec, wave) =>
  createWavePicker(r, spec, wave, { weakKeys: weakKeys(profile), onScreen: state.zombies.map((z) => z.word) });
function newRun() {
  const st = createState();
  st.profile = profile;
  st.weakKeys = weakKeys(profile);
  st.before = deserializeProfile(serializeProfile(profile));
  return st;
}
let state = newRun();
let director = createWaveDirector({ rng, makePicker });
let overAt = 0;
let report = null;

function restart() {
  state = newRun();
  pick = null;
  report = null;
  overAt = 0;
  director = createWaveDirector({ rng, makePicker });
}
let pick = null;

attachInput(window, (key) => {
  if (pick) {
    const chosen = pickKey(pick, key);
    if (chosen) {
      applyMutation(state, chosen);
      pick = null;
    }
    return;
  }
  if (state.perimeter > 0) applyKey(state, key, performance.now());
  else if (report && key === 'Enter' && performance.now() - overAt > REPORT_LOCK_MS) restart();
});

startLoop({
  update(dt) {
    if (state.perimeter <= 0) {
      if (!overAt) {
        overAt = performance.now();
        saveProfile(storage, profile);
        report = buildReport(
          {
            avgWpm: wpm(state.stats.correct, state.runMs),
            peakWpm: state.peakWpm,
            accuracy: accuracy(state.stats.correct, state.stats.total),
            bestCombo: state.bestCombo,
            score: state.score,
            wave: state.wave,
          },
          state.before,
          state.runProfile,
        );
      }
      return;
    }
    if (pick) return;
    state.runMs += dt * 1000;
    const ev = director.update(dt * 1000, state).event;
    if (ev === 'waveClear') {
      saveProfile(storage, profile);
      const offers = offerMutations(rng, state.mutations);
      if (offers.length) pick = createPick(offers);
    }
    if (ev === 'waveStart') {
      onWaveStart(state);
      state.weakKeys = weakKeys(profile);
    }
    applyMagnet(state, dt);
    state.wave = director.wave;
    state.waveProgress = director.phase === 'breathing' ? 1 : (director.runner.spawned - state.zombies.length) / Math.max(1, director.runner.total);
    stepZombies(state, dt);
    separate(state.zombies, 36, dt);
  },
  render() {
    drawFrame(ctx, state, performance.now());
    if (pick) drawUpgradeScreen(ctx, pick, state.wave, performance.now());
    if (report) drawReportScreen(ctx, report);
  },
});
