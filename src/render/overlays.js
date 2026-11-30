import { CONFIG } from '../config.js';
import { SPRITES, PALETTE } from './sprites.js';
import { drawSprite, drawText, pixelPanel } from './pixel.js';

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(6,9,16,${alpha})`;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
}

const MCW = 330;
const MGAP = 20;

/** Screen rectangles of the difficulty cards (for drawing and mouse hits). */
export function modeCardRects(n) {
  const x0 = (CONFIG.width - (n * MCW + (n - 1) * MGAP)) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (MCW + MGAP), y: 470, w: MCW, h: 90 }));
}

/** Title screen: big pixel logo, a marching zombie line, how-to and the difficulty picker. */
export function drawMenu(ctx, nowMs, modes, selectedId, hover = -1) {
  dim(ctx, 0.97);
  const W = CONFIG.width;
  drawText(ctx, 'DEADKEY', W / 2, 78, { s: 14, color: '#22e6ff', align: 'center', shadow: '#0a3b4a' });
  drawText(ctx, 'TYPE TO SURVIVE', W / 2, 192, { s: 3, color: '#ffb020', align: 'center', shadow: '#4a2e00' });

  // soldier facing a line of zombies, walking in place
  const frame = Math.floor(nowMs / 280) % 2;
  drawSprite(ctx, SPRITES.player.frames[0], PALETTE, W / 2 - 230, 300, 5, { id: 'player0' });
  ['walker', 'runner', 'brute', 'bomber'].forEach((k, i) => {
    const sp = SPRITES[k];
    drawSprite(ctx, sp.frames[frame % sp.frames.length], PALETTE, W / 2 - 100 + i * 110, 300, sp.ps, {
      flip: true,
      id: `${k}${frame % sp.frames.length}`,
    });
  });

  const how = [
    "Type a zombie's word to kill it",
    'Shared first letters hit every match. Your next key picks one',
    'A wrong key breaks your combo and jams your gun',
    '25 keys in a row charges Overdrive. Press Space to fire it',
  ];
  how.forEach((t, i) => drawText(ctx, t, W / 2, 322 + i * 34, { s: 3, color: i === 0 ? '#ffffff' : '#c9d6ea', align: 'center' }));

  const rects = modeCardRects(modes.length);
  modes.forEach((m, i) => {
    const { x, y, w, h } = rects[i];
    const sel = m.id === selectedId;
    const hot = hover === i;
    pixelPanel(ctx, x, y, w, h, { fill: sel ? '#10243e' : hot ? '#0f1a2e' : '#0a1220', border: sel ? '#22e6ff' : hot ? '#ffb020' : '#2a3550' });
    drawText(ctx, `${i + 1} ${m.name}`, x + w / 2, y + 14, { s: 4, color: sel ? '#ffffff' : '#a9b8d0', align: 'center' });
    drawText(ctx, m.blurb, x + w / 2, y + 58, { s: 2, color: sel ? '#c9d6ea' : '#8fa0ba', align: 'center' });
    if (sel) drawText(ctx, '>', x + 14, y + 16, { s: 4, color: '#ffb020' });
  });
  drawText(ctx, 'Click a mode, or use the arrow keys or 1 2 3', W / 2, 580, { s: 2, color: '#8fa0ba', align: 'center' });
  const blink = Math.floor(nowMs / 500) % 2;
  drawText(ctx, 'PRESS ENTER TO START', W / 2, 630, {
    s: 4,
    color: blink ? '#ffb020' : '#ffd37a',
    align: 'center',
    shadow: '#4a2e00',
  });
}

/** Pause screen shown when the window loses focus. */
export function drawPause(ctx) {
  dim(ctx, 0.92);
  const W = CONFIG.width;
  drawText(ctx, 'PAUSED', W / 2, 300, { s: 10, color: '#e8f1ff', align: 'center', shadow: '#1d2740' });
  drawText(ctx, 'Press Enter or click to resume', W / 2, 400, { s: 3, color: '#ffb020', align: 'center' });
}
