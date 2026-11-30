import { CONFIG } from '../config.js';

const T = 40;
let layer;

function hash(a, b) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function paint(ctx) {
  ctx.fillStyle = '#0a0e17';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  for (let ty = 0; ty < CONFIG.height / T; ty++) {
    for (let tx = 0; tx < CONFIG.width / T; tx++) {
      const x = tx * T;
      const y = ty * T;
      ctx.fillStyle = (tx + ty) % 2 ? '#0d1220' : '#0b101c';
      ctx.fillRect(x, y, T, T);
      const r = hash(tx, ty);
      if (r < 0.16) {
        // cracks and rubble
        ctx.fillStyle = '#141b2e';
        ctx.fillRect(x + 8 + Math.floor(r * 100) % 16, y + 10, 8, 4);
        ctx.fillRect(x + 12, y + 14, 4, 8);
      } else if (r < 0.24) {
        // grass tuft
        ctx.fillStyle = '#12261f';
        ctx.fillRect(x + 14, y + 20, 4, 8);
        ctx.fillRect(x + 20, y + 24, 4, 4);
        ctx.fillRect(x + 10, y + 24, 4, 4);
      }
    }
  }
}

/** Draws the tiled pixel ground; cached to an offscreen canvas where one exists. */
export function drawGround(ctx) {
  if (layer === undefined) {
    layer = null;
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = CONFIG.width;
      c.height = CONFIG.height;
      paint(c.getContext('2d'));
      layer = c;
    }
  }
  if (layer) ctx.drawImage(layer, 0, 0);
  else paint(ctx);
}
