import { CONFIG } from '../config.js';
import { MUTATIONS } from '../core/mutations.js';
import { drawText, pixelPanel, textWidth } from './pixel.js';

const CW = 330;
const GAP = 34;
const CY = 215;
const CH = 330;

/** Screen rectangles of the three mutation cards (used for drawing and for mouse hits). */
export function upgradeCardRects() {
  const x0 = (CONFIG.width - (3 * CW + 2 * GAP)) / 2;
  return [0, 1, 2].map((i) => ({ x: x0 + i * (CW + GAP), y: CY, w: CW, h: CH }));
}

/** Between-wave screen: three mutation cards; type a card's word (or click it) to pick it. */
export function drawUpgradeScreen(ctx, pick, wave, nowMs, hover = -1) {
  const W = CONFIG.width;
  ctx.fillStyle = 'rgba(6,9,16,0.97)';
  ctx.fillRect(0, 0, W, CONFIG.height);
  drawText(ctx, `WAVE ${wave} CLEARED`, W / 2, 56, { s: 3, color: '#22e6ff', align: 'center' });
  drawText(ctx, 'CHOOSE A MUTATION', W / 2, 100, { s: 6, color: '#ffffff', align: 'center', shadow: '#1d2740' });
  drawText(ctx, 'Type the word on a card, or click it', W / 2, 166, { s: 3, color: '#b7c4da', align: 'center' });

  const rects = upgradeCardRects();
  pick.ids.forEach((id, i) => {
    const m = MUTATIONS[id];
    const { x, y, w, h } = rects[i];
    const typed = pick.buffer.length > 0 && m.typeWord.startsWith(pick.buffer);
    const faded = pick.buffer.length > 0 && !typed;
    const hot = !faded && (typed || hover === i);
    pixelPanel(ctx, x, y - (hot ? 4 : 0), w, h, {
      fill: faded ? '#080c16' : hot ? '#10213a' : '#0d1424',
      border: faded ? '#1d2740' : typed ? '#39ff88' : hot ? '#ffb020' : '#22e6ff',
      u: 4,
    });
    const top = y - (hot ? 4 : 0);
    drawText(ctx, m.name, x + w / 2, top + 28, { s: 3.4, color: faded ? '#4a5878' : '#ffffff', align: 'center' });
    wrap(m.description, x + w / 2, top + 84, w - 40, 28, faded ? '#3d4a66' : '#c9d6ea', ctx);
    const word = m.typeWord;
    const sc = 5;
    const sx = x + w / 2 - textWidth(word, sc) / 2;
    const done = typed ? pick.buffer : '';
    ctx.fillStyle = faded ? '#0b1120' : '#070b14';
    ctx.fillRect(x + 16, top + h - 92, w - 32, 64);
    drawText(ctx, done, sx, top + h - 80, { s: sc, color: '#39ff88' });
    drawText(ctx, word.slice(done.length), sx + textWidth(done, sc), top + h - 80, { s: sc, color: faded ? '#6b5a2e' : '#ffb020' });
    if (hover === i && !pick.buffer) drawText(ctx, 'Click to take', x + w / 2, top + h - 20, { s: 2, color: '#ffb020', align: 'center' });
  });
}

function wrap(text, cx, y, maxW, lh, color, ctx) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (textWidth(t, 3) > maxW && line) {
      drawText(ctx, line, cx, y, { s: 3, color, align: 'center' });
      y += lh;
      line = w;
    } else line = t;
  }
  drawText(ctx, line, cx, y, { s: 3, color, align: 'center' });
}
