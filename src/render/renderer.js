import { CONFIG } from '../config.js';
import { litIds, nextKeys } from '../core/matcher.js';
import { createCodeSprites } from './characters.js';
import { clampToField, layoutBadges } from './badgeLayout.js';
import { chip, drawBufferPanel, drawOverdrive, drawPerimeter, drawTopBar } from './hud.js';

const MONO = '"JetBrains Mono", monospace';
const TYPED = '#39ff88';
const UNTYPED = '#e8f1ff';
const BODY = { walker: '#3ddc84', runner: '#ff3b5c', brute: '#6c788c', bomber: '#ff9f1a' };
const SIZE = { walker: 20, runner: 14, brute: 32, bomber: 20 };

const BADGE_H = 30;

function badgeWidth(ctx, word, nextLetter) {
  ctx.font = `700 16px ${MONO}`;
  return ctx.measureText(word).width + 24 + (nextLetter ? 30 : 0);
}

function drawBadge(ctx, x, y, word, typedLen, isLit, nextLetter, gold) {
  const w = badgeWidth(ctx, word, nextLetter) + (gold ? 30 : 0);
  const h = BADGE_H;
  ctx.fillStyle = 'rgba(10,14,23,0.94)';
  ctx.strokeStyle = gold ? '#ffc933' : isLit ? '#22e6ff' : '#3a4a6b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, 15);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const startX = x - w / 2 + 12;
  const typed = word.slice(0, typedLen);
  const rest = word.slice(typedLen);
  ctx.fillStyle = TYPED;
  ctx.fillText(typed, startX, y + 1);
  ctx.fillStyle = isLit ? UNTYPED : '#b7c4da';
  ctx.fillText(rest, startX + ctx.measureText(typed).width, y + 1);
  if (gold) {
    ctx.fillStyle = '#ffc933';
    ctx.font = `700 12px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('2x', x - w / 2 + w - (nextLetter ? 52 : 22), y + 1);
  }
  if (nextLetter) chip(ctx, x + w / 2 - 20, y, nextLetter);
}

/** Draws the whole battle scene for the current state. */
const defaultSprites = createCodeSprites();

export function drawFrame(ctx, state, nowMs, sprites = defaultSprites) {
  const { x: tx, y: ty } = CONFIG.turret;
  ctx.fillStyle = '#0a0e17';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  ctx.strokeStyle = 'rgba(255,59,92,0.4)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.arc(tx, ty, CONFIG.breachRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const lit = litIds(state.buffer, state.zombies);
  const nextMap = nextKeys(state.buffer, state.zombies);
  const litSet = new Set(lit);
  const words = new Map(state.zombies.map((z) => [z.id, z.word]));

  // Lasers first so zombies draw on top of them.
  for (const z of state.zombies) {
    if (!litSet.has(z.id)) continue;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(z.x, z.y);
    ctx.strokeStyle = 'rgba(34,230,255,0.25)';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#7df3ff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(34,230,255,0.06)';
  ctx.strokeStyle = '#22e6ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(tx, ty, CONFIG.safeRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // The soldier aims at a locked zombie, otherwise at the closest one.
  let aimAt = null;
  const pool = lit.length ? state.zombies.filter((z) => litSet.has(z.id)) : state.zombies;
  for (const z of pool) {
    const d = Math.hypot(z.x - tx, z.y - ty);
    if (!aimAt || d < aimAt.d) aimAt = { z, d };
  }
  const aim = aimAt ? Math.atan2(aimAt.z.y - ty, aimAt.z.x - tx) : -Math.PI / 2;
  sprites.draw(ctx, 'player', { x: tx, y: ty, facing: aim, frame: 0, lit: false, gold: false });

  for (const z of state.zombies) {
    const isLit = litSet.has(z.id);
    const face = Math.atan2(ty - z.y, tx - z.x);
    sprites.draw(ctx, z.type, { x: z.x, y: z.y, facing: face, frame: Math.floor(nowMs / 220 + z.id) % 2, lit: isLit, gold: !!z.gold, pop: Math.max(0, 1 - (nowMs - (z.hitAtMs ?? -1e9)) / 180) });
  }

  const field = { left: 16, right: CONFIG.width - 16, top: 96, bottom: 548 };
  const items = state.zombies.map((z) =>
    clampToField(
      {
        id: z.id,
        x: z.x,
        y: z.y - (SIZE[z.type] ?? 20) - 26,
        w: badgeWidth(ctx, z.word, nextMap.get(z.id)) + (z.gold ? 30 : 0),
        h: BADGE_H,
      },
      field,
    ),
  );
  const spots = layoutBadges(items);
  for (const z of state.zombies) {
    const p = spots.get(z.id);
    const isLit = litSet.has(z.id);
    drawBadge(ctx, p.x, p.y, z.word, isLit ? state.buffer.length : 0, isLit, nextMap.get(z.id), !!z.gold);
  }

  drawPerimeter(ctx, state);
  drawTopBar(ctx, state);
  drawOverdrive(ctx, state, nowMs);
  drawBufferPanel(ctx, state, lit, nextMap, words, nowMs);
}
