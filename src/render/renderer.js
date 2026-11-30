import { THEME } from './theme.js';
import { CONFIG } from '../config.js';
import { litIds, nextKeys } from '../core/matcher.js';
import { createCodeSprites } from './characters.js';
import { clampToField, layoutBadges } from './badgeLayout.js';
import { lessonResult, lessonTargets } from '../game/lesson.js';
import { LESSON_BOTTOM_Y, drawLessonBottom, drawLessonTop } from './lessonScreens.js';
import { drawGround } from './ground.js';
import { drawText, pixelPanel, textWidth } from './pixel.js';
import { BOTTOM_Y, TOP_H, chip, drawBufferPanel, drawOverdrive, drawPerimeter, drawTopBar } from './hud.js';

const UNTYPED = '#e8f1ff';
const HALF = { walker: 32, runner: 24, brute: 40, bomber: 32, boss: 62 };

const badgeH = () => Math.round(THEME.wordS * 12.7); // 38 px normally, taller for bigger words
let soldierY = CONFIG.turret.y; // render-only: the soldier glides between lanes
let lastRenderMs = 0;

function badgeWidth(word, nextLetter) {
  return textWidth(word, THEME.wordS) + 24 + (nextLetter ? 30 : 0);
}

function drawBadge(ctx, x, y, word, typedLen, isLit, nextLetter, gold, danger = 0, armor = null) {
  const pips = armor ? armor.max * 12 + 8 : 0;
  const w = badgeWidth(word.toLowerCase(), nextLetter) + (gold ? 40 : 0) + pips;
  const h = badgeH();
  // danger (0..1): this zombie reaches the wall within about two seconds, so the badge turns red and pulses
  pixelPanel(ctx, x - w / 2, y - h / 2, w, h, {
    fill: danger > 0 && !isLit ? `rgba(${THEME.badFill},${0.6 + 0.4 * danger})` : '#0a0e17',
    border: isLit ? '#22e6ff' : danger > 0 ? THEME.bad : gold ? '#ffc933' : '#3a4a6b',
    u: 3,
  });
  const startX = x - w / 2 + 12;
  const shown = word.toLowerCase();
  const typed = shown.slice(0, typedLen);
  const rest = shown.slice(typedLen);
  const S = THEME.wordS;
  drawText(ctx, typed, startX, y, { s: S, color: THEME.typed, baseline: 'middle' });
  drawText(ctx, rest, startX + textWidth(typed, S), y, { s: S, color: isLit ? UNTYPED : '#b7c4da', baseline: 'middle' });
  if (gold) drawText(ctx, '2x', startX + textWidth(shown, S) + 12, y, { s: 2.4, color: '#ffc933', baseline: 'middle' });
  if (nextLetter) chip(ctx, x + w / 2 - 20, y, nextLetter);
  if (armor) {
    // armour pieces left: filled red, broken: dark
    const px0 = startX + textWidth(shown, THEME.wordS) + 10;
    for (let i = 0; i < armor.max; i++) {
      ctx.fillStyle = i < armor.left ? THEME.bad : '#2a3550';
      ctx.fillRect(px0 + i * 12, y - 5, 8, 10);
    }
  }
}

/** 0 when a zombie is far from the wall; pulses between 0.4 and 1 once it is under two seconds away. */
export function dangerLevel(z, nowMs) {
  const speed = -(z.vx ?? 0);
  if (speed <= 0) return 0;
  const eta = (z.x - CONFIG.breachX) / speed;
  if (eta > DANGER_SEC) return 0;
  return 0.7 + 0.3 * Math.sin(nowMs / 90);
}
const DANGER_SEC = 2;

/** Draws the whole battle scene for the current state. */
const defaultSprites = createCodeSprites();

export function drawFrame(ctx, state, nowMs, sprites = defaultSprites) {
  const { x: tx, y: ty } = CONFIG.turret;
  drawGround(ctx);

  // the wall: zombies that cross it cost a perimeter point
  ctx.strokeStyle = 'rgba(255,59,92,0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(CONFIG.breachX, TOP_H + 4);
  ctx.lineTo(CONFIG.breachX, (state.lesson ? LESSON_BOTTOM_Y : BOTTOM_Y) - 4);
  ctx.stroke();
  ctx.setLineDash([]);

  const lit = litIds(state.buffer, state.zombies);
  const nextMap = nextKeys(state.buffer, state.zombies);
  const litSet = new Set(lit);
  const words = new Map(state.zombies.map((z) => [z.id, z.word]));

  let aimAt = null;
  const pool = lit.length ? state.zombies.filter((z) => litSet.has(z.id)) : state.zombies;
  for (const z of pool) {
    const d = z.x - tx;
    if (!aimAt || d < aimAt.d) aimAt = { z, d };
  }
  const wantY = aimAt ? aimAt.z.y : ty;
  const dtMs = Math.min(100, Math.max(0, nowMs - lastRenderMs));
  lastRenderMs = nowMs;
  soldierY += (wantY - soldierY) * Math.min(1, dtMs / 90);
  if (Math.abs(wantY - soldierY) < 0.5) soldierY = wantY;

  // Lasers first so zombies draw on top of them.
  for (const z of state.zombies) {
    if (!litSet.has(z.id)) continue;
    ctx.beginPath();
    ctx.moveTo(tx + 26, soldierY);
    ctx.lineTo(z.x, z.y);
    ctx.strokeStyle = THEME.laser;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // The soldier slides to the lane of the locked zombie (otherwise the closest one) and shoots along it.
  ctx.fillStyle = 'rgba(34,230,255,0.05)';
  ctx.strokeStyle = 'rgba(34,230,255,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(tx, soldierY, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // every correct key fires: a short recoil and a muzzle flash
  const shot = Math.max(0, 1 - (nowMs - (state.lastShotMs ?? -1e9)) / 90);
  sprites.draw(ctx, 'player', { x: tx - 5 * shot, y: soldierY, facing: 0, frame: 0, lit: false, gold: false, colors: THEME.soldier });
  if (shot > 0) {
    ctx.globalAlpha = shot;
    ctx.fillStyle = THEME.laser;
    ctx.beginPath();
    ctx.arc(tx + 30, soldierY + 2, 5 + 7 * shot, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  for (const z of state.zombies) {
    const isLit = litSet.has(z.id);
    const face = Math.atan2(ty - z.y, tx - z.x);
    sprites.draw(ctx, z.type, { x: z.x, y: z.y, facing: face, frame: Math.floor(nowMs / 220 + z.id) % 2, lit: isLit, gold: !!z.gold, pop: Math.max(0, 1 - (nowMs - (z.hitAtMs ?? -1e9)) / 180) });
  }

  const field = { left: 16, right: CONFIG.width - 16, top: TOP_H + 8, bottom: (state.lesson ? LESSON_BOTTOM_Y : BOTTOM_Y) - 8 };
  const items = state.zombies.map((z) =>
    clampToField(
      {
        id: z.id,
        x: z.x,
        y: z.y - (HALF[z.type] ?? 24) - 22,
        w: badgeWidth(z.word, nextMap.get(z.id)) + (z.gold ? 40 : 0) + (z.armorMax ? z.armorMax * 12 + 8 : 0),
        h: badgeH(),
      },
      field,
    ),
  );
  const spots = layoutBadges(items);
  for (const z of state.zombies) {
    const p = spots.get(z.id);
    const isLit = litSet.has(z.id);
    drawBadge(ctx, p.x, p.y, z.word, isLit ? state.buffer.length : 0, isLit, nextMap.get(z.id), !!z.gold, dangerLevel(z, nowMs), z.armorMax ? { left: z.armor, max: z.armorMax } : null);
  }

  // slim HUD strips: zombies pass under them, so the text stays clean
  const bottomY = state.lesson ? LESSON_BOTTOM_Y : BOTTOM_Y;
  ctx.fillStyle = '#0b1019';
  ctx.fillRect(0, 0, CONFIG.width, TOP_H);
  ctx.fillStyle = '#1b2742';
  ctx.fillRect(0, TOP_H, CONFIG.width, 2);
  if (state.lesson) {
    drawLessonTop(ctx, state, lessonResult(state, false));
    drawPerimeter(ctx, state);
    drawLessonBottom(ctx, state, lessonTargets(state, CONFIG.turret), nowMs);
    return;
  }
  ctx.fillStyle = '#0b1019';
  ctx.fillRect(0, bottomY, CONFIG.width, CONFIG.height - bottomY);
  ctx.fillStyle = '#1b2742';
  ctx.fillRect(0, bottomY - 2, CONFIG.width, 2);
  drawPerimeter(ctx, state);
  drawTopBar(ctx, state);
  drawOverdrive(ctx, state, nowMs);
  drawBufferPanel(ctx, state, lit, nextMap, words, nowMs);
}
