// Fair pacing: never put more typing on screen than the player can reasonably clear. Pure, no browser code.

const MIN_LETTERS = 8; // always room for at least a word or two
const HELD_MAX = 8;

/** Letters still to type across every zombie on screen (progress on the locked words is subtracted). */
export function lettersOnScreen(state) {
  let n = 0;
  for (const z of state.zombies) {
    const typed = state.buffer && z.word.startsWith(state.buffer) ? state.buffer.length : 0;
    n += z.word.length - typed;
  }
  return n;
}

/**
 * How many letters may be on screen at once: the letters a typist at the player's measured speed
 * (never below 60% of the level's target speed) can type in the level's budget of seconds.
 */
export function letterBudget(state) {
  const m = state.mode;
  const target = m.targetWpm ?? 25;
  const pace = Math.max(target * 0.6, state.rollingWpm ?? target);
  return Math.max(MIN_LETTERS, ((m.budgetSec ?? 7) * pace * 5) / 60);
}

export { HELD_MAX };
