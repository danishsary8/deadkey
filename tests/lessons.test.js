import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LESSONS, lessonPool, drillWord, createLessonPicker, starsFor, createProgress, recordResult, isUnlocked,
  totalStars, nextLessonIndex, serializeProgress, deserializeProgress, allowedSet,
} from '../src/core/lessons.js';
import { createRng } from '../src/core/rng.js';
import { fingerOf, KEY_ROWS, FINGERS } from '../src/core/keyboard.js';
import { createState, applyKey } from '../src/game/state.js';
import { applyLesson, createLessonRun, lessonResult } from '../src/game/lesson.js';
import { stepZombies } from '../src/game/movement.js';

test('there are 12 lessons with unique ids in order', () => {
  assert.equal(LESSONS.length, 12);
  LESSONS.forEach((l, i) => assert.equal(l.id, i + 1));
});

test('every lesson only teaches letters it allows, and allowed grows (never shrinks) through lesson 7', () => {
  let prev = 0;
  for (const l of LESSONS) {
    const ok = allowedSet(l);
    if (l.focus) for (const c of l.focus) assert.ok(ok.has(c), `${l.id} ${c}`);
    assert.ok(ok.size >= prev, `lesson ${l.id}`);
    prev = ok.size;
  }
});

test('pool words and drills use only allowed letters, inside the length range', () => {
  const rng = createRng(1);
  for (const l of LESSONS) {
    const ok = allowedSet(l);
    for (const w of lessonPool(l)) {
      assert.ok([...w].every((c) => ok.has(c)), `${l.id} ${w}`);
      assert.ok(w.length >= l.wordLen[0] && w.length <= l.wordLen[1]);
    }
    for (let i = 0; i < 50; i++) {
      const d = drillWord(rng, l);
      assert.ok([...d].every((c) => ok.has(c)), `${l.id} drill ${d}`);
      assert.ok(d.length >= l.wordLen[0] && d.length <= l.wordLen[1]);
    }
  }
});

test('picker: no live word is a prefix of another; non-fork lessons never share a first letter', () => {
  for (const l of LESSONS) {
    const rng = createRng(7);
    const pick = createLessonPicker(l);
    const live = [];
    for (let n = 0; n < 60; n++) {
      const w = pick(rng, 'walker', live);
      if (w === null) {
        live.shift();
        continue;
      }
      for (const o of live) {
        assert.ok(!w.startsWith(o) && !o.startsWith(w), `${l.id}: ${w} vs ${o}`);
        if (!l.fork) assert.notEqual(w[0], o[0], `${l.id}: ${w} vs ${o}`);
      }
      live.push(w);
      if (live.length > 3) live.shift();
    }
  }
});

test('fork lessons produce words that share a 2-letter prefix with a live word', () => {
  const l = LESSONS[9];
  const rng = createRng(3);
  const pick = createLessonPicker(l);
  let forks = 0;
  for (let n = 0; n < 40; n++) {
    const live = [pick(rng, 'walker', [])];
    const w = pick(rng, 'walker', live);
    if (w && w.slice(0, 2) === live[0].slice(0, 2)) forks++;
  }
  assert.ok(forks > 3, `forks ${forks}`);
});

test('first lessons give the new keys a real workout', () => {
  const rng = createRng(5);
  const pick = createLessonPicker(LESSONS[0]);
  for (let i = 0; i < 20; i++) assert.match(pick(rng, 'walker', []), /^[ASDF]{2,3}$/);
});

test('stars: unfinished 0, finished 1, 85% accuracy 2, 95% and target speed 3', () => {
  const l = LESSONS[0];
  assert.equal(starsFor(l, { completed: false, accuracy: 100, wpm: 99 }), 0);
  assert.equal(starsFor(l, { completed: true, accuracy: 60, wpm: 99 }), 1);
  assert.equal(starsFor(l, { completed: true, accuracy: 85, wpm: 1 }), 2);
  assert.equal(starsFor(l, { completed: true, accuracy: 95, wpm: l.target - 1 }), 2);
  assert.equal(starsFor(l, { completed: true, accuracy: 95, wpm: l.target }), 3);
});

test('progress: best result kept, next lesson unlocks after one star, total and suggestion follow', () => {
  const p = createProgress();
  assert.ok(isUnlocked(p, 0));
  assert.ok(!isUnlocked(p, 1));
  assert.equal(nextLessonIndex(p), 0);
  recordResult(p, LESSONS[0], { completed: true, accuracy: 90, wpm: 9 });
  assert.ok(isUnlocked(p, 1));
  assert.equal(nextLessonIndex(p), 1);
  recordResult(p, LESSONS[0], { completed: true, accuracy: 70, wpm: 20 }); // worse stars, faster
  assert.equal(p.best[1].stars, 2);
  assert.equal(p.best[1].wpm, 20);
  recordResult(p, LESSONS[1], { completed: false, accuracy: 99, wpm: 99 });
  assert.equal(totalStars(p), 2);
  assert.ok(!isUnlocked(p, 2));
});

test('progress survives a save and load, and damaged data gives a fresh start', () => {
  const p = createProgress();
  recordResult(p, LESSONS[0], { completed: true, accuracy: 96, wpm: 30 });
  assert.deepEqual(deserializeProgress(serializeProgress(p)), p);
  for (const bad of [null, 'not json', '{"best":{"1":{"stars":"x"}}}', '[]', '{"best":5}']) {
    assert.deepEqual(deserializeProgress(bad), createProgress());
  }
  assert.equal(deserializeProgress('{"best":{"1":{"stars":99}}}').best[1].stars, 3);
});

test('keyboard: every letter has a finger and appears once in the rows', () => {
  const letters = KEY_ROWS.join('').replace(/[^A-Z]/g, '');
  assert.equal(letters.length, 26);
  assert.equal(new Set(letters).size, 26);
  for (const c of letters) assert.ok(FINGERS[c], c);
  assert.equal(fingerOf('f'), 'li');
  assert.equal(fingerOf('1'), null);
});

test('a lesson run spawns exactly count walkers, then reports lessonClear once when all are killed', () => {
  const lesson = LESSONS[0];
  const rng = createRng(11);
  const state = applyLesson(createState('normal'), lesson);
  assert.equal(state.mode.jamMs, 0);
  assert.equal(state.mode.speed, lesson.speed);
  const run = createLessonRun(lesson, rng);
  let clears = 0;
  let t = 0;
  let spawned = 0;
  while (clears === 0 && t < 600000) {
    t += 100;
    const before = state.zombies.length;
    const ev = run.update(100, state);
    spawned += Math.max(0, state.zombies.length - before);
    if (ev.event === 'lessonClear') clears++;
    // kill any zombie immediately by typing its word
    for (const z of [...state.zombies]) for (const ch of z.word) applyKey(state, ch, t);
  }
  assert.equal(clears, 1);
  assert.equal(spawned, lesson.count);
  assert.deepEqual(run.update(100, state), {});
  const r = lessonResult(state, true);
  assert.equal(r.kills, lesson.count);
  assert.equal(r.accuracy, 100);
});

test('lesson zombies are slower than the same zombie in normal survival', () => {
  const a = createState('normal');
  const b = applyLesson(createState('normal'), LESSONS[0]);
  for (const s of [a, b]) s.zombies.push({ id: 1, word: 'ASD', x: 1000, y: 350, vx: 0, vy: 0, type: 'walker', knockback: 0 });
  stepZombies(a, 1);
  stepZombies(b, 1);
  assert.ok(b.zombies[0].x > a.zombies[0].x);
});

import { lessonTargets } from '../src/game/lesson.js';

test('lessonTargets points at the closest zombie, then follows the typed buffer', () => {
  const T = { x: 0, y: 0 };
  const z = (id, word, x) => ({ id, word, x, y: 0 });
  const state = { buffer: '', zombies: [z(1, 'SAD', 500), z(2, 'FAD', 100), z(3, 'DAF', 300)] };
  assert.deepEqual(lessonTargets(state, T), { main: 'F', others: ['D', 'S'] });
  state.buffer = 'F';
  assert.deepEqual(lessonTargets(state, T), { main: 'A', others: [] });
  assert.deepEqual(lessonTargets({ buffer: '', zombies: [] }, T), { main: null, others: [] });
});
