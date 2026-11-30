import { CONFIG } from '../config.js';

const MONO = '"JetBrains Mono", monospace';

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(6,9,16,${alpha})`;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
}

/** Title screen with a three-line how-to. */
export function drawMenu(ctx, nowMs, modes, selectedId) {
  dim(ctx, 0.82);
  const W = CONFIG.width;
  ctx.fillStyle = '#22e6ff';
  ctx.font = `700 76px ${MONO}`;
  ctx.fillText('DEADKEY', W / 2, 230);
  ctx.fillStyle = '#8fa0ba';
  ctx.font = `500 16px ${MONO}`;
  ctx.fillText('Zombies are coming. Your keyboard is the only weapon.', W / 2, 272);
  ctx.fillStyle = '#e8f1ff';
  ctx.font = `500 18px ${MONO}`;
  ctx.fillText('Type a zombie\'s word to kill it.', W / 2, 350);
  ctx.fillText('Shared first letters hit every zombie that matches: the next key picks the one to finish.', W / 2, 384);
  ctx.fillText('A wrong key breaks your combo and jams your weapon for a moment.', W / 2, 418);
  ctx.fillText('25 correct keys in a row charges OVERDRIVE: press SPACE to blast everything back.', W / 2, 452);
  // difficulty picker
  const cw = 250;
  modes.forEach((m, i) => {
    const x = W / 2 - (modes.length * cw + (modes.length - 1) * 20) / 2 + i * (cw + 20);
    const sel = m.id === selectedId;
    ctx.fillStyle = sel ? '#0f2036' : '#0a1220';
    ctx.strokeStyle = sel ? '#22e6ff' : '#2a3550';
    ctx.lineWidth = sel ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(x, 486, cw, 84, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = sel ? '#e8f1ff' : '#8fa0ba';
    ctx.font = `700 18px ${MONO}`;
    ctx.fillText(`${i + 1}  ${m.name.toUpperCase()}`, x + cw / 2, 516);
    ctx.fillStyle = '#8fa0ba';
    ctx.font = `500 11px ${MONO}`;
    ctx.fillText(m.blurb.length > 40 ? m.blurb.slice(0, 38) + '..' : m.blurb, x + cw / 2, 546);
  });
  ctx.fillStyle = '#566580';
  ctx.font = `500 12px ${MONO}`;
  ctx.fillText('LEFT / RIGHT or 1 2 3 to choose', W / 2, 600);
  ctx.fillStyle = Math.floor(nowMs / 500) % 2 ? '#ffb020' : '#ffd37a';
  ctx.font = `700 22px ${MONO}`;
  ctx.fillText('PRESS ENTER TO START', W / 2, 650);
}

/** Pause screen shown when the window loses focus. */
export function drawPause(ctx) {
  dim(ctx, 0.78);
  ctx.fillStyle = '#e8f1ff';
  ctx.font = `700 52px ${MONO}`;
  ctx.fillText('PAUSED', CONFIG.width / 2, 340);
  ctx.fillStyle = '#ffb020';
  ctx.font = `700 20px ${MONO}`;
  ctx.fillText('PRESS ENTER OR CLICK TO RESUME', CONFIG.width / 2, 392);
}
