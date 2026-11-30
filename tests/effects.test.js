import test from 'node:test';
import assert from 'node:assert/strict';
import { stepParticles, shakeOffset, decayTrauma, ladderFrequency, spawnBurst } from '../src/render/effects.js';
import { createRng } from '../src/core/rng.js';
import { CONFIG } from '../src/config.js';

test('stepParticles removes particles older than their life and moves the rest', () => {
  const ps = [
    { x: 0, y: 0, vx: 100, vy: 0, age: 0, life: 0.5 },
    { x: 0, y: 0, vx: 0, vy: 0, age: 0.45, life: 0.5 },
  ];
  const out = stepParticles(ps, 0.1);
  assert.equal(out.length, 1);
  assert.ok(out[0].x > 0);
});

test('shakeOffset is zero at zero trauma and never exceeds maxShakePx', () => {
  assert.deepEqual(shakeOffset(0, 1.234), { x: 0, y: 0 });
  for (let t = 0; t < 5; t += 0.013)
    for (const trauma of [0.1, 0.5, 1, 3]) {
      const o = shakeOffset(trauma, t);
      assert.ok(Math.hypot(o.x, o.y) <= CONFIG.maxShakePx + 1e-9);
    }
});

test('decayTrauma reaches 0 and never goes negative', () => {
  let t = 1;
  for (let i = 0; i < 500; i++) {
    t = decayTrauma(t, 0.016);
    assert.ok(t >= 0);
  }
  assert.equal(t, 0);
});

test('ladderFrequency rises with index and caps at 1760 Hz', () => {
  assert.ok(ladderFrequency(0) < ladderFrequency(5));
  assert.equal(ladderFrequency(100), 1760);
});

test('spawnBurst makes n particles with positive life', () => {
  const ps = spawnBurst(createRng(1), 10, 20, '#fff', 12, 200);
  assert.equal(ps.length, 12);
  assert.ok(ps.every((p) => p.life > 0 && p.x === 10 && p.y === 20));
});
