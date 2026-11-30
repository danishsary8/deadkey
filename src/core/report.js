import { meanLatency, overallLatency, weakKeys } from './training.js';

const TREND_PCT = 0.1;

/**
 * Builds the end-of-run report. `before` is the saved profile at run start,
 * `after` holds this run's key data. keyStates colour the keyboard map; deltas
 * compare each key's mean latency before vs this run.
 */
export function buildReport(run, before, after) {
  const weak = new Set(weakKeys(after));
  const mean = overallLatency(after);
  const keyStates = {};
  for (const key of Object.keys(after.keys)) {
    const lat = meanLatency(after, key);
    const e = after.keys[key];
    const clearlyBad = e.wrong / e.n >= 0.1 || (lat !== null && mean !== null && lat > mean * 1.3);
    if (weak.has(key) && clearlyBad) keyStates[key] = 'weak';
    else if (lat !== null && mean !== null && lat > mean * 1.15) keyStates[key] = 'slower';
    else keyStates[key] = 'smooth';
  }
  const deltas = [];
  for (const key of Object.keys(after.keys)) {
    const b = meanLatency(before, key);
    const a = meanLatency(after, key);
    if (b === null || a === null) continue;
    const trend = a <= b * (1 - TREND_PCT) ? 'faster' : a >= b * (1 + TREND_PCT) ? 'slower' : 'same';
    deltas.push({ key, beforeMs: Math.round(b), afterMs: Math.round(a), trend });
  }
  deltas.sort((x, y) => Math.abs(y.afterMs - y.beforeMs) - Math.abs(x.afterMs - x.beforeMs));
  return { stats: run, keyStates, deltas };
}
