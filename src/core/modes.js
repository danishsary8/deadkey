/** Difficulty modes. targetWpm sets the fairness speed cap (a zombie always gives a typist at that speed time to type its word); maxAlive caps zombies on screen.
 * speed scales zombie speed, spawn scales time between spawns (bigger = slower). */
export const MODES = {
  chill: {
    id: 'chill', name: 'Chill', color: '#39ff88',
    blurb: 'Slow zombies, short easy words, a big wall.',
    speed: 0.4, spawn: 2, maxTier: 'easy', family: 0.1, jamMs: 0, bruteLen: [5, 6], wall: 15, startWave: 1, typoCost: 0, targetWpm: 8, maxAlive: 3, budgetSec: 3.75,
  },
  beginner: {
    id: 'beginner', name: 'Beginner', color: '#7ee787',
    blurb: 'Slow and forgiving. Easy words, no jam.',
    speed: 0.55, spawn: 1.6, maxTier: 'easy', family: 0.2, jamMs: 0, bruteLen: [6, 7], wall: 12, startWave: 1, typoCost: 0, targetWpm: 12, maxAlive: 4, budgetSec: 3.75,
  },
  easy: {
    id: 'easy', name: 'Easy', color: '#c6e65a',
    blurb: 'A gentle step up. Medium words, short jam.',
    speed: 0.75, spawn: 1.25, maxTier: 'medium', family: 0.35, jamMs: 150, bruteLen: null, wall: 10, startWave: 1, typoCost: 0, targetWpm: 18, maxAlive: 5, budgetSec: 4.5,
  },
  normal: {
    id: 'normal', name: 'Normal', color: '#ffd166',
    blurb: 'The intended challenge.',
    speed: 1, spawn: 1, maxTier: 'hard', family: 0.5, jamMs: null, bruteLen: null, wall: 10, startWave: 1, typoCost: 0, targetWpm: 25, maxAlive: 7, budgetSec: 5.25,
  },
  hard: {
    id: 'hard', name: 'Hard', color: '#ff9f43',
    blurb: 'Fast zombies, quick spawns, longer jam.',
    speed: 1.25, spawn: 0.8, maxTier: 'hard', family: 0.6, jamMs: 300, bruteLen: null, wall: 8, startWave: 1, typoCost: 0, targetWpm: 35, maxAlive: 7, budgetSec: 6,
  },
  nightmare: {
    id: 'nightmare', name: 'Nightmare', color: '#ff3b5c',
    blurb: 'Starts at wave 3. Thin wall, endless crowd.',
    speed: 1.35, spawn: 0.72, maxTier: 'hard', family: 0.7, jamMs: 400, bruteLen: null, wall: 6, startWave: 3, typoCost: 0, targetWpm: 40, maxAlive: 7, budgetSec: 7.5,
  },
  hardcore: {
    id: 'hardcore', name: 'Hardcore', color: '#d946ef',
    blurb: 'Every typo breaks the wall. Be precise.',
    speed: 1.4, spawn: 0.7, maxTier: 'hard', family: 0.7, jamMs: 400, bruteLen: null, wall: 5, startWave: 3, typoCost: 1, targetWpm: 45, maxAlive: 7, budgetSec: 7.5,
  },
};

export const MODE_ORDER = ['chill', 'beginner', 'easy', 'normal', 'hard', 'nightmare', 'hardcore'];

/** Short labels for the difficulty chooser. */
export function modeStats(m) {
  return [
    ['Speed', `x${m.speed}`],
    ['Wall', String(m.wall)],
    ['Words', { easy: 'easy', medium: 'medium', hard: 'all' }[m.maxTier]],
    ['Typo', m.typoCost ? 'breaks wall' : m.jamMs === 0 ? 'no jam' : m.jamMs ? `jam ${m.jamMs}ms` : 'jam 250ms'],
  ];
}

// Best wave and score per mode, saved in the browser.
export const BESTS_KEY = 'deadkey.best.v1';

export function createBests() {
  return {};
}

/** Keeps the highest wave (and the highest score) for a mode. Returns true when the wave is a new best. */
export function recordBest(bests, modeId, { wave, score }) {
  const prev = bests[modeId];
  const isNew = !prev || wave > prev.wave;
  bests[modeId] = { wave: Math.max(wave, prev?.wave ?? 0), score: Math.max(score, prev?.score ?? 0) };
  return isNew;
}

export function bestOf(bests, modeId) {
  return bests[modeId] ?? null;
}

export function serializeBests(b) {
  return JSON.stringify(b);
}

export function deserializeBests(text) {
  const out = createBests();
  try {
    const raw = JSON.parse(text);
    for (const id of MODE_ORDER) {
      const v = raw?.[id];
      if (v && Number.isFinite(v.wave) && v.wave > 0) out[id] = { wave: Math.floor(v.wave), score: Number.isFinite(v.score) ? Math.floor(v.score) : 0 };
    }
  } catch {
    // corrupt or missing: start fresh
  }
  return out;
}

const TIER_RANK = { easy: 0, medium: 1, hard: 2 };

/** The wave's word tier, never harder than the mode allows. */
export function capTier(tier, maxTier) {
  return TIER_RANK[tier] <= TIER_RANK[maxTier] ? tier : maxTier;
}
