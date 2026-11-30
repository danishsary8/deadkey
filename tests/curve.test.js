import test from 'node:test';
import assert from 'node:assert/strict';
import { runBot } from '../tools/bot.js';

const seeds = Array.from({ length: 20 }, (_, i) => i + 1);

test('a 25 WPM bot survives wave 1 on every seed', () => {
  for (const seed of seeds) assert.equal(runBot({ wpm: 25, wave: 1, seed }).survived, true, `seed ${seed}`);
});

test('a 25 WPM bot does not survive wave 10', () => {
  for (const seed of seeds) assert.equal(runBot({ wpm: 25, wave: 10, seed }).survived, false, `seed ${seed}`);
});

test('a 70 WPM bot survives wave 10 with perimeter >= 3 on at least 15 of 20 seeds', () => {
  const good = seeds.filter((seed) => {
    const r = runBot({ wpm: 70, wave: 10, seed });
    return r.survived && r.perimeterLeft >= 3;
  }).length;
  assert.ok(good >= 15, `only ${good}/20`);
});
