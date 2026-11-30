import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/core/rng.js';
import { spawnPosition } from '../src/game/spawner.js';
import { CONFIG } from '../src/config.js';

test('createRng is deterministic for a seed and differs between seeds', () => {
  const a = createRng(7);
  const b = createRng(7);
  const seqA = Array.from({ length: 20 }, () => a());
  const seqB = Array.from({ length: 20 }, () => b());
  assert.deepEqual(seqA, seqB);
  assert.ok(seqA.every((n) => n >= 0 && n < 1));
  const c = createRng(8);
  assert.notDeepEqual(seqA, Array.from({ length: 20 }, () => c()));
});

test('spawnPosition places zombies exactly spawnRadius from the turret at any angle', () => {
  const quadrants = new Set();
  for (let seed = 1; seed <= 500; seed++) {
    const p = spawnPosition(createRng(seed), CONFIG.turret, CONFIG.spawnRadius);
    const dx = p.x - CONFIG.turret.x;
    const dy = p.y - CONFIG.turret.y;
    assert.ok(Math.abs(Math.hypot(dx, dy) - CONFIG.spawnRadius) < 1e-6);
    quadrants.add(`${dx >= 0}${dy >= 0}`);
  }
  assert.equal(quadrants.size, 4);
});
