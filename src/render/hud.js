import { CONFIG } from '../config.js';
import { accuracy, wpm } from '../core/scoring.js';

const MONO = '"JetBrains Mono", monospace';

function chip(ctx, cx, cy, letter) {
  ctx.fillStyle = '#ffb020';
  ctx.beginPath();
  ctx.roundRect(cx - 11, cy - 11, 22, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#0a0e17';
  ctx.font = `700 14px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, cx, cy + 1);
}

/**
 * Bottom-centre panel: the typed buffer, how many zombies are locked, and the
 * next key for each one. Turns red while input is jammed.
 */
export function drawBufferPanel(ctx, state, lit, nextKeyMap, words, nowMs) {
  const x = 330;
  const y = 628;
  const w = 620;
  const h = 72;
  const jammed = nowMs < state.jamUntilMs;
  ctx.fillStyle = 'rgba(10,14,23,0.94)';
  ctx.strokeStyle = jammed ? '#ff3b5c' : '#22e6ff';
  ctx.lineWidth = 1.5;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 13px ${MONO}`;
  ctx.fillStyle = '#8fa0ba';
  ctx.fillText(jammed ? 'WEAPON JAMMED' : 'BUFFER', x + 18, y + 22);
  ctx.font = `700 32px ${MONO}`;
  ctx.fillStyle = '#39ff88';
  ctx.fillText(state.buffer, x + 18, y + 56);
  const bw = ctx.measureText(state.buffer).width;
  const flash = state.lastTypo && nowMs - state.lastTypo.atMs < 500;
  ctx.fillStyle = flash ? '#ff3b5c' : '#e8f1ff';
  ctx.fillText(flash ? state.lastTypo.key : '_', x + 18 + bw, y + 56);

  ctx.fillStyle = '#1f3355';
  ctx.fillRect(x + 190, y + 14, 1, 44);

  ctx.font = `500 13px ${MONO}`;
  ctx.fillStyle = '#8fa0ba';
  const label =
    lit.length > 0
      ? `${lit.length} TARGET${lit.length === 1 ? '' : 'S'} LOCKED. NEXT KEY DECIDES THE FORK`
      : 'TYPE ANY LETTER TO LOCK ON';
  ctx.fillText(label, x + 210, y + 26);

  let cx = x + 210;
  for (const id of lit) {
    const k = nextKeyMap.get(id);
    if (!k) continue;
    chip(ctx, cx + 11, y + 50, k);
    ctx.font = `700 15px ${MONO}`;
    ctx.fillStyle = '#e8f1ff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(words.get(id), cx + 30, y + 51);
    cx += 30 + ctx.measureText(words.get(id)).width + 18;
  }
}

/** Top-right perimeter health bar. */
export function drawPerimeter(ctx, state) {
  const x = CONFIG.width - 24 - 10 * 17;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 13px ${MONO}`;
  ctx.fillStyle = '#8fa0ba';
  ctx.fillText('PERIMETER', x, 28);
  for (let i = 0; i < CONFIG.perimeterMax; i++) {
    ctx.fillStyle = i < state.perimeter ? '#ff3b5c' : '#2a3550';
    ctx.fillRect(x + i * 17, 36, 14, 18);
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
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (const [label, value] of items) {
    ctx.font = `500 13px ${MONO}`;
    ctx.fillStyle = '#8fa0ba';
    ctx.fillText(label, x, 26);
    ctx.font = `700 28px ${MONO}`;
    ctx.fillStyle = label === 'COMBO' && state.combo >= 10 ? '#ffb020' : '#e8f1ff';
    ctx.fillText(value, x, 56);
    x += Math.max(100, ctx.measureText(value).width + 40);
  }
  const bw = x - 24;
  ctx.fillStyle = '#2a3550';
  ctx.fillRect(24, 68, bw, 6);
  ctx.fillStyle = '#22e6ff';
  ctx.fillRect(24, 68, bw * Math.min(1, Math.max(0, state.waveProgress ?? 0)), 6);
}

/** Overdrive charge: fills as correct keys chain; flashes when ready to fire with Space. */
export function drawOverdrive(ctx, state, nowMs) {
  const w = 220;
  const x = 24;
  const y = CONFIG.height - 44;
  const k = Math.min(1, state.streak / CONFIG.overdriveKeys);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 13px ${MONO}`;
  ctx.fillStyle = '#8fa0ba';
  ctx.fillText(state.overdriveReady ? 'OVERDRIVE READY' : 'OVERDRIVE', x, y - 8);
  ctx.fillStyle = '#2a3550';
  ctx.fillRect(x, y, w, 12);
  const pulse = state.overdriveReady && Math.floor(nowMs / 200) % 2;
  ctx.fillStyle = state.overdriveReady ? (pulse ? '#ffe28a' : '#ffb020') : '#22e6ff';
  ctx.fillRect(x, y, w * k, 12);
  if (state.overdriveReady) {
    ctx.fillStyle = '#ffb020';
    ctx.font = `700 13px ${MONO}`;
    ctx.fillText('PRESS SPACE', x + w + 12, y + 11);
  }
}
