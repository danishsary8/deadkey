import { FINGER_COLORS, KEY_ROWS, ROW_OFFSET, fingerOf, homeBumps } from '../core/keyboard.js';
import { drawText } from './pixel.js';

/** Pixel size of the keyboard for a given key width. */
export function keyboardSize(key, gap) {
  return { w: 10 * (key + gap) - gap + 1.5 * (key + gap), h: 3 * (key + gap) - gap };
}

/**
 * Draws a QWERTY guide at (x, y). opts: key/gap (px), allowed (Set or null = all keys in play),
 * focus (Set of keys being taught: tinted by finger), main (letter to press now, amber),
 * others (letters other zombies need, outlined).
 */
export function drawKeyboard(ctx, x, y, { key = 38, gap = 6, allowed = null, focus = new Set(), main = null, others = [] } = {}) {
  const otherSet = new Set(others);
  KEY_ROWS.forEach((row, r) => {
    [...row].forEach((c, i) => {
      if (c === '.') return; // not a letter key on this layout
      const kx = Math.round(x + (i + ROW_OFFSET[r]) * (key + gap));
      const ky = Math.round(y + r * (key + gap));
      const inPlay = !allowed || allowed.has(c);
      const isMain = c === main;
      const isFocus = focus.has(c);
      const tint = FINGER_COLORS[fingerOf(c)];
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(kx, ky, key, key, 7);
      else ctx.rect(kx, ky, key, key);
      ctx.fillStyle = isMain ? '#ffb020' : isFocus ? '#14213a' : inPlay ? '#111a2c' : '#0c121e';
      ctx.fill();
      ctx.lineWidth = isMain || isFocus || otherSet.has(c) ? 2 : 1;
      ctx.strokeStyle = isMain ? '#ffd37a' : otherSet.has(c) ? '#22e6ff' : isFocus ? tint : inPlay ? '#2a3a5c' : '#182236';
      ctx.stroke();
      drawText(ctx, c, kx + key / 2, ky + key / 2, {
        s: key >= 46 ? 3.2 : 2.6,
        color: isMain ? '#0a0e17' : isFocus ? tint : inPlay ? '#c9d6ea' : '#3a4660',
        align: 'center',
        baseline: 'middle',
      });
      if (homeBumps().includes(c)) {
        ctx.fillStyle = isMain ? '#0a0e17' : '#5b6b8c';
        ctx.fillRect(kx + key / 2 - 6, ky + key - 7, 12, 2);
      }
    });
  });
}

/** A five-point star centred at (cx, cy). */
export function drawStar(ctx, cx, cy, r, filled, color = '#ffc933') {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    ctx[i === 0 ? 'moveTo' : 'lineTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.strokeStyle = '#34425f';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
