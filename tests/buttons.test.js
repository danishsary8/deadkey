import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { buttonsFor, buttonAt, drawButtons } from '../src/render/buttons.js';
import { createFlow } from '../src/game/flow.js';

const SCREENS = {
  menu: { muted: false, shake: true },
  settings: {},
  armory: {},
  scores: {},
  name: {},
  progress: {},
  modes: { modeName: 'Normal' },
  lessons: { lessonNumber: 3, lessonOpen: true },
  howto: { page: 0, pages: 2 },
  intro: {},
  lessonResult: { hasNext: true },
  playing: {},
  paused: { lesson: false, muted: true, shake: true },
  report: {},
};

test('every screen except the upgrade cards has buttons, inside the canvas, never overlapping', () => {
  for (const [name, info] of Object.entries(SCREENS)) {
    const bs = buttonsFor(name, info);
    assert.ok(bs.length > 0, name);
    assert.equal(new Set(bs.map((b) => b.id)).size, bs.length, `${name}: unique ids`);
    for (const b of bs) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= CONFIG.width && b.y + b.h <= CONFIG.height, `${name}.${b.id} inside`);
      assert.ok(b.label, `${name}.${b.id} label`);
    }
    for (let i = 0; i < bs.length; i++)
      for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i];
        const c = bs[j];
        const apart = a.x + a.w <= c.x || c.x + c.w <= a.x || a.y + a.h <= c.y || c.y + c.h <= a.y;
        assert.ok(apart, `${name}: ${a.id} overlaps ${c.id}`);
      }
  }
});

test('every sub-screen has a way back or out', () => {
  const out = { scores: 'back', name: 'back', armory: 'back', progress: 'back', settings: 'back', modes: 'back', lessons: 'back', howto: 'back', intro: 'back', lessonResult: 'lessons', paused: 'quit', report: 'menu', playing: 'pause' };
  for (const [name, id] of Object.entries(out)) assert.ok(buttonsFor(name, SCREENS[name]).some((b) => b.id === id), `${name} has ${id}`);
});

test('how-to: Previous only after page 1, last page says Start', () => {
  assert.ok(!buttonsFor('howto', { page: 0, pages: 2 }).some((b) => b.id === 'prev'));
  const last = buttonsFor('howto', { page: 1, pages: 2 });
  assert.ok(last.some((b) => b.id === 'prev'));
  assert.match(last.find((b) => b.id === 'next').label, /Start/);
});

test('pause menu: in a lesson the way out is the lesson map', () => {
  const bs = buttonsFor('paused', { lesson: true });
  assert.ok(bs.some((b) => b.id === 'quit' && /lesson/i.test(b.label)));
  assert.ok(bs.some((b) => b.id === 'resume'));
  assert.ok(bs.some((b) => b.id === 'restart'));
});

test('buttonAt finds the button under a point and skips disabled ones', () => {
  const bs = [{ id: 'a', x: 10, y: 10, w: 50, h: 20, label: 'A' }, { id: 'b', x: 100, y: 10, w: 50, h: 20, label: 'B', disabled: true }];
  assert.equal(buttonAt(bs, { x: 20, y: 15 })?.id, 'a');
  assert.equal(buttonAt(bs, { x: 120, y: 15 }), null);
  assert.equal(buttonAt(bs, { x: 80, y: 15 }), null);
});

test('drawButtons draws labels without throwing', () => {
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => (calls.push(k), { width: 10 })), set: (t, k, v) => ((t[k] = v), true) });
  for (const [name, info] of Object.entries(SCREENS)) drawButtons(ctx, buttonsFor(name, info), 'back');
  assert.ok(calls.includes('fillText'));
});

test('flow: pause menu can quit to the menu or the lesson map; report can go to the menu or level chooser', () => {
  const f = createFlow();
  f.send('start');
  f.send('blur');
  f.send('quit');
  assert.equal(f.state, 'menu');
  f.send('learn');
  f.send('open');
  f.send('go');
  f.send('blur');
  f.send('toLessons');
  assert.equal(f.state, 'lessons');
  const g = createFlow();
  g.send('start');
  g.send('over');
  g.send('modes');
  assert.equal(g.state, 'modes');
  g.send('start');
  g.send('over');
  g.send('quit');
  assert.equal(g.state, 'menu');
});
