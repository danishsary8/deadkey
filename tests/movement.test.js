import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepZombies, speedFor } from '../src/game/movement.js';
import { createState } from '../src/game/state.js';
import { CONFIG } from '../src/config.js';

const T = CONFIG.turret;
function zombieAt(state, distance, extra = {}) {
  const z = { id: state.nextId++, word: 'BRAIN', x: T.x + distance, y: T.y, vx: 0, vy: 0, type: 'walker', knockback: 0, ...extra };
  state.zombies.push(z);
  return z;
}

test('a zombie outside the breach line moves toward the turret by speed * dt', () => {
  const s = createState();
  const z = zombieAt(s, 400);
  const dt = 0.5;
  stepZombies(s, dt);
  const d = Math.hypot(z.x - T.x, z.y - T.y);
  assert.ok(Math.abs(d - (400 - speedFor('walker') * dt)) < 1e-6);
});

test('a zombie crossing the breach line costs one perimeter point and is removed', () => {
  const s = createState();
  const z = zombieAt(s, CONFIG.breachRadius - 1);
  const r = stepZombies(s, 1 / 60);
  assert.deepEqual(r.breached, [z.id]);
  assert.equal(s.perimeter, 9);
  assert.equal(s.zombies.length, 0);
});

test('perimeter never goes below zero', () => {
  const s = createState();
  s.perimeter = 0;
  zombieAt(s, 250);
  stepZombies(s, 1 / 60);
  assert.equal(s.perimeter, 0);
});

test('knockback pushes a zombie outward and fully decays within knockbackDecayMs', () => {
  const s = createState();
  const z = zombieAt(s, 500, { knockback: 18 });
  const speed = speedFor('walker');
  const steps = Math.ceil(CONFIG.knockbackDecayMs / (1000 / 60));
  let maxD = 0;
  const before = Math.hypot(z.x - T.x, z.y - T.y);
  stepZombies(s, 1 / 60);
  const afterOne = Math.hypot(z.x - T.x, z.y - T.y);
  assert.ok(afterOne > before - speed / 60, 'first step moves outward relative to plain walking');
  for (let i = 1; i < steps; i++) {
    stepZombies(s, 1 / 60);
    maxD = Math.max(maxD, Math.hypot(z.x - T.x, z.y - T.y));
  }
  assert.equal(z.knockback, 0);
});

test('speeds: runner is at least 1.8x walker and brute at most half of walker', () => {
  assert.ok(speedFor('runner') >= 1.8 * speedFor('walker'));
  assert.ok(speedFor('brute') <= 0.5 * speedFor('walker'));
  assert.equal(speedFor('bomber'), speedFor('walker'));
});
