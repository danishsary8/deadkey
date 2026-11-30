import { CONFIG } from '../config.js';

let layer;

function paint(ctx) {
  ctx.fillStyle = '#0b1019';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  // five lanes as soft alternating bands, so each zombie clearly walks in its own row
  const gap = CONFIG.laneYs[1] - CONFIG.laneYs[0];
  CONFIG.laneYs.forEach((ly, i) => {
    ctx.fillStyle = i % 2 === 0 ? '#0c1321' : '#0a101c';
    ctx.fillRect(0, ly - gap / 2, CONFIG.width, gap);
  });
  ctx.fillStyle = 'rgba(34,230,255,0.035)'; // the soldier's side, barely tinted
  ctx.fillRect(0, CONFIG.laneYs[0] - gap / 2, CONFIG.breachX, gap * CONFIG.laneYs.length);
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
