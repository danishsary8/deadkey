import test from 'node:test';
import assert from 'node:assert/strict';
import { separate } from '../src/game/separation.js';

test('eight zombies stacked on one point end up at least minDist apart after 60 steps', () => {
  const zs = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, x: 500, y: 300, knockback: 0 }));
  for (let i = 0; i < 60; i++) separate(zs, 30, 1 / 60);
  for (let i = 0; i < zs.length; i++)
    for (let j = i + 1; j < zs.length; j++)
      assert.ok(Math.hypot(zs[i].x - zs[j].x, zs[i].y - zs[j].y) >= 29.5, `pair ${i},${j}`);
});

test('zombies already far apart are not moved', () => {
  const zs = [{ id: 1, x: 0, y: 0 }, { id: 2, x: 200, y: 0 }];
  separate(zs, 30, 1 / 60);
  assert.deepEqual([zs[0].x, zs[1].x], [0, 200]);
});
