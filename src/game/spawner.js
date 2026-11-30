import { CONFIG } from '../config.js';

/** Y of the lane closest to `y`. */
export function nearestLaneY(y) {
  return CONFIG.laneYs.reduce((best, ly) => (Math.abs(ly - y) < Math.abs(best - y) ? ly : best), CONFIG.laneYs[0]);
}

/**
 * Where a new zombie enters: just off the right edge, in a random lane.
 * Lanes whose last zombie is still near the entrance are skipped so words do not pile up.
 */
export function spawnPosition(rng, zombies = []) {
  const free = CONFIG.laneYs.filter((ly) => !zombies.some((z) => z.y === ly && z.x > CONFIG.spawnX - CONFIG.laneGapPx * 2));
  const lanes = free.length ? free : CONFIG.laneYs;
  return { x: CONFIG.spawnX, y: lanes[Math.floor(rng() * lanes.length) % lanes.length] };
}
