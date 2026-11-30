import { test } from 'node:test';
import assert from 'node:assert/strict';
import { waveSpec, createWaveRunner, isWaveClear, createWaveDirector, BREATHING_MS } from '../src/game/waves.js';
import { pickPlaceholderWord } from '../src/game/placeholderWords.js';
import { createState } from '../src/game/state.js';
import { stepZombies } from '../src/game/movement.js';
import { createRng } from '../src/core/rng.js';
import { CONFIG } from '../src/config.js';

const sum = (mix) => Object.values(mix).reduce((a, b) => a + b, 0);

test('wave composition introduces enemy types in the designed order', () => {
  assert.equal(waveSpec(1).mix.runner + waveSpec(1).mix.bomber + waveSpec(1).mix.brute, 0);
  assert.ok(waveSpec(2).mix.runner > 0);
  assert.equal(waveSpec(2).mix.bomber, 0);
  assert.ok(waveSpec(3).mix.bomber > 0);
  assert.equal(waveSpec(3).mix.brute, 0);
  assert.ok(waveSpec(4).mix.brute > 0);
});

test('mix always sums to count; count never shrinks (boss waves aside); spawn interval never grows or drops below 900 ms', () => {
  let prev = waveSpec(1);
  for (let w = 1; w <= 15; w++) {
    const s = waveSpec(w);
    if (s.mix.boss) {
      assert.equal(sum(s.mix), s.count, `boss wave ${w}`);
      continue; // boss waves trade half the escorts for a boss
    }
    assert.equal(sum(s.mix), s.count, `wave ${w}`);
    assert.ok(s.mix.walker >= 1, `wave ${w} keeps at least one walker`);
    assert.ok(s.count >= prev.count);
    assert.ok(s.spawnIntervalMs <= prev.spawnIntervalMs);
    assert.ok(s.spawnIntervalMs >= 900);
    prev = s;
  }
});

test('a wave runner spawns exactly the planned mix at the right edge, in lanes with unique words', () => {
  const state = createState();
  state.mode = { ...state.mode, budgetSec: 1000 }; // this test is about the mix, not pacing
  const spec = { count: 4, mix: { walker: 2, runner: 1, brute: 0, bomber: 1 }, spawnIntervalMs: 100 };
  const runner = createWaveRunner(spec, createRng(3), pickPlaceholderWord);
  for (let i = 0; i < 8; i++) runner.tick(100, state);
  assert.equal(runner.spawned, 4);
  assert.equal(runner.done, true);
  const types = state.zombies.map((z) => z.type).sort();
  assert.deepEqual(types, ['bomber', 'runner', 'walker', 'walker']);
  for (const z of state.zombies) {
    assert.equal(z.x, CONFIG.spawnX);
    assert.ok(CONFIG.laneYs.includes(z.y));
  }
  assert.equal(new Set(state.zombies.map((z) => z.word)).size, 4);
});

test('isWaveClear is false while a zombie lives or spawning continues, true when all is done', () => {
  const state = createState();
  const spec = { count: 1, mix: { walker: 1, runner: 0, brute: 0, bomber: 0 }, spawnIntervalMs: 50 };
  const runner = createWaveRunner(spec, createRng(1), pickPlaceholderWord);
  assert.equal(isWaveClear(runner, state), false);
  runner.tick(50, state);
  assert.equal(isWaveClear(runner, state), false);
  state.zombies.length = 0;
  assert.equal(isWaveClear(runner, state), true);
});

test('perimeter reaching zero ends the run', () => {
  const state = createState();
  state.perimeter = 1;
  state.zombies.push({ id: 1, word: 'BRAIN', x: CONFIG.breachX + 1, y: CONFIG.laneYs[2], vx: 0, vy: 0, type: 'walker', knockback: 0 });
  assert.equal(state.over, false);
  stepZombies(state, 1 / 60);
  assert.equal(state.perimeter, 0);
  assert.equal(state.over, true);
});

test('the director rests for BREATHING_MS after a clear, then starts the next wave', () => {
  const state = createState();
  state.mode = { ...state.mode, budgetSec: 1000, maxAlive: 99 }; // this test is about the rest timer, not pacing
  const d = createWaveDirector({ rng: createRng(5), pickWord: pickPlaceholderWord });
  assert.equal(d.wave, 1);
  // Spawn wave 1 fully, then clear the field.
  for (let i = 0; i < 200; i++) d.update(500, state);
  state.zombies.length = 0;
  assert.equal(d.update(16, state).event, 'waveClear');
  assert.equal(d.phase, 'breathing');
  assert.equal(d.update(BREATHING_MS - 100, state).event, undefined);
  assert.equal(d.update(200, state).event, 'waveStart');
  assert.equal(d.wave, 2);
  assert.equal(d.phase, 'spawning');
});

test('placeholder words respect the no-prefix rule against live words', () => {
  const rng = createRng(9);
  for (let i = 0; i < 100; i++) {
    const live = ['TRAIN', 'TRAP'];
    const w = pickPlaceholderWord(rng, 'walker', live);
    if (w === null) continue;
    assert.ok(live.every((o) => o !== w && !o.startsWith(w) && !w.startsWith(o)));
  }
});

import { createWavePicker } from '../src/game/waves.js';

test('wave picker hands out generated words per type, all prefix-free', () => {
  for (let w = 1; w <= 12; w++) {
    const spec = waveSpec(w);
    const pick = createWavePicker(createRng(w), spec, w);
    const words = [];
    for (const [type, n] of Object.entries(spec.mix)) for (let i = 0; i < n; i++) {
      const p = pick(null, type, []);
      words.push(...(typeof p === 'string' ? [p] : [p.word, ...p.phrase]));
    }
    assert.ok(words.length >= spec.count);
    assert.ok(words.every((x) => typeof x === 'string'));
    for (let i = 0; i < words.length; i++)
      for (let j = i + 1; j < words.length; j++) assert.ok(!words[i].startsWith(words[j]) && !words[j].startsWith(words[i]));
  }
});
