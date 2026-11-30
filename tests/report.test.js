import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReport } from '../src/core/report.js';
import { createProfile, recordKey } from '../src/core/training.js';

const feed = (p, key, n, correct, ms) => {
  for (let i = 0; i < n; i++) recordKey(p, { key, correct, latencyMs: ms });
};
const run = { avgWpm: 40, peakWpm: 55, accuracy: 93, bestCombo: 17, score: 1234, wave: 6 };

test('weak keys are weak; keys slower than the player mean are slower; others smooth', () => {
  const after = createProfile();
  feed(after, 'Q', 10, false, 900); // weak
  feed(after, 'E', 10, true, 100);
  feed(after, 'A', 10, true, 100);
  feed(after, 'P', 10, true, 300); // above the mean, not weak enough to rank first
  feed(after, 'S', 10, true, 100);
  const r = buildReport(run, createProfile(), after);
  assert.equal(r.keyStates.Q, 'weak');
  assert.equal(r.keyStates.E, 'smooth');
  assert.ok(['weak', 'slower'].includes(r.keyStates.P));
  assert.deepEqual(r.stats, run);
});

test('deltas: 10% faster is faster, 10% slower is slower, else same', () => {
  const before = createProfile();
  const after = createProfile();
  feed(before, 'A', 10, true, 200); feed(after, 'A', 10, true, 170);
  feed(before, 'B', 10, true, 200); feed(after, 'B', 10, true, 230);
  feed(before, 'C', 10, true, 200); feed(after, 'C', 10, true, 205);
  const t = Object.fromEntries(buildReport(run, before, after).deltas.map((d) => [d.key, d.trend]));
  assert.deepEqual(t, { A: 'faster', B: 'slower', C: 'same' });
});

test('an empty before profile gives no deltas', () => {
  const after = createProfile();
  feed(after, 'A', 10, true, 150);
  assert.deepEqual(buildReport(run, createProfile(), after).deltas, []);
});
