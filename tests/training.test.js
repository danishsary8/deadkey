import test from 'node:test';
import assert from 'node:assert/strict';
import { createProfile, recordKey, weakKeys, serializeProfile, deserializeProfile, loadProfile, saveProfile } from '../src/core/training.js';

const feed = (p, key, n, correct, latencyMs) => {
  for (let i = 0; i < n; i++) recordKey(p, { key, correct, latencyMs });
};

test('a key with 10 samples all wrong and slow ranks first', () => {
  const p = createProfile();
  feed(p, 'Q', 10, false, 900);
  feed(p, 'E', 10, true, 150);
  feed(p, 'A', 10, true, 200);
  assert.equal(weakKeys(p)[0], 'Q');
});

test('keys with fewer than 5 samples never appear', () => {
  const p = createProfile();
  feed(p, 'Z', 4, false, 2000);
  feed(p, 'E', 10, true, 150);
  assert.ok(!weakKeys(p).includes('Z'));
});

test('weakKeys returns at most 4 by default and at most n when given', () => {
  const p = createProfile();
  for (const k of 'ABCDEFGH') feed(p, k, 10, false, 500);
  assert.equal(weakKeys(p).length, 4);
  assert.equal(weakKeys(p, 2).length, 2);
});

test('serialize then deserialize round-trips', () => {
  const p = createProfile();
  feed(p, 'Q', 6, false, 700);
  feed(p, 'E', 8, true, 120);
  assert.deepEqual(deserializeProfile(serializeProfile(p)), p);
});

test('bad saved data gives an empty profile, never throws', () => {
  const empty = createProfile();
  for (const bad of [null, '', '{bad', '{"keys":5}', '[]', '{"keys":{"A":"x"}}'])
    assert.deepEqual(deserializeProfile(bad), empty, String(bad));
});

test('loadProfile survives a storage whose getItem throws', () => {
  const storage = { getItem() { throw new Error('denied'); } };
  assert.deepEqual(loadProfile(storage), createProfile());
});

test('saveProfile writes under deadkey.profile.v1 and swallows storage errors', () => {
  const written = {};
  saveProfile({ setItem: (k, v) => (written[k] = v) }, createProfile());
  assert.ok('deadkey.profile.v1' in written);
  assert.doesNotThrow(() => saveProfile({ setItem() { throw new Error('full'); } }, createProfile()));
});

import { applyKey, createState } from '../src/game/state.js';

test('applyKey records correct presses with latency and attributes a typo to the single expected key', () => {
  const s = createState();
  s.profile = createProfile();
  s.zombies.push({ id: 1, word: 'DEAD', x: 0, y: 0, vx: 0, vy: 0, type: 'walker', knockback: 0 });
  applyKey(s, 'D', 1000);
  applyKey(s, 'X', 1300); // expected E, typed X
  assert.equal(s.profile.keys.D.n, 1);
  assert.equal(s.profile.keys.E.wrong, 1);
  assert.equal(s.profile.keys.X, undefined);
  applyKey(s, 'E', 1700); // jam over (250 ms)
  assert.equal(s.profile.keys.E.latN, 1);
});
