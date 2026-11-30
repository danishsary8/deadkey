// Cosmetic unlocks earned by playing: soldier colours, laser colours and titles. Pure, no browser code.
export const COSMETICS_KEY = 'deadkey.cosmetics.v1';

// need: { stars, bestWave, bossKills, words, dailyStreak } — every listed number must be reached.
export const UNLOCKS = [
  { id: 'soldier-blue', kind: 'soldier', name: 'Standard', colors: ['#2f6fd6', '#244f9c', '#22e6ff'], need: {} },
  { id: 'soldier-green', kind: 'soldier', name: 'Ranger', colors: ['#2fa36b', '#1d6e47', '#b6ff6a'], need: { stars: 10 } },
  { id: 'soldier-red', kind: 'soldier', name: 'Crimson', colors: ['#c8324e', '#8a1f35', '#ffd37a'], need: { bestWave: 10 } },
  { id: 'soldier-violet', kind: 'soldier', name: 'Phantom', colors: ['#7a4fd6', '#4f2f9c', '#ff7df3'], need: { dailyStreak: 3 } },
  { id: 'soldier-gold', kind: 'soldier', name: 'Legend', colors: ['#d6a62f', '#9c7424', '#ffffff'], need: { bossKills: 3 } },
  { id: 'laser-cyan', kind: 'laser', name: 'Cyan', colors: ['#7df3ff'], need: {} },
  { id: 'laser-lime', kind: 'laser', name: 'Lime', colors: ['#b6ff6a'], need: { stars: 5 } },
  { id: 'laser-pink', kind: 'laser', name: 'Pink', colors: ['#ff7df3'], need: { bossKills: 1 } },
  { id: 'laser-orange', kind: 'laser', name: 'Ember', colors: ['#ffb020'], need: { bestWave: 8 } },
  { id: 'laser-white', kind: 'laser', name: 'Pure', colors: ['#ffffff'], need: { stars: 25 } },
  { id: 'title-rookie', kind: 'title', name: 'Rookie', need: {} },
  { id: 'title-survivor', kind: 'title', name: 'Survivor', need: { bestWave: 5 } },
  { id: 'title-breaker', kind: 'title', name: 'Boss Breaker', need: { bossKills: 1 } },
  { id: 'title-slayer', kind: 'title', name: 'Zombie Slayer', need: { words: 500 } },
  { id: 'title-hero', kind: 'title', name: 'Daily Hero', need: { dailyStreak: 7 } },
  { id: 'title-typist', kind: 'title', name: 'Touch Typist', need: { stars: 30 } },
];

const LABELS = {
  stars: (n) => `Earn ${n} lesson stars`,
  bestWave: (n) => `Reach wave ${n} in Survive`,
  bossKills: (n) => (n === 1 ? 'Defeat a boss' : `Defeat ${n} bosses`),
  words: (n) => `Stop ${n} zombies`,
  dailyStreak: (n) => `Play the daily ${n} days in a row`,
};

export function isItemUnlocked(item, stats) {
  return Object.entries(item.need).every(([k, n]) => (stats[k] ?? 0) >= n);
}

export function requirementText(item) {
  const parts = Object.entries(item.need).map(([k, n]) => LABELS[k](n));
  return parts.length ? parts.join(', ') : 'Unlocked';
}

export function createCosmetics() {
  return { soldier: 'soldier-blue', laser: 'laser-cyan', title: 'title-rookie' };
}

/** Equips an item if it is unlocked. Returns whether it was equipped. */
export function equip(cosmetics, id, stats) {
  const item = UNLOCKS.find((u) => u.id === id);
  if (!item || !isItemUnlocked(item, stats)) return false;
  cosmetics[item.kind] = id;
  return true;
}

export function itemOf(id) {
  return UNLOCKS.find((u) => u.id === id) ?? null;
}

export function deserializeCosmetics(text) {
  const out = createCosmetics();
  try {
    const raw = JSON.parse(text);
    for (const kind of ['soldier', 'laser', 'title']) {
      const item = itemOf(raw?.[kind]);
      if (item && item.kind === kind) out[kind] = item.id;
    }
  } catch {
    // corrupt or missing
  }
  return out;
}

export function loadCosmetics(storage) {
  try {
    return deserializeCosmetics(storage.getItem(COSMETICS_KEY));
  } catch {
    return createCosmetics();
  }
}

export function saveCosmetics(storage, c) {
  try {
    storage.setItem(COSMETICS_KEY, JSON.stringify(c));
  } catch {
    // not saved
  }
}
