import test from 'node:test';
import assert from 'node:assert/strict';
import { runBot } from '../tools/bot.js';

const seeds = Array.from({ length: 20 }, (_, i) => i + 1);

test('a 25 WPM bot survives wave 1 on every seed', () => {
  for (const seed of seeds) assert.equal(runBot({ wpm: 25, wave: 1, seed }).survived, true, `seed ${seed}`);
});

test('a perfect 25 WPM bot does not survive wave 16 (fair pacing lets it go further than before)', () => {
  for (const seed of seeds) assert.equal(runBot({ wpm: 25, wave: 16, seed }).survived, false, `seed ${seed}`);
});

test('a 70 WPM bot survives wave 10 with perimeter >= 3 on at least 15 of 20 seeds', () => {
  const good = seeds.filter((seed) => {
    const r = runBot({ wpm: 70, wave: 10, seed });
    return r.survived && r.perimeterLeft >= 3;
  }).length;
  assert.ok(good >= 15, `only ${good}/20`);
});

import { applyKey, createState } from '../src/game/state.js';
import { MODES, capTier } from '../src/core/modes.js';

test('beginner: a 15 WPM bot survives wave 5 on every seed', () => {
  for (const seed of seeds) assert.equal(runBot({ wpm: 15, wave: 5, seed, mode: 'beginner' }).survived, true, `seed ${seed}`);
});

test('hard is harder than normal for the same typist', () => {
  const left = (mode) => seeds.reduce((a, seed) => a + runBot({ wpm: 40, wave: 10, seed, mode }).perimeterLeft, 0);
  assert.ok(left('hard') < left('normal'));
});

test('beginner never jams the weapon on a typo; normal does', () => {
  const mk = (mode) => {
    const s = createState(mode);
    s.zombies.push({ id: 1, word: 'DEAD', x: 0, y: 0, vx: 0, vy: 0, type: 'walker', knockback: 0 });
    return s;
  };
  const b = mk('beginner');
  applyKey(b, 'X', 1000);
  assert.equal(applyKey(b, 'D', 1000).kind, 'advance'); // not jammed: the very next key still works
  const n = mk('normal');
  applyKey(n, 'X', 1000);
  assert.ok(n.jamUntilMs > 1000);
});

test('capTier never exceeds the mode cap; unknown mode falls back to normal', () => {
  assert.equal(capTier('hard', MODES.beginner.maxTier), 'easy');
  assert.equal(capTier('medium', 'hard'), 'medium');
  assert.equal(createState('nope').mode.id, 'normal');
});
