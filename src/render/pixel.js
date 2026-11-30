// Pixel-art drawing tools built in code: a 5x7 bitmap font, hard-edged panels and a sprite blitter.
// No font files or images; everything is rectangles, so it is crisp at any scale.

const GLYPHS = {
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#',
  B: '####.|#...#|#...#|####.|#...#|#...#|####.',
  C: '.###.|#...#|#....|#....|#....|#...#|.###.',
  D: '###..|#..#.|#...#|#...#|#...#|#..#.|###..',
  E: '#####|#....|#....|####.|#....|#....|#####',
  F: '#####|#....|#....|####.|#....|#....|#....',
  G: '.###.|#...#|#....|#.###|#...#|#...#|.###.',
  H: '#...#|#...#|#...#|#####|#...#|#...#|#...#',
  I: '.###.|..#..|..#..|..#..|..#..|..#..|.###.',
  J: '..###|...#.|...#.|...#.|...#.|#..#.|.##..',
  K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#',
  L: '#....|#....|#....|#....|#....|#....|#####',
  M: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#',
  N: '#...#|##..#|#.#.#|#..##|#...#|#...#|#...#',
  O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
  P: '####.|#...#|#...#|####.|#....|#....|#....',
  Q: '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#',
  R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  S: '.####|#....|#....|.###.|....#|....#|####.',
  T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.',
  V: '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
  W: '#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#',
  X: '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  Y: '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..',
  Z: '#####|....#|...#.|..#..|.#...|#....|#####',
  0: '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.',
  1: '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
  2: '.###.|#...#|....#|...#.|..#..|.#...|#####',
  3: '####.|....#|....#|.###.|....#|....#|####.',
  4: '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.',
  5: '#####|#....|####.|....#|....#|#...#|.###.',
  6: '.###.|#....|#....|####.|#...#|#...#|.###.',
  7: '#####|....#|...#.|..#..|.#...|.#...|.#...',
  8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.',
  9: '.###.|#...#|#...#|.####|....#|....#|.###.',
  '.': '.....|.....|.....|.....|.....|.##..|.##..',
  ',': '.....|.....|.....|.....|.##..|..#..|.#...',
  ':': '.....|.##..|.##..|.....|.##..|.##..|.....',
  '!': '..#..|..#..|..#..|..#..|..#..|.....|..#..',
  '?': '.###.|#...#|....#|...#.|..#..|.....|..#..',
  '-': '.....|.....|.....|#####|.....|.....|.....',
  '+': '.....|..#..|..#..|#####|..#..|..#..|.....',
  '%': '##..#|##.#.|...#.|..#..|.#...|.#.##|#..##',
  '/': '....#|....#|...#.|..#..|.#...|#....|#....',
  "'": '..#..|..#..|.#...|.....|.....|.....|.....',
  _: '.....|.....|.....|.....|.....|.....|#####',
  '>': '#....|.#...|..#..|...#.|..#..|.#...|#....',
  '<': '....#|...#.|..#..|.#...|..#..|...#.|....#',
  '(': '...#.|..#..|.#...|.#...|.#...|..#..|...#.',
  ')': '.#...|..#..|...#.|...#.|...#.|..#..|.#...',
  '=': '.....|#####|.....|#####|.....|.....|.....',
  '*': '.....|#.#.#|.###.|#####|.###.|#.#.#|.....',
  ' ': '.....|.....|.....|.....|.....|.....|.....',
};

const ADVANCE = 6; // 5 columns + 1 spacing
const ROWS = Object.fromEntries(Object.entries(GLYPHS).map(([k, v]) => [k, v.split('|')]));

/** Width in screen px of `text` at pixel scale s. */
export function textWidth(text, s) {
  return text.length === 0 ? 0 : (text.length * ADVANCE - 1) * s;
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

function paintText(ctx, text, x, y, s, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < text.length; i++) {
    const rows = ROWS[text[i]] ?? ROWS['?'];
    const gx = x + i * ADVANCE * s;
    for (let r = 0; r < 7; r++) {
      const row = rows[r];
      for (let c = 0; c < 5; c++) if (row[c] === '#') ctx.fillRect(gx + c * s, y + r * s, s, s);
    }
  }
}

/**
 * Draws bitmap text. opts: s (pixel scale, default 2), color, align 'left'|'center'|'right',
 * baseline 'top'|'middle', shadow (colour for a hard drop shadow).
 */
export function drawText(ctx, text, x, y, opts = {}) {
  const { s = 2, color = '#e8f1ff', align = 'left', baseline = 'top', shadow = null } = opts;
  const t = String(text).toUpperCase();
  if (t.length === 0) return; // a zero-width canvas would make drawImage throw
  const w = textWidth(t, s);
  const h = 7 * s;
  let left = x;
  if (align === 'center') left = x - w / 2;
  else if (align === 'right') left = x - w;
  const top = baseline === 'middle' ? y - h / 2 : y;
  left = Math.round(left);
  const topR = Math.round(top);
  if (shadow) paintText(ctx, t, left + s, topR + s, s, shadow);
  const key = `${s}|${color}|${t}`;
  let img = cache.get(key);
  if (img === undefined) {
    const c = makeCanvas(w, h);
    if (c) {
      paintText(c.getContext('2d'), t, 0, 0, s, color);
      img = c;
    } else img = null;
    if (cache.size > CACHE_MAX) cache.clear();
    cache.set(key, img);
  }
  if (img) ctx.drawImage(img, left, topR);
  else paintText(ctx, t, left, topR, s, color);
}

/** A hard-edged panel with notched corners and a drop shadow. */
export function pixelPanel(ctx, x, y, w, h, { fill = '#0b1324', border = '#22e6ff', shadow = 'rgba(0,0,0,0.45)', u = 3 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillRect(x + u, y + u, w, h);
  }
  ctx.fillStyle = border;
  ctx.fillRect(x + u, y, w - 2 * u, h);
  ctx.fillRect(x, y + u, w, h - 2 * u);
  ctx.fillStyle = fill;
  ctx.fillRect(x + u, y + u, w - 2 * u, h - 2 * u);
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
