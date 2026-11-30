import { CONFIG } from '../config.js';
import { normalizeKey, resolveKey, revalidateBuffer } from '../core/matcher.js';
import { wordScore } from '../core/scoring.js';
import { ENEMY_TYPES, explodeBomber } from './enemies.js';

/** Creates a fresh game state. Zombies are { id, word, x, y, vx, vy, type, knockback }. */
export function createState() {
  return {
    zombies: [],
    buffer: '',
    jamUntilMs: 0,
    lastTypo: null,
    combo: 0,
    stats: { correct: 0, total: 0 },
    perimeter: CONFIG.perimeterMax,
    score: 0,
    nextId: 1,
    over: false,
    runMs: 0,
    pressure: 1,
    wave: 1,
  };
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
  if (normalizeKey(key) === null) return { kind: 'ignore' };
  if (nowMs < state.jamUntilMs) return { kind: 'jammed' };

  const r = resolveKey(state.buffer, key, state.zombies);
  state.stats.total += 1;

  if (r.kind === 'advance') {
    state.stats.correct += 1;
    state.buffer = r.buffer;
    for (const z of state.zombies) {
      if (r.litIds.includes(z.id)) {
        z.knockback += CONFIG.knockbackPerHit * (1 - ENEMY_TYPES[z.type].knockbackResist);
      }
    }
    return { kind: 'advance', hitIds: r.litIds };
  }

  if (r.kind === 'kill') {
    state.stats.correct += 1;
    state.buffer = '';
    state.combo += 1;
    const dead = state.zombies.find((z) => z.id === r.id);
    state.score += wordScore({ length: dead.word.length, combo: state.combo, gold: !!dead.gold, pressure: state.pressure });
    if (dead.type === 'bomber') {
      return { kind: 'kill', killedId: r.id, blastIds: explodeBomber(state, r.id) };
    }
    removeZombie(state, r.id);
    return { kind: 'kill', killedId: r.id };
  }

  // A wrong key never throws away typed progress: the player just retypes the right letter.
  state.combo = 0;
  state.lastTypo = { key: normalizeKey(key), atMs: nowMs };
  state.jamUntilMs = nowMs + CONFIG.jamMs;
  return { kind: 'typo' };
}
