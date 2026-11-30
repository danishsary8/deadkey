/** Every tunable constant lives here. Values pinned by the design spec are marked (spec). */
export const CONFIG = {
  // Canvas and layout (spec: docs/design/Main.dc.html)
  width: 1280,
  height: 720,
  turret: { x: 640, y: 350 },
  breachRadius: 190,
  safeRadius: 70,
  spawnRadius: 640,

  // Input and combat (spec)
  jamMs: 250,
  overdriveKeys: 25,
  perimeterMax: 10,
  weakKeyCount: 4,
  profileStorageKey: 'deadkey.profile.v1',

  // Tunables (designer's calls, adjust in Task 19)
  speedPerWave: 0.07,
  slowFieldRadius: 320,
  knockbackPerHit: 18,
  knockbackDecayMs: 400,
  bomberRadius: 140,
  maxShakePx: 12,
  breathingMs: 3000,
};
