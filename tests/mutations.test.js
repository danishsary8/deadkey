import test from 'node:test';
import assert from 'node:assert/strict';
import { MUTATIONS, offerMutations, applyMutation, speedMultiplier, createPick, pickKey, onWaveStart } from '../src/core/mutations.js';
import { applyKey, createState } from '../src/game/state.js';
import { stepZombies } from '../src/game/movement.js';
import { createRng } from '../src/core/rng.js';
import { CONFIG } from '../src/config.js';

const z = (id, word, x, y, type = 'walker') => ({ id, word, x, y, vx: 0, vy: 0, type, knockback: 0 });

test('offerMutations: 3 distinct ids, distinct first letters, none taken (200 seeds)', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const taken = seed % 2 ? ['chainArc'] : [];
    const o = offerMutations(createRng(seed), taken);
    assert.equal(o.length, 3);
    assert.equal(new Set(o).size, 3);
    assert.equal(new Set(o.map((id) => MUTATIONS[id].typeWord[0])).size, 3);
    for (const id of o) assert.ok(!taken.includes(id));
  }
});

test('picking by typing resolves to the typed mutation', () => {
  const pick = createPick(['chainArc', 'prefixMagnet', 'slowField']);
  let r = null;
  for (const k of 'MAGNET') r = pickKey(pick, k);
  assert.equal(r, 'prefixMagnet');
});

test('slowField: zombie inside the zone moves 0.7x as far as one outside', () => {
  const s = createState();
  applyMutation(s, 'slowField');
  s.zombies.push(z(1, 'AAAA', CONFIG.turret.x + 280, CONFIG.turret.y), z(2, 'BBBB', CONFIG.turret.x + 600, CONFIG.turret.y));
  stepZombies(s, 0.5);
  const near = 280 - (s.zombies.find((q) => q.id === 1).x - CONFIG.turret.x);
  const far = 600 - (s.zombies.find((q) => q.id === 2).x - CONFIG.turret.x);
  assert.ok(Math.abs(near / far - 0.7) < 0.01);
  assert.equal(speedMultiplier(createState(), z(3, 'CCCC', CONFIG.turret.x + 280, CONFIG.turret.y)), 1);
});

test('longShot triples score for words of 8+ letters', () => {
  const s = createState();
  applyMutation(s, 'longShot');
  s.zombies.push(z(1, 'NIGHTFALL', 0, 0));
  for (const k of 'NIGHTFALL') applyKey(s, k, 0);
  assert.equal(s.score, Math.round(9 * 1 * 3 * 1.25)); // x1.25: typed with no mistake (perfect word)
});

test('jamGuard: first typo each wave does not jam, second does, new wave re-arms', () => {
  const s = createState();
  applyMutation(s, 'jamGuard');
  s.zombies.push(z(1, 'DEAD', 0, 0));
  applyKey(s, 'X', 1000);
  assert.equal(s.jamUntilMs, 0);
  applyKey(s, 'X', 1000);
  assert.equal(s.jamUntilMs, 1000 + CONFIG.jamMs);
  s.jamUntilMs = 0;
  onWaveStart(s);
  applyKey(s, 'X', 5000);
  assert.equal(s.jamUntilMs, 0);
});

test('chainArc knocks back exactly one other zombie after a kill', () => {
  const s = createState();
  applyMutation(s, 'chainArc');
  s.zombies.push(z(1, 'DEAD', 600, 300), z(2, 'FISH', 650, 300), z(3, 'MOON', 900, 300));
  for (const k of 'DEAD') applyKey(s, k, 0);
  const moved = s.zombies.filter((q) => q.knockback > 0);
  assert.deepEqual(moved.map((q) => q.id), [2]);
});

test('overclock doubles knockback at combo 10+', () => {
  const s = createState();
  applyMutation(s, 'overclock');
  s.combo = 10;
  s.zombies.push(z(1, 'DEAD', 0, 0));
  applyKey(s, 'D', 0);
  assert.equal(s.zombies[0].knockback, CONFIG.knockbackPerHit * 2);
});

test('mutations reset with a new run', () => {
  const s = createState();
  applyMutation(s, 'slowField');
  assert.deepEqual(createState().mutations, []);
});
