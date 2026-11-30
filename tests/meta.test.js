import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHistory, recordRun, serializeHistory, deserializeHistory, recentRuns, bestWaveEver, HISTORY_MAX } from '../src/core/history.js';
import { dateKey, dailySeed, createDaily, recordDaily, DAILY_WAVES, serializeDaily, deserializeDaily, playedToday } from '../src/core/daily.js';
import { UNLOCKS, isItemUnlocked, requirementText, createCosmetics, equip, deserializeCosmetics } from '../src/core/unlocks.js';

const run = (o = {}) => ({ date: '2026-11-30', kind: 'survive', mode: 'normal', wpm: 40, accuracy: 95, wave: 6, score: 500, words: 30, bossKills: 0, timeMs: 90000, ...o });

test('history keeps the most recent runs, adds up totals, and survives bad saved data', () => {
  const h = createHistory();
  for (let i = 0; i < HISTORY_MAX + 5; i++) recordRun(h, run({ wpm: i }));
  assert.equal(h.runs.length, HISTORY_MAX);
  assert.equal(h.runs.at(-1).wpm, HISTORY_MAX + 4);
  assert.equal(h.totals.runs, HISTORY_MAX + 5);
  assert.equal(h.totals.words, 30 * (HISTORY_MAX + 5));
  recordRun(h, run({ bossKills: 2, wave: 12 }));
  assert.equal(h.totals.bossKills, 2);
  assert.equal(bestWaveEver(h), 12);
  assert.equal(recentRuns(h, 10).length, 10);
  assert.deepEqual(deserializeHistory(serializeHistory(h)), h);
  assert.deepEqual(deserializeHistory('{bad'), createHistory());
  assert.deepEqual(deserializeHistory('{"runs":[{"wpm":"x"}],"totals":{"runs":-4}}').runs, []);
});

test('daily: the same date always gives the same seed, different dates differ', () => {
  const d = new Date(2026, 10, 30, 21, 15);
  assert.equal(dateKey(d), '2026-11-30');
  assert.equal(dailySeed('2026-11-30'), dailySeed('2026-11-30'));
  assert.notEqual(dailySeed('2026-11-30'), dailySeed('2026-12-01'));
  assert.ok(DAILY_WAVES === 5, 'the daily ends with the wave 5 boss');
});

test('daily: best score per day, and a streak of consecutive days', () => {
  const dly = createDaily();
  assert.equal(recordDaily(dly, '2026-11-29', 300, true).isBest, true);
  assert.equal(dly.streak, 1);
  assert.equal(recordDaily(dly, '2026-11-30', 200, false).isBest, true);
  assert.equal(dly.streak, 2);
  assert.equal(recordDaily(dly, '2026-11-30', 150, true).isBest, false);
  assert.equal(dly.best['2026-11-30'], 200);
  assert.equal(dly.streak, 2, 'playing twice on one day keeps the streak');
  recordDaily(dly, '2026-12-05', 100, true);
  assert.equal(dly.streak, 1, 'a missed day resets the streak');
  assert.equal(playedToday(dly, '2026-12-05'), true);
  assert.deepEqual(deserializeDaily(serializeDaily(dly)), dly);
  assert.deepEqual(deserializeDaily('nope'), createDaily());
});

test('unlocks: free items are open, others open when their requirement is met', () => {
  const none = { stars: 0, bestWave: 0, bossKills: 0, words: 0, dailyStreak: 0 };
  const lots = { stars: 36, bestWave: 30, bossKills: 10, words: 5000, dailyStreak: 30 };
  for (const kind of ['soldier', 'laser', 'title']) {
    const items = UNLOCKS.filter((u) => u.kind === kind);
    assert.ok(items.length >= 4, kind);
    assert.ok(items.some((u) => isItemUnlocked(u, none)), `${kind} has a free item`);
    assert.ok(items.every((u) => isItemUnlocked(u, lots)), `${kind} all open with lots of progress`);
  }
  const locked = UNLOCKS.find((u) => !isItemUnlocked(u, none));
  assert.match(requirementText(locked), /\d/);
});

test('cosmetics: equip only unlocked items; bad saved data falls back to defaults', () => {
  const none = { stars: 0, bestWave: 0, bossKills: 0, words: 0, dailyStreak: 0 };
  const c = createCosmetics();
  const locked = UNLOCKS.find((u) => u.kind === 'laser' && !isItemUnlocked(u, none));
  assert.equal(equip(c, locked.id, none), false);
  assert.notEqual(c.laser, locked.id);
  assert.equal(equip(c, locked.id, { ...none, stars: 99, bestWave: 99, bossKills: 99, words: 1e5, dailyStreak: 99 }), true);
  assert.equal(c.laser, locked.id);
  assert.deepEqual(deserializeCosmetics('{"laser":"nonsense"}'), createCosmetics());
});

test('practice lesson: built from weak keys, every word contains one, never part of the course', async () => {
  const { practiceLesson, lessonPool, LESSONS } = await import('../src/core/lessons.js');
  const l = practiceLesson(['Q', 'Z']);
  assert.equal(l.practice, true);
  assert.ok(!LESSONS.includes(l));
  const pool = lessonPool(l);
  assert.ok(pool.length > 0 && pool.every((w) => w.includes('Q') || w.includes('Z')));
  assert.equal(practiceLesson([]).focus.length, 4);
});

test('kills and boss kills are counted on the run', async () => {
  const { createState, applyKey } = await import('../src/game/state.js');
  const s = createState();
  s.zombies.push({ id: 1, word: 'AB', phrase: [], armor: 1, x: 900, y: 315, vx: 0, vy: 0, type: 'boss', knockback: 0 });
  s.zombies.push({ id: 2, word: 'CD', x: 900, y: 125, vx: 0, vy: 0, type: 'walker', knockback: 0 });
  for (const k of 'ABCD') applyKey(s, k, 0);
  assert.equal(s.kills, 2);
  assert.equal(s.bossKills, 1);
});
