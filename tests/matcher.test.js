import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeKey, litIds, nextKeys, resolveKey, revalidateBuffer } from '../src/core/matcher.js';

const zs = [
  { id: 1, word: 'TRAIN' },
  { id: 2, word: 'TRAP' },
  { id: 3, word: 'TRASH' },
  { id: 4, word: 'BRAIN' },
];

test('normalizeKey uppercases letters and rejects everything else', () => {
  assert.equal(normalizeKey('a'), 'A');
  assert.equal(normalizeKey('Shift'), null);
  assert.equal(normalizeKey('1'), null);
  assert.equal(normalizeKey(' '), null);
});

test('litIds returns every zombie whose word starts with the buffer', () => {
  assert.deepEqual(litIds('TRA', zs), [1, 2, 3]);
  assert.deepEqual(litIds('B', zs), [4]);
  assert.deepEqual(litIds('', zs), []);
});

test('nextKeys gives the next required letter for each lit zombie', () => {
  const m = nextKeys('TRA', zs);
  assert.equal(m.get(1), 'I');
  assert.equal(m.get(2), 'P');
  assert.equal(m.get(3), 'S');
  assert.equal(m.size, 3);
});

test('resolveKey advances the buffer and reports the lit set', () => {
  assert.deepEqual(resolveKey('TR', 'a', zs), { kind: 'advance', buffer: 'TRA', litIds: [1, 2, 3] });
});

test('resolveKey kills when the buffer completes a word', () => {
  assert.deepEqual(resolveKey('TRA', 'p', zs), { kind: 'kill', id: 2 });
});

test('resolveKey reports a typo when no lit word continues with the key', () => {
  assert.deepEqual(resolveKey('TRA', 'b', zs), { kind: 'typo' });
});

test('resolveKey starts a new buffer from an empty one', () => {
  assert.deepEqual(resolveKey('', 'b', zs), { kind: 'advance', buffer: 'B', litIds: [4] });
});

test('resolveKey ignores non-letter keys', () => {
  assert.deepEqual(resolveKey('TRA', 'Shift', zs), { kind: 'ignore' });
});

test('resolveKey with no zombies is a typo', () => {
  assert.deepEqual(resolveKey('', 'q', []), { kind: 'typo' });
});

test('revalidateBuffer keeps a buffer only while some zombie still matches', () => {
  assert.equal(revalidateBuffer('TRA', [{ id: 4, word: 'BRAIN' }]), '');
  assert.equal(revalidateBuffer('TRA', [{ id: 2, word: 'TRAP' }]), 'TRA');
  assert.equal(revalidateBuffer('', zs), '');
});
