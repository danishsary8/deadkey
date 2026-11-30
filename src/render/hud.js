import { THEME } from './theme.js';
import { CONFIG } from '../config.js';
import { accuracy, wpm } from '../core/scoring.js';
import { drawText, pixelPanel, textWidth } from './pixel.js';

const DIM = '#8fa0ba';

// Slim HUD: a 56px top strip and a 76px bottom strip, so almost the whole screen is playfield.
export const TOP_H = 56;
export const BOTTOM_Y = CONFIG.height - 76;

/** Amber key cap showing the next letter for a locked zombie. */
function chip(ctx, cx, cy, letter) {
  pixelPanel(ctx, cx - 12, cy - 12, 24, 24, { fill: '#ffb020', border: '#fff3a0', shadow: null, u: 2 });
  drawText(ctx, letter.toLowerCase(), cx, cy, { s: 2.4, color: '#0a0e17', align: 'center', baseline: 'middle' });
}

/**
 * Bottom-centre panel on one row: the typed buffer, then the locked zombies with the
 * next key for each. Turns red while input is jammed.
 */
export function drawBufferPanel(ctx, state, lit, nextKeyMap, words, nowMs) {
  const x = 300;
  const y = BOTTOM_Y + 6;
  const w = 680;
  const h = 46;
  const cy = y + h / 2;
  const jammed = nowMs < state.jamUntilMs;
  pixelPanel(ctx, x, y, w, h, { fill: jammed ? '#1c0b12' : '#0d1422', border: jammed ? THEME.bad : '#18223a', shadow: null });

  drawText(ctx, jammed ? 'jammed' : 'type', x + 16, cy, { s: 2.2, color: jammed ? '#ff8097' : '#5f6f8c', baseline: 'middle' });
  const bx = x + 92;
  drawText(ctx, state.buffer.toLowerCase(), bx, cy, { s: 4, color: THEME.typed, baseline: 'middle' });
  const bw = textWidth(state.buffer.toLowerCase(), 4);
  const flash = state.lastTypo && nowMs - state.lastTypo.atMs < 500;
  drawText(ctx, flash ? state.lastTypo.key.toLowerCase() : '_', bx + bw + 2, cy, { s: 4, color: flash ? THEME.bad : '#e8f1ff', baseline: 'middle' });

  ctx.fillStyle = '#1f3355';
  ctx.fillRect(x + 262, y + 8, 2, h - 16);

  if (lit.length === 0) {
    drawText(ctx, 'type a letter to lock on', x + 282, cy, { s: 2.4, color: '#44516e', baseline: 'middle' });
    return;
  }
  let cx = x + 282;
  for (const id of lit) {
    const k = nextKeyMap.get(id);
    if (!k) continue;
    chip(ctx, cx + 12, cy, k);
    const word = words.get(id).toLowerCase();
    drawText(ctx, word, cx + 32, cy, { s: 2.8, color: '#e8f1ff', baseline: 'middle' });
    cx += 32 + textWidth(word, 2.8) + 16;
  }
}

/** Top-right perimeter health: ten chunky cells. */
export function drawPerimeter(ctx, state) {
  // the bar keeps the same width whatever the wall size, so 3 or 15 cells both fit
  const max = state.perimeterMax ?? CONFIG.perimeterMax;
  const step = 180 / max;
  const x = CONFIG.width - 24 - 180;
  drawText(ctx, 'wall', x - 12, 24, { s: 2.2, color: '#5f6f8c', align: 'right', baseline: 'middle' });
  for (let i = 0; i < max; i++) {
    const on = i < state.perimeter;
    ctx.fillStyle = on ? THEME.bad : '#1d2740';
    ctx.fillRect(Math.round(x + i * step), 14, Math.max(4, Math.round(step) - 3), 20);
  }
}

export { chip };

/** Top-left stats on one row, plus a thin wave progress line along the bottom of the strip. */
export function drawTopBar(ctx, state) {
  const items = [
    ['wave', String(state.wave)],
    ['wpm', String(wpm(state.stats.correct, state.runMs))],
    ['acc', `${accuracy(state.stats.correct, state.stats.total)}%`],
    ['combo', `x${state.combo}`],
    ['score', String(state.score)],
  ];
  let x = 24;
  for (const [label, value] of items) {
    drawText(ctx, label, x, 24, { s: 2.2, color: '#5f6f8c', baseline: 'middle' });
    x += textWidth(label, 2.2) + 8;
    drawText(ctx, value, x, 24, {
      s: 3.2,
      color: label === 'combo' && state.combo >= 10 ? '#ffb020' : '#ffffff',
      baseline: 'middle',
    });
    x += Math.max(textWidth(value, 3.2), 40) + 30;
  }
  const bw = CONFIG.width - 48;
  ctx.fillStyle = '#151d2e';
  ctx.fillRect(24, TOP_H - 6, bw, 2);
  ctx.fillStyle = '#22e6ff';
  ctx.fillRect(24, TOP_H - 6, Math.floor(bw * Math.min(1, Math.max(0, state.waveProgress ?? 0))), 2);
}

/** Overdrive charge on the bottom-left: fills as correct keys chain; flashes when ready (Space). */
export function drawOverdrive(ctx, state, nowMs) {
  const w = 230;
  const x = 24;
  const k = Math.min(1, state.streak / CONFIG.overdriveKeys);
  drawText(ctx, state.overdriveReady ? 'overdrive ready · press space' : 'overdrive', x, BOTTOM_Y + 17, {
    s: 2,
    color: state.overdriveReady ? '#ffb020' : DIM,
    baseline: 'middle',
  });
  ctx.fillStyle = '#1d2740';
  ctx.fillRect(x, BOTTOM_Y + 32, w, 12);
  const pulse = state.overdriveReady && Math.floor(nowMs / 200) % 2;
  ctx.fillStyle = state.overdriveReady ? (pulse ? '#ffe28a' : '#ffb020') : '#22e6ff';
  ctx.fillRect(x, BOTTOM_Y + 32, Math.floor(w * k), 12);
}
