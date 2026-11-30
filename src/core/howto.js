import { HOME_KEYS } from './keyboard.js';
// Data for the "How to play" screens and small coaching helpers. Pure, no browser code.

/** The animated hand guide: rest on the home row, then type a demo word, then loop. */
export const HAND_DEMO = { word: 'DEADKEY', restMs: 1600, stepMs: 700 };

/** What the hand guide shows at time t (ms): the letter being pressed and how far the finger has reached (0..1). */
export function demoFrame(tMs) {
  const total = HAND_DEMO.restMs + HAND_DEMO.word.length * HAND_DEMO.stepMs;
  const t = ((tMs % total) + total) % total;
  if (t < HAND_DEMO.restMs) return { press: null, reach: 0, index: -1 };
  const index = Math.floor((t - HAND_DEMO.restMs) / HAND_DEMO.stepMs);
  const p = (t - HAND_DEMO.restMs - index * HAND_DEMO.stepMs) / HAND_DEMO.stepMs;
  const reach = p < 0.25 ? Math.max(0.05, p / 0.25) : p < 0.65 ? 1 : Math.max(0, (1 - p) / 0.35);
  return { press: HAND_DEMO.word[index], reach, index };
}

const MILESTONES = { 10: 'Nice!', 25: 'Great!', 50: 'On fire!', 75: 'Unstoppable!', 100: 'Legend!' };

/** A cheer when a no-mistake streak hits a milestone (every 50 after 100), else null. */
export function streakCallout(streak) {
  if (MILESTONES[streak]) return MILESTONES[streak];
  if (streak > 100 && streak % 50 === 0) return 'Legend!';
  return null;
}

/** Habit tips; the home keys come from the active keyboard layout. */
export function homeTips() {
  const k = HOME_KEYS;
  return [
    `Rest your fingers on ${k.lp} ${k.lr} ${k.lm} ${k.li} and ${k.ri} ${k.rm} ${k.rr} ${k.rp}  Feel the small bumps on ${k.li} and ${k.ri}.`,
    'Each finger owns the keys in its colour. Reach, press, then come back home.',
    'Thumbs rest on the space bar. Keep your eyes on the screen, not your hands.',
    'Aim for no mistakes first. Speed comes by itself.',
  ];
}

export const RULES = [
  { key: 'brain', text: 'Type the word above a zombie to stop it.' },
  { key: 'sa...', text: 'Words that start the same are hit together. The next letter picks one.' },
  { key: 'oops', text: 'A wrong key jams the gun for a moment; keys you press meanwhile still count.' },
  { key: 'wall', text: 'Zombies that reach the red line break your wall. 10 breaks and it is over.' },
  { key: 'Space', text: 'Type 25 keys with no mistake, then press Space to blast every zombie back.' },
  { key: 'Esc', text: 'Backspace clears what you typed. Esc pauses the game.' },
];

export const HOWTO_PAGES = [
  { title: 'Put your hands here', sub: 'Good habits make you fast. Watch the hands type DEADKEY.' },
  { title: 'How to play', sub: 'Stop the zombies before they reach your wall.' },
];
