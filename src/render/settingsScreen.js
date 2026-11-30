import { CONFIG } from '../config.js';
import { SETTING_ROWS } from '../core/settings.js';
import { LAYOUTS } from '../core/keyboard.js';
import { drawText, pixelPanel } from './pixel.js';

const W = CONFIG.width;
const ROW_W = 860;
const ROW_H = 62;
const GAP = 8;
const TOP = 118;

/** Screen rectangles of the settings rows (for drawing and mouse hits). */
export function settingsRects() {
  const x = (W - ROW_W) / 2;
  return SETTING_ROWS.map((_, i) => ({ x, y: TOP + i * (ROW_H + GAP), w: ROW_W, h: ROW_H }));
}

/** Settings: one row per option with its current value; click or Enter to change. */
export function drawSettings(ctx, settings, selected, hover = -1) {
  ctx.fillStyle = '#080c14';
  ctx.fillRect(0, 0, W, CONFIG.height);
  drawText(ctx, 'Settings', W / 2, 36, { s: 5, color: '#ffffff', align: 'center' });
  drawText(ctx, 'Saved in this browser.', W / 2, 84, { s: 2.4, color: '#8fa0ba', align: 'center' });
  const rects = settingsRects();
  SETTING_ROWS.forEach((row, i) => {
    const { x, y, w, h } = rects[i];
    const sel = i === selected;
    pixelPanel(ctx, x, y, w, h, { fill: sel ? '#12223c' : '#0c1322', border: sel ? '#22e6ff' : hover === i ? '#3a4a6b' : '#1a2540', shadow: null });
    drawText(ctx, row.label, x + 24, y + 22, { s: 3, color: '#e8f1ff', baseline: 'middle' });
    drawText(ctx, row.hint, x + 24, y + 46, { s: 2, color: '#7d8ca6', baseline: 'middle' });
    const v = settings[row.id];
    const label = row.choices ? `< ${LAYOUTS[v].name} >` : v ? 'On' : 'Off';
    const on = row.choices ? true : v;
    const pw = row.choices ? 170 : 86;
    pixelPanel(ctx, x + w - pw - 20, y + 14, pw, 34, { fill: on ? '#0f3346' : '#151c2c', border: on ? '#22e6ff' : '#2a3550', shadow: null });
    drawText(ctx, label, x + w - pw / 2 - 20, y + 31, { s: 2.6, color: on ? '#ffffff' : '#6f7f9c', align: 'center', baseline: 'middle' });
  });
  drawText(ctx, 'Up / Down to choose   Enter or Left / Right to change', W / 2, 622, { s: 2.2, color: '#56657f', align: 'center' });
}
