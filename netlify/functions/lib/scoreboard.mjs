// Pure leaderboard rules shared by the Netlify Function and the tests. No Netlify imports here.
// Each score is stored as its own blob whose KEY holds the sortable score, the wave and the name,
// so the top list is read by listing keys: no read-modify-write on a shared blob.

export const MAX_SCORE = 999999;
const LEVELS = ['chill', 'beginner', 'easy', 'normal', 'hard', 'nightmare', 'hardcore'];

export function validBoard(board) {
  return typeof board === 'string' && (/^daily-\d{4}-\d{2}-\d{2}$/.test(board) || LEVELS.some((l) => board === `survive-${l}`));
}

/** Keeps letters, digits, spaces, dash and underscore; 3 to 12 characters, or null. */
export function cleanName(name) {
  if (typeof name !== 'string') return null;
  const n = name.replace(/[^A-Za-z0-9 _-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim();
  return n.length >= 3 ? n : null;
}

const whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;

export function validateEntry(e) {
  if (!validBoard(e?.board)) return { ok: false, error: 'unknown board' };
  const name = cleanName(e.name);
  if (!name) return { ok: false, error: 'name must be 3 to 12 letters or numbers' };
  if (!whole(e.score, MAX_SCORE) || !whole(e.wave, 999)) return { ok: false, error: 'bad score' };
  return { ok: true, entry: { board: e.board, name, score: e.score, wave: e.wave } };
}

/** board/<inverted score, zero padded>~<wave>~<name>~<unique id>: lexical order = best first. */
export function entryKey(board, { name, score, wave }, id) {
  const inv = String(MAX_SCORE - score).padStart(6, '0');
  return `${board}/${inv}~${wave}~${encodeURIComponent(name)}~${id}`;
}

export function parseKey(key) {
  const m = /^[^/]+\/(\d{6})~(\d{1,3})~([^~]+)~[^~]+$/.exec(key);
  if (!m) return null;
  try {
    return { name: decodeURIComponent(m[3]), score: MAX_SCORE - Number(m[1]), wave: Number(m[2]) };
  } catch {
    return null;
  }
}

export function topEntries(keys, n = 10) {
  return keys
    .map(parseKey)
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || b.wave - a.wave)
    .slice(0, n);
}
