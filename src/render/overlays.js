import { CONFIG } from '../config.js';
import { SPRITES, PALETTE } from './sprites.js';
import { drawSprite, drawText, pixelPanel } from './pixel.js';

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(6,9,16,${alpha})`;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
}

const ROW_W = 640;
const ROW_H = 70;

/** Screen rectangles of the two title-screen choices (for drawing and mouse hits). */
export function menuRects() {
  const x = (CONFIG.width - ROW_W) / 2;
  return [
    { x, y: 256, w: ROW_W, h: ROW_H },
    { x, y: 334, w: ROW_W, h: ROW_H },
    { x, y: 412, w: ROW_W, h: ROW_H },
    { x, y: 490, w: ROW_W, h: ROW_H },
  ];
}

/** Title screen: two choices, Learn (guided lessons) and Survive (endless waves, with a difficulty). */
export function drawMenu(ctx, nowMs, { index, modeName, modeColor = '#ffb020', best = null, stars, hover = -1, daily = null, rank = null }) {
  ctx.fillStyle = '#080c14';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  const W = CONFIG.width;
  drawText(ctx, 'DEADKEY', W / 2, 40, { s: 11, color: '#22e6ff', align: 'center' });
  drawText(ctx, 'Learn to type by stopping zombies', W / 2, 138, { s: 3, color: '#b7c4da', align: 'center' });

  const frame = Math.floor(nowMs / 280) % 2;
  const line = ['player', 'walker', 'runner', 'brute', 'bomber'];
  line.forEach((k, i) => {
    const sp = SPRITES[k];
    drawSprite(ctx, sp.frames[frame % sp.frames.length], PALETTE, W / 2 - 200 + i * 100, 244, k === 'player' ? 4 : 3, {
      flip: k !== 'player',
      id: `${k}${frame % sp.frames.length}`,
    });
  });

  const rows = [
    { title: 'Learn to type', sub: stars > 0 ? `12 short lessons. ${stars} stars earned.` : '12 short lessons. Start here if you are new.' },
    { title: 'Survive', sub: best ? `7 difficulty levels. Your best here: wave ${best.wave}.` : '7 difficulty levels, from Chill to Hardcore.' },
    { title: 'Daily challenge', sub: daily?.played ? `Today's best: ${daily.best}. Streak: ${daily.streak} day${daily.streak === 1 ? '' : 's'}.` : 'Same zombies for everyone today. 5 waves and a boss.' },
    { title: 'How to play', sub: 'Where to put your hands, and the rules. One minute.' },
  ];
  const rects = menuRects();
  rows.forEach((row, i) => {
    const { x, y, w, h } = rects[i];
    const sel = i === index;
    pixelPanel(ctx, x, y, w, h, {
      fill: sel ? '#10243e' : '#0b1220',
      border: sel ? '#22e6ff' : hover === i ? '#ffb020' : '#22304e',
      shadow: null,
    });
    drawText(ctx, row.title, x + 28, y + 24, { s: 3.6, color: sel ? '#ffffff' : '#a9b8d0', baseline: 'middle' });
    drawText(ctx, row.sub, x + 28, y + 51, { s: 2.2, color: '#8fa0ba', baseline: 'middle' });
    if (i === 1) drawText(ctx, `< ${modeName} >`, x + w - 28, y + 24, { s: 3, color: sel ? modeColor : '#6f7f9c', align: 'right', baseline: 'middle' });
  });
  drawText(ctx, 'Up and down to choose   Enter to start   Left and right: difficulty', W / 2, 584, { s: 2.2, color: '#6f7f9c', align: 'center' });
  const blink = Math.floor(nowMs / 600) % 2;
  drawText(ctx, ['Press Enter to learn', 'Press Enter to survive', 'Press Enter for the daily', 'Press Enter to see how'][index], W / 2, 622, { s: 3.4, color: blink ? '#ffb020' : '#ffd37a', align: 'center' });
  if (rank) drawText(ctx, `Rank: ${rank}`, W / 2, 676, { s: 2.2, color: '#ffc933', align: 'center' });
}

/** Pause screen shown when the window loses focus. */
export function drawPause(ctx) {
  dim(ctx, 0.92);
  const W = CONFIG.width;
  drawText(ctx, 'Paused', W / 2, 150, { s: 9, color: '#e8f1ff', align: 'center', shadow: '#1d2740' });
  drawText(ctx, 'Take a breath. Rest your fingers on the home row.', W / 2, 250, { s: 2.6, color: '#8fa0ba', align: 'center' });
}
