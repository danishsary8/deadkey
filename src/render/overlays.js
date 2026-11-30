import { CONFIG } from '../config.js';
import { SPRITES, PALETTE } from './sprites.js';
import { drawSprite, drawText } from './pixel.js';

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(6,9,16,${alpha})`;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
}

const ITEM_W = 460;
const ITEM_H = 48;
const LIST_Y = 300;

/** Screen rectangles of the four title-screen choices (for drawing and mouse hits). */
export function menuRects() {
  const x = (CONFIG.width - ITEM_W) / 2;
  return [0, 1, 2, 3].map((i) => ({ x, y: LIST_Y + i * (ITEM_H + 8), w: ITEM_W, h: ITEM_H }));
}

const DIM = '#5f6f8c';
const SOFT = '#8fa0ba';

/**
 * Title screen in a minimal style: a small logo, one line of tagline, four plain-text choices with
 * an accent bar on the selected one, and its description underneath. Nothing else competes for attention.
 */
export function drawMenu(ctx, nowMs, { index, modeName, modeColor = '#ffb020', best = null, stars, hover = -1, daily = null, rank = null }) {
  const W = CONFIG.width;
  ctx.fillStyle = '#080c14';
  ctx.fillRect(0, 0, W, CONFIG.height);

  drawText(ctx, 'deadkey', W / 2, 150, { s: 8, color: '#22e6ff', align: 'center', baseline: 'middle' });
  drawText(ctx, 'learn to type by stopping zombies', W / 2, 214, { s: 2.6, color: DIM, align: 'center', baseline: 'middle' });

  const items = [
    { title: 'learn to type', sub: stars > 0 ? `12 short lessons · ${stars} of 36 stars` : '12 short lessons · start here if you are new' },
    { title: 'survive', sub: best ? `7 difficulty levels · your best here: wave ${best.wave}` : '7 difficulty levels, from chill to hardcore' },
    { title: 'daily challenge', sub: daily?.played ? `today's best ${daily.best} · streak ${daily.streak} day${daily.streak === 1 ? '' : 's'}` : 'same zombies for everyone today · 5 waves and a boss' },
    { title: 'how to play', sub: 'where to put your hands, and the rules · one minute' },
  ];
  const rects = menuRects();
  items.forEach((it, i) => {
    const { x, y, w, h } = rects[i];
    const sel = i === index;
    const hot = sel || i === hover;
    const cy = y + h / 2;
    if (sel) {
      ctx.fillStyle = '#22e6ff';
      ctx.fillRect(x, cy - 14, 4, 28);
    }
    drawText(ctx, it.title, x + 24, cy, { s: 3.6, color: sel ? '#ffffff' : hot ? '#c9d6ea' : DIM, baseline: 'middle' });
    if (i === 1) {
      const label = sel ? `‹ ${modeName.toLowerCase()} ›` : modeName.toLowerCase();
      drawText(ctx, label, x + w, cy, { s: 2.8, color: sel ? modeColor : DIM, align: 'right', baseline: 'middle' });
    }
  });
  drawText(ctx, items[index].sub, W / 2, LIST_Y + 4 * (ITEM_H + 8) + 26, { s: 2.4, color: SOFT, align: 'center', baseline: 'middle' });

  // a lone zombie shuffles along the bottom: the only motion on the screen
  const sp = SPRITES.walker;
  const frame = Math.floor(nowMs / 300) % sp.frames.length;
  const zx = W + 40 - ((nowMs / 30) % (W + 80));
  ctx.globalAlpha = 0.18;
  drawSprite(ctx, sp.frames[frame], PALETTE, zx, 640, 3, { flip: true, id: `menuwalker${frame}` });
  ctx.globalAlpha = 1;

  drawText(ctx, 'up / down  choose     enter  start     left / right  difficulty', W / 2, 676, { s: 2, color: '#44516e', align: 'center' });
  if (rank) drawText(ctx, `rank · ${rank.toLowerCase()}`, 28, 696, { s: 2, color: DIM, baseline: 'middle' });
}

/** Pause screen shown when the window loses focus. */
export function drawPause(ctx) {
  dim(ctx, 0.92);
  const W = CONFIG.width;
  drawText(ctx, 'Paused', W / 2, 150, { s: 9, color: '#e8f1ff', align: 'center', shadow: '#1d2740' });
  drawText(ctx, 'Take a breath. Rest your fingers on the home row.', W / 2, 250, { s: 2.6, color: '#8fa0ba', align: 'center' });
}
