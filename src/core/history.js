// A record of past runs, used by the progress screen and the unlocks. Pure, no browser code.
export const HISTORY_KEY = 'deadkey.history.v1';
export const HISTORY_MAX = 60;

const num = (v) => (Number.isFinite(v) && v >= 0 ? v : null);

export function createHistory() {
  return { runs: [], totals: { runs: 0, words: 0, bossKills: 0, timeMs: 0 } };
}

/** Adds a finished run: { date, kind, mode, wpm, accuracy, wave, score, words, bossKills, timeMs }. */
export function recordRun(history, run) {
  history.runs.push({ ...run });
  if (history.runs.length > HISTORY_MAX) history.runs.splice(0, history.runs.length - HISTORY_MAX);
  const t = history.totals;
  t.runs += 1;
  t.words += run.words ?? 0;
  t.bossKills += run.bossKills ?? 0;
  t.timeMs += run.timeMs ?? 0;
}

export function recentRuns(history, n = 20) {
  return history.runs.slice(-n);
}

export function bestWaveEver(history) {
  return history.runs.filter((r) => r.kind !== 'lesson' && r.kind !== 'practice').reduce((m, r) => Math.max(m, r.wave ?? 0), 0);
}

export function serializeHistory(h) {
  return JSON.stringify(h);
}

export function deserializeHistory(text) {
  const out = createHistory();
  try {
    const raw = JSON.parse(text);
    for (const r of Array.isArray(raw?.runs) ? raw.runs : []) {
      if (num(r?.wpm) === null || num(r?.accuracy) === null || typeof r?.date !== 'string') continue;
      out.runs.push({
        date: r.date,
        kind: typeof r.kind === 'string' ? r.kind : 'survive',
        mode: typeof r.mode === 'string' ? r.mode : '',
        wpm: r.wpm,
        accuracy: r.accuracy,
        wave: num(r.wave) ?? 0,
        score: num(r.score) ?? 0,
        words: num(r.words) ?? 0,
        bossKills: num(r.bossKills) ?? 0,
        timeMs: num(r.timeMs) ?? 0,
      });
    }
    out.runs = out.runs.slice(-HISTORY_MAX);
    for (const k of Object.keys(out.totals)) out.totals[k] = num(raw?.totals?.[k]) ?? 0;
  } catch {
    // corrupt or missing: start fresh
  }
  return out;
}

export function loadHistory(storage) {
  try {
    return deserializeHistory(storage.getItem(HISTORY_KEY));
  } catch {
    return createHistory();
  }
}

export function saveHistory(storage, history) {
  try {
    storage.setItem(HISTORY_KEY, serializeHistory(history));
  } catch {
    // not saved
  }
}
