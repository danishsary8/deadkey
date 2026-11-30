import { CONFIG } from '../config.js';

const MIN_SAMPLES = 5;

/** Per-key stats: n samples, wrong count, summed latency of correct presses. */
export function createProfile() {
  return { keys: {} };
}

/** Records one key attempt for `key` (an A-Z unit). Latency counts only for correct presses. */
export function recordKey(profile, { key, correct, latencyMs }) {
  const e = (profile.keys[key] ??= { n: 0, wrong: 0, latSum: 0, latN: 0 });
  e.n += 1;
  if (correct) {
    e.latSum += latencyMs;
    e.latN += 1;
  } else e.wrong += 1;
}

/** Mean latency of correct presses for a key, or null without data. */
export function meanLatency(profile, key) {
  const e = profile.keys[key];
  return e && e.latN > 0 ? e.latSum / e.latN : null;
}

/** The player's overall mean latency across all keys, or null. */
export function overallLatency(profile) {
  let s = 0;
  let n = 0;
  for (const e of Object.values(profile.keys)) {
    s += e.latSum;
    n += e.latN;
  }
  return n ? s / n : null;
}

/** Up to n weakest keys (>= 5 samples), ranking error rate and slowness together. */
export function weakKeys(profile, n = CONFIG.weakKeyCount) {
  const mean = overallLatency(profile) ?? 400;
  return Object.entries(profile.keys)
    .filter(([, e]) => e.n >= MIN_SAMPLES)
    .map(([key, e]) => {
      const lat = e.latN ? e.latSum / e.latN : mean * 2;
      return { key, score: (e.wrong / e.n) * 3 + lat / Math.max(mean, 1) };
    })
    .sort((a, b) => b.score - a.score || (a.key < b.key ? -1 : 1))
    .slice(0, n)
    .map((x) => x.key);
}

export function serializeProfile(profile) {
  return JSON.stringify(profile);
}

const ok = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** Parses saved data; anything malformed becomes an empty profile. Never throws. */
export function deserializeProfile(text) {
  const out = createProfile();
  try {
    const data = JSON.parse(text);
    if (!data || typeof data.keys !== 'object' || Array.isArray(data.keys) || data.keys === null) return out;
    for (const [k, e] of Object.entries(data.keys)) {
      if (!/^[A-Z]$/.test(k) || !e || !ok(e.n) || !ok(e.wrong) || !ok(e.latSum) || !ok(e.latN)) continue;
      out.keys[k] = { n: e.n, wrong: e.wrong, latSum: e.latSum, latN: e.latN };
    }
  } catch {
    // bad or missing data: start fresh
  }
  return out;
}

export function loadProfile(storage) {
  try {
    return deserializeProfile(storage.getItem(CONFIG.profileStorageKey));
  } catch {
    return createProfile();
  }
}

export function saveProfile(storage, profile) {
  try {
    storage.setItem(CONFIG.profileStorageKey, serializeProfile(profile));
  } catch {
    // storage full or blocked: training just isn't saved
  }
}
