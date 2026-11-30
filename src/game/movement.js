import { CONFIG } from '../config.js';
import { removeZombie } from './state.js';
import { ENEMY_TYPES } from './enemies.js';
import { speedMultiplier } from '../core/mutations.js';

/** Walking speed in px/s for an enemy type. */
export function speedFor(type) {
  return ENEMY_TYPES[type].speed;
}

const SNAP_PX = 0.5;

/**
 * Moves every zombie toward the turret, spends any knockback by pushing it
 * outward, and removes zombies that cross the breach line (each costs one
 * perimeter point, never below zero). Returns { breached: ids }.
 */
export function stepZombies(state, dtSec) {
  const { x: tx, y: ty } = CONFIG.turret;
  const tau = CONFIG.knockbackDecayMs / 1000 / 5;
  const breached = [];

  for (const z of state.zombies) {
    const dx = tx - z.x;
    const dy = ty - z.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const speed = speedFor(z.type) * (1 + CONFIG.speedPerWave * (state.wave - 1)) * state.mode.speed * speedMultiplier(state, z);
    z.vx = ux * speed;
    z.vy = uy * speed;

    let push = 0;
    if (z.knockback > 0) {
      push = z.knockback * (1 - Math.exp(-dtSec / tau));
      z.knockback -= push;
      if (z.knockback < SNAP_PX) {
        push += z.knockback;
        z.knockback = 0;
      }
    }

    z.x += z.vx * dtSec - ux * push;
    z.y += z.vy * dtSec - uy * push;

    if (Math.hypot(tx - z.x, ty - z.y) <= CONFIG.breachRadius) breached.push(z.id);
  }

  for (const id of breached) {
    removeZombie(state, id);
    state.perimeter = Math.max(0, state.perimeter - 1);
  }
  if (state.perimeter === 0) state.over = true;
  return { breached };
}
