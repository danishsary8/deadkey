import { CONFIG } from '../config.js';
import { spawnPosition } from './spawner.js';
import { letterBudget, lettersOnScreen } from '../core/pacing.js';
import { ENEMY_TYPES } from './enemies.js';
import { isGold } from '../core/difficulty.js';
import { capTier } from '../core/modes.js';
import { generateWave } from '../core/wordGenerator.js';
import { BOSS_PHRASES, isBossWave } from '../data/bosses.js';

export const BREATHING_MS = 3000;

/**
 * What a wave contains. Walkers only in wave 1, runners from wave 2, bombers
 * from wave 3, brutes from wave 4 (designer's call). The mix always sums to count.
 */
export function waveSpec(wave) {
  const full = Math.min(40, 6 + 2 * (wave - 1));
  const boss = isBossWave(wave) ? 1 : 0;
  const count = boss ? Math.ceil(full * 0.5) : full; // a boss wave has half the escorts
  const bomber = wave >= 3 ? 1 + Math.floor((wave - 3) / 3) : 0;
  const brute = wave >= 4 ? 1 + Math.floor((wave - 4) / 3) : 0;
  const runner = wave >= 2 ? Math.floor(count * 0.3) : 0;
  const walker = count - bomber - brute - runner;
  const mix = { walker, runner, brute, bomber };
  if (boss) mix.boss = 1;
  return { count: count + boss, mix, spawnIntervalMs: Math.max(900, 2200 - 80 * (wave - 1)) };
}

/** Shuffles in place with the given rng (Fisher-Yates). */
function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * Spawns one wave's zombies over time. pickWord(rng, type, liveWords) may
 * return null; the spawn then waits and tries again on the next tick.
 */
export function createWaveRunner(spec, rng, pickWord) {
  const queue = [];
  for (const [type, n] of Object.entries(spec.mix)) for (let i = 0; i < n; i++) queue.push(type);
  shuffle(queue, rng);
  // the boss always leads its wave
  const bi = queue.indexOf('boss');
  if (bi > 0) queue.unshift(...queue.splice(bi, 1));
  let goldCount = 0;
  let acc = Infinity; // first zombie arrives on the first tick
  const runner = {
    spawned: 0,
    total: spec.count,
    get done() {
      return runner.spawned >= spec.count;
    },
    tick(dtMs, state) {
      if (runner.done) return;
      acc += dtMs;
      if (acc < spec.spawnIntervalMs * (state.mode?.spawn ?? 1)) return;
      if (state.zombies.length >= (state.mode?.maxAlive ?? Infinity)) return; // never flood the screen
      if (state.mode && lettersOnScreen(state) >= letterBudget(state)) return; // never more typing than the player can clear
      const type = queue[runner.spawned];
      const picked = pickWord(rng, type, state.zombies.flatMap((z) => [z.word, ...(z.phrase ?? [])]));
      if (picked === null) return;
      const word = typeof picked === 'string' ? picked : picked.word;
      const extra = typeof picked === 'string' ? {} : { phrase: picked.phrase, armor: picked.phrase.length + 1, armorMax: picked.phrase.length + 1 };
      // At most about a third of a wave is gold, so 2x stays special even when weak keys are common letters.
      const gold = isGold(word, state.weakKeys ?? []) && goldCount < Math.ceil((runner.spawned + 1) * 0.35);
      if (gold) goldCount += 1;
      // the boss is tall, so it always walks the middle lane where it fits on screen
      const p = type === 'boss' ? { x: CONFIG.spawnX, y: CONFIG.laneYs[2] } : spawnPosition(rng, state.zombies);
      state.zombies.push({ id: state.nextId++, word, x: p.x, y: p.y, vx: 0, vy: 0, type, knockback: 0, gold: gold && type !== 'boss', ...extra });
      runner.spawned += 1;
      acc = 0;
    },
  };
  return runner;
}

/** A wave is clear when everything has spawned and nothing is left alive. */
export function isWaveClear(runner, state) {
  return runner.done && state.zombies.length === 0;
}

/**
 * Runs the sequence of waves: spawn a wave, wait for it to be cleared, rest for
 * BREATHING_MS, then start the next. update() returns { event } where event is
 * 'waveClear' or 'waveStart' on the tick it happens.
 */
export function createWaveDirector({ rng, pickWord, makePicker, startWave = 1 }) {
  const pickerFor = (spec, wave) => (makePicker ? makePicker(rng, spec, wave) : pickWord);
  const d = {
    wave: startWave,
    phase: 'spawning',
    runner: createWaveRunner(waveSpec(startWave), rng, pickerFor(waveSpec(startWave), startWave)),
    restMs: 0,
    update(dtMs, state) {
      if (d.phase === 'spawning') {
        d.runner.tick((dtMs * Math.sqrt(state.pressure ?? 1)) / (state.mode?.spawn ?? 1), state);
        if (isWaveClear(d.runner, state)) {
          d.phase = 'breathing';
          d.restMs = 0;
          return { event: 'waveClear' };
        }
        return {};
      }
      d.restMs += dtMs;
      if (d.restMs >= BREATHING_MS) {
        d.wave += 1;
        d.phase = 'spawning';
        d.runner = createWaveRunner(waveSpec(d.wave), rng, pickerFor(waveSpec(d.wave), d.wave));
        return { event: 'waveStart' };
      }
      return {};
    },
  };
  return d;
}

/** Word difficulty tier by wave number. */
export function tierForWave(wave) {
  return wave < 4 ? 'easy' : wave < 9 ? 'medium' : 'hard';
}

/**
 * Plans every word of a wave up front with the prefix-family generator and
 * returns a pickWord(rng, type, liveWords) that hands them out by enemy type.
 */
export function createWavePicker(rng, spec, wave, opts = {}) {
  const onScreen = opts.onScreen ?? [];
  // A boss phrase is chosen first, so the escorts' words can avoid sharing a prefix with it.
  let boss = null;
  if (spec.mix.boss) {
    const clash = (w) => onScreen.some((o) => o.startsWith(w) || w.startsWith(o));
    const ok = BOSS_PHRASES.filter((p) => !p.some(clash));
    const pool = ok.length ? ok : BOSS_PHRASES;
    boss = pool[Math.floor(rng() * pool.length) % pool.length];
  }
  const slots = [];
  for (const [type, n] of Object.entries(spec.mix)) {
    if (type === 'boss') continue;
    for (let i = 0; i < n; i++) slots.push({ type, wordLen: (type === 'brute' && opts.mode?.bruteLen) || ENEMY_TYPES[type].wordLen });
  }
  const words = generateWave(rng, {
    slots,
    familyShare: opts.mode?.family ?? 0.5,
    tier: capTier(tierForWave(wave), opts.mode?.maxTier ?? 'hard'),
    onScreen: boss ? [...onScreen, ...boss] : onScreen,
    weakKeys: opts.weakKeys ?? [],
  });
  const queues = {};
  slots.forEach((s, i) => (queues[s.type] ??= []).push(words[i]));
  let bossGiven = false;
  return (_rng, type) => {
    if (type === 'boss') {
      if (bossGiven || !boss) return null;
      bossGiven = true;
      return { word: boss[0], phrase: boss.slice(1) };
    }
    return queues[type].shift() ?? null;
  };
}
