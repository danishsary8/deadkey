import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FINGERS, HOME_KEYS, fingerName, fingerHint } from '../src/core/keyboard.js';
import { HAND_DEMO, demoFrame, streakCallout, HOWTO_PAGES } from '../src/core/howto.js';
import { createFlow } from '../src/game/flow.js';
import { drawHowTo } from '../src/render/howto.js';
import { menuRects, drawMenu } from '../src/render/overlays.js';

test('every letter has a readable finger name', () => {
  assert.equal(fingerName('d'), 'left middle finger');
  assert.equal(fingerName('J'), 'right index finger');
  assert.equal(fingerName('q'), 'left pinky');
  assert.equal(fingerName('1'), null);
  for (const c of Object.keys(FINGERS)) assert.match(fingerName(c), /^(left|right) /);
});

test('home keys: one per finger, index fingers on F and J', () => {
  assert.equal(HOME_KEYS.li, 'F');
  assert.equal(HOME_KEYS.ri, 'J');
  assert.equal(Object.keys(HOME_KEYS).length, 8);
});

test('fingerHint tells which finger and whether to reach', () => {
  assert.equal(fingerHint('F'), 'F: left index finger (home key)');
  assert.equal(fingerHint('E'), 'E: left middle finger, reach up');
  assert.equal(fingerHint('C'), 'C: left middle finger, reach down');
  assert.equal(fingerHint('G'), 'G: left index finger, reach sideways');
  assert.equal(fingerHint(null), null);
});

test('hand demo: rests first, then presses each letter in turn, then loops', () => {
  assert.equal(demoFrame(0).press, null);
  const first = demoFrame(HAND_DEMO.restMs + 10);
  assert.equal(first.press, HAND_DEMO.word[0]);
  assert.ok(first.reach > 0 && first.reach <= 1);
  const second = demoFrame(HAND_DEMO.restMs + HAND_DEMO.stepMs + 10);
  assert.equal(second.press, HAND_DEMO.word[1]);
  const loop = HAND_DEMO.restMs + HAND_DEMO.word.length * HAND_DEMO.stepMs;
  assert.equal(demoFrame(loop + 5).press, null);
});

test('streak callouts appear only on milestones', () => {
  assert.equal(streakCallout(4), null);
  assert.equal(streakCallout(10), 'Nice!');
  assert.equal(streakCallout(11), null);
  assert.ok(streakCallout(25));
  assert.ok(streakCallout(50));
  assert.ok(streakCallout(100));
});

test('flow: menu <-> howto, and howto can hand off to the lesson map or a lesson intro', () => {
  const f = createFlow();
  f.send('howto');
  assert.equal(f.state, 'howto');
  f.send('back');
  assert.equal(f.state, 'menu');
  f.send('howto');
  f.send('toLessons');
  assert.equal(f.state, 'lessons');
  f.send('open');
  f.send('howto');
  assert.equal(f.state, 'howto');
  f.send('toIntro');
  assert.equal(f.state, 'intro');
});

test('menu has three rows that do not overlap; how-to pages draw', () => {
  const r = menuRects();
  assert.equal(r.length, 3);
  for (let i = 1; i < r.length; i++) assert.ok(r[i].y >= r[i - 1].y + r[i - 1].h);
  const ctx = new Proxy({ calls: [] }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? (...a) => { t.calls.push(k); return { width: 10 }; } : undefined), set: (t, k, v) => ((t[k] = v), true) });
  drawMenu(ctx, 0, { index: 2, modeName: 'Normal', stars: 0, hover: -1 });
  assert.ok(HOWTO_PAGES.length >= 2);
  for (let p = 0; p < HOWTO_PAGES.length; p++) for (const t of [0, 1500, 4000]) drawHowTo(ctx, p, t);
  assert.ok(ctx.calls.includes('fillText'));
});
