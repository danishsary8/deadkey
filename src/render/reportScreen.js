import { CONFIG } from '../config.js';

const MONO = '"JetBrains Mono", monospace';
const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const COLORS = { smooth: '#39ff88', slower: '#ffb020', weak: '#ff3b5c' };

/** End-of-run screen: stats, a keyboard map coloured by how each key went, and per-key speed changes. */
export function drawReportScreen(ctx, report) {
  const W = CONFIG.width;
  ctx.fillStyle = 'rgba(6,9,16,0.94)';
  ctx.fillRect(0, 0, W, CONFIG.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ff8097';
  ctx.font = `700 14px ${MONO}`;
  ctx.fillText('PERIMETER BREACHED', W / 2, 70);
  ctx.fillStyle = '#e8f1ff';
  ctx.font = `700 36px ${MONO}`;
  ctx.fillText(`YOU REACHED WAVE ${report.stats.wave}`, W / 2, 114);

  const s = report.stats;
  const cells = [
    ['SCORE', String(s.score)],
    ['AVG WPM', String(Math.round(s.avgWpm))],
    ['PEAK WPM', String(Math.round(s.peakWpm))],
    ['ACCURACY', `${s.accuracy}%`],
    ['BEST COMBO', `x${s.bestCombo}`],
  ];
  cells.forEach(([label, value], i) => {
    const x = W / 2 - 400 + i * 200 + 100;
    ctx.fillStyle = '#8fa0ba';
    ctx.font = `500 11px ${MONO}`;
    ctx.fillText(label, x, 170);
    ctx.fillStyle = '#22e6ff';
    ctx.font = `700 28px ${MONO}`;
    ctx.fillText(value, x, 204);
  });

  // keyboard map
  ctx.fillStyle = '#8fa0ba';
  ctx.font = `500 12px ${MONO}`;
  ctx.fillText('YOUR KEYS THIS RUN', 400, 258);
  ROWS.forEach((row, r) => {
    [...row].forEach((k, i) => {
      const x = 400 - (row.length * 46) / 2 + i * 46 + 23 + r * 12;
      const y = 280 + r * 50;
      const st = report.keyStates[k];
      ctx.fillStyle = '#101a2e';
      ctx.strokeStyle = st ? COLORS[st] : '#2a3550';
      ctx.lineWidth = st === 'weak' ? 3 : 1.5;
      ctx.beginPath();
      ctx.roundRect(x - 20, y, 40, 40, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = st ? COLORS[st] : '#566580';
      ctx.font = `700 18px ${MONO}`;
      ctx.fillText(k, x, y + 26);
    });
  });
  ctx.font = `500 11px ${MONO}`;
  ctx.fillStyle = '#39ff88';
  ctx.fillText('SMOOTH', 300, 450);
  ctx.fillStyle = '#ffb020';
  ctx.fillText('SLOWER', 400, 450);
  ctx.fillStyle = '#ff3b5c';
  ctx.fillText('WEAK', 500, 450);

  // speed changes
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fa0ba';
  ctx.fillText('SPEED CHANGES VS BEFORE', 760, 258);
  const rows = report.deltas.slice(0, 7);
  if (!rows.length) {
    ctx.fillStyle = '#566580';
    ctx.font = `500 13px ${MONO}`;
    ctx.fillText('Play another run to see your progress.', 760, 296);
  }
  rows.forEach((d, i) => {
    const y = 296 + i * 30;
    const c = d.trend === 'faster' ? '#39ff88' : d.trend === 'slower' ? '#ff3b5c' : '#8fa0ba';
    ctx.fillStyle = '#e8f1ff';
    ctx.font = `700 16px ${MONO}`;
    ctx.fillText(d.key, 760, y);
    ctx.fillStyle = c;
    ctx.font = `500 14px ${MONO}`;
    const arrow = d.trend === 'faster' ? 'faster' : d.trend === 'slower' ? 'slower' : 'same';
    ctx.fillText(`${d.beforeMs} ms -> ${d.afterMs} ms  ${arrow}`, 800, y);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb020';
  ctx.font = `700 18px ${MONO}`;
  ctx.fillText('PRESS ENTER TO TRY AGAIN', W / 2, 640);
}
