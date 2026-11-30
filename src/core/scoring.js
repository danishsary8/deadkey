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
