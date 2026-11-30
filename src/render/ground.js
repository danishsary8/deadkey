import { CONFIG } from '../config.js';

let layer;

function paint(ctx) {
  ctx.fillStyle = '#0b1019';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.fillStyle = '#10182a'; // faint grid: keeps the field calm so words stand out
  for (let x = 0; x < CONFIG.width; x += 80) ctx.fillRect(x, 0, 1, CONFIG.height);
  for (let y = 0; y < CONFIG.height; y += 80) ctx.fillRect(0, y, CONFIG.width, 1);
}

/** Draws the plain dark ground; cached to an offscreen canvas where one exists. */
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
