import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepZombies, speedFor } from '../src/game/movement.js';
import { createState } from '../src/game/state.js';
import { CONFIG } from '../src/config.js';

const LANE = CONFIG.laneYs[2];
function zombieAt(state, x, extra = {}) {
  const z = { id: state.nextId++, word: 'BRAIN', x, y: LANE, vx: 0, vy: 0, type: 'walker', knockback: 0, ...extra };
  state.zombies.push(z);
  return z;
}

test('a zombie walks left along its lane by speed * scale * dt', () => {
  const s = createState();
  const z = zombieAt(s, 900);
  stepZombies(s, 0.5);
  assert.ok(Math.abs(z.x - (900 - speedFor('walker') * CONFIG.laneSpeedScale * 0.5)) < 1e-6);
  assert.equal(z.y, LANE);
});

test('a zombie that reaches the wall costs one perimeter point and is removed', () => {
  const s = createState();
  const z = zombieAt(s, CONFIG.breachX + 1);
  const r = stepZombies(s, 1 / 60);
  assert.deepEqual(r.breached, [z.id]);
  assert.equal(s.perimeter, 9);
  assert.equal(s.zombies.length, 0);
});

test('a zombie knocked off its lane settles back into it', () => {
  const s = createState();
  const z = zombieAt(s, 900);
  z.y = LANE + 30;
  for (let i = 0; i < 60; i++) stepZombies(s, 1 / 60);
  assert.ok(Math.abs(z.y - LANE) < 1);
});

test('perimeter never goes below zero', () => {
  const s = createState();
  s.perimeter = 0;
  zombieAt(s, CONFIG.breachX + 1);
  stepZombies(s, 1 / 60);
  assert.equal(s.perimeter, 0);
});

test('knockback pushes a zombie outward and fully decays within knockbackDecayMs', () => {
  const s = createState();
  const z = zombieAt(s, 900, { knockback: 18 });
  const speed = speedFor('walker');
  const steps = Math.ceil(CONFIG.knockbackDecayMs / (1000 / 60));
  const before = z.x;
  stepZombies(s, 1 / 60);
  assert.ok(z.x > before - (speed * CONFIG.laneSpeedScale) / 60, 'first step is pushed back relative to plain walking');
  for (let i = 1; i < steps; i++) stepZombies(s, 1 / 60);
  assert.equal(z.knockback, 0);
});

test('speeds: runner is at least 1.8x walker and brute at most half of walker', () => {
  assert.ok(speedFor('runner') >= 1.8 * speedFor('walker'));
  assert.ok(speedFor('brute') <= 0.5 * speedFor('walker'));
  assert.equal(speedFor('bomber'), speedFor('walker'));
});
