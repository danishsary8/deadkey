import { resolveKey } from './matcher.js';
import { CONFIG } from '../config.js';

/** Upgrades the player picks between waves by typing their word. */
export const MUTATIONS = {
  chainArc: { id: 'chainArc', name: 'Chain Arc', typeWord: 'ARC', description: 'Each kill shoves the nearest zombie back.' },
  prefixMagnet: { id: 'prefixMagnet', name: 'Prefix Magnet', typeWord: 'MAGNET', description: 'Zombies sharing a prefix drift together.' },
  overclock: { id: 'overclock', name: 'Overclock', typeWord: 'OVERCLOCK', description: 'At combo 10+, every hit knocks back twice as hard.' },
  slowField: { id: 'slowField', name: 'Slow Field', typeWord: 'SLOW', description: 'Zombies near your base move 30% slower.' },
  jamGuard: { id: 'jamGuard', name: 'Jam Guard', typeWord: 'GUARD', description: 'The first typo each wave never jams.' },
  longShot: { id: 'longShot', name: 'Long Shot', typeWord: 'SHOT', description: 'Words of 8+ letters score triple.' },
};

/** Three distinct, not-yet-taken mutations whose type-words start with different letters. */
export function offerMutations(rng, taken) {
  const pool = Object.keys(MUTATIONS).filter((id) => !taken.includes(id));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const out = [];
  const letters = new Set();
  for (const id of pool) {
    const l = MUTATIONS[id].typeWord[0];
    if (letters.has(l)) continue;
    letters.add(l);
    out.push(id);
    if (out.length === 3) break;
  }
  return out;
}

export const hasMutation = (state, id) => state.mutations.includes(id);

export function applyMutation(state, id) {
  if (!hasMutation(state, id)) state.mutations.push(id);
  if (id === 'jamGuard') state.jamGuardReady = true;
}

/** Called when a wave starts: re-arms per-wave effects. */
export function onWaveStart(state) {
  state.jamGuardReady = hasMutation(state, 'jamGuard');
}

/** Speed multiplier for a zombie from active mutations (slowField). */
export function speedMultiplier(state, zombie) {
  if (!hasMutation(state, 'slowField')) return 1;
  const d = Math.hypot(zombie.x - CONFIG.turret.x, zombie.y - CONFIG.turret.y);
  return d <= CONFIG.slowFieldRadius ? 0.7 : 1;
}

/** Pulls zombies that share a 2-letter prefix toward each other (prefixMagnet). */
export function applyMagnet(state, dtSec) {
  if (!hasMutation(state, 'prefixMagnet')) return;
  const groups = new Map();
  for (const z of state.zombies) {
    const k = z.word.slice(0, 2);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(z);
  }
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const cx = g.reduce((s, z) => s + z.x, 0) / g.length;
    const cy = g.reduce((s, z) => s + z.y, 0) / g.length;
    for (const z of g) {
      const dx = cx - z.x;
      const dy = cy - z.y;
      const d = Math.hypot(dx, dy);
      if (d < 1) continue;
      const step = Math.min(d, 25 * dtSec);
      z.x += (dx / d) * step;
      z.y += (dy / d) * step;
    }
  }
}

/** The pick screen: type the word of the upgrade you want. */
export function createPick(ids) {
  return { ids, buffer: '', zombies: ids.map((id, i) => ({ id: i + 1, word: MUTATIONS[id].typeWord })) };
}

/** Feeds one key to the pick screen; returns the chosen mutation id or null. */
export function pickKey(pick, key) {
  const r = resolveKey(pick.buffer, key, pick.zombies);
  if (r.kind === 'advance') pick.buffer = r.buffer;
  if (r.kind === 'kill') {
    pick.buffer = '';
    return pick.ids[r.id - 1];
  }
  return null;
}
