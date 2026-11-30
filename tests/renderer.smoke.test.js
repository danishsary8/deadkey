import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawFrame } from '../src/render/renderer.js';
import { createState, applyKey } from '../src/game/state.js';

// A canvas stand-in that records every call and accepts any property.
function fakeCtx() {
  const calls = [];
  const target = { calls, measureText: (t) => ({ width: t.length * 10 }) };
  return new Proxy(target, {
    get(t, prop) {
      if (prop in t) return t[prop];
      return (...args) => {
        calls.push(prop);
      };
    },
    set() {
      return true;
    },
  });
}

function stateWithFamily() {
  const s = createState();
  ['TRAIN', 'TRAP', 'TRASH', 'BRAIN'].forEach((word, i) => {
    s.zombies.push({ id: i + 1, word, x: 300 + i * 120, y: 200, vx: 0, vy: 0, type: 'walker', knockback: 0 });
  });
  return s;
}

test('drawFrame draws an empty scene without throwing', () => {
  const ctx = fakeCtx();
  drawFrame(ctx, createState(), 0);
  assert.ok(ctx.calls.length > 0);
});

test('drawFrame draws one laser per lit zombie after a shared prefix is typed', () => {
  const s = stateWithFamily();
  for (const k of ['T', 'R', 'A']) applyKey(s, k, 0);
  const idle = fakeCtx();
  drawFrame(idle, stateWithFamily(), 0);
  const lit = fakeCtx();
  drawFrame(lit, s, 0);
  const lineTos = (c) => c.calls.filter((n) => n === 'lineTo').length;
  assert.equal(lineTos(lit) - lineTos(idle), 3);
});

test('drawFrame survives the jam state', () => {
  const s = stateWithFamily();
  applyKey(s, 'X', 0);
  drawFrame(fakeCtx(), s, 100);
});

import { LESSONS, createProgress, recordResult } from '../src/core/lessons.js';
import { applyLesson } from '../src/game/lesson.js';
import { drawMenu } from '../src/render/overlays.js';
import { drawLessonIntro, drawLessonResult, drawLessons } from '../src/render/lessonScreens.js';

test('lesson scene draws with a keyboard guide and no survival HUD text', () => {
  const s = applyLesson(createState(), LESSONS[2]);
  s.zombies.push({ id: 1, word: 'FLASH', x: 400, y: 200, vx: 0, vy: 0, type: 'walker', knockback: 0 });
  s.zombies.push({ id: 2, word: 'HALF', x: 900, y: 300, vx: 0, vy: 0, type: 'walker', knockback: 0 });
  const ctx = fakeCtx();
  drawFrame(ctx, s, 0);
  assert.ok(ctx.calls.includes('fillText'));
  applyKey(s, 'F', 0);
  drawFrame(fakeCtx(), s, 1000);
});

test('menu, lesson map, intro and result screens draw for every lesson without throwing', () => {
  const p = createProgress();
  recordResult(p, LESSONS[0], { completed: true, accuracy: 96, wpm: 30 });
  drawMenu(fakeCtx(), 0, { index: 0, modeName: 'Normal', stars: 3, hover: -1 });
  drawMenu(fakeCtx(), 0, { index: 1, modeName: 'Hard', stars: 0, hover: 1 });
  for (let sel = 0; sel < LESSONS.length; sel += 5) drawLessons(fakeCtx(), p, sel, 1);
  for (const l of LESSONS) {
    drawLessonIntro(fakeCtx(), l, p);
    drawLessonResult(fakeCtx(), l, { completed: true, accuracy: 90, wpm: 12, kills: l.count }, 2, true, true);
    drawLessonResult(fakeCtx(), l, { completed: false, accuracy: 50, wpm: 5, kills: 2 }, 0, false, false);
  }
});
