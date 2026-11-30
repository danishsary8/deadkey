import test from 'node:test';
import assert from 'node:assert/strict';
import { createTutorial, tutorialHint, tutorialOnKey, serializeTutorial, deserializeTutorial } from '../src/game/tutorial.js';
import { applyKey, createState } from '../src/game/state.js';

const z = (id, word) => ({ id, word, x: 0, y: 0, vx: 0, vy: 0, type: 'walker', knockback: 0 });

test('first hint asks the player to start typing, then to finish the word', () => {
  const t = createTutorial();
  const s = createState();
  s.zombies.push(z(1, 'DEAD'));
  assert.match(tutorialHint(t, s, 0), /type/i);
  applyKey(s, 'D', 0);
  assert.match(tutorialHint(t, s, 0), /finish|keep/i);
});

test('the fork hint appears when two or more zombies are locked', () => {
  const t = createTutorial();
  const s = createState();
  s.zombies.push(z(1, 'TRAIN'), z(2, 'TRAP'));
  tutorialOnKey(t, applyKey(s, 'T', 0), 0);
  assert.match(tutorialHint(t, s, 0), /share|next/i);
});

test('a typo shows a short hint, which then disappears', () => {
  const t = createTutorial();
  const s = createState();
  s.zombies.push(z(1, 'DEAD'));
  tutorialOnKey(t, applyKey(s, 'X', 1000), 1000);
  assert.match(tutorialHint(t, s, 1500), /wrong|combo/i);
  assert.ok(!/wrong/i.test(tutorialHint(t, s, 9000) ?? ''));
});

test('tutorial finishes after enough kills and then shows nothing; it serializes safely', () => {
  const t = createTutorial();
  const s = createState();
  for (let i = 0; i < 15; i++) tutorialOnKey(t, { kind: 'kill' }, i);
  assert.equal(tutorialHint(t, s, 0), null);
  assert.equal(deserializeTutorial(serializeTutorial(t)).done, true);
  for (const bad of [null, '', '{bad', '5']) assert.equal(deserializeTutorial(bad).done, false);
});
