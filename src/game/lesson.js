import { CONFIG } from '../config.js';
import { createWaveRunner } from './waves.js';
import { createLessonPicker } from '../core/lessons.js';
import { rollingWpm } from '../core/difficulty.js';
import { accuracy } from '../core/scoring.js';

/** Puts a fresh game state into lesson mode: slow walkers, no weapon jam. */
export function applyLesson(state, lesson) {
  state.lesson = lesson;
  state.mode = { id: 'lesson', name: lesson.title, speed: lesson.speed, spawn: 1, maxTier: 'easy', family: 0, jamMs: 0, bruteLen: null, targetWpm: lesson.target, maxAlive: 6 };
  state.wave = 1;
  // lessons always use the standard wall, whatever survival level was picked last
  state.perimeterMax = CONFIG.perimeterMax;
  state.perimeter = CONFIG.perimeterMax;
  return state;
}

/**
 * Runs one lesson: spawns lesson.count walkers with lesson words. update() returns
 * 'lessonClear' once, on the tick everything has spawned and been killed.
 */
export function createLessonRun(lesson, rng) {
  const spec = { count: lesson.count, mix: { walker: lesson.count }, spawnIntervalMs: lesson.spawnMs };
  const runner = createWaveRunner(spec, rng, createLessonPicker(lesson));
  let cleared = false;
  return {
    lesson,
    runner,
    get cleared() {
      return cleared;
    },
    update(dtMs, state) {
      if (cleared) return {};
      runner.tick(dtMs, state);
      if (runner.done && state.zombies.length === 0) {
        cleared = true;
        return { event: 'lessonClear' };
      }
      return {};
    },
  };
}

/** The numbers a lesson is graded on, from the finished state. */
export function lessonResult(state, completed) {
  return {
    completed,
    accuracy: accuracy(state.stats.correct, state.stats.total),
    wpm: Math.round(rollingWpm(state.recentWords)),
    kills: state.recentWords.length,
  };
}

/**
 * Which keys the on-screen keyboard should point at: `main` is the next letter of the
 * closest zombie (or the closest one matching what is typed), `others` are the next
 * letters of the rest. Letters are uppercase.
 */
export function lessonTargets(state, turret) {
  const pool = state.buffer === '' ? state.zombies : state.zombies.filter((z) => z.word.startsWith(state.buffer));
  const dist = (z) => Math.hypot(z.x - turret.x, z.y - turret.y);
  const sorted = [...pool].sort((a, b) => dist(a) - dist(b));
  const letterOf = (z) => z.word[state.buffer.length];
  const main = sorted.length ? letterOf(sorted[0]) : null;
  const others = [...new Set(sorted.slice(1).map(letterOf))].filter((c) => c !== main);
  return { main, others };
}
