import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { MODES, MODE_ORDER } from '../src/core/modes.js';
import { createState, repairWall } from '../src/game/state.js';
import { stepZombies, minTravelSec } from '../src/game/movement.js';
import { createWaveRunner } from '../src/game/waves.js';
import { applyLesson } from '../src/game/lesson.js';
import { LESSONS } from '../src/core/lessons.js';
import { createRng } from '../src/core/rng.js';

const zombie = (id, word, type = 'walker', x = CONFIG.spawnX) => ({ id, word, x, y: CONFIG.laneYs[2], vx: 0, vy: 0, type, knockback: 0 });

test('every mode has a target typing speed and a cap on zombies alive, both rising with difficulty', () => {
  for (let i = 0; i < MODE_ORDER.length; i++) {
    const m = MODES[MODE_ORDER[i]];
    assert.ok(m.targetWpm > 0 && m.maxAlive > 0, m.id);
    if (i) {
      const p = MODES[MODE_ORDER[i - 1]];
      assert.ok(m.targetWpm >= p.targetWpm && m.maxAlive >= p.maxAlive, m.id);
    }
  }
});

test('a zombie never crosses the field faster than a typist at the mode target speed could type its word', () => {
  for (const id of MODE_ORDER) {
    for (const type of ['runner', 'walker']) {
      const s = createState(id);
      s.wave = 20; // late waves are the fastest
      const z = zombie(1, 'RUN', type);
      s.zombies.push(z);
      let t = 0;
      while (s.zombies.length && t < 60) {
        stepZombies(s, 1 / 60);
        t += 1 / 60;
      }
      assert.ok(t >= minTravelSec('RUN', s.mode) - 0.05, `${id} ${type}: ${t.toFixed(2)}s`);
    }
  }
});

test('minTravelSec: longer words and slower targets give more time', () => {
  assert.ok(minTravelSec('ZOMBIES', MODES.normal) > minTravelSec('ZOM', MODES.normal));
  assert.ok(minTravelSec('ZOMBIE', MODES.chill) > minTravelSec('ZOMBIE', MODES.hardcore));
});

test('spawning waits while the mode cap of live zombies is reached', () => {
  const s = createState('chill');
  for (let i = 0; i < MODES.chill.maxAlive; i++) s.zombies.push(zombie(100 + i, `W${i}`));
  const r = createWaveRunner({ count: 3, mix: { walker: 3 }, spawnIntervalMs: 10 }, createRng(2), (_r, _t) => 'NEWWORD');
  r.tick(5000, s);
  assert.equal(r.spawned, 0);
  s.zombies.pop();
  r.tick(5000, s);
  assert.equal(r.spawned, 1);
});

test('repairWall adds one point after a wave and never goes past the maximum', () => {
  const s = createState('normal');
  s.perimeter = 5;
  assert.equal(repairWall(s), true);
  assert.equal(s.perimeter, 6);
  s.perimeter = s.perimeterMax;
  assert.equal(repairWall(s), false);
  assert.equal(s.perimeter, s.perimeterMax);
});

test('a lesson always gets the standard wall and no typo damage, whatever survival level was picked', () => {
  for (const id of ['chill', 'hardcore']) {
    const s = applyLesson(createState(id), LESSONS[0]);
    assert.equal(s.perimeter, CONFIG.perimeterMax);
    assert.equal(s.perimeterMax, CONFIG.perimeterMax);
    assert.ok(!s.mode.typoCost);
    assert.equal(s.wave, 1);
  }
});

test('hardcore keeps typo damage but gives a wall of 5', () => {
  assert.equal(MODES.hardcore.wall, 5);
  assert.equal(MODES.hardcore.typoCost, 1);
});

test('a zombie under two seconds from the wall is marked as danger; a far one is not', async () => {
  const { dangerLevel } = await import('../src/render/renderer.js');
  const near = { x: CONFIG.breachX + 100, vx: -100 }; // one second away
  const far = { x: CONFIG.breachX + 800, vx: -100 }; // eight seconds away
  assert.ok(dangerLevel(near, 0) > 0);
  assert.equal(dangerLevel(far, 0), 0);
  assert.equal(dangerLevel({ x: 500, vx: 0 }, 0), 0);
});
