import { CONFIG } from '../config.js';
import { normalizeKey, nextKeys, resolveKey, revalidateBuffer } from '../core/matcher.js';
import { wordScore } from '../core/scoring.js';
import { pressure, rollingWpm } from '../core/difficulty.js';
import { HELD_MAX } from '../core/pacing.js';
export { lettersOnScreen, letterBudget } from '../core/pacing.js';
import { createProfile, recordKey } from '../core/training.js';
import { hasMutation } from '../core/mutations.js';
import { MODES } from '../core/modes.js';
import { ENEMY_TYPES, explodeBomber } from './enemies.js';
import { fireOverdrive } from './overdrive.js';

/** Creates a fresh game state. Zombies are { id, word, x, y, vx, vy, type, knockback }. */
export function createState(modeId = 'normal') {
  const mode = MODES[modeId] ?? MODES.normal;
  return {
    mode,
    perimeterMax: mode.wall ?? CONFIG.perimeterMax,
    zombies: [],
    buffer: '',
    jamUntilMs: 0,
    lastTypo: null,
    combo: 0,
    stats: { correct: 0, total: 0 },
    perimeter: mode.wall ?? CONFIG.perimeterMax,
    score: 0,
    nextId: 1,
    over: false,
    runMs: 0,
    pressure: 1,
    wave: mode.startWave ?? 1,
    mutations: [],
    streak: 0,
    overdriveReady: false,
    profile: null,
    runProfile: createProfile(),
    peakWpm: 0,
    bestCombo: 0,
    weakKeys: [],
    recentWords: [],
    rollingWpm: null, // measured speed once 5 words are typed
    held: [], // keys pressed during a jam, replayed when it ends
    kills: 0,
    bossKills: 0,
    wordClean: true, // no typo since the current word was started
    lastShotMs: -1e9,
    wordStartMs: null,
    lastKeyAtMs: null,
    jamGuardReady: false,
  };
}

/** Counts a correct key toward overdrive. */
function bumpStreak(state) {
  state.streak += 1;
  if (state.streak >= CONFIG.overdriveKeys) state.overdriveReady = true;
}

/** Clears the typed buffer with no penalty. */
export function clearBuffer(state) {
  state.buffer = '';
}

/**
 * Removes a zombie. If it was the last one matching the typed buffer, the
 * buffer is cleared with no penalty (the player did nothing wrong).
 */
export function removeZombie(state, id) {
  state.zombies = state.zombies.filter((z) => z.id !== id);
  state.buffer = revalidateBuffer(state.buffer, state.zombies);
}

/**
 * Applies one game key. Keys are handled in the order received, each against
 * the current state, so fast typing never drops a key.
 * Returns { kind: 'advance'|'kill'|'typo'|'jammed'|'cleared'|'ignore', killedId?, hitIds? }.
 */
export function applyKey(state, key, nowMs) {
  if (key === 'Escape' || key === 'Backspace') {
    clearBuffer(state);
    return { kind: 'cleared' };
  }
  if (key === ' ') {
    if (!state.overdriveReady) return { kind: 'ignore' };
    fireOverdrive(state);
    return { kind: 'overdrive' };
  }
  if (normalizeKey(key) === null) return { kind: 'ignore' };
  if (nowMs < state.jamUntilMs) return { kind: 'jammed' };

  const r = resolveKey(state.buffer, key, state.zombies);
  state.stats.total += 1;
  if (state.profile) {
    const latencyMs = state.lastKeyAtMs === null ? 400 : Math.min(3000, nowMs - state.lastKeyAtMs);
    if (r.kind === 'typo') {
      // Blame the key the player should have hit, but only when it was unambiguous.
      const expected = new Set(nextKeys(state.buffer, state.zombies).values());
      if (expected.size === 1) {
        const entry = { key: [...expected][0], correct: false, latencyMs };
        recordKey(state.profile, entry);
        recordKey(state.runProfile, entry);
      }
    } else {
      const entry = { key: normalizeKey(key), correct: true, latencyMs };
      recordKey(state.profile, entry);
      recordKey(state.runProfile, entry);
    }
  }
  state.lastKeyAtMs = nowMs;
  if (state.buffer === '' && r.kind !== 'typo') {
    state.wordStartMs = nowMs;
    state.wordClean = true;
  }
  if (r.kind !== 'typo') state.lastShotMs = nowMs;

  if (r.kind === 'advance') {
    state.stats.correct += 1;
    bumpStreak(state);
    state.buffer = r.buffer;
    for (const z of state.zombies) {
      if (r.litIds.includes(z.id)) {
        const boost = hasMutation(state, 'overclock') && state.combo >= 10 ? 2 : 1;
        z.hitAtMs = nowMs;
        z.knockback += CONFIG.knockbackPerHit * boost * (1 - ENEMY_TYPES[z.type].knockbackResist);
      }
    }
    return { kind: 'advance', hitIds: r.litIds };
  }

  if (r.kind === 'kill') {
    state.stats.correct += 1;
    bumpStreak(state);
    state.buffer = '';
    state.combo += 1;
    const dead = state.zombies.find((z) => z.id === r.id);
    const startMs = state.wordStartMs ?? nowMs;
    const longShot = hasMutation(state, 'longShot') && dead.word.length >= 8 ? 3 : 1;
    const perfect = state.wordClean;
    const base = longShot * wordScore({ length: dead.word.length, combo: state.combo, gold: !!dead.gold, pressure: state.pressure });
    const gain = perfect ? Math.round(base * 1.25) : base; // perfect word: no typo while typing it
    state.score += gain;
    state.recentWords.push({ chars: dead.word.length, ms: Math.max(1, nowMs - startMs) });
    if (state.recentWords.length > 20) state.recentWords.shift();
    const rolling = rollingWpm(state.recentWords);
    state.pressure = pressure(rolling, state.wave);
    if (state.recentWords.length >= 5) {
      state.peakWpm = Math.max(state.peakWpm, rolling);
      state.rollingWpm = rolling;
    }
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    if (hasMutation(state, 'chainArc')) {
      let best = null;
      for (const o of state.zombies) {
        if (o.id === dead.id) continue;
        const d = Math.hypot(o.x - dead.x, o.y - dead.y);
        if (!best || d < best.d) best = { o, d };
      }
      if (best) best.o.knockback += CONFIG.knockbackPerHit * 3 * (1 - ENEMY_TYPES[best.o.type].knockbackResist);
    }
    if (dead.phrase?.length) {
      // a boss: this word breaks one armour piece, then the next word of its phrase appears
      dead.word = dead.phrase.shift();
      dead.armor -= 1;
      dead.knockback += CONFIG.knockbackPerHit * 4;
      dead.hitAtMs = nowMs;
      return { kind: 'armor', killedId: r.id, at: { x: dead.x, y: dead.y }, type: dead.type, gain, perfect, left: dead.armor };
    }
    state.kills += 1;
    if (dead.type === 'boss') state.bossKills += 1;
    if (dead.type === 'bomber') {
      return { kind: 'kill', killedId: r.id, at: { x: dead.x, y: dead.y }, type: dead.type, gold: !!dead.gold, gain, perfect, blastIds: explodeBomber(state, r.id) };
    }
    removeZombie(state, r.id);
    return { kind: 'kill', killedId: r.id, at: { x: dead.x, y: dead.y }, type: dead.type, gold: !!dead.gold, gain, perfect };
  }

  // A wrong key never throws away typed progress: the player just retypes the right letter.
  state.combo = 0;
  state.wordClean = false;
  state.streak = 0;
  state.lastTypo = { key: normalizeKey(key), atMs: nowMs };
  if (state.jamGuardReady) state.jamGuardReady = false;
  else state.jamUntilMs = nowMs + (state.mode.jamMs ?? CONFIG.jamMs);
  if (state.mode.typoCost) state.perimeter = Math.max(0, state.perimeter - state.mode.typoCost);
  return { kind: 'typo' };
}

/** After a cleared wave the wall gets one point back (never above its maximum). Returns whether it grew. */
export function repairWall(state) {
  if (state.perimeter >= state.perimeterMax) return false;
  state.perimeter += 1;
  return true;
}

/**
 * The game's entry point for a key press. A letter pressed while the gun is jammed is held
 * (up to a few keys) and replayed when the jam ends, so one typo never silently eats the
 * letters a fast typist already pressed.
 */
export function pressKey(state, key, nowMs) {
  if (nowMs < state.jamUntilMs && normalizeKey(key) !== null) {
    if (state.held.length < HELD_MAX) state.held.push(key);
    return { kind: 'held' };
  }
  return applyKey(state, key, nowMs);
}

/** Replays held keys once the jam is over (a held typo jams again and keeps the rest held). Returns their results. */
export function releaseHeld(state, nowMs) {
  const out = [];
  while (state.held.length && nowMs >= state.jamUntilMs) out.push(applyKey(state, state.held.shift(), nowMs));
  return out;
}
