const GAP = 4;

/**
 * Takes badges with preferred centers and sizes, nudges them vertically until
 * no two rectangles overlap, and returns the final centers by id.
 */
export function layoutBadges(items) {
  const placed = items.map((it) => ({ ...it }));
  const order = [...placed].sort((a, b) => a.y - b.y || a.id - b.id);
  for (let pass = 0; pass < 40; pass++) {
    let moved = false;
    for (let i = 0; i < order.length; i++) {
      for (let j = 0; j < i; j++) {
        const a = order[j];
        const b = order[i];
        const needX = (a.w + b.w) / 2;
        const needY = (a.h + b.h) / 2 + GAP;
        if (Math.abs(a.x - b.x) < needX && Math.abs(a.y - b.y) < needY) {
          b.y = a.y + needY; // push the later (lower) badge down
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  return new Map(placed.map((p) => [p.id, { x: p.x, y: p.y }]));
}
