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

test('spawnPosition enters at the right edge in a lane, and reaches every lane', () => {
  const lanes = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const p = spawnPosition(createRng(seed));
    assert.equal(p.x, CONFIG.spawnX);
    assert.ok(CONFIG.laneYs.includes(p.y));
    lanes.add(p.y);
  }
  assert.equal(lanes.size, CONFIG.laneYs.length);
});

test('spawnPosition skips a lane whose last zombie is still at the entrance', () => {
  const busy = { x: CONFIG.spawnX, y: CONFIG.laneYs[2] };
  for (let seed = 1; seed <= 100; seed++) assert.notEqual(spawnPosition(createRng(seed), [busy]).y, CONFIG.laneYs[2]);
});

test('while a boss is alive, new zombies avoid its lane and the lanes next to it', () => {
  const boss = { type: 'boss', x: 900, y: CONFIG.laneYs[2] };
  for (let seed = 1; seed <= 60; seed++) {
    const y = spawnPosition(createRng(seed), [boss]).y;
    assert.ok([CONFIG.laneYs[0], CONFIG.laneYs[4]].includes(y), `seed ${seed}: ${y}`);
  }
});
