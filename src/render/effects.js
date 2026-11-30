import { CONFIG } from '../config.js';
import { drawText } from './pixel.js';

/** Moves particles, applies drag, and drops the expired ones. Returns a new array. */
export function stepParticles(particles, dtSec) {
  const out = [];
  for (const p of particles) {
    const age = p.age + dtSec;
    if (age >= p.life) continue;
    const drag = Math.exp(-3 * dtSec);
    const vy = p.g ? p.vy + p.g * dtSec : p.vy * drag; // chunks with gravity fall instead of drifting
    out.push({ ...p, age, x: p.x + p.vx * dtSec, y: p.y + p.vy * dtSec, vx: p.vx * drag, vy });
  }
  return out;
}

/** Chunky pieces that pop up and fall: a zombie breaking apart. */
export function spawnDebris(rng, x, y, colors, n = 10) {
  const ps = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rng() - 0.5) * 2.2;
    const v = 180 + rng() * 220;
    ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 1100, age: 0, life: 0.55 + rng() * 0.35, color: colors[i % colors.length], size: 6 + rng() * 6 });
  }
  return ps;
}

/** A radial burst of n sparks. */
export function spawnBurst(rng, x, y, color, n, speed) {
  const ps = [];
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const v = speed * (0.3 + rng() * 0.7);
    ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.35 + rng() * 0.4, color, size: 2 + rng() * 3 });
  }
  return ps;
}

/** A floating text particle (score popups). */
export function floatText(x, y, text, color) {
  return { x, y, vx: 0, vy: -70, age: 0, life: 0.9, color, text, size: 0 };
}

/** Camera shake: strength grows with trauma squared, direction spins with time. Never exceeds maxShakePx. */
export function shakeOffset(trauma, tSec) {
  const t = Math.min(1, Math.max(0, trauma));
  if (t === 0) return { x: 0, y: 0 };
  const mag = CONFIG.maxShakePx * t * t;
  const a = tSec * 47;
  return { x: mag * Math.cos(a), y: mag * Math.sin(a) };
}

/** Trauma fades linearly to 0. */
export function decayTrauma(trauma, dtSec) {
  return Math.max(0, trauma - dtSec * 1.5);
}

/** Pitch for the Nth letter of a word: rises each key, capped at 1760 Hz. */
export function ladderFrequency(index) {
  return Math.min(1760, 330 * 2 ** (Math.max(0, index) / 12));
}

/** Draws sparks and floating text. */
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const k = 1 - p.age / p.life;
    ctx.globalAlpha = Math.max(0, k);
    if (p.text) {
      drawText(ctx, p.text, p.x, p.y, { s: p.big ? 6 : 3, color: p.color, align: 'center', baseline: 'middle', shadow: '#05070d' });
    } else {
      ctx.fillStyle = p.color;
      const sz = Math.max(2, Math.round((p.size * k + 1) / 2) * 2);
      ctx.fillRect(Math.round(p.x - sz / 2), Math.round(p.y - sz / 2), sz, sz);
    }
  }
  ctx.globalAlpha = 1;
}
