/**
 * Pushes overlapping zombies apart so a crowd spreads out instead of stacking.
 * Each overlapping pair is moved along the line between them; identical
 * positions get a deterministic nudge based on ids.
 */
export function separate(zombies, minDist, dtSec) {
  const maxMove = Math.max(minDist * 4 * dtSec, 0.5); // px per call, keeps motion smooth
  for (let i = 0; i < zombies.length; i++) {
    for (let j = i + 1; j < zombies.length; j++) {
      const a = zombies[i];
      const b = zombies[j];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let d = Math.hypot(dx, dy);
      if (d >= minDist) continue;
      if (d < 0.001) {
        const ang = (a.id * 2.399 + b.id * 1.618) % (Math.PI * 2);
        dx = Math.cos(ang);
        dy = Math.sin(ang);
        d = 1;
      }
      const push = Math.min((minDist - d) / 2, maxMove);
      const ux = dx / d;
      const uy = dy / d;
      a.x -= ux * push;
      a.y -= uy * push;
      b.x += ux * push;
      b.y += uy * push;
    }
  }
}
