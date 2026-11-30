import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODES, MODE_ORDER, createBests, recordBest, bestOf, serializeBests, deserializeBests, modeStats } from '../src/core/modes.js';
import { applyKey, createState } from '../src/game/state.js';
import { createWaveRunner, waveSpec } from '../src/game/waves.js';
import { createRng } from '../src/core/rng.js';
import { createFlow } from '../src/game/flow.js';
import { CONFIG } from '../src/config.js';

test('seven difficulty levels, ordered from gentlest to hardest', () => {
  assert.deepEqual(MODE_ORDER, ['chill', 'beginner', 'easy', 'normal', 'hard', 'nightmare', 'hardcore']);
  for (let i = 1; i < MODE_ORDER.length; i++) {
    const a = MODES[MODE_ORDER[i - 1]];
    const b = MODES[MODE_ORDER[i]];
    assert.ok(b.speed >= a.speed, `${b.id} is at least as fast as ${a.id}`);
    assert.ok(b.spawn <= a.spawn, `${b.id} spawns at least as often as ${a.id}`);
    assert.ok(b.wall <= a.wall, `${b.id} has no more wall than ${a.id}`);
  }
  for (const id of MODE_ORDER) assert.ok(MODES[id].name && MODES[id].blurb && MODES[id].color);
});

test('a run starts with the mode wall and wave', () => {
  const s = createState('chill');
  assert.equal(s.perimeter, MODES.chill.wall);
  assert.equal(s.perimeterMax, MODES.chill.wall);
  assert.equal(createState('nightmare').wave, MODES.nightmare.startWave);
  assert.equal(createState().perimeterMax, CONFIG.perimeterMax);
});

test('hardcore: a typo also breaks the wall; other modes do not', () => {
  const h = createState('hardcore');
  h.zombies.push({ id: 1, word: 'DEAD', x: 900, y: 315, vx: 0, vy: 0, type: 'walker', knockback: 0 });
  const before = h.perimeter;
  assert.equal(applyKey(h, 'Q', 0).kind, 'typo');
  assert.equal(h.perimeter, before - 1);
  const n = createState('normal');
  n.zombies.push({ id: 1, word: 'DEAD', x: 900, y: 315, vx: 0, vy: 0, type: 'walker', knockback: 0 });
  applyKey(n, 'Q', 0);
  assert.equal(n.perimeter, CONFIG.perimeterMax);
});

test('the mode spawn factor stretches the time between spawns', () => {
  const spec = { ...waveSpec(1), spawnIntervalMs: 1000 };
  const pick = (() => { let i = 0; return () => `W${i++}`; })();
  const slow = createState('chill');
  const r = createWaveRunner(spec, createRng(1), pick);
  r.tick(1, slow); // first spawn is immediate
  r.tick(1000, slow);
  assert.equal(r.spawned, 1, 'chill waits longer than the base interval');
  r.tick(1000 * MODES.chill.spawn, slow);
  assert.equal(r.spawned, 2);
});

test('best wave per mode is kept, saved and restored; bad data is ignored', () => {
  const b = createBests();
  assert.equal(recordBest(b, 'normal', { wave: 5, score: 900 }), true);
  assert.equal(recordBest(b, 'normal', { wave: 4, score: 2000 }), false);
  assert.equal(recordBest(b, 'normal', { wave: 7, score: 100 }), true);
  assert.deepEqual(bestOf(b, 'normal'), { wave: 7, score: 2000 });
  assert.equal(bestOf(b, 'hard'), null);
  assert.deepEqual(deserializeBests(serializeBests(b)), b);
  assert.deepEqual(deserializeBests('{bad'), createBests());
  assert.deepEqual(deserializeBests('{"zzz":{"wave":3}}'), createBests());
});

test('modeStats gives readable labels for the chooser', () => {
  const s = modeStats(MODES.chill);
  assert.ok(s.some(([k]) => k === 'Wall'));
  assert.ok(s.every(([, v]) => typeof v === 'string' && v.length > 0));
});

test('flow: menu -> modes -> playing, and modes -> back to menu', () => {
  const f = createFlow();
  f.send('modes');
  assert.equal(f.state, 'modes');
  f.send('back');
  assert.equal(f.state, 'menu');
  f.send('modes');
  f.send('start');
  assert.equal(f.state, 'playing');
});
