import { CONFIG } from '../config.js';
import { FINGER_COLORS, HOME_KEYS, fingerOf, fingerHint } from '../core/keyboard.js';
import { HAND_DEMO, HOME_TIPS, HOWTO_PAGES, RULES, demoFrame } from '../core/howto.js';
import { drawText, pixelPanel } from './pixel.js';
import { wrapLines } from './lessonScreens.js';

const W = CONFIG.width;
const DIM = '#8fa0ba';

// The guide keyboard includes ';' because the right pinky rests there.
const ROWS = ['QWERTYUIOP', 'ASDFGHJKL;', 'ZXCVBNM'];
const OFFSET = [0, 0.5, 1.5];
const K = 58;
const STEP = 66;
const X0 = Math.round((W - (10.5 * STEP - (STEP - K))) / 2);
const Y0 = 140;
const SPACE = { x: X0 + 3 * STEP, y: Y0 + 3 * STEP, w: 5.5 * STEP - (STEP - K), h: 44 };
const PALM_Y = 430;
const FINGER_ORDER = ['lp', 'lr', 'lm', 'li', 'ri', 'rm', 'rr', 'rp'];

const fingerFor = (c) => (c === ';' ? 'rp' : fingerOf(c));

/** Centre of a key on the guide keyboard. */
function keyPos(c) {
  for (let r = 0; r < ROWS.length; r++) {
    const i = ROWS[r].indexOf(c);
    if (i >= 0) return { x: X0 + (i + OFFSET[r]) * STEP + K / 2, y: Y0 + r * STEP + K / 2 };
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function drawGuideKeyboard(ctx, press, reach) {
  ROWS.forEach((row, r) => {
    [...row].forEach((c, i) => {
      const x = X0 + (i + OFFSET[r]) * STEP;
      const y = Y0 + r * STEP;
      const tint = FINGER_COLORS[fingerFor(c)];
      const hot = c === press && reach > 0.6;
      roundRect(ctx, x, y + (hot ? 3 : 0), K, K, 9);
      ctx.fillStyle = hot ? tint : '#0f1729';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = tint;
      ctx.globalAlpha = hot ? 1 : 0.75;
      ctx.stroke();
      ctx.globalAlpha = 1;
      drawText(ctx, c.toLowerCase(), x + K / 2, y + K / 2 + (hot ? 3 : 0), {
        s: 3.4,
        color: hot ? '#0a0e17' : tint,
        align: 'center',
        baseline: 'middle',
      });
      if (c === 'F' || c === 'J') {
        ctx.fillStyle = hot ? '#0a0e17' : tint;
        ctx.fillRect(x + K / 2 - 8, y + K - 10 + (hot ? 3 : 0), 16, 3);
      }
    });
  });
  roundRect(ctx, SPACE.x, SPACE.y, SPACE.w, SPACE.h, 9);
  ctx.fillStyle = '#0f1729';
  ctx.fill();
  ctx.strokeStyle = '#3a4a6b';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawText(ctx, 'space', SPACE.x + SPACE.w / 2, SPACE.y + SPACE.h / 2, { s: 2.4, color: '#6f7f9c', align: 'center', baseline: 'middle' });
}

/** Two outlined "ghost" hands: palms below the keys, a line per finger to the key it is on. */
function drawHands(ctx, press, reach) {
  const active = press ? fingerFor(press) : null;
  for (const side of ['l', 'r']) {
    const homes = FINGER_ORDER.filter((f) => f[0] === side).map((f) => keyPos(HOME_KEYS[f]));
    const cx = homes.reduce((a, p) => a + p.x, 0) / homes.length;
    const palm = { x: cx - 130, y: PALM_Y, w: 260, h: 78 };

    // thumb to the space bar
    const thumbTip = { x: SPACE.x + SPACE.w * (side === 'l' ? 0.3 : 0.7), y: SPACE.y + SPACE.h / 2 };
    const thumbBase = { x: side === 'l' ? palm.x + palm.w - 30 : palm.x + 30, y: palm.y + 18 };
    finger(ctx, thumbBase, thumbTip, '#9fb0cc', false);

    for (const f of FINGER_ORDER.filter((q) => q[0] === side)) {
      const home = keyPos(HOME_KEYS[f]);
      const base = { x: cx + (home.x - cx) * 0.78, y: palm.y + (f[1] === 'p' ? 22 : 6) };
      let tip = { x: home.x, y: home.y + K / 2 - 12 };
      const isActive = f === active;
      if (isActive) {
        const to = keyPos(press);
        tip = { x: tip.x + (to.x - home.x) * reach, y: tip.y + (to.y - home.y) * reach };
      }
      finger(ctx, base, tip, FINGER_COLORS[f], isActive);
    }

    roundRect(ctx, palm.x, palm.y, palm.w, palm.h, 30);
    ctx.fillStyle = '#121b2e';
    ctx.fill();
    ctx.strokeStyle = 'rgba(214,226,248,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawText(ctx, side === 'l' ? 'left hand' : 'right hand', palm.x + palm.w / 2, palm.y + palm.h / 2 + 4, {
      s: 2.2,
      color: '#6f7f9c',
      align: 'center',
      baseline: 'middle',
    });
  }
}

function finger(ctx, from, to, color, active) {
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.strokeStyle = active ? 'rgba(232,241,255,0.38)' : 'rgba(214,226,248,0.16)';
  ctx.lineWidth = 22;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.globalAlpha = active ? 1 : 0.55;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(to.x, to.y, active ? 9 : 7, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineCap = 'butt';
}

function header(ctx, page) {
  ctx.fillStyle = '#080c14';
  ctx.fillRect(0, 0, W, CONFIG.height);
  const p = HOWTO_PAGES[page];
  drawText(ctx, p.title, W / 2, 46, { s: 5, color: '#ffffff', align: 'center' });
  drawText(ctx, p.sub, W / 2, 96, { s: 2.6, color: DIM, align: 'center' });
}

function footer(ctx, page, nowMs) {
  HOWTO_PAGES.forEach((_, i) => {
    ctx.beginPath();
    ctx.arc(W / 2 - (HOWTO_PAGES.length - 1) * 11 + i * 22, 640, i === page ? 6 : 4, 0, Math.PI * 2);
    ctx.fillStyle = i === page ? '#22e6ff' : '#2a3550';
    ctx.fill();
  });
  const last = page === HOWTO_PAGES.length - 1;
  const blink = Math.floor(nowMs / 600) % 2;
  drawText(ctx, last ? 'Press Enter to start' : 'Press Enter for the next page', W / 2, 674, {
    s: 3,
    color: blink ? '#ffb020' : '#ffd37a',
    align: 'center',
  });
  drawText(ctx, 'Left / Right: page    Esc: back', W - 28, 632, { s: 2, color: '#56657f', align: 'right' });
}

function drawHandsPage(ctx, nowMs) {
  const { press, reach, index } = demoFrame(nowMs);
  drawGuideKeyboard(ctx, press, reach);
  drawHands(ctx, press, reach);

  // the demo word, with the letters typed so far in green
  const word = HAND_DEMO.word.toLowerCase();
  const x = 64;
  drawText(ctx, 'Typing', x, 156, { s: 2.2, color: DIM });
  [...word].forEach((ch, i) => {
    const done = index >= 0 && (i < index || (i === index && reach > 0.6));
    drawText(ctx, ch, x + i * 26, 196, { s: 4, color: done ? '#39ff88' : i === index ? '#ffffff' : '#44516e' });
  });

  const hint = press ? fingerHint(press).replace(/^.:/, `${press.toLowerCase()}:`) : 'Resting on the home row';
  drawText(ctx, hint, W / 2, 540, { s: 3.4, color: press ? FINGER_COLORS[fingerFor(press)] : '#ffffff', align: 'center', baseline: 'middle' });
  [HOME_TIPS[0], HOME_TIPS[1]].forEach((t, i) => drawText(ctx, t, W / 2, 580 + i * 28, { s: 2.3, color: DIM, align: 'center', baseline: 'middle' }));
  // the other two habits sit in the right margin beside the keyboard
  let y = 156;
  for (const t of [HOME_TIPS[2], HOME_TIPS[3]]) {
    for (const line of wrapLines(t, 2.2, 240)) {
      drawText(ctx, line, 1010, y, { s: 2.2, color: DIM });
      y += 24;
    }
    y += 18;
  }
}

function drawRulesPage(ctx) {
  const cw = 560;
  const ch = 116;
  RULES.forEach((r, i) => {
    const x = i % 2 === 0 ? W / 2 - cw - 12 : W / 2 + 12;
    const y = 140 + Math.floor(i / 2) * (ch + 16);
    pixelPanel(ctx, x, y, cw, ch, { fill: '#0d1424', border: '#22304e', shadow: null });
    const tag = r.key;
    const tw = Math.max(64, tag.length * 16 + 24);
    pixelPanel(ctx, x + 20, y + 18, tw, 38, { fill: '#0a0e17', border: i === 3 ? '#ff3b5c' : i === 4 ? '#ffb020' : '#22e6ff', shadow: null, u: 3 });
    drawText(ctx, tag, x + 20 + tw / 2, y + 37, { s: 2.8, color: '#e8f1ff', align: 'center', baseline: 'middle' });
    wrapLines(r.text, 2.5, cw - 48).forEach((line, n) =>
      drawText(ctx, line, x + 24, y + 76 + n * 24, { s: 2.5, color: '#c9d6ea', baseline: 'middle' }),
    );
  });
  drawText(ctx, 'New to typing? Learn mode teaches one row of keys at a time.', W / 2, 590, { s: 2.6, color: '#ffd37a', align: 'center' });
}

/** The two-page "How to play" screen: animated hand guide, then the rules. */
export function drawHowTo(ctx, page, nowMs) {
  header(ctx, page);
  if (page === 0) drawHandsPage(ctx, nowMs);
  else drawRulesPage(ctx);
  footer(ctx, page, nowMs);
}
