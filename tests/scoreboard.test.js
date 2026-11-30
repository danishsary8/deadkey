import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validBoard, cleanName, validateEntry, entryKey, parseKey, topEntries, MAX_SCORE } from '../netlify/functions/lib/scoreboard.mjs';
import { boardFor, submitScore, fetchBoard } from '../src/core/leaderboard.js';

test('boards: only today-style daily boards and known survival levels are accepted', () => {
  assert.equal(validBoard('daily-2026-11-30'), true);
  assert.equal(validBoard('survive-normal'), true);
  assert.equal(validBoard('survive-godmode'), false);
  assert.equal(validBoard('../etc'), false);
  assert.equal(validBoard('daily-30-11-2026'), false);
});

test('names: trimmed to safe letters, numbers, spaces, dash and underscore, 3 to 12 long', () => {
  assert.equal(cleanName('  Danish  '), 'Danish');
  assert.equal(cleanName('<script>x</script>'), 'scriptxscrip');
  assert.equal(cleanName('ab'), null);
  assert.equal(cleanName('a'.repeat(40)).length, 12);
});

test('entries: scores and waves must be whole numbers in range', () => {
  assert.equal(validateEntry({ board: 'survive-normal', name: 'Dan', score: 120, wave: 4 }).ok, true);
  assert.equal(validateEntry({ board: 'survive-normal', name: 'Dan', score: -1, wave: 4 }).ok, false);
  assert.equal(validateEntry({ board: 'survive-normal', name: 'Dan', score: MAX_SCORE + 1, wave: 4 }).ok, false);
  assert.equal(validateEntry({ board: 'survive-normal', name: 'Dan', score: 1.5, wave: 4 }).ok, false);
  assert.equal(validateEntry({ board: 'nope', name: 'Dan', score: 5, wave: 1 }).ok, false);
  assert.equal(validateEntry({ board: 'survive-normal', name: '!', score: 5, wave: 1 }).ok, false);
});

test('each score is its own key; parsing keys gives the top list without reading every entry', () => {
  const keys = [
    entryKey('survive-normal', { name: 'Ann', score: 300, wave: 6 }, 'a1'),
    entryKey('survive-normal', { name: 'Bo Li', score: 900, wave: 9 }, 'b2'),
    entryKey('survive-normal', { name: 'Cy', score: 50, wave: 2 }, 'c3'),
  ];
  assert.deepEqual(parseKey(keys[1]), { name: 'Bo Li', score: 900, wave: 9 });
  const top = topEntries(keys, 2);
  assert.deepEqual(top.map((e) => e.name), ['Bo Li', 'Ann']);
  assert.equal(parseKey('survive-normal/garbage'), null);
});

test('client: board names, posting and fetching with a fake server, and offline handling', async () => {
  assert.equal(boardFor({ daily: '2026-11-30', mode: { id: 'normal' } }), 'daily-2026-11-30');
  assert.equal(boardFor({ mode: { id: 'hard' } }), 'survive-hard');
  const ok = async (url, opts) => ({ ok: true, json: async () => (opts?.method === 'POST' ? { rank: 3 } : { entries: [{ name: 'Ann', score: 9, wave: 2 }] }) });
  assert.deepEqual(await submitScore({ board: 'survive-normal', name: 'Dan', score: 9, wave: 2 }, ok), { ok: true, rank: 3 });
  assert.deepEqual(await fetchBoard('survive-normal', ok), { ok: true, entries: [{ name: 'Ann', score: 9, wave: 2 }] });
  const down = async () => {
    throw new Error('offline');
  };
  assert.equal((await fetchBoard('survive-normal', down)).ok, false);
  const missing = async () => ({ ok: false, status: 404, json: async () => ({}) });
  assert.equal((await submitScore({ board: 'survive-normal', name: 'Dan', score: 9, wave: 2 }, missing)).ok, false);
});
