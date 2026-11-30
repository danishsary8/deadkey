import { startLoop } from './game/gameLoop.js';
import { attachInput } from './game/input.js';
import { applyKey, createState } from './game/state.js';
import { stepZombies } from './game/movement.js';
import { separate } from './game/separation.js';
import { createWaveDirector, createWavePicker } from './game/waves.js';
import { createFlow, tickRun } from './game/flow.js';
import { MODES, MODE_ORDER } from './core/modes.js';
import { drawMenu, drawPause, modeCardRects } from './render/overlays.js';
import { createRng } from './core/rng.js';
import { drawFrame } from './render/renderer.js';
import { drawReportScreen } from './render/reportScreen.js';
import { drawUpgradeScreen, upgradeCardRects } from './render/upgradeScreen.js';
import { applyMagnet, applyMutation, createPick, offerMutations, onWaveStart, pickKey } from './core/mutations.js';
import { buildReport } from './core/report.js';
import { accuracy, wpm } from './core/scoring.js';
import { deserializeProfile, loadProfile, saveProfile, serializeProfile, weakKeys } from './core/training.js';
import { createTutorial, deserializeTutorial, serializeTutorial, tutorialHint, tutorialOnKey } from './game/tutorial.js';
import { createAudio } from './audio/audio.js';
import { decayTrauma, drawParticles, floatText, shakeOffset, spawnBurst, stepParticles } from './render/effects.js';
import { drawText, textWidth } from './render/pixel.js';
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
  createWavePicker(r, spec, wave, { mode: state.mode, weakKeys: weakKeys(profile), onScreen: state.zombies.map((z) => z.word) });
const TUT_KEY = 'deadkey.tutorial.v1';
const tutorial = (() => {
  try {
    return deserializeTutorial(storage.getItem(TUT_KEY));
  } catch {
    return createTutorial();
  }
})();
const MODE_KEY = 'deadkey.mode.v1';
let modeId = (() => {
  try {
    const m = storage.getItem(MODE_KEY);
    return MODES[m] ? m : 'normal';
  } catch {
    return 'normal';
  }
})();
function newRun() {
  const st = createState(modeId);
  st.profile = profile;
  st.weakKeys = weakKeys(profile);
  st.before = deserializeProfile(serializeProfile(profile));
  return st;
}
let state = newRun();
let director = createWaveDirector({ rng, makePicker });
let overAt = 0;
let report = null;
let particles = [];
let trauma = 0;
let hitStopUntil = 0; // real-time ms: a tiny freeze on kills (game-feel hit-stop)
let reduceFx = false;
const audio = createAudio();
const KILL_COLOR = { walker: '#3ddc84', runner: '#ff3b5c', brute: '#8fa0ba', bomber: '#ff9f1a' };

function restart() {
  state = newRun();
  pick = null;
  report = null;
  overAt = 0;
  flow.send('again');
  director = createWaveDirector({ rng, makePicker });
}
let pick = null;
const flow = createFlow();

attachInput(window, (key) => {
  if (flow.state === 'menu') {
    if (key === 'Enter') {
      state = newRun();
      director = createWaveDirector({ rng, makePicker });
      flow.send('start');
    }
    return;
  }
  if (flow.state === 'paused') {
    if (key === 'Enter') flow.send('focus');
    return;
  }
  if (flow.state === 'upgrade') {
    const chosen = pickKey(pick, key);
    if (chosen) {
      applyMutation(state, chosen);
      pick = null;
      flow.send('picked');
    }
    return;
  }
  if (flow.state === 'playing') {
    const before = state.score;
    const res = applyKey(state, key, performance.now());
    const wasDone = tutorial.done;
    tutorialOnKey(tutorial, res, performance.now());
    if (!wasDone && tutorial.done) {
      try {
        storage.setItem(TUT_KEY, serializeTutorial(tutorial));
      } catch {
        // not saved
      }
    }
    if (res.kind === 'overdrive') {
      audio.explosion();
      trauma = 1;
      particles.push(...spawnBurst(rng, CONFIG.turret.x, CONFIG.turret.y, '#ffb020', 60, 520));
    } else if (res.kind === 'advance') audio.key(state.buffer.length - 1);
    else if (res.kind === 'typo') {
      audio.typo();
      trauma = Math.min(1, trauma + 0.2);
    } else if (res.kind === 'kill') {
      const color = res.gold ? '#ffc933' : KILL_COLOR[res.type] ?? '#fff';
      particles.push(...spawnBurst(rng, res.at.x, res.at.y, color, res.blastIds ? 36 : 16, res.blastIds ? 420 : 240));
      particles.push(floatText(res.at.x, res.at.y - 30, `+${state.score - before}`, res.gold ? '#ffc933' : '#e8f1ff'));
      hitStopUntil = performance.now() + (reduceFx ? 0 : res.blastIds ? 120 : 50);
      if (res.blastIds) {
        audio.explosion();
        trauma = Math.min(1, trauma + 0.7);
      } else {
        audio.kill();
        trauma = Math.min(1, trauma + 0.12);
      }
    }
  }
  if (flow.state === 'report' && key === 'Enter' && performance.now() - overAt > REPORT_LOCK_MS) restart();
});

startLoop({
  update(dt) {
    particles = stepParticles(particles, dt);
    trauma = decayTrauma(trauma, dt);
    if (flow.state === 'playing' && state.perimeter <= 0) {
      flow.send('over');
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
    if (performance.now() < hitStopUntil) return;
    if (!tickRun(flow, state, dt * 1000)) return;
    const ev = director.update(dt * 1000, state).event;
    if (ev === 'waveClear') {
      saveProfile(storage, profile);
      const offers = offerMutations(rng, state.mutations);
      if (offers.length) {
        pick = createPick(offers);
        flow.send('waveClear');
      }
    }
    if (ev === 'waveStart') {
      onWaveStart(state);
      state.weakKeys = weakKeys(profile);
    }
    applyMagnet(state, dt);
    state.wave = director.wave;
    state.waveProgress = director.phase === 'breathing' ? 1 : (director.runner.spawned - state.zombies.length) / Math.max(1, director.runner.total);
    const { breached } = stepZombies(state, dt);
    if (breached.length > 0) {
      trauma = Math.min(1, trauma + 0.5);
      audio.explosion();
    }
    separate(state.zombies, 36, dt);
  },
  render() {
    const sh = reduceFx ? { x: 0, y: 0 } : shakeOffset(trauma, performance.now() / 1000);
    ctx.save();
    ctx.translate(sh.x, sh.y);
    drawFrame(ctx, state, performance.now());
    drawParticles(ctx, particles);
    ctx.restore();
    drawText(ctx, `F2 SOUND ${audio.muted ? 'OFF' : 'ON'}  F3 SHAKE ${reduceFx ? 'OFF' : 'ON'}`, CONFIG.width - 24, CONFIG.height - 52, {
      s: 2,
      color: '#6f7f9c',
      align: 'right',
      baseline: 'middle',
    });
    if (flow.state === 'playing') {
      const hint = tutorialHint(tutorial, state, performance.now());
      // tips live in the bottom strip under the buffer panel so they never cover a zombie
      if (hint) drawText(ctx, hint, CONFIG.width / 2, CONFIG.height - 12, { baseline: 'middle', s: textWidth(hint, 2.6) <= 1200 ? 2.6 : 2, color: '#ffd37a', align: 'center' });
    }
    if (flow.state === 'menu') drawMenu(ctx, performance.now(), MODE_ORDER.map((id) => MODES[id]), modeId, hoverCard('menu'));
    if (flow.state === 'paused') drawPause(ctx);
    if (flow.state === 'upgrade') drawUpgradeScreen(ctx, pick, state.wave, performance.now(), hoverCard('upgrade'));
    if (flow.state === 'report') drawReportScreen(ctx, report);
  },
});

// F2 toggles sound (letters are all used for typing, so the mute key is not a letter).
window.addEventListener('keydown', (e) => {
  if (e.key === 'F2') {
    e.preventDefault();
    audio.setMuted(!audio.muted);
  }
  if (e.key === 'F3') {
    e.preventDefault();
    reduceFx = !reduceFx;
  }
});

// Pause when the window loses focus or the tab is hidden; resume with Enter or a click.
window.addEventListener('blur', () => flow.send('blur'));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flow.send('blur');
});
// Mouse support: hover highlights and clicks on the difficulty and mutation cards.
const mouse = { x: -1, y: -1 };
function toCanvas(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * CONFIG.width) / r.width, y: ((e.clientY - r.top) * CONFIG.height) / r.height };
}
function cardAt(state, p) {
  const rects = state === 'menu' ? modeCardRects(MODE_ORDER.length) : state === 'upgrade' ? upgradeCardRects() : [];
  return rects.findIndex((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y - 4 && p.y <= r.y + r.h);
}
function hoverCard(stateName) {
  return flow.state === stateName ? cardAt(stateName, mouse) : -1;
}
canvas.addEventListener('mousemove', (e) => {
  Object.assign(mouse, toCanvas(e));
  canvas.style.cursor = cardAt(flow.state, mouse) >= 0 ? 'pointer' : 'default';
});
canvas.addEventListener('click', (e) => {
  if (flow.state === 'paused') flow.send('focus');
  const i = cardAt(flow.state, toCanvas(e));
  if (i < 0) return;
  if (flow.state === 'menu') {
    modeId = MODE_ORDER[i];
    try { localStorage.setItem(MODE_KEY, modeId); } catch {}
  } else if (flow.state === 'upgrade') {
    applyMutation(state, pick.ids[i]);
    pick = null;
    flow.send('picked');
  }
});

// Difficulty choice on the title screen (arrows or 1-3), remembered between visits.
window.addEventListener('keydown', (e) => {
  if (flow.state !== 'menu') return;
  const i = MODE_ORDER.indexOf(modeId);
  let next = modeId;
  if (e.key === 'ArrowLeft') next = MODE_ORDER[Math.max(0, i - 1)];
  else if (e.key === 'ArrowRight') next = MODE_ORDER[Math.min(MODE_ORDER.length - 1, i + 1)];
  else if (['1', '2', '3'].includes(e.key)) next = MODE_ORDER[Number(e.key) - 1];
  if (next !== modeId) {
    modeId = next;
    try {
      storage.setItem(MODE_KEY, modeId);
    } catch {
      // not saved
    }
  }
});
