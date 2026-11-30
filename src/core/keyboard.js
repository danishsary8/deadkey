// QWERTY layout and finger map for the on-screen keyboard guide. Pure data, no browser code.

export const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
/** Horizontal stagger of each row, in key widths. */
export const ROW_OFFSET = [0, 0.5, 1.5];

/** Which finger types each letter: l/r = hand, then p(inky) r(ing) m(iddle) i(ndex). */
export const FINGERS = {
  Q: 'lp', A: 'lp', Z: 'lp',
  W: 'lr', S: 'lr', X: 'lr',
  E: 'lm', D: 'lm', C: 'lm',
  R: 'li', F: 'li', V: 'li', T: 'li', G: 'li', B: 'li',
  Y: 'ri', H: 'ri', N: 'ri', U: 'ri', J: 'ri', M: 'ri',
  I: 'rm', K: 'rm',
  O: 'rr', L: 'rr',
  P: 'rp',
};

/** Soft tints per finger, so hands are easy to tell apart without a loud palette. */
export const FINGER_COLORS = {
  lp: '#c084fc', lr: '#60a5fa', lm: '#34d399', li: '#fbbf24',
  ri: '#fbbf24', rm: '#34d399', rr: '#60a5fa', rp: '#c084fc',
};

/** The finger for a letter, or null for anything else. */
export function fingerOf(letter) {
  return FINGERS[String(letter).toUpperCase()] ?? null;
}

/** Keys with a tactile bump on a real keyboard: where the index fingers rest. */
export const HOME_BUMPS = ['F', 'J'];
