/** Used as the player's speed until enough words exist to measure it. */
export const CALIBRATION_WPM = 30;
const WINDOW = 20;
const MIN_WORDS = 5;

/** A word is gold (2x score) when it contains one of the player's weak keys. */
export function isGold(word, weakKeys) {
  return weakKeys.some((k) => word.includes(k));
}

/** Typing speed over the last 20 words; the calibration speed before 5 words exist. */
export function rollingWpm(lastWords) {
  const recent = lastWords.slice(-WINDOW);
  if (recent.length < MIN_WORDS) return CALIBRATION_WPM;
  const chars = recent.reduce((s, w) => s + w.chars, 0);
  const ms = recent.reduce((s, w) => s + w.ms, 0);
  return ms <= 0 ? CALIBRATION_WPM : chars / 5 / (ms / 60000);
}

/** Score and pacing multiplier: faster typists and later waves get more pressure (0.5 to 2.0). */
export function pressure(wpm, wave) {
  const p = 0.6 + wpm / 80 + wave * 0.03;
  return Math.min(2, Math.max(0.5, p));
}
