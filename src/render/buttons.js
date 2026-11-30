import { CONFIG } from '../config.js';
import { drawText, pixelPanel, textWidth } from './pixel.js';

// Clickable buttons for every screen. Layout is pure data (testable); main.js handles the clicks.
const W = CONFIG.width;
const H = 48;
const BAR_Y = CONFIG.height - H - 22; // bottom action bar
const LEFT = 24;
const RIGHT = W - 24;

// Header links laid out right to left with an even gap between their text.
function links(items) {
  const out = [];
  let x = RIGHT;
  for (const [id, label] of [...items].reverse()) {
    const w = Math.ceil(textWidth(label, 2.4)) + 16;
    x -= w;
    out.unshift(btn(id, label, x, 20, w, { h: 36, kind: 'link' }));
    x -= 20;
  }
  return out;
}
const btn = (id, label, x, y, w, extra = {}) => ({ id, label, x, y, w, h: extra.h ?? H, ...extra });
const back = (label = 'Back', key = 'Esc') => btn('back', label, LEFT, BAR_Y, 170, { key, icon: '‹' });
const primary = (id, label, w = 280, key = 'Enter') => btn(id, label, RIGHT - w, BAR_Y, w, { key, kind: 'primary' });

/**
 * Buttons for a screen. info carries what the labels need:
 * menu {muted, shake}; modes {modeName}; lessons {lessonNumber, lessonOpen}; howto {page, pages};
 * lessonResult {hasNext}; paused {lesson, muted, shake}.
 */
export function buttonsFor(screen, info = {}) {
  switch (screen) {
    case 'menu':
      // plain text links along the top, like a website header
      return links([
        ['progress', 'progress'],
        ['armory', 'armory'],
        ['scores', 'scores'],
        ['settings', 'settings'],
      ]);
    case 'scores':
      return [back('Menu')];
    case 'name':
      return [back('Cancel'), primary('save', 'Save name', 240)];
    case 'armory':
      return [back('Menu')];
    case 'progress':
      return [back('Menu'), primary('practice', 'Practice weak keys', 320, 'Enter')];
    case 'settings':
      return [back('Menu')];
    case 'modes':
      return [back('Menu'), primary('play', `Play ${info.modeName ?? ''}`.trim(), 300)];
    case 'lessons':
      return [
        back('Menu'),
        btn('howto', 'Hand guide', W / 2 - 110, BAR_Y, 220, { key: 'H' }),
        primary('play', info.lessonOpen === false ? 'Locked' : `Play lesson ${info.lessonNumber ?? ''}`.trim(), 280, 'Enter'),
      ].map((b) => (b.id === 'play' && info.lessonOpen === false ? { ...b, disabled: true } : b));
    case 'howto': {
      const last = info.page >= (info.pages ?? 2) - 1;
      const out = [back()];
      if (info.page > 0) out.push(btn('prev', 'Previous', RIGHT - 280 - 12 - 190, BAR_Y, 190, { key: '←', icon: '‹' }));
      out.push(primary('next', last ? 'Start' : 'Next', 280, last ? 'Enter' : '→'));
      return out;
    }
    case 'intro':
      return [back(info.practice ? 'Progress' : 'Lessons'), btn('howto', 'Hand guide', W / 2 - 110, BAR_Y, 220, { key: 'H' }), primary('start', info.practice ? 'Start practice' : 'Start lesson')];
    case 'lessonResult':
      return [
        btn('lessons', info.practice ? 'Progress' : 'All lessons', LEFT, BAR_Y, 210, { key: 'Esc', icon: '‹' }),
        btn('retry', 'Retry', W / 2 - 100, BAR_Y, 200, { key: 'R' }),
        primary('next', info.hasNext ? 'Next lesson' : 'Play again'),
      ];
    case 'playing':
      // sits in the top strip, between the live stats and the wall bar
      return [btn('pause', 'Pause', 870, 10, 120, { h: 36, key: 'Esc', kind: 'small', icon: 'II' })];
    case 'paused': {
      const x = W / 2 - 170;
      return [
        btn('resume', 'Resume', x, 300, 340, { key: 'Enter', kind: 'primary', h: 54 }),
        btn('restart', info.lesson ? 'Restart lesson' : 'Restart run', x, 366, 340, { key: 'R', h: 54 }),
        btn('quit', info.practice ? 'Back to progress' : info.lesson ? 'Back to lessons' : 'Quit to menu', x, 432, 340, { key: 'Q', h: 54, kind: 'danger' }),
        btn('sound', `Sound ${info.muted ? 'off' : 'on'}`, x, 512, 108, { kind: 'small', h: 40 }),
        btn('music', `Music ${info.musicOff ? 'off' : 'on'}`, x + 116, 512, 108, { kind: 'small', h: 40 }),
        btn('shake', `Shake ${info.shake ? 'on' : 'off'}`, x + 232, 512, 108, { kind: 'small', h: 40 }),
      ];
    }
    case 'report':
      return [
        btn('menu', 'Main menu', LEFT, BAR_Y, 210, { key: 'Q', icon: '‹' }),
        btn('modes', 'Change level', W / 2 - 120, BAR_Y, 240, { key: 'L' }),
        primary('again', 'Play again'),
      ];
    default:
      return [];
  }
}

/** The enabled button under point p, or null. */
export function buttonAt(buttons, p) {
  return buttons.find((b) => !b.disabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) ?? null;
}

// Flat, quiet styles: the primary action is the only solid button on a screen.
const STYLE = {
  primary: { fill: '#22e6ff', hot: '#7df3ff', border: '#22e6ff', text: '#05121a', key: '#0f5566' },
  danger: { fill: '#0b1019', hot: '#1a0f16', border: '#5a2333', text: '#ff8097', key: '#7a3a4a' },
  small: { fill: '#0b1019', hot: '#121b2c', border: '#1e2a40', text: '#c9d6ea', key: '#56657f' },
  normal: { fill: '#0b1019', hot: '#121b2c', border: '#1e2a40', text: '#e8f1ff', key: '#56657f' },
};

/** Draws buttons; the one whose id is `hotId` is highlighted (mouse hover). */
export function drawButtons(ctx, buttons, hotId = null) {
  for (const b of buttons) {
    if (b.kind === 'link') {
      // text only; brightens and gets an underline on hover
      const hot = b.id === hotId;
      const cy = b.y + b.h / 2;
      drawText(ctx, b.label, b.x + b.w / 2, cy, { s: 2.4, color: hot ? '#ffffff' : '#5f6f8c', align: 'center', baseline: 'middle' });
      if (hot) {
        ctx.fillStyle = '#22e6ff';
        ctx.fillRect(b.x + b.w / 2 - textWidth(b.label, 2.4) / 2, cy + 14, textWidth(b.label, 2.4), 2);
      }
      continue;
    }
    const st = STYLE[b.kind] ?? STYLE.normal;
    const hot = b.id === hotId && !b.disabled;
    pixelPanel(ctx, b.x, b.y - (hot ? 2 : 0), b.w, b.h, {
      fill: b.disabled ? '#0a0f1a' : hot ? st.hot : st.fill,
      border: b.disabled ? '#1a2336' : hot ? (b.kind === 'primary' ? st.hot : '#22e6ff') : st.border,
      shadow: null,
    });
    const cy = b.y + b.h / 2 - (hot ? 2 : 0);
    const s = b.kind === 'small' ? 2.2 : 2.8;
    const label = b.icon ? `${b.icon}  ${b.label}` : b.label;
    const keyW = b.key ? textWidth(b.key, 1.9) + 14 : 0;
    drawText(ctx, label, b.x + (b.w - keyW) / 2, cy, {
      s,
      color: b.disabled ? '#3a4660' : st.text,
      align: 'center',
      baseline: 'middle',
    });
    if (b.key && !b.disabled) drawText(ctx, b.key, b.x + b.w - 12, cy, { s: 1.9, color: st.key, align: 'right', baseline: 'middle' });
  }
}
