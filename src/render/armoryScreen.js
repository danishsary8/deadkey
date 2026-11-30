import { CONFIG } from '../config.js';
import { UNLOCKS, isItemUnlocked, requirementText } from '../core/unlocks.js';
import { drawText, pixelPanel } from './pixel.js';
import { wrapLines } from './lessonScreens.js';

const W = CONFIG.width;
const SECTIONS = [
  { kind: 'soldier', label: 'Soldier', y: 118, h: 156 },
  { kind: 'laser', label: 'Laser', y: 308, h: 110 },
  { kind: 'title', label: 'Title', y: 462, h: 96 },
];
const CARD_W = 184;
const GAP = 12;

/** Card rectangles in UNLOCKS order (for drawing, keyboard moves and mouse hits). */
export function armoryRects() {
  const rects = [];
  for (const sec of SECTIONS) {
    const items = UNLOCKS.filter((u) => u.kind === sec.kind);
    const x0 = (W - (items.length * (CARD_W + GAP) - GAP)) / 2;
    items.forEach((_, i) => rects.push({ x: x0 + i * (CARD_W + GAP), y: sec.y, w: CARD_W, h: sec.h, kind: sec.kind }));
  }
  return rects;
}

/** The Armory: cosmetic unlocks grouped by kind; equipped items have an amber border. */
export function drawArmory(ctx, { cosmetics, stats, selected, hover = -1, sprites }) {
  ctx.fillStyle = '#080c14';
  ctx.fillRect(0, 0, W, CONFIG.height);
  drawText(ctx, 'Armory', W / 2, 30, { s: 5, color: '#ffffff', align: 'center' });
  const open = UNLOCKS.filter((u) => isItemUnlocked(u, stats)).length;
  drawText(ctx, `${open} of ${UNLOCKS.length} unlocked. Play lessons, survive waves and beat bosses to earn more.`, W / 2, 78, { s: 2.3, color: '#8fa0ba', align: 'center' });
  const rects = armoryRects();
  for (const sec of SECTIONS) drawText(ctx, sec.label, rects.find((r) => r.kind === sec.kind).x, sec.y - 16, { s: 2.4, color: '#8fa0ba', baseline: 'middle' });
  UNLOCKS.forEach((item, i) => {
    const r = rects[i];
    const unlocked = isItemUnlocked(item, stats);
    const equipped = cosmetics[item.kind] === item.id;
    const hot = i === selected || i === hover;
    pixelPanel(ctx, r.x, r.y, r.w, r.h, {
      fill: hot ? '#12223c' : '#0c1322',
      border: equipped ? '#ffb020' : hot ? '#22e6ff' : unlocked ? '#22304e' : '#151c2c',
      shadow: null,
    });
    ctx.globalAlpha = unlocked ? 1 : 0.35;
    if (item.kind === 'soldier') {
      sprites.draw(ctx, 'player', { x: r.x + r.w / 2, y: r.y + 48, facing: 0, frame: 0, lit: false, gold: false, colors: item.colors });
    } else if (item.kind === 'laser') {
      ctx.fillStyle = item.colors[0];
      ctx.globalAlpha *= 0.3;
      ctx.fillRect(r.x + 20, r.y + 20, r.w - 40, 9);
      ctx.globalAlpha = unlocked ? 1 : 0.35;
      ctx.fillRect(r.x + 20, r.y + 23, r.w - 40, 3);
    }
    ctx.globalAlpha = 1;
    const nameY = item.kind === 'soldier' ? r.y + 104 : item.kind === 'laser' ? r.y + 48 : r.y + 30;
    drawText(ctx, item.name, r.x + r.w / 2, nameY, { s: 2.8, color: unlocked ? '#ffffff' : '#56657f', align: 'center', baseline: 'middle' });
    const foot = r.y + r.h - 16;
    if (equipped) drawText(ctx, 'Equipped', r.x + r.w / 2, foot, { s: 2, color: '#ffb020', align: 'center', baseline: 'middle' });
    else if (unlocked) drawText(ctx, i === selected ? 'Enter to equip' : 'Unlocked', r.x + r.w / 2, foot, { s: 2, color: '#6f7f9c', align: 'center', baseline: 'middle' });
    else {
      const lines = wrapLines(`Locked: ${requirementText(item)}`, 1.8, r.w - 16);
      lines.slice(0, 2).forEach((l, n) => drawText(ctx, l, r.x + r.w / 2, foot - (lines.length > 1 ? 16 : 0) + n * 16, { s: 1.8, color: '#7d8ca6', align: 'center', baseline: 'middle' }));
    }
  });
  drawText(ctx, 'Arrow keys to move   Enter or click to equip', W / 2, 604, { s: 2.2, color: '#56657f', align: 'center' });
}
