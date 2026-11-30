import { CONFIG } from '../config.js';
import { MODES, MODE_ORDER, bestOf, modeStats } from '../core/modes.js';
import { drawText, pixelPanel } from './pixel.js';

const W = CONFIG.width;
const ROW_W = 1080;
const ROW_H = 62;
const GAP = 8;
const TOP = 128;

/** Screen rectangles of the seven difficulty rows (for drawing and mouse hits). */
export function modeRects() {
  const x = (W - ROW_W) / 2;
  return MODE_ORDER.map((_, i) => ({ x, y: TOP + i * (ROW_H + GAP), w: ROW_W, h: ROW_H }));
}

/** Difficulty chooser: one row per level with a skull meter, its twist, key numbers and your best wave. */
export function drawModeSelect(ctx, selected, bests, nowMs, hover = -1) {
  ctx.fillStyle = '#080c14';
  ctx.fillRect(0, 0, W, CONFIG.height);
  drawText(ctx, 'Choose your difficulty', W / 2, 36, { s: 5, color: '#ffffff', align: 'center' });
  drawText(ctx, 'Start low and climb. Your best wave on each level is saved.', W / 2, 86, { s: 2.5, color: '#8fa0ba', align: 'center' });

  const rects = modeRects();
  MODE_ORDER.forEach((id, i) => {
    const m = MODES[id];
    const { x, y, w, h } = rects[i];
    const sel = i === selected;
    pixelPanel(ctx, x, y, w, h, {
      fill: sel ? '#12223c' : '#0c1322',
      border: sel ? m.color : hover === i ? '#3a4a6b' : '#1a2540',
      shadow: null,
    });
    // level meter: i+1 filled bars out of 7, in the level colour
    for (let k = 0; k < MODE_ORDER.length; k++) {
      ctx.fillStyle = k <= i ? m.color : '#1d2740';
      ctx.fillRect(x + 20 + k * 9, y + h - 18 - k * 4, 6, 8 + k * 4);
    }
    drawText(ctx, m.name, x + 100, y + 22, { s: 3.4, color: sel ? m.color : '#dbe5f5', baseline: 'middle' });
    drawText(ctx, m.blurb, x + 100, y + 46, { s: 2.1, color: sel ? '#c9d6ea' : '#7d8ca6', baseline: 'middle' });

    const COLS = [560, 640, 710, 810]; // Speed, Wall, Words, Typo
    modeStats(m).forEach(([label, value], c) => {
      const sx = x + COLS[c];
      drawText(ctx, label, sx, y + 20, { s: 1.8, color: '#5f6f8c', baseline: 'middle' });
      drawText(ctx, value, sx, y + 42, { s: 2.3, color: sel ? '#ffffff' : '#a9b8d0', baseline: 'middle' });
    });
    const best = bestOf(bests, id);
    drawText(ctx, best ? `Best: wave ${best.wave}` : 'Not played', x + w - 18, y + 32, {
      s: 2.2,
      color: best ? '#ffc933' : '#44516e',
      align: 'right',
      baseline: 'middle',
    });
  });

  const m = MODES[MODE_ORDER[selected]];
  const blink = Math.floor(nowMs / 600) % 2;
  drawText(ctx, `Press Enter to play ${m.name}`, W / 2, 640, { s: 3.2, color: blink ? m.color : '#ffd37a', align: 'center' });
  drawText(ctx, 'Up / Down or 1-7 to choose     Esc: back', W / 2, 686, { s: 2.2, color: '#56657f', align: 'center' });
}
