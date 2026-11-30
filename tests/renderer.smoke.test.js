import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawFrame } from '../src/render/renderer.js';
import { createState, applyKey } from '../src/game/state.js';

// A canvas stand-in that records every call and accepts any property.
function fakeCtx() {
  const calls = [];
  const target = { calls, measureText: (t) => ({ width: t.length * 10 }) };
  return new Proxy(target, {
    get(t, prop) {
      if (prop in t) return t[prop];
      return (...args) => {
        calls.push(prop);
      };
    },
    set() {
      return true;
    },
  });
}

function stateWithFamily() {
  const s = createState();
  ['TRAIN', 'TRAP', 'TRASH', 'BRAIN'].forEach((word, i) => {
    s.zombies.push({ id: i + 1, word, x: 300 + i * 120, y: 200, vx: 0, vy: 0, type: 'walker', knockback: 0 });
  });
  return s;
}

test('drawFrame draws an empty scene without throwing', () => {
  const ctx = fakeCtx();
  drawFrame(ctx, createState(), 0);
  assert.ok(ctx.calls.length > 0);
});

test('drawFrame draws one laser per lit zombie after a shared prefix is typed', () => {
  const s = stateWithFamily();
  for (const k of ['T', 'R', 'A']) applyKey(s, k, 0);
  const idle = fakeCtx();
  drawFrame(idle, stateWithFamily(), 0);
  const lit = fakeCtx();
  drawFrame(lit, s, 0);
  const lineTos = (c) => c.calls.filter((n) => n === 'lineTo').length;
  assert.equal(lineTos(lit) - lineTos(idle), 3);
});

test('drawFrame survives the jam state', () => {
  const s = stateWithFamily();
  applyKey(s, 'X', 0);
  drawFrame(fakeCtx(), s, 100);
});
