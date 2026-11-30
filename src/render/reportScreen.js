import { CONFIG } from '../config.js';
import { drawText, pixelPanel } from './pixel.js';

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const COLORS = { smooth: '#39ff88', slower: '#ffb020', weak: '#ff3b5c' };

/** End-of-run screen: stats, a keyboard map coloured by how each key went, and per-key speed changes. */
export function drawReportScreen(ctx, report) {
  const W = CONFIG.width;
  ctx.fillStyle = 'rgba(6,9,16,0.97)';
  ctx.fillRect(0, 0, W, CONFIG.height);
  const head = [report.modeName?.toUpperCase(), report.won ? 'COMPLETE!' : 'WALL BROKEN', report.newBest ? 'NEW BEST!' : null].filter(Boolean).join('  ·  ');
  drawText(ctx, head, W / 2, 36, { s: 3, color: report.newBest ? '#ffc933' : report.modeColor ?? '#ff8097', align: 'center' });
  drawText(ctx, report.won ? `ALL ${report.stats.wave} WAVES CLEARED` : `YOU REACHED WAVE ${report.stats.wave}`, W / 2, 76, { s: 6, color: '#e8f1ff', align: 'center', shadow: '#1d2740' });

  const s = report.stats;
  const cells = [
    ['SCORE', String(s.score)],
    ['AVG WPM', String(Math.round(s.avgWpm))],
    ['PEAK WPM', String(Math.round(s.peakWpm))],
    ['ACCURACY', `${s.accuracy}%`],
    ['BEST COMBO', `x${s.bestCombo}`],
  ];
  cells.forEach(([label, value], i) => {
    const x = W / 2 - 500 + i * 200;
    pixelPanel(ctx, x + 10, 140, 180, 76, { fill: '#0b1324', border: '#2a3f66' });
    drawText(ctx, label, x + 100, 152, { s: 2, color: '#b7c4da', align: 'center' });
    drawText(ctx, value, x + 100, 178, { s: 4, color: '#22e6ff', align: 'center', shadow: '#0a3b4a' });
  });

  drawText(ctx, 'YOUR KEYS THIS RUN', 400, 246, { s: 3, color: '#b7c4da', align: 'center' });
  ROWS.forEach((row, r) => {
    [...row].forEach((k, i) => {
      const x = 400 - (row.length * 46) / 2 + i * 46 + 23 + r * 12;
      const y = 280 + r * 50;
      const st = report.keyStates[k];
      pixelPanel(ctx, x - 20, y, 40, 40, { fill: '#101a2e', border: st ? COLORS[st] : '#2a3550', u: 2, shadow: null });
      drawText(ctx, k, x, y + 20, { s: 3, color: st ? COLORS[st] : '#566580', align: 'center', baseline: 'middle' });
    });
  });
  drawText(ctx, 'SMOOTH', 280, 440, { s: 3, color: '#39ff88', align: 'center' });
  drawText(ctx, 'SLOWER', 400, 440, { s: 3, color: '#ffb020', align: 'center' });
  drawText(ctx, 'WEAK', 515, 440, { s: 3, color: '#ff3b5c', align: 'center' });

  drawText(ctx, 'SPEED CHANGES VS BEFORE', 760, 246, { s: 3, color: '#b7c4da' });
  const rows = report.deltas.slice(0, 7);
  if (!rows.length) drawText(ctx, 'Play again to see progress', 760, 286, { s: 3, color: '#8fa0ba' });
  rows.forEach((d, i) => {
    const y = 286 + i * 30;
    const c = d.trend === 'faster' ? '#39ff88' : d.trend === 'slower' ? '#ff3b5c' : '#8fa0ba';
    drawText(ctx, d.key, 760, y, { s: 3, color: '#e8f1ff' });
    drawText(ctx, `${d.beforeMs} ms to ${d.afterMs} ms  ${d.trend}`, 810, y + 4, { s: 3, color: c });
  });


  const extra = [];
  if (report.dailyStreak) extra.push(`Daily streak: ${report.dailyStreak} day${report.dailyStreak === 1 ? '' : 's'}. Come back tomorrow for a new run.`);
  if (report.unlocked?.length) extra.push(`Unlocked: ${report.unlocked.join(', ')}. Equip it in the Armory.`);
  if (report.posted) extra.push(report.posted);
  extra.forEach((t, i) => drawText(ctx, t, W / 2, 540 + i * 28, { s: 2.4, color: t.startsWith('Unlocked') ? '#ffc933' : '#c9d6ea', align: 'center' }));
}
