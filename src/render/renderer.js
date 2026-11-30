import { CONFIG } from '../config.js';

const TYPED = '#39ff88';
const UNTYPED = '#e8f1ff';

function drawBadge(ctx, x, y, word, typedLen) {
  ctx.font = '700 18px "JetBrains Mono", monospace';
  const w = ctx.measureText(word).width + 24;
  const h = 32;
  ctx.fillStyle = 'rgba(10,14,23,0.94)';
  ctx.strokeStyle = typedLen > 0 ? '#22e6ff' : '#3a4a6b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, 16);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const typed = word.slice(0, typedLen);
  const rest = word.slice(typedLen);
  const typedW = ctx.measureText(typed).width;
  const startX = x - ctx.measureText(word).width / 2;
  ctx.fillStyle = TYPED;
  ctx.fillText(typed, startX, y + 1);
  ctx.fillStyle = UNTYPED;
  ctx.fillText(rest, startX + typedW, y + 1);
}

/** Draws the prototype scene: background, turret, and each zombie with its word. */
export function drawFrame(ctx, scene) {
  ctx.fillStyle = '#0a0e17';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  const { x: tx, y: ty } = CONFIG.turret;
  ctx.strokeStyle = 'rgba(255,59,92,0.4)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.arc(tx, ty, CONFIG.breachRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = '#22e6ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(tx, ty, CONFIG.safeRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1b2a44';
  ctx.beginPath();
  ctx.arc(tx, ty, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  for (const z of scene.zombies) {
    ctx.fillStyle = '#3ddc84';
    ctx.beginPath();
    ctx.arc(z.x, z.y, 20, 0, Math.PI * 2);
    ctx.fill();
    drawBadge(ctx, z.x, z.y - 40, z.word, z.typedLen);
  }
}
