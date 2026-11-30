import { CONFIG } from '../config.js';
import { SPRITES, PALETTE } from './sprites.js';
import { drawSprite, drawText, pixelPanel } from './pixel.js';

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(6,9,16,${alpha})`;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
}

/** Title screen: big pixel logo, a marching zombie line, how-to and the difficulty picker. */
export function drawMenu(ctx, nowMs, modes, selectedId) {
  dim(ctx, 0.93);
  const W = CONFIG.width;
  drawText(ctx, 'DEADKEY', W / 2, 78, { s: 14, color: '#22e6ff', align: 'center', shadow: '#0a3b4a' });
  drawText(ctx, 'TYPE TO SURVIVE', W / 2, 190, { s: 3, color: '#ffb020', align: 'center', shadow: '#4a2e00' });

  // soldier facing a line of zombies, walking in place
  const frame = Math.floor(nowMs / 280) % 2;
  drawSprite(ctx, SPRITES.player.frames[0], PALETTE, W / 2 - 230, 292, 5, { id: 'player0' });
  ['walker', 'runner', 'brute', 'bomber'].forEach((k, i) => {
    const sp = SPRITES[k];
    drawSprite(ctx, sp.frames[frame % sp.frames.length], PALETTE, W / 2 - 100 + i * 110, 292, sp.ps, {
      flip: true,
      id: `${k}${frame % sp.frames.length}`,
    });
  });

  const how = [
    "TYPE A ZOMBIE'S WORD TO KILL IT",
    'SHARED FIRST LETTERS HIT EVERY MATCH. THE NEXT KEY PICKS ONE',
    'A WRONG KEY BREAKS YOUR COMBO AND JAMS YOUR GUN',
    '25 KEYS IN A ROW CHARGES OVERDRIVE. PRESS SPACE',
  ];
  how.forEach((t, i) => drawText(ctx, t, W / 2, 330 + i * 28, { s: 2, color: i === 0 ? '#e8f1ff' : '#b7c4da', align: 'center' }));

  const cw = 330;
  modes.forEach((m, i) => {
    const x = W / 2 - (modes.length * cw + (modes.length - 1) * 20) / 2 + i * (cw + 20);
    const sel = m.id === selectedId;
    pixelPanel(ctx, x, 464, cw, 90, { fill: sel ? '#0f2036' : '#0a1220', border: sel ? '#22e6ff' : '#2a3550' });
    drawText(ctx, `${i + 1} ${m.name}`, x + cw / 2, 482, { s: 3, color: sel ? '#e8f1ff' : '#8fa0ba', align: 'center' });
    drawText(ctx, m.blurb, x + cw / 2, 520, { s: 2, color: '#8fa0ba', align: 'center' });
    if (sel) drawText(ctx, '>', x + 14, 485, { s: 3, color: '#ffb020' });
  });
  drawText(ctx, 'LEFT RIGHT OR 1 2 3 TO CHOOSE', W / 2, 574, { s: 2, color: '#566580', align: 'center' });
  const blink = Math.floor(nowMs / 500) % 2;
  drawText(ctx, 'PRESS ENTER TO START', W / 2, 622, {
    s: 4,
    color: blink ? '#ffb020' : '#ffd37a',
    align: 'center',
    shadow: '#4a2e00',
  });
}

/** Pause screen shown when the window loses focus. */
export function drawPause(ctx) {
  dim(ctx, 0.8);
  const W = CONFIG.width;
  drawText(ctx, 'PAUSED', W / 2, 300, { s: 10, color: '#e8f1ff', align: 'center', shadow: '#1d2740' });
  drawText(ctx, 'PRESS ENTER OR CLICK TO RESUME', W / 2, 400, { s: 3, color: '#ffb020', align: 'center' });
}
