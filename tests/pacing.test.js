import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { MODES, MODE_ORDER } from '../src/core/modes.js';
import { createState, pressKey, releaseHeld, lettersOnScreen, letterBudget } from '../src/game/state.js';
import { createWaveRunner } from '../src/game/waves.js';
import { createRng } from '../src/core/rng.js';

const z = (id, word) => ({ id, word, x: 900, y: CONFIG.laneYs[2], vx: 0, vy: 0, type: 'walker', knockback: 0 });

test('keys pressed during a jam are held, not lost, and replay in order once the jam ends', () => {
  const s = createState('normal');
  s.zombies.push(z(1, 'DOG'));
  assert.equal(pressKey(s, 'Q', 0).kind, 'typo');
  assert.equal(pressKey(s, 'D', 10).kind, 'held');
  assert.equal(pressKey(s, 'O', 20).kind, 'held');
  assert.deepEqual(releaseHeld(s, 100), []); // still jammed
  const out = releaseHeld(s, 1000);
  assert.deepEqual(out.map((r) => r.kind), ['advance', 'advance']);
  assert.equal(s.buffer, 'DO');
  assert.equal(pressKey(s, 'G', 1001).kind, 'kill');
});

test('held keys are capped so a long mash cannot queue forever', () => {
  const s = createState('normal');
  s.zombies.push(z(1, 'DOG'));
  pressKey(s, 'Q', 0);
  for (let i = 0; i < 30; i++) pressKey(s, 'D', 1 + i);
  assert.ok(s.held.length <= 8);
});

test('lettersOnScreen counts the letters still left to type', () => {
  const s = createState('normal');
  s.zombies.push(z(1, 'DOG'), z(2, 'BRAIN'));
  assert.equal(lettersOnScreen(s), 8);
  pressKey(s, 'D', 0);
  assert.equal(lettersOnScreen(s), 7);
});

test('the letter budget grows with the player measured speed and the level, with a floor', () => {
  const slow = createState('normal');
  const fast = createState('normal');
  fast.rollingWpm = 80;
  assert.ok(letterBudget(fast) > letterBudget(slow));
  const low = createState('normal');
  low.rollingWpm = 5;
  assert.ok(letterBudget(low) >= 8, 'always room for at least one or two words');
  for (let i = 1; i < MODE_ORDER.length; i++) {
    assert.ok(letterBudget(createState(MODE_ORDER[i])) >= letterBudget(createState(MODE_ORDER[i - 1])), MODE_ORDER[i]);
  }
});

test('spawning waits while the typing on screen is over budget', () => {
  const s = createState('chill');
  const words = ['ALPHABETICAL', 'BUTTERFLIES', 'CATASTROPHE'];
  words.forEach((w, i) => s.zombies.push(z(10 + i, w)));
  assert.ok(lettersOnScreen(s) > letterBudget(s));
  const r = createWaveRunner({ count: 2, mix: { walker: 2 }, spawnIntervalMs: 10 }, createRng(3), () => 'NEW');
  r.tick(5000, s);
  assert.equal(r.spawned, 0);
  s.zombies = [];
  r.tick(5000, s);
  assert.equal(r.spawned, 1);
});
