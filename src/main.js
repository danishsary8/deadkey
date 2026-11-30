import { startLoop } from './game/gameLoop.js';
import { attachInput } from './game/input.js';
import { createState, pressKey, releaseHeld, repairWall } from './game/state.js';
import { stepZombies } from './game/movement.js';
import { separate } from './game/separation.js';
import { createWaveDirector, createWavePicker } from './game/waves.js';
import { createFlow, tickRun } from './game/flow.js';
import { BESTS_KEY, MODES, MODE_ORDER, bestOf, deserializeBests, recordBest, serializeBests } from './core/modes.js';
import { drawModeSelect, modeRects } from './render/modeSelect.js';
import { drawMenu, drawPause, menuRects } from './render/overlays.js';
import { LESSONS, isUnlocked, loadProgress, nextLessonIndex, recordResult, saveProgress, starsOf, totalStars } from './core/lessons.js';
import { applyLesson, createLessonRun, lessonResult } from './game/lesson.js';
import { drawLessonIntro, drawLessonResult, drawLessons, lessonCardRects } from './render/lessonScreens.js';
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
import { decayTrauma, drawParticles, floatText, shakeOffset, spawnBurst, spawnDebris, stepParticles } from './render/effects.js';
import { drawText, textWidth } from './render/pixel.js';
import { drawHowTo } from './render/howto.js';
import { buttonAt, buttonsFor, drawButtons } from './render/buttons.js';
import { HOWTO_PAGES, streakCallout } from './core/howto.js';
import { isBossWave } from './data/bosses.js';
import { loadSettings, saveSettings, changeSetting, SETTING_ROWS } from './core/settings.js';
import { setLayout } from './core/keyboard.js';
import { localizeLessons } from './core/lessons.js';
import { applyTheme } from './render/theme.js';
import { drawSettings, settingsRects } from './render/settingsScreen.js';
import { comboTier } from './core/scoring.js';
import { createCodeSprites } from './render/characters.js';
import { CONFIG } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const READY_MS = 1800; // 3-2-1 before zombies move, so nobody is caught cold
const RESUME_MS = 1200;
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
let reduceFx = false; // no shake or freeze frames (screen shake off, or reduce motion on)
const audio = createAudio();
const KILL_COLOR = { walker: '#3ddc84', runner: '#ff3b5c', brute: '#8fa0ba', bomber: '#ff9f1a', boss: '#ff3b5c' };
let bannerUntil = 0; // real-time ms while the BOSS WAVE banner shows

function freshSurvival() {
  state = newRun();
  state.readyMs = READY_MS;
  pick = null;
  report = null;
  overAt = 0;
  particles = [];
  director = createWaveDirector({ rng, makePicker, startWave: state.mode.startWave ?? 1 });
}
function bossBannerAtStart() {
  if (isBossWave(state.wave)) bannerUntil = performance.now() + READY_MS + 2600;
}
function restart() {
  freshSurvival();
  flow.send('again');
}
let pick = null;
const flow = createFlow();

// Learn mode: 12 guided lessons, progress saved in the browser.
const progress = loadProgress(storage);
let lessonIndex = nextLessonIndex(progress);
let lessonSel = lessonIndex;
let lessonRun = null;
let lessonOutcome = null; // { result, stars, newStars } after a lesson ends
let menuIndex = 0; // 0 = Learn, 1 = Survive, 2 = How to play

// How to play: hand guide + rules. Shown once automatically before the first lesson.
const HOWTO_KEY = 'deadkey.howto.v1';
let howtoPage = 0;
let howtoFrom = 'menu'; // where Esc returns to and where "start" leads
let howtoAt = 0;
function openHowTo(from) {
  howtoPage = 0;
  howtoFrom = from;
  howtoAt = performance.now();
  flow.send('howto');
}
function leaveHowTo(start) {
  try {
    storage.setItem(HOWTO_KEY, '1');
  } catch {
    // not saved
  }
  if (howtoFrom === 'intro') flow.send('toIntro');
  else if (howtoFrom === 'lessons' || start) {
    lessonSel = nextLessonIndex(progress);
    flow.send('toLessons');
  } else flow.send('back');
}
function howtoSeen() {
  try {
    return storage.getItem(HOWTO_KEY) === '1';
  } catch {
    return true;
  }
}

// Best wave per difficulty, saved in the browser.
const bests = (() => {
  try {
    return deserializeBests(storage.getItem(BESTS_KEY));
  } catch {
    return deserializeBests(null);
  }
})();
let modeSel = MODE_ORDER.indexOf(modeId);
function openModes() {
  modeSel = MODE_ORDER.indexOf(modeId);
  flow.send('modes');
}
function chooseMode(i) {
  modeId = MODE_ORDER[i];
  try {
    storage.setItem(MODE_KEY, modeId);
  } catch {
    // not saved
  }
  startSurvival();
}
function startSurvival() {
  freshSurvival();
  bossBannerAtStart();
  flow.send('start');
}
function openLessons() {
  if (!howtoSeen()) return openHowTo('lessons');
  lessonSel = nextLessonIndex(progress);
  flow.send('learn');
}
function openLesson(i) {
  if (!isUnlocked(progress, i)) return;
  lessonIndex = i;
  flow.send('open');
}
function freshLesson() {
  const lesson = LESSONS[lessonIndex];
  state = applyLesson(newRun(), lesson);
  state.readyMs = READY_MS;
  lessonRun = createLessonRun(lesson, rng);
  lessonOutcome = null;
  particles = [];
  overAt = 0;
}
function startLesson() {
  freshLesson();
  flow.send('go');
}
// Pause menu actions.
function pauseGame() {
  flow.send('blur');
}
function resumeGame() {
  if (flow.state !== 'paused') return;
  state.readyMs = Math.max(state.readyMs ?? 0, RESUME_MS);
  flow.send('focus');
}
function restartRun() {
  if (state.lesson) freshLesson();
  else freshSurvival();
  flow.send('focus');
}
function quitRun() {
  if (state.lesson) {
    lessonSel = lessonIndex;
    flow.send('toLessons');
  } else flow.send('quit');
}
// Settings: loaded once, applied everywhere, saved on every change.
let settings = loadSettings(storage);
let settingsSel = 0;
function applySettings() {
  audio.setMuted(!settings.sound);
  audio.setMusicMuted(!settings.music);
  reduceFx = !settings.shake || settings.reduceMotion;
  applyTheme(settings);
  setLayout(settings.layout);
  localizeLessons();
}
function updateSetting(id, dir = 1) {
  settings = changeSetting(settings, id, dir);
  saveSettings(storage, settings);
  applySettings();
}
applySettings();
function toggleSound() {
  updateSetting('sound');
}
function toggleShake() {
  updateSetting('shake');
}
function toggleMusic() {
  updateSetting('music');
}

// Juice: zombies that just died fade and squash for a moment; combo meter pulse; screen flash.
const sprites = createCodeSprites();
let corpses = [];
let comboPulseAt = 0;
let flashUntil = 0;
const DEBRIS = { walker: ['#3ddc84', '#5b6b8c'], runner: ['#ff3b5c', '#8a2b3a'], brute: ['#8fa0ba', '#4a5670'], bomber: ['#ff9f1a', '#5b3a12'], boss: ['#ff3b5c', '#8fa0ba', '#ffc933'] };

/** What the buttons on the current screen need to know. */
function screenInfo() {
  return {
    muted: audio.muted,
    shake: settings.shake,
    musicOff: !settings.music,
    modeName: MODES[MODE_ORDER[modeSel]]?.name,
    lessonNumber: LESSONS[lessonSel]?.id,
    lessonOpen: isUnlocked(progress, lessonSel),
    page: howtoPage,
    pages: HOWTO_PAGES.length,
    hasNext: !!lessonOutcome && lessonOutcome.result.completed && lessonIndex < LESSONS.length - 1,
    lesson: !!state.lesson,
  };
}
function currentButtons() {
  return buttonsFor(flow.state, screenInfo());
}

/** Runs a button (from a click or its keyboard shortcut). */
function press(id) {
  const st = flow.state;
  if (id === 'sound') return toggleSound();
  if (id === 'shake') return toggleShake();
  if (id === 'music') return toggleMusic();
  if (id === 'settings') {
    settingsSel = 0;
    return flow.send('settings');
  }
  if (st === 'settings' && id === 'back') return flow.send('back');
  if (st === 'modes') {
    if (id === 'back') flow.send('back');
    else if (id === 'play') chooseMode(modeSel);
  } else if (st === 'lessons') {
    if (id === 'back') flow.send('back');
    else if (id === 'howto') openHowTo('lessons');
    else if (id === 'play') openLesson(lessonSel);
  } else if (st === 'howto') {
    if (id === 'back') leaveHowTo(false);
    else if (id === 'prev') howtoPage = Math.max(0, howtoPage - 1);
    else if (id === 'next') {
      if (howtoPage < HOWTO_PAGES.length - 1) howtoPage += 1;
      else leaveHowTo(true);
    }
  } else if (st === 'intro') {
    if (id === 'back') flow.send('back');
    else if (id === 'howto') openHowTo('intro');
    else if (id === 'start') startLesson();
  } else if (st === 'lessonResult') {
    if (performance.now() - overAt < REPORT_LOCK_MS) return;
    if (id === 'lessons') {
      lessonSel = lessonIndex;
      flow.send('back');
    } else if (id === 'retry') flow.send('retry');
    else if (id === 'next') {
      if (screenInfo().hasNext) lessonIndex += 1;
      flow.send('retry');
    }
  } else if (st === 'playing') {
    if (id === 'pause') pauseGame();
  } else if (st === 'paused') {
    if (id === 'resume') resumeGame();
    else if (id === 'restart') restartRun();
    else if (id === 'quit') quitRun();
  } else if (st === 'report') {
    if (performance.now() - overAt < REPORT_LOCK_MS) return;
    if (id === 'again') restart();
    else if (id === 'menu') flow.send('quit');
    else if (id === 'modes') {
      modeSel = MODE_ORDER.indexOf(modeId);
      flow.send('modes');
    }
  }
}
function finishLesson(completed) {
  if (overAt) return;
  overAt = performance.now();
  const lesson = LESSONS[lessonIndex];
  const result = lessonResult(state, completed);
  const before = starsOf(progress, lesson);
  const stars = recordResult(progress, lesson, result);
  saveProgress(storage, progress);
  saveProfile(storage, profile);
  lessonOutcome = { result, stars, newStars: stars > before };
  flow.send('lessonDone');
}
function cycleMode(dir) {
  const next = MODE_ORDER[Math.max(0, Math.min(MODE_ORDER.length - 1, MODE_ORDER.indexOf(modeId) + dir))];
  if (next === modeId) return;
  modeId = next;
  try {
    storage.setItem(MODE_KEY, modeId);
  } catch {
    // not saved
  }
}

attachInput(window, (key) => {
  if (flow.state === 'menu') {
    if (key === 'Enter') [openLessons, openModes, () => openHowTo('menu')][menuIndex]();
    else if (key === 'S') press('settings');
    return;
  }
  if (flow.state === 'settings') {
    if (key === 'Escape') press('back');
    else if (key === 'Enter' || key === ' ') updateSetting(SETTING_ROWS[settingsSel].id);
    return;
  }
  if (flow.state === 'modes') {
    if (key === 'Enter') press('play');
    else if (key === 'Escape') press('back');
    return;
  }
  if (flow.state === 'lessons') {
    if (key === 'Enter') press('play');
    else if (key === 'Escape') press('back');
    else if (key === 'H') press('howto');
    return;
  }
  if (flow.state === 'howto') {
    if (key === 'Escape') leaveHowTo(false);
    else if (key === 'Enter' && performance.now() - howtoAt > 250) {
      howtoAt = performance.now();
      if (howtoPage < HOWTO_PAGES.length - 1) howtoPage += 1;
      else leaveHowTo(true);
    }
    return;
  }
  if (flow.state === 'intro') {
    if (key === 'Enter') startLesson();
    else if (key === 'H') openHowTo('intro');
    else if (key === 'Escape') flow.send('back');
    return;
  }
  if (flow.state === 'lessonResult') {
    const id = { Escape: 'lessons', R: 'retry', Enter: 'next' }[key];
    if (id) press(id);
    return;
  }
  if (flow.state === 'paused') {
    const id = { Enter: 'resume', Escape: 'resume', R: 'restart', Q: 'quit' }[key];
    if (id) press(id);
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
    if (key === 'Escape') return pauseGame();
    if ((state.readyMs ?? 0) > 0) return; // countdown: keys do nothing yet
    const res = pressKey(state, key, performance.now());
    onTypingResult(res);
  }
  if (flow.state === 'report') {
    const id = { Enter: 'again', Q: 'menu', L: 'modes' }[key];
    if (id) press(id);
  }
});

/** Sound, particles and tutorial progress for one typed key (also used for keys replayed after a jam). */
function onTypingResult(res) {
    const wasDone = tutorial.done;
    if (!state.lesson) tutorialOnKey(tutorial, res, performance.now());
    if (!wasDone && tutorial.done) {
      try {
        storage.setItem(TUT_KEY, serializeTutorial(tutorial));
      } catch {
        // not saved
      }
    }
    const cheer = (res.kind === 'advance' || res.kind === 'kill') && streakCallout(state.streak);
    if (cheer) {
      flashUntil = performance.now() + 160;
      particles.push({ ...floatText(CONFIG.width / 2 + 60, CONFIG.turret.y - 120, cheer, '#ffd37a'), big: true, life: 1.2, vy: -40 });
      audio.key(12);
    }
    if (res.kind === 'overdrive') {
      audio.explosion();
      trauma = 1;
      particles.push(...spawnBurst(rng, CONFIG.turret.x, CONFIG.turret.y, '#ffb020', 60, 520));
    } else if (res.kind === 'advance') audio.key(state.buffer.length - 1);
    else if (res.kind === 'typo') {
      audio.typo();
      trauma = Math.min(1, trauma + 0.2);
    } else if (res.kind === 'armor') {
      // a boss loses one armour piece
      particles.push(...spawnBurst(rng, res.at.x, res.at.y, '#ff3b5c', 28, 320));
      particles.push(floatText(res.at.x, res.at.y - 90, res.left === 1 ? 'Last word!' : `Armour ${res.left} left`, '#ffd37a'));
      hitStopUntil = performance.now() + (reduceFx ? 0 : 90);
      audio.explosion();
      trauma = Math.min(1, trauma + 0.45);
    } else if (res.kind === 'kill') {
      if (res.type === 'boss') {
        particles.push(...spawnBurst(rng, res.at.x, res.at.y, '#ffc933', 90, 600));
        particles.push({ ...floatText(res.at.x, res.at.y - 110, 'BOSS DOWN!', '#ffc933'), big: true, life: 1.6, vy: -30 });
        trauma = 1;
      }
      corpses.push({ kind: res.type, x: res.at.x, y: res.at.y, t0: performance.now() });
      particles.push(...spawnDebris(rng, res.at.x, res.at.y, DEBRIS[res.type] ?? DEBRIS.walker, res.type === 'boss' ? 24 : 10));
      comboPulseAt = performance.now();
      const color = res.gold ? '#ffc933' : KILL_COLOR[res.type] ?? '#fff';
      particles.push(...spawnBurst(rng, res.at.x, res.at.y, color, res.blastIds ? 36 : 16, res.blastIds ? 420 : 240));
      particles.push(floatText(res.at.x, res.at.y - 30, `+${res.gain ?? 0}`, res.gold ? '#ffc933' : '#e8f1ff'));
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

startLoop({
  update(dt) {
    particles = stepParticles(particles, dt);
    if (settings.reduceMotion && particles.length > 30) particles = particles.slice(-30);
    // music plays only during a run; it speeds up in later waves and when a zombie is close
    if (flow.state === 'playing' && settings.music && settings.sound) {
      audio.music.start();
      const near = state.zombies.some((z) => z.vx < 0 && (z.x - CONFIG.breachX) / -z.vx < 2.5);
      audio.music.setIntensity((state.wave - 1) / 12 + (near ? 0.35 : 0));
    } else audio.music.stop();
    trauma = decayTrauma(trauma, dt);
    if (flow.state === 'playing' && state.perimeter <= 0 && state.lesson) {
      finishLesson(false);
      return;
    }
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
        report.modeName = state.mode.name;
        report.modeColor = state.mode.color;
        report.newBest = state.score > 0 && recordBest(bests, state.mode.id, { wave: state.wave, score: state.score }); // a run with no kills is not a best
        try {
          storage.setItem(BESTS_KEY, serializeBests(bests));
        } catch {
          // not saved
        }
      }
      return;
    }
    if (flow.state === 'playing' && (state.readyMs ?? 0) > 0) {
      state.readyMs = Math.max(0, state.readyMs - dt * 1000);
      return;
    }
    if (performance.now() < hitStopUntil) return;
    if (!tickRun(flow, state, dt * 1000)) return;
    for (const r of releaseHeld(state, performance.now())) onTypingResult(r); // keys typed during a jam
    if (state.lesson) {
      if (lessonRun.update(dt * 1000, state).event === 'lessonClear') {
        finishLesson(true);
        return;
      }
      const { breached } = stepZombies(state, dt);
      if (breached.length > 0) {
        trauma = Math.min(1, trauma + 0.5);
        audio.explosion();
      }
      separate(state.zombies, CONFIG.laneGapPx, dt);
      return;
    }
    const ev = director.update(dt * 1000, state).event;
    if (ev === 'waveClear') {
      saveProfile(storage, profile);
      if (repairWall(state)) particles.push(floatText(CONFIG.width - 114, 76, '+1 wall', '#39ff88'));
      const offers = offerMutations(rng, state.mutations);
      if (offers.length) {
        pick = createPick(offers);
        flow.send('waveClear');
      }
    }
    if (ev === 'waveStart' && isBossWave(director.wave)) bannerUntil = performance.now() + 2600;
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
    separate(state.zombies, CONFIG.laneGapPx, dt);
  },
  render() {
    drawScreen();
    const bs = currentButtons();
    drawButtons(ctx, bs, buttonAt(bs, mouse)?.id ?? null);
  },
});

function drawScreen() {
    const t = performance.now();
    if (flow.state === 'menu') {
      drawMenu(ctx, t, { index: menuIndex, modeName: MODES[modeId].name, modeColor: MODES[modeId].color, best: bestOf(bests, modeId), stars: totalStars(progress), hover: hoverCard('menu') });
      return;
    }
    if (flow.state === 'modes') {
      drawModeSelect(ctx, modeSel, bests, t, hoverCard('modes'));
      return;
    }
    if (flow.state === 'settings') {
      drawSettings(ctx, settings, settingsSel, hoverCard('settings'));
      return;
    }
    if (flow.state === 'lessons') {
      drawLessons(ctx, progress, lessonSel, hoverCard('lessons'));
      return;
    }
    if (flow.state === 'howto') {
      drawHowTo(ctx, howtoPage, t - howtoAt);
      return;
    }
    if (flow.state === 'intro') {
      drawLessonIntro(ctx, LESSONS[lessonIndex], progress);
      return;
    }
    if (flow.state === 'lessonResult') {
      const o = lessonOutcome;
      drawLessonResult(ctx, LESSONS[lessonIndex], o.result, o.stars, o.result.completed && lessonIndex < LESSONS.length - 1, o.newStars);
      return;
    }
    const sh = reduceFx ? { x: 0, y: 0 } : shakeOffset(trauma, performance.now() / 1000);
    ctx.save();
    ctx.translate(sh.x, sh.y);
    drawFrame(ctx, state, performance.now());
    corpses = corpses.filter((c) => t - c.t0 < 320);
    for (const c of corpses) sprites.draw(ctx, c.kind, { x: c.x, y: c.y, facing: Math.PI, frame: 0, lit: false, gold: false, fade: (t - c.t0) / 320 });
    drawParticles(ctx, particles);
    ctx.restore();
    if (!state.lesson) drawComboMeter(t);
    if (t < flashUntil) {
      ctx.fillStyle = `rgba(34,230,255,${0.12 * ((flashUntil - t) / 160)})`;
      ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    }
    if (flow.state === 'playing' && !state.lesson) {
      const hint = tutorialHint(tutorial, state, performance.now());
      // tips live in the bottom strip under the buffer panel so they never cover a zombie
      if (hint) drawText(ctx, hint, CONFIG.width / 2, CONFIG.height - 12, { baseline: 'middle', s: textWidth(hint, 2.6) <= 1200 ? 2.6 : 2, color: '#ffd37a', align: 'center' });
    }
    if (flow.state === 'playing' && state.readyMs > 0) drawCountdown(state.readyMs);
    if (flow.state === 'playing' && !state.lesson && t < bannerUntil) drawBossBanner(bannerUntil - t);
    if (flow.state === 'paused') drawPause(ctx);
    if (flow.state === 'upgrade') drawUpgradeScreen(ctx, pick, state.wave, performance.now(), hoverCard('upgrade'));
    if (flow.state === 'report') drawReportScreen(ctx, report);
}

/** Bottom-right combo meter: the number grows and changes colour by tier, and pulses on each kill. */
function drawComboMeter(t) {
  const tier = comboTier(state.combo);
  const x = CONFIG.width - 140;
  const y = CONFIG.height - 40;
  if (!tier) {
    drawText(ctx, 'Esc: pause', CONFIG.width - 24, y, { s: 2, color: '#56657f', align: 'right', baseline: 'middle' });
    return;
  }
  const pulse = Math.max(0, 1 - (t - comboPulseAt) / 220);
  drawText(ctx, `x${state.combo}`, x, y - 4, { s: 4.2 + 1.4 * pulse, color: tier.color, align: 'center', baseline: 'middle', shadow: '#05070d' });
  drawText(ctx, tier.label, x + 80, y - 4, { s: 2.2, color: tier.color, align: 'left', baseline: 'middle' });
}

/** Red BOSS WAVE warning across the field when a boss wave starts. */
function drawBossBanner(msLeft) {
  const cx = (CONFIG.breachX + CONFIG.width) / 2;
  ctx.globalAlpha = Math.min(1, msLeft / 400);
  ctx.fillStyle = 'rgba(60,8,20,0.75)';
  ctx.fillRect(CONFIG.breachX, CONFIG.turret.y - 70, CONFIG.width - CONFIG.breachX, 120);
  drawText(ctx, 'BOSS WAVE', cx, CONFIG.turret.y - 22, { s: 8, color: '#ff3b5c', align: 'center', baseline: 'middle', shadow: '#05070d' });
  drawText(ctx, 'Type its words one by one to break the armour', cx, CONFIG.turret.y + 30, { s: 2.6, color: '#ffd0d8', align: 'center', baseline: 'middle' });
  ctx.globalAlpha = 1;
}

/** Big 3-2-1 in the middle of the field before zombies start moving. */
function drawCountdown(ms) {
  const n = Math.ceil(ms / 600);
  const k = (ms % 600) / 600; // 1 -> 0 within each number
  const cx = (CONFIG.breachX + CONFIG.width) / 2;
  ctx.globalAlpha = 0.35 + 0.65 * k;
  drawText(ctx, String(n), cx, CONFIG.turret.y - 30, { s: 12 + 4 * k, color: '#ffd37a', align: 'center', baseline: 'middle', shadow: '#05070d' });
  ctx.globalAlpha = 1;
  drawText(ctx, 'Get ready: fingers on the home row', cx, CONFIG.turret.y + 60, { s: 2.8, color: '#c9d6ea', align: 'center', baseline: 'middle', shadow: '#05070d' });
}

// F2 toggles sound (letters are all used for typing, so the mute key is not a letter).
window.addEventListener('keydown', (e) => {
  if (e.key === 'F2') {
    e.preventDefault();
    toggleSound();
  }
  if (e.key === 'F3') {
    e.preventDefault();
    toggleShake();
  }
  if (e.key === 'F4') {
    e.preventDefault();
    toggleMusic();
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
function cardAt(stateName, p) {
  const rects = stateName === 'menu' ? menuRects() : stateName === 'modes' ? modeRects() : stateName === 'settings' ? settingsRects() : stateName === 'upgrade' ? upgradeCardRects() : stateName === 'lessons' ? lessonCardRects() : [];
  return rects.findIndex((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y - 4 && p.y <= r.y + r.h);
}
function hoverCard(stateName) {
  return flow.state === stateName ? cardAt(stateName, mouse) : -1;
}
canvas.addEventListener('mousemove', (e) => {
  Object.assign(mouse, toCanvas(e));
  canvas.style.cursor = buttonAt(currentButtons(), mouse) || cardAt(flow.state, mouse) >= 0 ? 'pointer' : 'default';
});
canvas.addEventListener('mouseleave', () => Object.assign(mouse, { x: -1, y: -1 }));
canvas.addEventListener('click', (e) => {
  window.focus(); // take keyboard focus back if the page around the game grabbed it
  const p = toCanvas(e);
  const b = buttonAt(currentButtons(), p);
  if (b) return press(b.id);
  const i = cardAt(flow.state, p);
  if (i < 0) return;
  if (flow.state === 'menu') {
    menuIndex = i;
    const r = menuRects()[1];
    if (i === 1 && p.x > r.x + r.w - 200 && p.y < r.y + 50) cycleMode(modeId === MODE_ORDER.at(-1) ? -MODE_ORDER.length : 1);
    else if (i === 0) openLessons();
    else if (i === 2) openHowTo('menu');
    else openModes();
  } else if (flow.state === 'modes') {
    chooseMode(i);
  } else if (flow.state === 'settings') {
    settingsSel = i;
    updateSetting(SETTING_ROWS[i].id);
  } else if (flow.state === 'lessons') {
    lessonSel = i;
    openLesson(i);
  } else if (flow.state === 'upgrade') {
    applyMutation(state, pick.ids[i]);
    pick = null;
    flow.send('picked');
  }
});

// Arrow keys: choose on the title screen (up/down = row, left/right = difficulty) and move on the lesson map.
window.addEventListener('keydown', (e) => {
  if (flow.state === 'menu') {
    if (e.key === 'ArrowUp') menuIndex = Math.max(0, menuIndex - 1);
    else if (e.key === 'ArrowDown') menuIndex = Math.min(2, menuIndex + 1);
    else if (e.key === '1' || e.key === '2' || e.key === '3') menuIndex = Number(e.key) - 1;
    else if (e.key === 'ArrowLeft') cycleMode(-1);
    else if (e.key === 'ArrowRight') cycleMode(1);
  } else if (flow.state === 'settings') {
    if (e.key === 'ArrowUp') settingsSel = Math.max(0, settingsSel - 1);
    else if (e.key === 'ArrowDown') settingsSel = Math.min(SETTING_ROWS.length - 1, settingsSel + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') updateSetting(SETTING_ROWS[settingsSel].id, e.key === 'ArrowLeft' ? -1 : 1);
    if (e.key.startsWith('Arrow')) e.preventDefault();
  } else if (flow.state === 'modes') {
    if (e.key === 'ArrowUp') modeSel = Math.max(0, modeSel - 1);
    else if (e.key === 'ArrowDown') modeSel = Math.min(MODE_ORDER.length - 1, modeSel + 1);
    else if (/^[1-7]$/.test(e.key)) modeSel = Number(e.key) - 1;
    if (e.key.startsWith('Arrow')) e.preventDefault();
  } else if (flow.state === 'howto') {
    if (e.key === 'ArrowRight') howtoPage = Math.min(HOWTO_PAGES.length - 1, howtoPage + 1);
    else if (e.key === 'ArrowLeft') howtoPage = Math.max(0, howtoPage - 1);
  } else if (flow.state === 'lessons') {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key];
    if (d) {
      e.preventDefault();
      lessonSel = Math.max(0, Math.min(LESSONS.length - 1, lessonSel + d));
    }
  }
});
