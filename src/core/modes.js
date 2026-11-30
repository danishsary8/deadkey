/** Difficulty modes. speed scales zombie speed, spawn scales time between spawns (bigger = slower). */
export const MODES = {
  beginner: {
    id: 'beginner',
    name: 'Beginner',
    blurb: 'Slow zombies, short easy words, no weapon jam.',
    speed: 0.55,
    spawn: 1.6,
    maxTier: 'easy',
    family: 0.2,
    jamMs: 0,
    bruteLen: [6, 7],
  },
  normal: {
    id: 'normal',
    name: 'Normal',
    blurb: 'The intended challenge. Words grow with each wave.',
    speed: 1,
    spawn: 1,
    maxTier: 'hard',
    family: 0.5,
    jamMs: null, // null = use CONFIG.jamMs
    bruteLen: null,
  },
  hard: {
    id: 'hard',
    name: 'Hard',
    blurb: 'Fast zombies, quick spawns, longer words sooner.',
    speed: 1.25,
    spawn: 0.8,
    maxTier: 'hard',
    family: 0.6,
    jamMs: null,
    bruteLen: null,
  },
};

export const MODE_ORDER = ['beginner', 'normal', 'hard'];

const TIER_RANK = { easy: 0, medium: 1, hard: 2 };

/** The wave's word tier, never harder than the mode allows. */
export function capTier(tier, maxTier) {
  return TIER_RANK[tier] <= TIER_RANK[maxTier] ? tier : maxTier;
}
