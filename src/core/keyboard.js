// Keyboard layouts and the finger map for the on-screen guide. Pure data, no browser code.
// Each layout is 3 rows of 10 physical keys ('.' = a key that is not a letter). A finger owns a
// column, whatever letter sits there, so AZERTY, QWERTZ and Dvorak get the right fingers too.

export const LAYOUTS = {
  qwerty: { name: 'QWERTY', rows: ['QWERTYUIOP', 'ASDFGHJKL;', 'ZXCVBNM...'] },
  azerty: { name: 'AZERTY', rows: ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN....'] },
  qwertz: { name: 'QWERTZ', rows: ['QWERTZUIOP', 'ASDFGHJKL.', 'YXCVBNM...'] },
  dvorak: { name: 'Dvorak', rows: ['...PYFGCRL', 'AOEUIDHTNS', '.QJKXBMWVZ'] },
};

/** Horizontal stagger of each row, in key widths. */
export const ROW_OFFSET = [0, 0.5, 1.5];

const COLUMN_FINGER = ['lp', 'lr', 'lm', 'li', 'li', 'ri', 'ri', 'rm', 'rr', 'rp'];
const QWERTY = LAYOUTS.qwerty.rows;

// Live bindings: importers always see the active layout.
export let layoutId = 'qwerty';
export let KEY_ROWS = QWERTY;
export let FINGERS = {};
export let HOME_KEYS = {};

/** Switches the active layout (unknown ids fall back to QWERTY). */
export function setLayout(id) {
  layoutId = LAYOUTS[id] ? id : 'qwerty';
  KEY_ROWS = LAYOUTS[layoutId].rows;
  FINGERS = {};
  KEY_ROWS.forEach((row) => [...row].forEach((c, col) => c !== '.' && (FINGERS[c] = COLUMN_FINGER[col])));
  HOME_KEYS = {};
  [...KEY_ROWS[1]].forEach((c, col) => {
    const f = COLUMN_FINGER[col];
    if (!(f in HOME_KEYS) && (col <= 3 || col >= 6)) HOME_KEYS[f] = c;
  });
}
setLayout('qwerty');

/** The 26 letters of the active layout, in row order. */
export function letters() {
  return KEY_ROWS.join('').replace(/[^A-Z]/g, '').split('');
}

/** The letter at the same physical position as a QWERTY letter (lessons are written for QWERTY). */
export function layoutLetter(qwertyLetter) {
  for (let r = 0; r < 3; r++) {
    const col = QWERTY[r].indexOf(qwertyLetter);
    if (col >= 0) return KEY_ROWS[r][col];
  }
  return qwertyLetter;
}

/** Soft tints per finger, so hands are easy to tell apart without a loud palette. */
export const FINGER_COLORS = {
  lp: '#c084fc', lr: '#60a5fa', lm: '#34d399', li: '#fbbf24',
  ri: '#fbbf24', rm: '#34d399', rr: '#60a5fa', rp: '#c084fc',
};

/** The finger for a key, or null for anything else. */
export function fingerOf(letter) {
  return FINGERS[String(letter).toUpperCase()] ?? null;
}

/** Keys with a tactile bump on a real keyboard: where the index fingers rest. */
export function homeBumps() {
  return [HOME_KEYS.li, HOME_KEYS.ri];
}

const NAMES = { p: 'pinky', r: 'ring finger', m: 'middle finger', i: 'index finger' };

/** "left middle finger" for D (on QWERTY), or null for a key outside the map. */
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
