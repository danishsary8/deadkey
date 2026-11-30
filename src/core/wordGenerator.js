import { WORDS } from '../data/words.js';

const TIERS = ['easy', 'medium', 'hard'];

const pickFrom = (rng, list) => list[Math.floor(rng() * list.length)];
const related = (a, b) => a === b || a.startsWith(b) || b.startsWith(a);

/**
 * Returns one word per slot, in slot order. Guarantees: uppercase A-Z only, no
 * duplicates, no word a prefix of another (including onScreen), lengths inside
 * each slot's range. A share of slots form "families" sharing a 2-letter
 * prefix (the fork mechanic); the rest are lone words with unique prefixes.
 * Falls back to other tiers when the chosen tier cannot fill a slot.
 */
export function generateWave(rng, spec) {
  const { slots, familyShare, tier, onScreen, weakKeys } = spec;
  const taken = [...onScreen];
  const result = new Array(slots.length).fill(null);
  const usedPrefixes = new Set();
  const order = [tier, ...TIERS.filter((t) => t !== tier)];

  const free = (w) => taken.every((t) => !related(w, t));
  const candidates = (slot, prefix) => {
    const [lo, hi] = slot.wordLen;
    for (const t of order) {
      const c = WORDS[t].filter((w) => w.length >= lo && w.length <= hi && free(w) && (!prefix || w.startsWith(prefix)));
      if (c.length) return c;
    }
    return [];
  };
  const choose = (list) => {
    if (weakKeys.length && rng() < 0.6) {
      const hit = list.filter((w) => weakKeys.some((k) => w.includes(k)));
      if (hit.length) return pickFrom(rng, hit);
    }
    return pickFrom(rng, list);
  };
  const commit = (i, w) => {
    result[i] = w;
    taken.push(w);
  };

  // Shuffle slot indices so family membership is not tied to enemy type order.
  const idx = slots.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  let famCount = Math.round(slots.length * familyShare);
  if (famCount < 2) famCount = 0;
  const famSlots = idx.slice(0, famCount);
  const groups = [];
  for (let k = 0; k < famSlots.length; ) {
    const size = famSlots.length - k === 3 || famSlots.length - k > 4 ? 3 : 2;
    groups.push(famSlots.slice(k, k + size));
    k += size;
  }

  for (const group of groups) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const first = candidates(slots[group[0]]).filter((w) => !usedPrefixes.has(w.slice(0, 2)));
      if (!first.length) break;
      const w0 = choose(first);
      const prefix = w0.slice(0, 2);
      const picked = [w0];
      for (const i of group.slice(1)) {
        const c = candidates(slots[i], prefix).filter((w) => picked.every((p) => !related(w, p)));
        if (!c.length) break;
        picked.push(choose(c));
      }
      if (picked.length === group.length) {
        group.forEach((i, n) => commit(i, picked[n]));
        usedPrefixes.add(prefix);
        break;
      }
    }
  }

  for (let i = 0; i < slots.length; i++) {
    if (result[i] !== null) continue;
    const all = candidates(slots[i]);
    const unique = all.filter((w) => !usedPrefixes.has(w.slice(0, 2)));
    const w = choose(unique.length ? unique : all);
    commit(i, w);
    usedPrefixes.add(w.slice(0, 2));
  }
  return result;
}
