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
    set() {
      return true;
    },
  });
}

test('textWidth is 6 columns per char minus the trailing gap, scaled', () => {
  assert.equal(textWidth('', 3), 0);
  assert.equal(textWidth('AB', 2), (2 * 6 - 1) * 2);
});

test('drawText draws only fillRects of size s, never throws on unknown characters', () => {
  const ctx = fakeCtx();
  drawText(ctx, 'Wave 1 ~ ok!', 10, 10, { s: 3 });
  const rects = ctx.calls.filter((c) => c[0] === 'fillRect');
  assert.ok(rects.length > 20);
  assert.ok(rects.every((c) => c[3] === 5 && c[4] === 5)); // bold adds 2px to each 3px cell
});

test('drawText with bold off and no outline draws exact s-sized cells', () => {
  const ctx = fakeCtx();
  drawText(ctx, 'HI', 0, 0, { s: 3, bold: false, outline: null });
  const rects = ctx.calls.filter((c) => c[0] === 'fillRect');
  assert.ok(rects.length > 5);
  assert.ok(rects.every((c) => c[3] === 3 && c[4] === 3));
});

test('every glyph row is exactly 5 wide and 7 tall (font table is well-formed)', async () => {
  const src = await import('node:fs').then((fs) => fs.readFileSync(new URL('../src/render/pixel.js', import.meta.url), 'utf8'));
  const table = src.match(/const GLYPHS = \{([\s\S]*?)\n\};/)[1];
  const glyphs = [...table.matchAll(/'([.#|]+)'/g)].map((m) => m[1]).filter((g) => g.includes('|'));
  assert.ok(glyphs.length >= 45);
  for (const g of glyphs) {
    const rows = g.split('|');
    assert.equal(rows.length, 7, g);
    for (const r of rows) assert.equal(r.length, 5, g);
  }
});

test('pixelPanel and drawSprite draw rectangles and flip mirrors the sprite', () => {
  const a = fakeCtx();
  pixelPanel(a, 0, 0, 100, 40, {});
  assert.ok(a.calls.filter((c) => c[0] === 'fillRect').length >= 4);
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
