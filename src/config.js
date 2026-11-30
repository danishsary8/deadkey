/** Every tunable constant lives here. Values pinned by the design spec are marked (spec). */
export const CONFIG = {
  // Canvas and layout (spec: docs/design/Main.dc.html)
  width: 1280,
  height: 720,
  // Lane layout: the soldier guards the left, zombies walk in from the right along five lanes.
  turret: { x: 140, y: 315 },
  laneYs: [125, 220, 315, 410, 505],
  breachX: 250, // a zombie that reaches this x gets past the wall
  spawnX: 1340, // just off the right edge
  laneSpeedScale: 1.6, // the field is wider than the old ring, so zombies walk faster
  laneGapPx: 90, // minimum spacing between zombies in one lane

  // Input and combat (spec)
  jamMs: 250,
  overdriveKeys: 25,
  perimeterMax: 10,
  weakKeyCount: 4,
  profileStorageKey: 'deadkey.profile.v1',

  // Tunables (designer's calls, adjust in Task 19)
  speedPerWave: 0.05,
  slowFieldRadius: 420,
  knockbackPerHit: 18,
  knockbackDecayMs: 400,
  bomberRadius: 140,
  maxShakePx: 12,
  breathingMs: 3000,
};
