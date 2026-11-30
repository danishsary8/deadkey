import { CONFIG } from '../config.js';
import { drawText, pixelPanel, textWidth } from './pixel.js';

const W = CONFIG.width;

/** Name entry for the leaderboard: type letters, Backspace to delete, Enter to save. */
export function drawNameEntry(ctx, buffer, nowMs) {
  ctx.fillStyle = '#080c14';
  ctx.fillRect(0, 0, W, CONFIG.height);
  drawText(ctx, 'Your leaderboard name', W / 2, 150, { s: 5, color: '#ffffff', align: 'center' });
  drawText(ctx, 'Letters only, 3 to 12. Your scores show online under this name.', W / 2, 214, { s: 2.6, color: '#8fa0ba', align: 'center' });
  pixelPanel(ctx, W / 2 - 260, 290, 520, 90, { fill: '#0b1324', border: '#22e6ff', shadow: null });
  const shown = buffer || '';
  drawText(ctx, shown, W / 2, 335, { s: 5, color: '#ffffff', align: 'center', baseline: 'middle' });
  if (Math.floor(nowMs / 500) % 2) {
    ctx.fillStyle = '#22e6ff';
    ctx.fillRect(W / 2 + textWidth(shown, 5) / 2 + 4, 312, 4, 46);
  }
  const ok = shown.length >= 3 || shown.length === 0;
  drawText(ctx, shown.length === 0 ? 'Empty = do not post scores online.' : ok ? 'Looks good.' : 'At least 3 letters.', W / 2, 420, {
    s: 2.4,
    color: ok ? '#6f7f9c' : '#ff8097',
    align: 'center',
  });
}
