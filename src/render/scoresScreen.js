import { CONFIG } from '../config.js';
import { drawText, pixelPanel } from './pixel.js';

const W = CONFIG.width;

/** Tab rectangles (for clicks). */
export function scoreTabRects(n) {
  const w = 300;
  const x0 = W / 2 - (n * w + (n - 1) * 12) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + 12), y: 92, w, h: 48 }));
}

/** Online leaderboard: tabs for today's daily and the current survival level, top 10 list. */
export function drawScores(ctx, { tabs, tab, data, myName, hover = -1 }) {
  ctx.fillStyle = '#080c14';
  ctx.fillRect(0, 0, W, CONFIG.height);
  drawText(ctx, 'Leaderboard', W / 2, 26, { s: 5, color: '#ffffff', align: 'center' });
  scoreTabRects(tabs.length).forEach((r, i) => {
    const on = i === tab;
    pixelPanel(ctx, r.x, r.y, r.w, r.h, { fill: on ? '#12223c' : '#0c1322', border: on ? '#22e6ff' : hover === i ? '#3a4a6b' : '#1a2540', shadow: null });
    drawText(ctx, tabs[i].label, r.x + r.w / 2, r.y + r.h / 2, { s: 2.6, color: on ? '#ffffff' : '#8fa0ba', align: 'center', baseline: 'middle' });
  });
  const x = W / 2 - 360;
  pixelPanel(ctx, x, 160, 720, 430, { fill: '#0b111d', border: '#1a2540', shadow: null });
  if (data.status === 'loading') return drawText(ctx, 'Loading...', W / 2, 370, { s: 3, color: '#8fa0ba', align: 'center', baseline: 'middle' });
  if (data.status === 'offline') {
    drawText(ctx, 'The leaderboard is offline here.', W / 2, 350, { s: 3, color: '#c9d6ea', align: 'center', baseline: 'middle' });
    drawText(ctx, 'It works on the live site, deadkey-game.netlify.app.', W / 2, 392, { s: 2.4, color: '#8fa0ba', align: 'center', baseline: 'middle' });
    return;
  }
  if (!data.entries.length) return drawText(ctx, 'No scores yet. Be the first!', W / 2, 370, { s: 3, color: '#c9d6ea', align: 'center', baseline: 'middle' });
  drawText(ctx, 'Rank', x + 40, 186, { s: 2, color: '#5f6f8c', baseline: 'middle' });
  drawText(ctx, 'Name', x + 130, 186, { s: 2, color: '#5f6f8c', baseline: 'middle' });
  drawText(ctx, 'Wave', x + 520, 186, { s: 2, color: '#5f6f8c', align: 'right', baseline: 'middle' });
  drawText(ctx, 'Score', x + 680, 186, { s: 2, color: '#5f6f8c', align: 'right', baseline: 'middle' });
  data.entries.slice(0, 10).forEach((e, i) => {
    const y = 222 + i * 36;
    const me = myName && e.name === myName;
    if (me) {
      ctx.fillStyle = '#12223c';
      ctx.fillRect(x + 12, y - 16, 696, 32);
    }
    const c = i === 0 ? '#ffc933' : me ? '#22e6ff' : '#e8f1ff';
    drawText(ctx, `#${i + 1}`, x + 40, y, { s: 2.8, color: c, baseline: 'middle' });
    drawText(ctx, e.name, x + 130, y, { s: 2.8, color: c, baseline: 'middle' });
    drawText(ctx, String(e.wave), x + 520, y, { s: 2.8, color: '#c9d6ea', align: 'right', baseline: 'middle' });
    drawText(ctx, String(e.score), x + 680, y, { s: 2.8, color: c, align: 'right', baseline: 'middle' });
  });
}
