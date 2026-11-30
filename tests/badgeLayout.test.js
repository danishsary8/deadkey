import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutBadges } from '../src/render/badgeLayout.js';

const overlap = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

test('eight badges at nearly the same spot end with zero pairwise overlap', () => {
  const items = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, x: 400 + i, y: 200 + (i % 2), w: 90, h: 30 }));
  const pos = layoutBadges(items);
  const placed = items.map((it) => ({ ...it, ...pos.get(it.id) }));
  for (let i = 0; i < placed.length; i++)
    for (let j = i + 1; j < placed.length; j++) assert.equal(overlap(placed[i], placed[j]), false, `pair ${i},${j}`);
});

test('a lone badge keeps its preferred position', () => {
  const pos = layoutBadges([{ id: 7, x: 123, y: 456, w: 90, h: 30 }]);
  assert.deepEqual(pos.get(7), { x: 123, y: 456 });
});

import { clampToField } from '../src/render/badgeLayout.js';

test('clampToField keeps a badge fully inside the field (edge indicator for off-screen zombies)', () => {
  const field = { left: 16, right: 1264, top: 96, bottom: 548 };
  const a = clampToField({ id: 1, x: -300, y: -50, w: 100, h: 30 }, field);
  assert.deepEqual([a.x, a.y], [66, 111]);
  const b = clampToField({ id: 2, x: 5000, y: 9000, w: 100, h: 30 }, field);
  assert.deepEqual([b.x, b.y], [1214, 533]);
  const c = clampToField({ id: 3, x: 600, y: 300, w: 100, h: 30 }, field);
  assert.deepEqual([c.x, c.y], [600, 300]);
});
