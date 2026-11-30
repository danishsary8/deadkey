import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENEMY_TYPES, explodeBomber } from '../src/game/enemies.js';
import { createState, applyKey } from '../src/game/state.js';
import { CONFIG } from '../src/config.js';

function z(id, word, x, y, type = 'walker') {
  return { id, word, x, y, vx: 0, vy: 0, type, knockback: 0 };
}

test('enemy type table matches the spec', () => {
  assert.deepEqual(ENEMY_TYPES.walker.wordLen, [4, 6]);
  assert.deepEqual(ENEMY_TYPES.runner.wordLen, [3, 4]);
  assert.deepEqual(ENEMY_TYPES.brute.wordLen, [8, 12]);
  assert.deepEqual(ENEMY_TYPES.bomber.wordLen, [5, 6]);
  // was 1.8x in the spec; lowered to 1.6x after simulated human play showed runners caused most unfair breaches
  assert.ok(ENEMY_TYPES.runner.speed >= 1.5 * ENEMY_TYPES.walker.speed);
  assert.ok(ENEMY_TYPES.brute.speed <= 0.5 * ENEMY_TYPES.walker.speed);
  assert.equal(ENEMY_TYPES.bomber.speed, ENEMY_TYPES.walker.speed);
  assert.equal(ENEMY_TYPES.brute.knockbackResist, 0.8);
  assert.equal(ENEMY_TYPES.walker.knockbackResist, 0);
});

test('explodeBomber removes the bomber and zombies inside the blast radius only', () => {
  const s = createState();
  s.zombies.push(z(1, 'BLAST', 500, 300, 'bomber'), z(2, 'NEAR', 600, 300), z(3, 'FAR', 700, 300));
  const removed = explodeBomber(s, 1);
  assert.deepEqual(removed.sort(), [1, 2]);
  assert.deepEqual(s.zombies.map((q) => q.id), [3]);
  assert.ok(s.score > 0);
  assert.equal(CONFIG.bomberRadius, 140);
});

test('completing a bomber word through applyKey triggers the explosion', () => {
  const s = createState();
  s.zombies.push(z(1, 'BOOM', 500, 300, 'bomber'), z(2, 'DEAD', 560, 300), z(3, 'FLESH', 900, 300));
  let r;
  for (const k of ['B', 'O', 'O', 'M']) r = applyKey(s, k, 0);
  assert.equal(r.kind, 'kill');
  assert.deepEqual(s.zombies.map((q) => q.id), [3]);
  assert.equal(s.buffer, '');
  assert.equal(s.combo, 1);
});

test('a brute is knocked back less than a walker by the same hit', () => {
  const s = createState();
  s.zombies.push(z(1, 'TRAINS', 400, 100, 'walker'), z(2, 'TRAPPED', 450, 100, 'brute'));
  applyKey(s, 'T', 0);
  const walker = s.zombies.find((q) => q.id === 1);
  const brute = s.zombies.find((q) => q.id === 2);
  assert.ok(walker.knockback > 0);
  assert.ok(brute.knockback > 0 && brute.knockback < walker.knockback);
});
