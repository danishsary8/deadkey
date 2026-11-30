/** A point on a circle of `radius` around `center`, at a random angle (full 360 degrees). */
export function spawnPosition(rng, center, radius) {
  const angle = rng() * Math.PI * 2;
  return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
}
