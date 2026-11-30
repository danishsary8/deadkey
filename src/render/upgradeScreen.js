import { CONFIG } from '../config.js';
import { MUTATIONS } from '../core/mutations.js';

const MONO = '"JetBrains Mono", monospace';

/** Between-wave screen: three mutation cards; the player types a card's word to pick it. */
export function drawUpgradeScreen(ctx, pick, wave, nowMs) {
  const W = CONFIG.width;
  ctx.fillStyle = 'rgba(6,9,16,0.88)';
  ctx.fillRect(0, 0, W, CONFIG.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#22e6ff';
  ctx.font = `700 14px ${MONO}`;
  ctx.fillText(`WAVE ${wave} CLEARED`, W / 2, 130);
  ctx.fillStyle = '#e8f1ff';
  ctx.font = `700 40px ${MONO}`;
  ctx.fillText('CHOOSE A MUTATION', W / 2, 178);
  ctx.fillStyle = '#8fa0ba';
  ctx.font = `500 14px ${MONO}`;
  ctx.fillText('Type the word on a card to take it', W / 2, 208);

  const cw = 320;
  const gap = 36;
  const x0 = (W - (3 * cw + 2 * gap)) / 2;
  pick.ids.forEach((id, i) => {
    const m = MUTATIONS[id];
    const x = x0 + i * (cw + gap);
    const y = 250;
    const typed = pick.buffer.length > 0 && m.typeWord.startsWith(pick.buffer);
    const dim = pick.buffer.length > 0 && !typed;
    ctx.globalAlpha = dim ? 0.3 : 1;
    ctx.fillStyle = '#0d1424';
    ctx.strokeStyle = typed ? '#39ff88' : '#22e6ff';
    ctx.lineWidth = typed ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, cw, 260, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8f1ff';
    ctx.font = `700 22px ${MONO}`;
    ctx.fillText(m.name, x + cw / 2, y + 52);
    ctx.fillStyle = '#8fa0ba';
    ctx.font = `500 13px ${MONO}`;
    wrap(ctx, m.description, x + cw / 2, y + 90, cw - 48, 20);
    // the word to type
    ctx.font = `700 30px ${MONO}`;
    const full = ctx.measureText(m.typeWord).width;
    const sx = x + cw / 2 - full / 2;
    ctx.textAlign = 'left';
    const done = typed ? pick.buffer : '';
    ctx.fillStyle = '#39ff88';
    ctx.fillText(done, sx, y + 214);
    ctx.fillStyle = '#ffb020';
    ctx.fillText(m.typeWord.slice(done.length), sx + ctx.measureText(done).width, y + 214);
    ctx.textAlign = 'center';
    ctx.globalAlpha = 1;
  });
}

function wrap(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) {
      ctx.fillText(line, cx, y);
      y += lh;
      line = w;
    } else line = t;
  }
  ctx.fillText(line, cx, y);
}
