import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comboTier } from '../src/core/scoring.js';
import { spawnDebris, stepParticles } from '../src/render/effects.js';
import { createAudio } from '../src/audio/audio.js';
import { createRng } from '../src/core/rng.js';
import { createCodeSprites } from '../src/render/characters.js';

test('combo tiers rise at 5, 10, 20 and 40 and carry a colour and a label', () => {
  assert.equal(comboTier(0), null);
  assert.equal(comboTier(4), null);
  const t = [5, 10, 20, 40].map(comboTier);
  assert.ok(t.every((x) => x && x.color && x.label));
  assert.equal(new Set(t.map((x) => x.label)).size, 4);
  assert.equal(comboTier(99).label, comboTier(40).label);
});

test('debris chunks fly up then fall under gravity and expire', () => {
  const ps = spawnDebris(createRng(1), 100, 100, ['#3ddc84', '#5b6b8c']);
  assert.ok(ps.length >= 8);
  assert.ok(ps.every((p) => p.g > 0 && p.size >= 4));
  let cur = ps;
  const vy0 = cur[0].vy;
  cur = stepParticles(cur, 0.1);
  assert.ok(cur[0].vy > vy0, 'gravity pulls down');
  for (let i = 0; i < 20; i++) cur = stepParticles(cur, 0.1);
  assert.equal(cur.length, 0);
});

test('music and sounds are silent no-ops where Web Audio does not exist', () => {
  const a = createAudio();
  a.music.start();
  a.music.setIntensity(0.7);
  a.music.stop();
  a.setMusicMuted(true);
  assert.equal(a.musicMuted, true);
  a.boss();
});

test('a fading corpse draws without throwing', () => {
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => (calls.push(k), { width: 1 })), set: (t, k, v) => ((t[k] = v), true) });
  createCodeSprites().draw(ctx, 'walker', { x: 50, y: 50, facing: Math.PI, frame: 0, lit: false, gold: false, fade: 0.5 });
  assert.ok(calls.length > 0);
});

test('a word finished with no mistake is perfect and scores 25% more; a typo inside the word spoils it', async () => {
  const { createState, applyKey } = await import('../src/game/state.js');
  const z = (id, word, y) => ({ id, word, x: 900, y, vx: 0, vy: 0, type: 'walker', knockback: 0 });
  const a = createState();
  a.zombies.push(z(1, 'DOG', 125));
  const clean = [...'DOG'].map((c, i) => applyKey(a, c, i * 300)).at(-1);
  assert.equal(clean.perfect, true);
  const b = createState();
  b.zombies.push(z(1, 'DOG', 125));
  applyKey(b, 'D', 0);
  applyKey(b, 'Q', 300);
  const spoiled = [...'OG'].map((c, i) => applyKey(b, c, 1000 + i * 300)).at(-1);
  assert.equal(spoiled.perfect, false);
  assert.ok(clean.gain > spoiled.gain);
});

test('every correct key records when the soldier fired (for recoil and muzzle flash)', async () => {
  const { createState, applyKey } = await import('../src/game/state.js');
  const s = createState();
  s.zombies.push({ id: 1, word: 'DOG', x: 900, y: 125, vx: 0, vy: 0, type: 'walker', knockback: 0 });
  applyKey(s, 'D', 1234);
  assert.equal(s.lastShotMs, 1234);
  applyKey(s, 'Q', 2000);
  assert.equal(s.lastShotMs, 1234, 'a typo does not fire');
});
