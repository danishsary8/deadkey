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

/** Where each finger rests. The right pinky rests on the semicolon key. */
export const HOME_KEYS = { lp: 'A', lr: 'S', lm: 'D', li: 'F', ri: 'J', rm: 'K', rr: 'L', rp: ';' };

const NAMES = { p: 'pinky', r: 'ring finger', m: 'middle finger', i: 'index finger' };

/** "left middle finger" for D, or null for a key outside the letter map. */
export function fingerName(letter) {
  const f = fingerOf(letter);
  if (!f) return null;
  return `${f[0] === 'l' ? 'left' : 'right'} ${NAMES[f[1]]}`;
}

/** One-line coaching for the next key: which finger, and which way it reaches from home. */
export function fingerHint(letter) {
  if (!letter) return null;
  const c = String(letter).toUpperCase();
  const name = fingerName(c);
  if (!name) return null;
  const row = KEY_ROWS.findIndex((r) => r.includes(c));
  const home = Object.values(HOME_KEYS).includes(c);
  const how = home ? ' (home key)' : row === 0 ? ', reach up' : row === 2 ? ', reach down' : ', reach sideways';
  return `${c}: ${name}${how}`;
}
