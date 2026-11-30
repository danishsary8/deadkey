import { CONFIG } from '../config.js';

/** Pushes every zombie back out to the spawn ring and spends the charge. */
export function fireOverdrive(state) {
  const { x: tx, y: ty } = CONFIG.turret;
  for (const z of state.zombies) {
    let dx = z.x - tx;
    let dy = z.y - ty;
    let d = Math.hypot(dx, dy);
    if (d < 0.001) {
      dx = 1;
      dy = 0;
      d = 1;
    }
    z.x = tx + (dx / d) * CONFIG.spawnRadius;
    z.y = ty + (dy / d) * CONFIG.spawnRadius;
    z.knockback = 0;
  }
  state.overdriveReady = false;
  state.streak = 0;
}
