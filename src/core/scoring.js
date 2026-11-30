/** Words per minute, counting 5 correct keys as one word. 0 when no time has passed. */
export function wpm(correctKeys, elapsedMs) {
  if (elapsedMs <= 0) return 0;
  return Math.round(correctKeys / 5 / (elapsedMs / 60000));
}

/** Percentage of keystrokes that were correct; 100 before the first key. */
export function accuracy(correct, total) {
  return total === 0 ? 100 : Math.round((correct / total) * 100);
}

/** Points for a killed word: length x combo, doubled for gold words, scaled by adaptive pressure. */
export function wordScore({ length, combo, gold, pressure }) {
  return Math.round(length * Math.max(1, combo) * (gold ? 2 : 1) * pressure);
}

const TIERS = [
  { at: 40, label: 'Unstoppable', color: '#ff4fd8' },
  { at: 20, label: 'On fire', color: '#ffb020' },
  { at: 10, label: 'Hot', color: '#39ff88' },
  { at: 5, label: 'Warm', color: '#22e6ff' },
];

/** The combo tier for the on-screen combo meter, or null below 5 kills in a row. */
export function comboTier(combo) {
  return TIERS.find((t) => combo >= t.at) ?? null;
}
