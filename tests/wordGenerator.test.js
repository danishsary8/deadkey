import test from 'node:test';
import assert from 'node:assert/strict';
import { WORDS } from '../src/data/words.js';
import { generateWave } from '../src/core/wordGenerator.js';
import { createRng } from '../src/core/rng.js';

const TYPES = { walker: [4, 6], runner: [3, 4], brute: [8, 12], bomber: [5, 6] };
function spec(over = {}) {
  const types = ['walker', 'runner', 'brute', 'bomber', 'walker', 'walker', 'runner', 'walker', 'bomber', 'walker'];
  return {
    slots: types.map((type) => ({ type, wordLen: TYPES[type] })),
    familyShare: 0.6,
    tier: 'medium',
    onScreen: [],
    weakKeys: [],
    ...over,
  };
}
const p2 = (w) => w.slice(0, 2);

test('word lists: sizes and length bounds', () => {
  for (const [tier, [lo, hi]] of Object.entries({ easy: [3, 5], medium: [5, 7], hard: [8, 12] })) {
    assert.ok(WORDS[tier].length >= 200, `${tier} size`);
    for (const w of WORDS[tier]) assert.ok(/^[A-Z]+$/.test(w) && w.length >= lo && w.length <= hi, `${tier} ${w}`);
    assert.equal(new Set(WORDS[tier]).size, WORDS[tier].length, `${tier} unique`);
  }
});

test('invariants hold across seeds 1..200 and all tiers', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const tier = ['easy', 'medium', 'hard'][seed % 3];
    const onScreen = ['TRAIN', 'DEAD'];
    const s = spec({ tier, onScreen });
    const out = generateWave(createRng(seed), s);
    assert.equal(out.length, s.slots.length);
    const all = [...out, ...onScreen];
    out.forEach((w, i) => {
      assert.match(w, /^[A-Z]+$/);
      assert.ok(w.length >= s.slots[i].wordLen[0] && w.length <= s.slots[i].wordLen[1], `seed ${seed} ${w} len`);
    });
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) {
        assert.notEqual(all[i], all[j], `seed ${seed} dup`);
        assert.ok(!all[i].startsWith(all[j]) && !all[j].startsWith(all[i]), `seed ${seed} prefix ${all[i]}/${all[j]}`);
      }
  }
});

test('familyShare 0.6 yields a shared 2-letter prefix pair and a lone word', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const out = generateWave(createRng(seed), spec());
    const counts = new Map();
    for (const w of out) counts.set(p2(w), (counts.get(p2(w)) ?? 0) + 1);
    assert.ok([...counts.values()].some((n) => n >= 2), `seed ${seed} no family`);
    assert.ok(out.some((w) => counts.get(p2(w)) === 1), `seed ${seed} no lone word`);
  }
});

test('falls back to another tier instead of throwing when a slot cannot be filled', () => {
  const s = spec({ tier: 'easy' }); // brutes need 8-12 letters, not in easy
  const out = generateWave(createRng(5), s);
  assert.ok(out[2].length >= 8);
});

test('weak keys bias the pick', () => {
  let withZ = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const out = generateWave(createRng(seed), spec({ weakKeys: ['K'], familyShare: 0 }));
    withZ += out.filter((w) => w.includes('K')).length;
  }
  let base = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const out = generateWave(createRng(seed), spec({ familyShare: 0 }));
    base += out.filter((w) => w.includes('K')).length;
  }
  assert.ok(withZ > base * 1.3, `${withZ} vs ${base}`);
});
