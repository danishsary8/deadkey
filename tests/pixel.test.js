import test from 'node:test';
import assert from 'node:assert/strict';
import { drawText, textWidth, pixelPanel, drawSprite } from '../src/render/pixel.js';

function fakeCtx() {
  const calls = [];
  const target = { calls };
  return new Proxy(target, {
    get(t, p) {
      if (p in t) return t[p];
      return (...a) => calls.push([p, ...a]);
    },
    set(t, p, v) {
      t[p] = v;
      return true;
    },
  });
}

test('textWidth is zero for empty text and grows with length and scale', () => {
  assert.equal(textWidth('', 3), 0);
  assert.ok(textWidth('AB', 3) > textWidth('A', 3));
  assert.ok(textWidth('AB', 4) > textWidth('AB', 2));
});

test('drawText fills the given text once, in the given colour, with a clean font', () => {
  const ctx = fakeCtx();
  drawText(ctx, 'Wave 1 ~ ok!', 10, 10, { s: 3, color: '#abcdef' });
  const t = ctx.calls.filter((c) => c[0] === 'fillText');
  assert.equal(t.length, 1);
  assert.equal(t[0][1], 'Wave 1 ~ ok!');
  assert.match(ctx.font, /sans-serif/);
});

test('drawText with a shadow draws the text twice', () => {
  const ctx = fakeCtx();
  drawText(ctx, 'HI', 0, 0, { s: 3, shadow: '#000' });
  assert.equal(ctx.calls.filter((c) => c[0] === 'fillText').length, 2);
});

test('pixelPanel is flat by default and adds a shadow only when asked; drawSprite flips', () => {
  const a = fakeCtx();
  pixelPanel(a, 0, 0, 100, 40, {});
  assert.equal(a.calls.filter((c) => c[0] === 'fill').length, 1);
  const b = fakeCtx();
  pixelPanel(b, 0, 0, 100, 40, { shadow: 'rgba(0,0,0,0.3)' });
  assert.equal(b.calls.filter((c) => c[0] === 'fill').length, 2);
  const l = fakeCtx();
  const r = fakeCtx();
  drawSprite(l, ['k.'], { k: '#000' }, 10, 10, 2, {});
  drawSprite(r, ['k.'], { k: '#000' }, 10, 10, 2, { flip: true });
  const xl = l.calls.find((c) => c[0] === 'fillRect')[1];
  const xr = r.calls.find((c) => c[0] === 'fillRect')[1];
  assert.ok(xr > xl);
});

test('drawText with empty text draws nothing and does not throw', () => {
  const calls = [];
  const ctx = new Proxy({}, { get: () => (...a) => calls.push(a), set: () => true });
  drawText(ctx, '', 10, 10, { s: 3 });
  assert.equal(calls.length, 0);
});
