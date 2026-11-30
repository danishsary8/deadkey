import test from 'node:test';
import assert from 'node:assert/strict';
import { isGold, pressure, rollingWpm, CALIBRATION_WPM } from '../src/core/difficulty.js';
import { generateWave } from '../src/core/wordGenerator.js';
import { createRng } from '../src/core/rng.js';

test('isGold when the word contains a weak key', () => {
  assert.equal(isGold('QUIZ', ['Q']), true);
  assert.equal(isGold('TRAIN', ['Q']), false);
  assert.equal(isGold('QUIZ', []), false);
});

test('pressure rises with wpm and with wave, within 0.5..2.0', () => {
  assert.ok(pressure(70, 5) > pressure(25, 5));
  assert.ok(pressure(40, 8) > pressure(40, 2));
  for (let w = 0; w <= 200; w += 10)
    for (let wave = 1; wave <= 30; wave++) {
      const p = pressure(w, wave);
      assert.ok(p >= 0.5 && p <= 2.0, `${w}/${wave}=${p}`);
    }
});

test('rollingWpm uses calibration under 5 words and ignores words older than the last 20', () => {
  assert.equal(rollingWpm([{ chars: 5, ms: 1000 }]), CALIBRATION_WPM);
  const slow = Array.from({ length: 30 }, () => ({ chars: 5, ms: 6000 })); // 10 wpm
  const fast = Array.from({ length: 20 }, () => ({ chars: 5, ms: 1000 })); // 60 wpm
  assert.equal(rollingWpm([...slow, ...fast]), 60);
});

test('weak keys Q and Z yield at least 30% more words containing them across 200 seeds', () => {
  const slots = ['walker', 'runner', 'walker', 'bomber', 'walker', 'runner'].map((type) => ({
    type,
    wordLen: { walker: [4, 6], runner: [3, 4], bomber: [5, 6] }[type],
  }));
  const count = (weak) => {
    let n = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const out = generateWave(createRng(seed), { slots, familyShare: 0.5, tier: 'medium', onScreen: [], weakKeys: weak });
      n += out.filter((w) => isGold(w, ['Q', 'Z'])).length;
    }
    return n;
  };
  const base = count([]);
  const boosted = count(['Q', 'Z']);
  assert.ok(base > 0, 'base must be non-zero for the comparison to mean anything');
  assert.ok(boosted >= base * 1.3, `${boosted} vs ${base}`);
});

import { applyKey, createState } from '../src/game/state.js';
import { createWaveRunner, waveSpec } from '../src/game/waves.js';

test('kills feed rolling speed into state.pressure', () => {
  const s = createState();
  for (let i = 0; i < 6; i++) {
    s.zombies.push({ id: i + 1, word: 'DEAD', x: 0, y: 0, vx: 0, vy: 0, type: 'walker', knockback: 0 });
    let t = i * 10000;
    for (const k of 'DEAD') applyKey(s, k, (t += 100));
  }
  assert.equal(s.recentWords.length, 6);
  assert.ok(s.pressure !== 1);
});

test('wave runner marks gold zombies from state.weakKeys', () => {
  const s = createState();
  s.weakKeys = ['Q'];
  const r = createWaveRunner(waveSpec(1), createRng(1), (_r, _t, _live) => 'QUIZ');
  r.tick(3000, s);
  assert.equal(s.zombies[0].gold, true);
});

test('no more than about a third of a wave is gold even when every word has a weak key', () => {
  const s = createState();
  s.weakKeys = ['A', 'E', 'I', 'O'];
  const words = ['DEAD', 'LEAF', 'BEAT', 'ZERO', 'GEAR', 'BEAR', 'TEAR', 'NEAR', 'HEAD', 'READ', 'LEAD', 'MEAT'];
  let i = 0;
  const r = createWaveRunner(waveSpec(1), createRng(2), () => words[i++ % words.length]);
  for (let n = 0; n < 40; n++) r.tick(3000, s);
  const gold = s.zombies.filter((q) => q.gold).length;
  assert.ok(gold <= Math.ceil(s.zombies.length * 0.35) + 1, `${gold}/${s.zombies.length}`);
  assert.ok(gold >= 1);
});
