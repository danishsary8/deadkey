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

/** Moves a badge so its whole rectangle sits inside the field; off-screen zombies get a badge on the nearest edge. */
export function clampToField(item, field) {
  const x = Math.min(field.right - item.w / 2, Math.max(field.left + item.w / 2, item.x));
  const y = Math.min(field.bottom - item.h / 2, Math.max(field.top + item.h / 2, item.y));
  return { ...item, x, y };
}
