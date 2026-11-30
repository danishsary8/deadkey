import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyEventToKey } from '../src/game/input.js';

const ev = (key, extra = {}) => ({ key, repeat: false, ctrlKey: false, metaKey: false, altKey: false, ...extra });

test('keyEventToKey turns letters into uppercase letters', () => {
  assert.equal(keyEventToKey(ev('a')), 'A');
  assert.equal(keyEventToKey(ev('Q')), 'Q');
});

test('keyEventToKey ignores modifiers, digits, function and navigation keys', () => {
  for (const k of ['Shift', '1', 'F5', 'Tab', 'ArrowLeft', 'CapsLock']) {
    assert.equal(keyEventToKey(ev(k)), null, k);
  }
});

test('keyEventToKey ignores held-key repeats', () => {
  assert.equal(keyEventToKey(ev('a', { repeat: true })), null);
});

test('keyEventToKey ignores browser shortcuts like Ctrl+C', () => {
  assert.equal(keyEventToKey(ev('c', { ctrlKey: true })), null);
  assert.equal(keyEventToKey(ev('c', { metaKey: true })), null);
  assert.equal(keyEventToKey(ev('c', { altKey: true })), null);
});

test('keyEventToKey passes Backspace, Escape and Space through', () => {
  assert.equal(keyEventToKey(ev('Backspace')), 'Backspace');
  assert.equal(keyEventToKey(ev('Escape')), 'Escape');
  assert.equal(keyEventToKey(ev(' ')), ' ');
});

test('Enter passes through so the report screen can restart', () => {
  assert.equal(keyEventToKey(ev('Enter')), 'Enter');
});
