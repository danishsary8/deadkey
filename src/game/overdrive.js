import { CONFIG } from '../config.js';

/** Pushes every zombie back to the right edge and spends the charge. */
export function fireOverdrive(state) {
  for (const z of state.zombies) {
    z.x = CONFIG.spawnX;
    z.knockback = 0;
  }
  state.overdriveReady = false;
  state.streak = 0;
}
