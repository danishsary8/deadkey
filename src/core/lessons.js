import { layoutLetter } from './keyboard.js';
// The Learn campaign: 12 short zombie lessons that teach touch typing step by step.
// Pure logic (no browser code): lesson data, word picking, stars and saved progress.
import { WORDS } from '../data/words.js';

const HOME = 'ASDFGHJKL';
const TOP = 'QWERTYUIOP';
const BOTTOM = 'ZXCVBNM';

/**
 * focus = the keys this lesson teaches; allowed = every letter that may appear
 * (null = all 26); wordLen = [min, max]; speed scales walker speed; spawnMs = time
 * between zombies; fork = shared first letters allowed; target = words per minute for 3 stars.
 */
export const LESSONS = [
  { id: 1, title: 'Left hand home row', focus: 'ASDF', allowed: 'ASDF', wordLen: [2, 3], count: 8, speed: 0.55, spawnMs: 3000, fork: false, target: 8, tip: 'Rest your left fingers on A S D F.' },
  { id: 2, title: 'Right hand home row', focus: 'JKL', allowed: 'ASDFJKL', wordLen: [3, 4], count: 8, speed: 0.55, spawnMs: 2800, fork: false, target: 10, tip: 'Rest your right fingers on J K L.' },
  { id: 3, title: 'Home row words', focus: 'GH', allowed: HOME, wordLen: [3, 5], count: 10, speed: 0.6, spawnMs: 2600, fork: false, target: 12, tip: 'Index fingers reach one key sideways for G and H.' },
  { id: 4, title: 'Top row, left', focus: 'QWERT', allowed: HOME + 'QWERT', wordLen: [3, 5], count: 10, speed: 0.6, spawnMs: 2400, fork: false, target: 12, tip: 'Reach up, then come back to the home row.' },
  { id: 5, title: 'Top row, right', focus: 'YUIOP', allowed: HOME + TOP, wordLen: [3, 5], count: 10, speed: 0.65, spawnMs: 2400, fork: false, target: 14, tip: 'Same reach, right hand.' },
  { id: 6, title: 'Bottom row, left', focus: 'ZXCVB', allowed: HOME + TOP + 'ZXCVB', wordLen: [3, 5], count: 10, speed: 0.65, spawnMs: 2200, fork: false, target: 14, tip: 'Curl your fingers down to reach the bottom row.' },
  { id: 7, title: 'Bottom row, right', focus: 'NM', allowed: null, wordLen: [3, 5], count: 10, speed: 0.7, spawnMs: 2200, fork: false, target: 16, tip: 'Now you know every letter.' },
  { id: 8, title: 'Short words', focus: null, allowed: null, wordLen: [3, 4], count: 10, speed: 0.75, spawnMs: 2000, fork: false, target: 18, tip: 'Keep your eyes on the words, not the keys.' },
  { id: 9, title: 'Longer words', focus: null, allowed: null, wordLen: [5, 6], count: 10, speed: 0.8, spawnMs: 2000, fork: false, target: 20, tip: 'Take longer words one letter at a time.' },
  { id: 10, title: 'Forks', focus: null, allowed: null, wordLen: [4, 6], count: 12, speed: 0.85, spawnMs: 1800, fork: true, target: 22, tip: 'Words can share first letters. Your next key picks the one to finish.' },
  { id: 11, title: 'Speed up', focus: null, allowed: null, wordLen: [4, 7], count: 12, speed: 1.0, spawnMs: 1600, fork: true, target: 28, tip: 'Rhythm beats rushing.' },
  { id: 12, title: 'Mastery', focus: null, allowed: null, wordLen: [5, 8], count: 14, speed: 1.1, spawnMs: 1400, fork: true, target: 35, tip: 'Everything you learned, at speed.' },
];

const related = (a, b) => a === b || a.startsWith(b) || b.startsWith(a);

const ALL_WORDS = [...WORDS.easy, ...WORDS.medium, ...WORDS.hard];

/** Letters a lesson may use, as a Set of uppercase letters. */
export function allowedSet(lesson) {
  return new Set((lesson.allowed ?? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ').split(''));
}

/** Real words that fit a lesson: only allowed letters, inside the length range, and with a focus key. */
export function lessonPool(lesson) {
  const ok = allowedSet(lesson);
  const [lo, hi] = lesson.wordLen;
  const focus = lesson.focus ? lesson.focus.split('') : null;
  return ALL_WORDS.filter(
    (w) => w.length >= lo && w.length <= hi && [...w].every((c) => ok.has(c)) && (!focus || focus.some((c) => w.includes(c))),
  );
}

/** A practice string for early lessons when real words run short: mostly the new keys. */
export function drillWord(rng, lesson) {
  const letters = [...allowedSet(lesson)];
  const focus = lesson.focus ? lesson.focus.split('') : letters;
  const [lo, hi] = lesson.wordLen;
  const len = lo + Math.floor(rng() * (hi - lo + 1));
  let w = '';
  while (w.length < len) {
    const from = rng() < 0.7 ? focus : letters;
    const c = from[Math.floor(rng() * from.length)];
    if (w.length >= 2 && w.slice(-2) === c + c) continue;
    w += c;
  }
  return w;
}

/**
 * Returns pickWord(rng, type, liveWords) for a lesson. Words never repeat until the
 * pool runs out, are never prefixes of a live word (so each can always be finished),
 * and share a first letter with a live word only in fork lessons.
 */
export function createLessonPicker(lesson) {
  const pool = lessonPool(lesson);
  const used = new Set();
  return (rng, _type, live) => {
    const valid = (w) => !live.some((l) => related(w, l)) && (lesson.fork || !live.some((l) => l[0] === w[0]));
    let candidates = pool.filter((w) => !used.has(w) && valid(w));
    if (candidates.length === 0 && used.size >= pool.length) {
      used.clear();
      candidates = pool.filter(valid);
    }
    let word = null;
    // Early lessons mix in practice strings so the new keys come up often.
    const wantDrill = lesson.focus && (candidates.length === 0 || (lesson.id <= 3 && rng() < 0.45));
    if (wantDrill) {
      for (let i = 0; i < 60 && word === null; i++) {
        const d = drillWord(rng, lesson);
        if (valid(d) && !used.has(d)) word = d;
      }
    }
    if (word === null && candidates.length) {
      let list = candidates;
      if (lesson.fork && rng() < 0.6) {
        const forked = candidates.filter((w) => live.some((l) => l.slice(0, 2) === w.slice(0, 2)));
        if (forked.length) list = forked;
      }
      word = list[Math.floor(rng() * list.length)];
    }
    if (word !== null) used.add(word);
    return word;
  };
}

/** 0 = not finished, 1 = finished, 2 = 85%+ accuracy, 3 = 95%+ accuracy and the target speed. */
export function starsFor(lesson, { completed, accuracy, wpm }) {
  if (!completed) return 0;
  if (accuracy >= 95 && wpm >= lesson.target) return 3;
  if (accuracy >= 85) return 2;
  return 1;
}

// ---- Saved progress ----
export const LESSON_STORAGE_KEY = 'deadkey.lessons.v1';

export function createProgress() {
  return { best: {} };
}

/** Records a finished lesson, keeping the best stars, speed and accuracy. Returns the stars earned this run. */
export function recordResult(progress, lesson, result) {
  const stars = starsFor(lesson, result);
  const prev = progress.best[lesson.id] ?? { stars: 0, wpm: 0, accuracy: 0 };
  progress.best[lesson.id] = {
    stars: Math.max(prev.stars, stars),
    wpm: Math.max(prev.wpm, result.completed ? result.wpm : 0),
    accuracy: Math.max(prev.accuracy, result.completed ? result.accuracy : 0),
  };
  return stars;
}

/** The first lesson is always open; each next one opens after the previous earns a star. */
export function isUnlocked(progress, index) {
  if (index <= 0) return true;
  return (progress.best[LESSONS[index - 1].id]?.stars ?? 0) >= 1;
}

export function starsOf(progress, lesson) {
  return progress.best[lesson.id]?.stars ?? 0;
}

export function totalStars(progress) {
  return LESSONS.reduce((n, l) => n + starsOf(progress, l), 0);
}

/** Index of the lesson to suggest next: the first unlocked lesson without a star, else the last. */
export function nextLessonIndex(progress) {
  const i = LESSONS.findIndex((l, n) => isUnlocked(progress, n) && starsOf(progress, l) === 0);
  return i === -1 ? LESSONS.length - 1 : i;
}

export function serializeProgress(progress) {
  return JSON.stringify(progress);
}

/** Reads saved progress; anything damaged or unexpected gives a fresh start. */
export function deserializeProgress(text) {
  const p = createProgress();
  try {
    const raw = JSON.parse(text);
    for (const l of LESSONS) {
      const b = raw?.best?.[l.id];
      if (b && Number.isFinite(b.stars)) {
        p.best[l.id] = {
          stars: Math.min(3, Math.max(0, Math.floor(b.stars))),
          wpm: Number.isFinite(b.wpm) ? b.wpm : 0,
          accuracy: Number.isFinite(b.accuracy) ? b.accuracy : 0,
        };
      }
    }
  } catch {
    // fresh start
  }
  return p;
}

export function loadProgress(storage) {
  try {
    return deserializeProgress(storage.getItem(LESSON_STORAGE_KEY));
  } catch {
    return createProgress();
  }
}

export function saveProgress(storage, progress) {
  try {
    storage.setItem(LESSON_STORAGE_KEY, serializeProgress(progress));
  } catch {
    // not saved
  }
}

// Lessons are written for QWERTY. For another layout, every letter is swapped for the letter at
// the same physical position, so lesson 1 always teaches the left-hand home row.
const ORIGINAL = LESSONS.map((l) => ({ focus: l.focus, allowed: l.allowed, tip: l.tip }));
export function localizeLessons() {
  const map = (str) => (str == null ? str : [...str].map((c) => (c >= 'A' && c <= 'Z' ? layoutLetter(c) : c)).join(''));
  LESSONS.forEach((l, i) => {
    const o = ORIGINAL[i];
    l.focus = map(o.focus);
    l.allowed = map(o.allowed);
    l.tip = o.tip.replace(/\b[A-Z]\b/g, (c) => layoutLetter(c));
  });
}

/** A one-off practice lesson built from the player's weakest keys (no stars, not part of the course). */
export function practiceLesson(weak) {
  const keys = weak.length ? weak : ['E', 'T', 'A', 'O'];
  return {
    id: 'P',
    practice: true,
    title: 'Practice: your weak keys',
    focus: keys.join(''),
    allowed: null,
    wordLen: [4, 7],
    count: 12,
    speed: 0.7,
    spawnMs: 2200,
    fork: false,
    target: 25,
    tip: `Every word has one of your slowest keys: ${keys.join(' ')}. Go slow and accurate.`,
  };
}
