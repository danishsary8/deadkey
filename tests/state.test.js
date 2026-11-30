import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, applyKey, removeZombie, clearBuffer } from '../src/game/state.js';

function stateWith(words) {
  const s = createState();
  words.forEach((word, i) => {
    s.zombies.push({ id: i + 1, word, x: 100 + i * 50, y: 100, vx: 0, vy: 0, type: 'walker', knockback: 0 });
  });
  return s;
}
const NOW = 1000;

test('advance: shared prefix lights every matching zombie and knocks them back', () => {
  const s = stateWith(['TRAIN', 'TRAP', 'TRASH', 'BRAIN']);
  applyKey(s, 'T', NOW);
  applyKey(s, 'R', NOW + 10);
  const r = applyKey(s, 'A', NOW + 20);
  assert.equal(r.kind, 'advance');
  assert.equal(s.buffer, 'TRA');
  assert.deepEqual(r.hitIds, [1, 2, 3]);
  for (const id of [1, 2, 3]) assert.ok(s.zombies.find((z) => z.id === id).knockback > 0);
  assert.equal(s.zombies.find((z) => z.id === 4).knockback, 0);
  assert.equal(s.zombies.length, 4);
});

test('kill: completing a word removes only that zombie and clears the buffer', () => {
  const s = stateWith(['TRAIN', 'TRAP', 'TRASH', 'BRAIN']);
  for (const k of ['T', 'R', 'A']) applyKey(s, k, NOW);
  const r = applyKey(s, 'P', NOW);
  assert.equal(r.kind, 'kill');
  assert.equal(r.killedId, 2);
  assert.deepEqual(s.zombies.map((z) => z.id), [1, 3, 4]);
  assert.equal(s.buffer, '');
  assert.equal(s.combo, 1);
  assert.equal(s.stats.correct, 4);
});

test('typo: resets combo, keeps the typed progress, flashes the wrong key and jams 250 ms', () => {
  const s = stateWith(['TRAIN', 'TRAP', 'TRASH', 'BRAIN']);
  s.combo = 5;
  for (const k of ['T', 'R', 'A']) applyKey(s, k, NOW);
  const r = applyKey(s, 'B', NOW);
  assert.equal(r.kind, 'typo');
  assert.equal(s.combo, 0);
  assert.equal(s.buffer, 'TRA');
  assert.deepEqual(s.lastTypo, { key: 'B', atMs: NOW });
  assert.equal(s.jamUntilMs, NOW + 250);
  assert.equal(s.stats.total, 4);
  assert.equal(s.stats.correct, 3);
});

test('typo mid-word: D E wrong-D then A D still finishes DEAD', () => {
  const s = stateWith(['DEAD', 'BRAIN']);
  applyKey(s, 'D', NOW);
  applyKey(s, 'E', NOW);
  assert.equal(applyKey(s, 'D', NOW).kind, 'typo');
  assert.equal(s.buffer, 'DE');
  applyKey(s, 'A', NOW + 300);
  const r = applyKey(s, 'D', NOW + 300);
  assert.equal(r.kind, 'kill');
  assert.equal(r.killedId, 1);
});

test('jam: keys during the jam are dropped and not counted; later keys work', () => {
  const s = stateWith(['TRAIN', 'BRAIN']);
  applyKey(s, 'X', NOW);
  const totalBefore = s.stats.total;
  const r = applyKey(s, 'T', NOW + 100);
  assert.equal(r.kind, 'jammed');
  assert.equal(s.stats.total, totalBefore);
  assert.equal(s.buffer, '');
  const r2 = applyKey(s, 'T', NOW + 251);
  assert.equal(r2.kind, 'advance');
  assert.equal(s.buffer, 'T');
});

test('Escape, Backspace and clearBuffer clear the buffer without penalty', () => {
  for (const key of ['Escape', 'Backspace']) {
    const s = stateWith(['TRAIN']);
    s.combo = 3;
    applyKey(s, 'T', NOW);
    const r = applyKey(s, key, NOW);
    assert.equal(r.kind, 'cleared');
    assert.equal(s.buffer, '');
    assert.equal(s.combo, 3);
    assert.equal(s.jamUntilMs, 0);
  }
  const s = stateWith(['TRAIN']);
  applyKey(s, 'T', NOW);
  clearBuffer(s);
  assert.equal(s.buffer, '');
});

test('removing the only matching zombie mid-word clears the buffer with no penalty', () => {
  const s = stateWith(['TRAP', 'BRAIN']);
  s.combo = 4;
  for (const k of ['T', 'R', 'A']) applyKey(s, k, NOW);
  removeZombie(s, 1);
  assert.equal(s.buffer, '');
  assert.equal(s.combo, 4);
  assert.equal(s.jamUntilMs, 0);
});

test('two keys in the same instant are both processed in order', () => {
  const s = stateWith(['TRAIN', 'BRAIN']);
  applyKey(s, 'T', NOW);
  applyKey(s, 'R', NOW);
  assert.equal(s.buffer, 'TR');
});

test('non-letter keys are ignored and change nothing', () => {
  const s = stateWith(['TRAIN']);
  const r = applyKey(s, ' ', NOW);
  assert.equal(r.kind, 'ignore');
  assert.equal(s.stats.total, 0);
});
