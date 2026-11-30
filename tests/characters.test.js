import test from 'node:test';
import assert from 'node:assert/strict';
import { createCodeSprites } from '../src/render/characters.js';

function fakeCtx() {
  const calls = [];
  const target = { calls, measureText: (t) => ({ width: t.length * 10 }) };
  return new Proxy(target, {
    get(t, prop) {
      if (prop in t) return t[prop];
      return (...a) => {
        calls.push(prop);
      };
    },
    set() {
      return true;
    },
  });
}

for (const kind of ['player', 'walker', 'runner', 'brute', 'bomber']) {
  for (const frame of [0, 1]) {
    for (const [lit, gold] of [[false, false], [true, false], [false, true]]) {
      test(`draw ${kind} frame ${frame} lit=${lit} gold=${gold} runs, pixel rects, balanced save/restore`, () => {
        const ctx = fakeCtx();
        createCodeSprites().draw(ctx, kind, { x: 100, y: 100, facing: 1.2, frame, lit, gold });
        assert.ok(ctx.calls.includes('fillRect'));
        const saves = ctx.calls.filter((c) => c === 'save').length;
        const restores = ctx.calls.filter((c) => c === 'restore').length;
        assert.equal(saves, restores);
      });
    }
  }
}
