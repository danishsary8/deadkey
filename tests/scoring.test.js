import test from 'node:test';
import assert from 'node:assert/strict';
import { wpm, accuracy, wordScore } from '../src/core/scoring.js';
import { applyKey, createState } from '../src/game/state.js';

test('wpm counts 5 keys as one word per minute', () => {
  assert.equal(wpm(300, 60000), 60);
  assert.equal(wpm(5, 0), 0);
});

test('accuracy is a percentage and 100 when nothing typed', () => {
  assert.equal(accuracy(96, 100), 96);
  assert.equal(accuracy(0, 0), 100);
});

test('wordScore = length x combo, gold doubles, pressure multiplies', () => {
  assert.equal(wordScore({ length: 5, combo: 12, gold: false, pressure: 1 }), 60);
  assert.equal(wordScore({ length: 5, combo: 12, gold: true, pressure: 1 }), 120);
  assert.equal(wordScore({ length: 5, combo: 12, gold: false, pressure: 1.5 }), 90);
});

test('a kill adds wordScore to the state score using the new combo', () => {
  const s = createState();
  s.zombies.push({ id: 1, word: 'DEAD', x: 0, y: 0, vx: 0, vy: 0, type: 'walker', knockback: 0 });
  for (const k of 'DEAD') applyKey(s, k, 0);
  assert.equal(s.combo, 1);
  assert.equal(s.score, 5); // 4, x1.25 for a perfect word
});

test('a gold zombie scores double', () => {
  const s = createState();
  s.zombies.push({ id: 1, word: 'DEAD', x: 0, y: 0, vx: 0, vy: 0, type: 'walker', knockback: 0, gold: true });
  for (const k of 'DEAD') applyKey(s, k, 0);
  assert.equal(s.score, 10); // 8, x1.25 for a perfect word
});
