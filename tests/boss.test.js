import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { BOSS_PHRASES, isBossWave } from '../src/data/bosses.js';
import { waveSpec, createWaveRunner, createWavePicker } from '../src/game/waves.js';
import { createState, applyKey } from '../src/game/state.js';
import { stepZombies } from '../src/game/movement.js';
import { explodeBomber, ENEMY_TYPES } from '../src/game/enemies.js';
import { createRng } from '../src/core/rng.js';

const typeWord = (s, w, t = 0) => [...w].map((c, i) => applyKey(s, c, t + i)).at(-1);

test('boss phrases: uppercase words, 3-5 per phrase, no word is a prefix of another in the same phrase', () => {
  assert.ok(BOSS_PHRASES.length >= 10);
  for (const p of BOSS_PHRASES) {
    assert.ok(p.length >= 3 && p.length <= 5, p.join(' '));
    for (const w of p) assert.match(w, /^[A-Z]{2,}$/);
    for (const a of p) for (const b of p) if (a !== b) assert.ok(!b.startsWith(a), `${a} / ${b}`);
  }
});

test('every 5th wave is a boss wave with one boss and fewer escorts', () => {
  assert.equal(isBossWave(5), true);
  assert.equal(isBossWave(4), false);
  assert.equal(waveSpec(5).mix.boss, 1);
  assert.equal(waveSpec(4).mix.boss ?? 0, 0);
  assert.ok(waveSpec(5).count < waveSpec(4).count + 2);
});

test('the boss spawns first and carries the rest of its phrase', () => {
  const s = createState();
  s.mode = { ...s.mode, budgetSec: 1000, maxAlive: 99 };
  const spec = waveSpec(5);
  const r = createWaveRunner(spec, createRng(4), createWavePicker(createRng(4), spec, 5));
  r.tick(10, s);
  const boss = s.zombies[0];
  assert.equal(boss.type, 'boss');
  assert.equal(boss.y, CONFIG.laneYs[2], 'the boss walks the middle lane');
  assert.ok(boss.phrase.length >= 2);
  assert.equal(boss.armor, boss.phrase.length + 1);
  for (let i = 0; i < 40; i++) r.tick(100000, s);
  // escorts never share a prefix with any boss word
  const bossWords = [boss.word, ...boss.phrase];
  for (const z of s.zombies.filter((q) => q.type !== 'boss'))
    for (const b of bossWords) assert.ok(!b.startsWith(z.word) && !z.word.startsWith(b), `${z.word} vs ${b}`);
});

test('finishing a boss word breaks one armour piece and moves to the next word; the last word kills it', () => {
  const s = createState();
  s.zombies.push({ id: 1, word: 'HOLD', phrase: ['THE', 'LINE'], armor: 3, x: 900, y: CONFIG.laneYs[2], vx: 0, vy: 0, type: 'boss', knockback: 0 });
  const r1 = typeWord(s, 'HOLD');
  assert.equal(r1.kind, 'armor');
  assert.equal(r1.left, 2);
  assert.equal(s.zombies[0].word, 'THE');
  assert.equal(s.buffer, '');
  assert.ok(s.zombies[0].knockback > 0);
  typeWord(s, 'THE', 10);
  const r3 = typeWord(s, 'LINE', 20);
  assert.equal(r3.kind, 'kill');
  assert.equal(r3.type, 'boss');
  assert.equal(s.zombies.length, 0);
});

test('a boss breaking through costs 3 wall points; bombers cannot blow up a boss', () => {
  const s = createState();
  s.zombies.push({ id: 1, word: 'HOLD', phrase: ['THE'], armor: 2, x: CONFIG.breachX + 0.1, y: CONFIG.laneYs[2], vx: 0, vy: 0, type: 'boss', knockback: 0 });
  stepZombies(s, 1 / 60);
  assert.equal(s.perimeter, CONFIG.perimeterMax - 3);
  const t = createState();
  t.zombies.push({ id: 1, word: 'BOOM', x: 600, y: 300, type: 'bomber', knockback: 0 }, { id: 2, word: 'HOLD', phrase: [], armor: 1, x: 610, y: 300, type: 'boss', knockback: 0 });
  explodeBomber(t, 1);
  assert.deepEqual(t.zombies.map((z) => z.id), [2]);
  assert.ok(ENEMY_TYPES.boss.speed < ENEMY_TYPES.brute.speed);
});
