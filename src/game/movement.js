import { CONFIG } from '../config.js';
import { removeZombie } from './state.js';
import { ENEMY_TYPES } from './enemies.js';
import { speedMultiplier } from '../core/mutations.js';
import { nearestLaneY } from './spawner.js';

/** Walking speed in px/s for an enemy type (before wave and mode scaling). */
export function speedFor(type) {
  return ENEMY_TYPES[type].speed;
}

const SNAP_PX = 0.5;
const REACTION_SEC = 1.5;

/**
 * Fairness floor: the fewest seconds a zombie with this word may take to cross the field.
 * Enough for a typist at the mode's target speed to notice it and type the whole word.
 */
export function minTravelSec(word, mode) {
  return REACTION_SEC + (word.length * 12) / (mode.targetWpm ?? 25);
}

/**
 * Walks every zombie left along its lane, spends any knockback by pushing it
 * back to the right, and removes zombies that reach the wall (each costs one
 * perimeter point, never below zero). Returns { breached: ids }.
 */
export function stepZombies(state, dtSec) {
  const tau = CONFIG.knockbackDecayMs / 1000 / 5;
  const breached = [];

  for (const z of state.zombies) {
    const speed = speedFor(z.type) * CONFIG.laneSpeedScale * (1 + CONFIG.speedPerWave * (state.wave - 1)) * state.mode.speed * speedMultiplier(state, z);
    const fairCap = (CONFIG.spawnX - CONFIG.breachX) / minTravelSec(z.word, state.mode);
    z.vx = -Math.min(speed, fairCap);
    z.vy = 0;

    let push = 0;
    if (z.knockback > 0) {
      push = z.knockback * (1 - Math.exp(-dtSec / tau));
      z.knockback -= push;
      if (z.knockback < SNAP_PX) {
        push += z.knockback;
        z.knockback = 0;
      }
    }

    z.x += z.vx * dtSec + push;
    z.y += (nearestLaneY(z.y) - z.y) * Math.min(1, dtSec * 10); // settle back into the lane

    if (z.x <= CONFIG.breachX) breached.push(z.id);
  }

  for (const id of breached) {
    const z = state.zombies.find((q) => q.id === id);
    removeZombie(state, id);
    state.perimeter = Math.max(0, state.perimeter - (ENEMY_TYPES[z.type].breachCost ?? 1));
  }
  if (state.perimeter === 0) state.over = true;
  return { breached };
}
