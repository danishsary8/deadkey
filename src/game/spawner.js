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
  // a boss is tall: keep its lane and the lanes next to it clear while it is alive
  const boss = zombies.find((z) => z.type === 'boss');
  const gap = CONFIG.laneYs[1] - CONFIG.laneYs[0];
  const open = CONFIG.laneYs.filter((ly) => !boss || Math.abs(ly - boss.y) > gap * 1.5);
  const free = open.filter((ly) => !zombies.some((z) => z.y === ly && z.x > CONFIG.spawnX - CONFIG.laneGapPx * 2));
  const lanes = free.length ? free : open.length ? open : CONFIG.laneYs;
  return { x: CONFIG.spawnX, y: lanes[Math.floor(rng() * lanes.length) % lanes.length] };
}
