// Daily challenge: one fixed run per calendar day, the same zombies for everyone. Pure, no browser code.
export const DAILY_KEY = 'deadkey.daily.v1';
export const DAILY_WAVES = 5; // waves 1-5, ending with the wave 5 boss
const KEEP_DAYS = 30;

/** Local calendar day as YYYY-MM-DD. */
export function dateKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** A 32-bit seed from the day (FNV-1a hash), so every player gets the same run that day. */
export function dailySeed(key) {
  let h = 0x811c9dc5;
  for (const ch of `deadkey:${key}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

export function createDaily() {
  return { best: {}, completed: {}, streak: 0, lastDate: null };
}

const dayNumber = (key) => Math.round(Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)) / 86400000);

/** Saves a daily result. Returns { isBest }. Consecutive days grow the streak; a gap resets it. */
export function recordDaily(daily, key, score, completed) {
  const prev = daily.best[key];
  const isBest = prev === undefined || score > prev;
  if (isBest) daily.best[key] = score;
  if (completed) daily.completed[key] = true;
  if (daily.lastDate !== key) {
    daily.streak = daily.lastDate && dayNumber(key) - dayNumber(daily.lastDate) === 1 ? daily.streak + 1 : 1;
    daily.lastDate = key;
  }
  const days = Object.keys(daily.best).sort();
  for (const old of days.slice(0, Math.max(0, days.length - KEEP_DAYS))) {
    delete daily.best[old];
    delete daily.completed[old];
  }
  return { isBest };
}

export function playedToday(daily, key) {
  return key in daily.best;
}

export function serializeDaily(d) {
  return JSON.stringify(d);
}

export function deserializeDaily(text) {
  const out = createDaily();
  try {
    const raw = JSON.parse(text);
    const isDay = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k);
    for (const [k, v] of Object.entries(raw?.best ?? {})) if (isDay(k) && Number.isFinite(v)) out.best[k] = v;
    for (const [k, v] of Object.entries(raw?.completed ?? {})) if (isDay(k) && v === true) out.completed[k] = true;
    if (Number.isInteger(raw?.streak) && raw.streak >= 0) out.streak = raw.streak;
    if (typeof raw?.lastDate === 'string' && isDay(raw.lastDate)) out.lastDate = raw.lastDate;
  } catch {
    // corrupt or missing
  }
  return out;
}

export function loadDaily(storage) {
  try {
    return deserializeDaily(storage.getItem(DAILY_KEY));
  } catch {
    return createDaily();
  }
}

export function saveDaily(storage, daily) {
  try {
    storage.setItem(DAILY_KEY, serializeDaily(daily));
  } catch {
    // not saved
  }
}
