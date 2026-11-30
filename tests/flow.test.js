import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlow, tickRun } from '../src/game/flow.js';
import { applyKey, createState } from '../src/game/state.js';
import { fireOverdrive } from '../src/game/overdrive.js';
import { stepZombies } from '../src/game/movement.js';
import { CONFIG } from '../src/config.js';

const z = (id, word, x, y) => ({ id, word, x, y, vx: 0, vy: 0, type: 'walker', knockback: 0 });

test('flow: menu -> playing -> paused -> playing -> upgrade -> playing -> report -> playing', () => {
  const f = createFlow();
  assert.equal(f.state, 'menu');
  f.send('start');
  assert.equal(f.state, 'playing');
  f.send('blur');
  assert.equal(f.state, 'paused');
  f.send('focus');
  assert.equal(f.state, 'playing');
  f.send('waveClear');
  assert.equal(f.state, 'upgrade');
  f.send('blur');
  assert.equal(f.state, 'upgrade');
  f.send('picked');
  assert.equal(f.state, 'playing');
  f.send('over');
  assert.equal(f.state, 'report');
  f.send('again');
  assert.equal(f.state, 'playing');
  f.send('focus');
  assert.equal(f.state, 'playing');
});

test('while paused nothing moves and the run clock does not advance', () => {
  const f = createFlow();
  f.send('start');
  const s = createState();
  s.zombies.push(z(1, 'DEAD', 1000, 390));
  f.send('blur');
  for (let i = 0; i < 60; i++) if (tickRun(f, s, 16)) stepZombies(s, 0.016);
  assert.equal(s.zombies[0].x, 1000);
  assert.equal(s.runMs, 0);
  f.send('focus');
  assert.equal(tickRun(f, s, 16), true);
  assert.equal(s.runMs, 16);
});

function typeCorrect(s, n) {
  // type n correct letters, using a fresh long-lived zombie so no kill clears the streak
  s.zombies.length = 0;
  s.zombies.push(z(99, 'A'.repeat(1) + 'BCDEFGHIJKLMNOPQRSTUVWXYZ'.repeat(3), 0, 0));
  const word = s.zombies[0].word;
  for (let i = 0; i < n; i++) applyKey(s, word[i], i * 1000);
}

test('25 correct keys in a row arm overdrive; 24 do not', () => {
  const a = createState();
  typeCorrect(a, 25);
  assert.equal(a.overdriveReady, true);
  const b = createState();
  typeCorrect(b, 24);
  assert.equal(b.overdriveReady, false);
});

test('a typo resets the streak', () => {
  const s = createState();
  typeCorrect(s, 10);
  applyKey(s, '1'.length ? 'Q' : 'Q', 20000);
  assert.equal(s.streak, 0);
});

test('fireOverdrive pushes every zombie out past the breach radius and clears ready', () => {
  const s = createState();
  s.overdriveReady = true;
  s.zombies.push(z(1, 'DEAD', CONFIG.turret.x + 50, CONFIG.turret.y), z(2, 'FISH', CONFIG.turret.x, CONFIG.turret.y));
  fireOverdrive(s);
  for (const q of s.zombies) assert.ok(Math.hypot(q.x - CONFIG.turret.x, q.y - CONFIG.turret.y) >= CONFIG.breachRadius);
  assert.equal(s.overdriveReady, false);
  assert.equal(s.streak, 0);
});

test('Space fires overdrive only when ready, and is never a typo', () => {
  const s = createState();
  s.zombies.push(z(1, 'DEAD', CONFIG.turret.x + 50, CONFIG.turret.y));
  const r = applyKey(s, ' ', 0);
  assert.equal(r.kind, 'ignore');
  assert.equal(s.combo, 0);
  assert.equal(s.stats.total, 0);
  assert.equal(s.jamUntilMs, 0);
  s.overdriveReady = true;
  assert.equal(applyKey(s, ' ', 0).kind, 'overdrive');
  assert.equal(s.overdriveReady, false);
});

test('flow: learn path menu -> lessons -> intro -> playing -> lessonResult -> intro / lessons', () => {
  const f = createFlow();
  for (const [ev, next] of [['learn', 'lessons'], ['open', 'intro'], ['go', 'playing'], ['lessonDone', 'lessonResult'], ['retry', 'intro'], ['back', 'lessons'], ['back', 'menu']]) {
    f.send(ev);
    assert.equal(f.state, next, ev);
  }
  f.send('learn');
  f.send('go'); // not valid from lessons: ignored
  assert.equal(f.state, 'lessons');
});
