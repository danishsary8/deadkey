// Temporary word lists so waves can run before the real generator exists (Task 10 replaces this file).
const LISTS = {
  runner: ['DASH', 'DEAD', 'TRAP', 'FAST', 'RUSH', 'BITE', 'GORE', 'HOWL'],
  walker: ['TRAIN', 'TRASH', 'TRACK', 'BRAIN', 'BRAKE', 'HORDE', 'NIGHT', 'FLESH', 'GRAVE', 'BLOOD', 'SCARE', 'CRAWL'],
  brute: ['QUARANTINE', 'APOCALYPSE', 'INFECTION', 'SURVIVORS', 'DARKNESS', 'NIGHTMARE'],
  bomber: ['BLAST', 'IGNITE', 'FLARES', 'SPARK'],
};

/**
 * Picks a word for an enemy type that is not on screen and is not a prefix of,
 * or prefixed by, any live word. Returns null when nothing fits right now.
 */
export function pickPlaceholderWord(rng, type, liveWords) {
  const ok = LISTS[type].filter((w) => liveWords.every((o) => o !== w && !o.startsWith(w) && !w.startsWith(o)));
  return ok.length ? ok[Math.floor(rng() * ok.length)] : null;
}
