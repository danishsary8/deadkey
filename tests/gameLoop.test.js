import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFixedStepper } from '../src/game/gameLoop.js';

test('stepper runs one step per stepMs', () => {
  const s = createFixedStepper({ stepMs: 10, maxCatchUpSteps: 5 });
  assert.equal(s.advance(10), 1);
  assert.equal(s.advance(25), 2);
  assert.equal(s.advance(5), 1);
});

test('stepper caps catch-up', () => {
  const s = createFixedStepper({ stepMs: 10, maxCatchUpSteps: 5 });
  assert.equal(s.advance(10000), 5);
  assert.equal(s.advance(10), 1);
});
