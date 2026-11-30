import { CONFIG } from '../config.js';
import { accuracy, wpm } from '../core/scoring.js';
import { drawText, pixelPanel, textWidth } from './pixel.js';

const DIM = '#8fa0ba';

/** Amber key cap showing the next letter for a locked zombie. */
function chip(ctx, cx, cy, letter) {
  pixelPanel(ctx, cx - 12, cy - 12, 24, 24, { fill: '#ffb020', border: '#fff3a0', shadow: 'rgba(0,0,0,0.5)', u: 2 });
  drawText(ctx, letter, cx, cy, { s: 2, color: '#0a0e17', align: 'center', baseline: 'middle' });
}

/**
 * Bottom-centre panel: the typed buffer, how many zombies are locked, and the
 * next key for each one. Turns red while input is jammed.
 */
export function drawBufferPanel(ctx, state, lit, nextKeyMap, words, nowMs) {
  const x = 330;
  const y = 616;
  const w = 620;
  const h = 72;
  const jammed = nowMs < state.jamUntilMs;
  pixelPanel(ctx, x, y, w, h, { fill: jammed ? '#240b14' : '#0b1324', border: jammed ? '#ff3b5c' : '#22e6ff' });

  drawText(ctx, jammed ? 'WEAPON JAMMED' : 'BUFFER', x + 18, y + 12, { s: 2, color: jammed ? '#ff8097' : DIM });
  const buf = state.buffer.toUpperCase();
  drawText(ctx, buf, x + 18, y + 36, { s: 4, color: '#39ff88', shadow: '#0a3a22' });
  const bw = textWidth(buf, 4);
  const flash = state.lastTypo && nowMs - state.lastTypo.atMs < 500;
  drawText(ctx, flash ? state.lastTypo.key : '_', x + 18 + bw + (buf ? 4 : 0), y + 36, {
    s: 4,
    color: flash ? '#ff3b5c' : '#e8f1ff',
  });

  ctx.fillStyle = '#1f3355';
  ctx.fillRect(x + 200, y + 14, 3, 44);

  const label = lit.length > 0 ? `${lit.length} LOCKED. NEXT KEY PICKS` : 'TYPE ANY LETTER TO LOCK ON';
  drawText(ctx, label, x + 218, y + 12, { s: 2, color: DIM });

  let cx = x + 218;
  for (const id of lit) {
    const k = nextKeyMap.get(id);
    if (!k) continue;
    chip(ctx, cx + 12, y + 50, k);
    const word = words.get(id);
    drawText(ctx, word, cx + 32, y + 50, { s: 2, color: '#e8f1ff', baseline: 'middle' });
    cx += 32 + textWidth(word, 2) + 18;
  }
}

/** Top-right perimeter health bar: ten chunky cells. */
export function drawPerimeter(ctx, state) {
  const x = CONFIG.width - 24 - 10 * 18;
  drawText(ctx, 'PERIMETER', x, 14, { s: 2, color: DIM });
  for (let i = 0; i < CONFIG.perimeterMax; i++) {
    const on = i < state.perimeter;
    ctx.fillStyle = '#0b0f1a';
    ctx.fillRect(x + i * 18, 36, 16, 20);
    ctx.fillStyle = on ? '#ff3b5c' : '#1d2740';
    ctx.fillRect(x + i * 18 + 2, 38, 12, 16);
    if (on) {
      ctx.fillStyle = '#ff8097';
      ctx.fillRect(x + i * 18 + 2, 38, 12, 4);
    }
  }
}

export { chip };

/** Top-left stats: wave, WPM, accuracy, combo, score, plus the wave progress bar. */
export function drawTopBar(ctx, state) {
  const items = [
    ['WAVE', String(state.wave)],
    ['WPM', String(wpm(state.stats.correct, state.runMs))],
    ['ACC', `${accuracy(state.stats.correct, state.stats.total)}%`],
    ['COMBO', `x${state.combo}`],
    ['SCORE', String(state.score)],
  ];
  let x = 24;
  for (const [label, value] of items) {
    drawText(ctx, label, x, 14, { s: 2, color: DIM });
    drawText(ctx, value, x, 34, {
      s: 4,
      color: label === 'COMBO' && state.combo >= 10 ? '#ffb020' : '#e8f1ff',
      shadow: '#05070d',
    });
    x += Math.max(112, textWidth(value.toUpperCase(), 4) + 36);
  }
  const bw = x - 24 - 12;
  ctx.fillStyle = '#0b0f1a';
  ctx.fillRect(24, 68, bw, 10);
  ctx.fillStyle = '#1d2740';
  ctx.fillRect(26, 70, bw - 4, 6);
  const fill = Math.floor((bw - 4) * Math.min(1, Math.max(0, state.waveProgress ?? 0)) / 4) * 4;
  ctx.fillStyle = '#22e6ff';
  ctx.fillRect(26, 70, fill, 6);
}

/** Overdrive charge: fills as correct keys chain; flashes when ready to fire with Space. */
export function drawOverdrive(ctx, state, nowMs) {
  const w = 220;
  const x = 24;
  const y = CONFIG.height - 40;
  const k = Math.min(1, state.streak / CONFIG.overdriveKeys);
  drawText(ctx, state.overdriveReady ? 'OVERDRIVE READY' : 'OVERDRIVE', x, y - 22, {
    s: 2,
    color: state.overdriveReady ? '#ffb020' : DIM,
  });
  ctx.fillStyle = '#0b0f1a';
  ctx.fillRect(x, y, w, 16);
  ctx.fillStyle = '#1d2740';
  ctx.fillRect(x + 2, y + 2, w - 4, 12);
  const pulse = state.overdriveReady && Math.floor(nowMs / 200) % 2;
  ctx.fillStyle = state.overdriveReady ? (pulse ? '#ffe28a' : '#ffb020') : '#22e6ff';
  ctx.fillRect(x + 2, y + 2, Math.floor(((w - 4) * k) / 4) * 4, 12);
  if (state.overdriveReady) drawText(ctx, 'PRESS SPACE', x + w + 14, y + 1, { s: 2, color: '#ffb020' });
}
