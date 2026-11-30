import { CONFIG } from '../config.js';
import { MUTATIONS } from '../core/mutations.js';
import { drawText, pixelPanel, textWidth } from './pixel.js';

/** Between-wave screen: three mutation cards; the player types a card's word to pick it. */
export function drawUpgradeScreen(ctx, pick, wave, nowMs) {
  const W = CONFIG.width;
  ctx.fillStyle = 'rgba(6,9,16,0.9)';
  ctx.fillRect(0, 0, W, CONFIG.height);
  drawText(ctx, `WAVE ${wave} CLEARED`, W / 2, 70, { s: 3, color: '#22e6ff', align: 'center' });
  drawText(ctx, 'CHOOSE A MUTATION', W / 2, 112, { s: 6, color: '#e8f1ff', align: 'center', shadow: '#1d2740' });
  drawText(ctx, 'TYPE THE WORD ON A CARD TO TAKE IT', W / 2, 172, { s: 2, color: '#8fa0ba', align: 'center' });

  const cw = 320;
  const gap = 36;
  const x0 = (W - (3 * cw + 2 * gap)) / 2;
  pick.ids.forEach((id, i) => {
    const m = MUTATIONS[id];
    const x = x0 + i * (cw + gap);
    const y = 220;
    const typed = pick.buffer.length > 0 && m.typeWord.startsWith(pick.buffer);
    const faded = pick.buffer.length > 0 && !typed;
    ctx.globalAlpha = faded ? 0.3 : 1;
    pixelPanel(ctx, x, y, cw, 300, { fill: '#0d1424', border: typed ? '#39ff88' : '#22e6ff', u: 4 });
    drawText(ctx, m.name, x + cw / 2, y + 30, { s: 3, color: '#e8f1ff', align: 'center' });
    wrap(ctx, m.description, x + cw / 2, y + 90, cw - 48, 22);
    const sc = 4;
    const word = m.typeWord;
    const sx = x + cw / 2 - textWidth(word, sc) / 2;
    const done = typed ? pick.buffer : '';
    drawText(ctx, done, sx, y + 230, { s: sc, color: '#39ff88' });
    drawText(ctx, word.slice(done.length), sx + textWidth(done, sc), y + 230, { s: sc, color: '#ffb020' });
    ctx.globalAlpha = 1;
  });
}

function wrap(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (textWidth(t, 2) > maxW && line) {
      drawText(ctx, line, cx, y, { s: 2, color: '#b7c4da', align: 'center' });
      y += lh;
      line = w;
    } else line = t;
  }
  drawText(ctx, line, cx, y, { s: 2, color: '#b7c4da', align: 'center' });
}
