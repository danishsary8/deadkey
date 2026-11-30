// UI drawing tools: clean text, flat rounded panels and a pixel-sprite blitter.
// No font files or images. Text uses the player's own system sans-serif (bold) for easy reading.

export const FONT = '"Inter", "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif';
const UNIT = 8.5; // font px per "scale" step, so old layouts keep roughly the same size

const fontFor = (s) => `700 ${Math.round(s * UNIT)}px ${FONT}`;

let measurer;
const widths = new Map();

/** Width in screen px of `text` at scale s. */
export function textWidth(text, s) {
  const t = String(text);
  if (t.length === 0) return 0;
  const size = Math.round(s * UNIT);
  if (measurer === undefined) {
    const c = typeof document === 'undefined' ? null : document.createElement('canvas');
    measurer = c ? c.getContext('2d') : null;
  }
  if (!measurer) return t.length * size * 0.6;
  const key = `${size}|${t}`;
  let w = widths.get(key);
  if (w === undefined) {
    measurer.font = fontFor(s);
    w = measurer.measureText(t).width;
    if (widths.size > 2000) widths.clear();
    widths.set(key, w);
  }
  return w;
}

const cache = new Map();
const CACHE_MAX = 600;

function makeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Draws text. opts: s (scale, default 3), color, align 'left'|'center'|'right',
 * baseline 'top'|'middle', shadow (colour for a soft drop shadow).
 */
export function drawText(ctx, text, x, y, opts = {}) {
  const { s = 3, color = '#e8f1ff', align = 'left', baseline = 'top', shadow = null } = opts;
  const t = String(text);
  if (t.length === 0) return;
  const cy = Math.round(baseline === 'middle' ? y : y + 3.5 * s);
  ctx.font = fontFor(s);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const px = Math.round(x);
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillText(t, px, cy + Math.max(2, Math.round(s * 0.6)));
  }
  ctx.fillStyle = color;
  ctx.fillText(t, px, cy);
}

/** A flat rounded panel with a thin border and a soft drop shadow. */
export function pixelPanel(ctx, x, y, w, h, { fill = '#0d1526', border = '#2a3f66', shadow = 'rgba(0,0,0,0.35)', u = 3 } = {}) {
  const r = Math.min(14, u * 3);
  const path = (px, py) => {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(px, py, w, h, r);
    else ctx.rect(px, py, w, h);
  };
  if (shadow) {
    ctx.fillStyle = shadow;
    path(x, y + 4);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  path(x, y);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  path(x + 1, y + 1);
  ctx.stroke();
}

/**
 * Blits a sprite given as rows of palette characters ('.' = transparent).
 * (cx, cy) is the bottom-centre of the sprite on screen.
 */
export function drawSprite(ctx, rows, palette, cx, cy, ps, { flip = false, id = '' } = {}) {
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const left = Math.round(cx - (w * ps) / 2);
  const top = Math.round(cy - h * ps);
  const key = `spr|${id}|${ps}|${flip}`;
  let img = id ? cache.get(key) : undefined;
  if (id && img === undefined) {
    const c = makeCanvas(w * ps, h * ps);
    img = c ? c : null;
    if (c) blit(c.getContext('2d'), rows, palette, 0, 0, ps, flip, w);
    if (cache.size > CACHE_MAX) cache.clear();
    cache.set(key, img);
  }
  if (img) ctx.drawImage(img, left, top);
  else blit(ctx, rows, palette, left, top, ps, flip, w);
}

function blit(ctx, rows, palette, left, top, ps, flip, w) {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r].padEnd(w, '.');
    for (let c = 0; c < w; c++) {
      const ch = row[flip ? w - 1 - c : c];
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(left + c * ps, top + r * ps, ps, ps);
    }
  }
}
