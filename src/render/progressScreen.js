import { CONFIG } from '../config.js';
import { recentRuns, bestWaveEver } from '../core/history.js';
import { drawText, pixelPanel, textWidth } from './pixel.js';

const W = CONFIG.width;
const TEXT = '#e8f1ff';
const DIM = '#8fa0ba';
const GRID = '#1a2438';
// Speed and accuracy have different scales, so they get two charts with one axis each (never a dual axis).
export const CHARTS = [
  { key: 'wpm', title: 'Speed (WPM)', color: '#22e6ff', x: 64, y: 222, w: 720, h: 150, min: 0, step: 10, unit: '' },
  { key: 'accuracy', title: 'Accuracy (%)', color: '#ffb020', x: 64, y: 432, w: 720, h: 120, min: null, step: 10, unit: '%' },
];
const RUNS_SHOWN = 30;

function fmtTime(ms) {
  const m = Math.round(ms / 60000);
  return m < 60 ? `${m} min` : `${(m / 60).toFixed(1)} h`;
}

/** Scales for a chart from the data: nice round top, floor at min (or near the data for accuracy). */
function scale(c, values) {
  const hi = Math.max(...values, c.key === 'accuracy' ? 100 : 20);
  const top = Math.ceil(hi / c.step) * c.step;
  const lo = c.min ?? Math.max(0, Math.floor((Math.min(...values) - 5) / c.step) * c.step);
  return { lo, top };
}

/** Index of the run under the mouse on a chart, or -1. */
export function hoverRun(runs, c, mouse) {
  if (runs.length < 2 || mouse.x < c.x - 10 || mouse.x > c.x + c.w + 10 || mouse.y < c.y - 10 || mouse.y > c.y + c.h + 10) return -1;
  const i = Math.round(((mouse.x - c.x) / c.w) * (runs.length - 1));
  return Math.max(0, Math.min(runs.length - 1, i));
}

function drawChart(ctx, c, runs, mouse) {
  drawText(ctx, c.title, c.x, c.y - 26, { s: 2.6, color: TEXT, baseline: 'middle' });
  const values = runs.map((r) => r[c.key]);
  const { lo, top } = scale(c, values);
  const yOf = (v) => c.y + c.h - ((v - lo) / Math.max(1, top - lo)) * c.h;
  const xOf = (i) => c.x + (runs.length === 1 ? c.w / 2 : (i / (runs.length - 1)) * c.w);
  // recessive grid with axis labels on the left
  for (let v = lo; v <= top; v += c.step * (top - lo > 60 ? 2 : 1)) {
    ctx.fillStyle = GRID;
    ctx.fillRect(c.x, Math.round(yOf(v)), c.w, 1);
    drawText(ctx, `${v}${c.unit}`, c.x - 10, yOf(v), { s: 1.8, color: '#5f6f8c', align: 'right', baseline: 'middle' });
  }
  // 2px line + 8px markers with a 2px surface ring
  ctx.strokeStyle = c.color;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  values.forEach((v, i) => (i ? ctx.lineTo(xOf(i), yOf(v)) : ctx.moveTo(xOf(i), yOf(v))));
  ctx.stroke();
  const hi = hoverRun(runs, c, mouse);
  values.forEach((v, i) => {
    ctx.beginPath();
    ctx.arc(xOf(i), yOf(v), i === hi ? 6 : 4, 0, Math.PI * 2);
    ctx.fillStyle = c.color;
    ctx.fill();
    ctx.strokeStyle = '#080c14';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  // direct label on the latest value only
  const last = values.length - 1;
  drawText(ctx, `${Math.round(values[last])}${c.unit}`, xOf(last) + 10, yOf(values[last]), { s: 2.2, color: TEXT, baseline: 'middle' });
  if (hi >= 0) {
    const r = runs[hi];
    const label = `${r.date}  ${r.kind === 'daily' ? 'Daily' : r.kind === 'lesson' ? 'Lesson' : r.kind === 'practice' ? 'Practice' : r.mode}  ${Math.round(r[c.key])}${c.unit}`;
    const tw = textWidth(label, 2) + 20;
    const tx = Math.min(c.x + c.w - tw, Math.max(c.x, xOf(hi) - tw / 2));
    pixelPanel(ctx, tx, yOf(r[c.key]) - 44, tw, 28, { fill: '#16223a', border: '#3a4a6b', shadow: null });
    drawText(ctx, label, tx + tw / 2, yOf(r[c.key]) - 30, { s: 2, color: TEXT, align: 'center', baseline: 'middle' });
  }
}

/** Progress: lifetime totals, speed and accuracy over recent runs, and the slowest keys to practise. */
export function drawProgress(ctx, { history, weak, daily, mouse = { x: -1, y: -1 } }) {
  ctx.fillStyle = '#080c14';
  ctx.fillRect(0, 0, W, CONFIG.height);
  drawText(ctx, 'Your progress', W / 2, 26, { s: 5, color: '#ffffff', align: 'center' });
  const t = history.totals;
  const tiles = [
    ['Runs', String(t.runs)],
    ['Zombies stopped', String(t.words)],
    ['Bosses', String(t.bossKills)],
    ['Time played', fmtTime(t.timeMs)],
    ['Best wave', String(bestWaveEver(history) || '-')],
    ['Daily streak', `${daily.streak} day${daily.streak === 1 ? '' : 's'}`],
  ];
  tiles.forEach(([label, value], i) => {
    const x = 64 + i * 196;
    pixelPanel(ctx, x, 88, 184, 74, { fill: '#0d1424', border: '#22304e', shadow: null });
    drawText(ctx, label, x + 92, 108, { s: 2, color: DIM, align: 'center', baseline: 'middle' });
    drawText(ctx, value, x + 92, 138, { s: 3.6, color: TEXT, align: 'center', baseline: 'middle' });
  });

  const runs = recentRuns(history, RUNS_SHOWN);
  if (runs.length < 2) {
    pixelPanel(ctx, 64, 196, 720, 356, { fill: '#0b111d', border: '#1a2540', shadow: null });
    drawText(ctx, 'Play a few runs or lessons to see your speed and accuracy here.', 424, 374, { s: 2.6, color: DIM, align: 'center', baseline: 'middle' });
  } else {
    for (const c of CHARTS) drawChart(ctx, c, runs, mouse);
    drawText(ctx, `Last ${runs.length} runs, oldest on the left. Hover a point for details.`, 64, 586, { s: 2, color: '#5f6f8c' });
  }

  // slowest keys
  const px = 860;
  pixelPanel(ctx, px, 196, 356, 356, { fill: '#0d1424', border: '#22304e', shadow: null });
  drawText(ctx, 'Your slowest keys', px + 178, 226, { s: 2.8, color: TEXT, align: 'center', baseline: 'middle' });
  if (!weak.length) {
    drawText(ctx, 'Not enough typing yet.', px + 178, 360, { s: 2.4, color: DIM, align: 'center', baseline: 'middle' });
  } else {
    weak.slice(0, 4).forEach((k, i) => {
      const kx = px + 178 - (Math.min(4, weak.length) * 76 - 12) / 2 + i * 76;
      pixelPanel(ctx, kx, 270, 64, 64, { fill: '#12223c', border: '#ffb020', shadow: null });
      drawText(ctx, k.toLowerCase(), kx + 32, 302, { s: 4.4, color: '#ffffff', align: 'center', baseline: 'middle' });
    });
    ['These keys take you the longest.', 'Practice gives you a short lesson', 'where every word uses them.'].forEach((l, i) =>
      drawText(ctx, l, px + 178, 380 + i * 26, { s: 2.2, color: DIM, align: 'center', baseline: 'middle' }),
    );
  }
}
