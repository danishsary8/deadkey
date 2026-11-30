import { CONFIG } from '../config.js';
import { revalidateBuffer } from '../core/matcher.js';

/** Per-type tuning. speed is px/s; wordLen is [min, max] letters; radius is the drawn size. */
export const ENEMY_TYPES = {
  walker: { speed: 60, wordLen: [4, 6], knockbackResist: 0, radius: 20 },
  runner: { speed: 120, wordLen: [3, 4], knockbackResist: 0, radius: 14 },
  brute: { speed: 30, wordLen: [8, 12], knockbackResist: 0.8, radius: 32 },
  bomber: { speed: 60, wordLen: [5, 6], knockbackResist: 0, radius: 20 },
};

/**
 * Blows up a bomber: removes it and every zombie within CONFIG.bomberRadius of it.
 * Returns the removed ids. (This file removes zombies itself instead of importing
 * state.js, which avoids an import cycle; the buffer is revalidated the same way.)
 */
export function explodeBomber(state, id) {
  const bomber = state.zombies.find((q) => q.id === id);
  if (!bomber) return [];
  const removed = state.zombies
    .filter((q) => q.id === id || Math.hypot(q.x - bomber.x, q.y - bomber.y) <= CONFIG.bomberRadius)
    .map((q) => q.id);
  for (const q of state.zombies) {
    if (removed.includes(q.id)) state.score += q.word.length;
  }
  state.zombies = state.zombies.filter((q) => !removed.includes(q.id));
  state.buffer = revalidateBuffer(state.buffer, state.zombies);
  return removed;
}
