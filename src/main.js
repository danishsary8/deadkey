import { startLoop } from './game/gameLoop.js';
import { attachInput } from './game/input.js';
import { applyKey, createState } from './game/state.js';
import { stepZombies } from './game/movement.js';
import { spawnPosition } from './game/spawner.js';
import { createRng } from './core/rng.js';
import { drawFrame } from './render/renderer.js';
import { CONFIG } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Hardcoded prototype words with families (Task 10 replaces this with the generator).
const WORDS = ['TRAIN', 'TRAP', 'TRASH', 'TRACK', 'BRAIN', 'BRAKE', 'BLAST', 'DASH', 'DEAD', 'HORDE', 'HUNGER', 'NIGHT', 'FLESH', 'GRAVE'];
const SPAWN_EVERY_SEC = 2.2;
const RESTART_AFTER_MS = 2000;

const rng = createRng(Date.now());
let state = createState();
let spawnTimer = 0;
let overAt = 0;

/** A word is allowed if it is not on screen and no on-screen word is a prefix of it, or it of them. */
function pickWord() {
  const live = state.zombies.map((z) => z.word);
  const ok = WORDS.filter((w) => live.every((o) => o !== w && !o.startsWith(w) && !w.startsWith(o)));
  return ok.length ? ok[Math.floor(rng() * ok.length)] : null;
}

function spawn() {
  const word = pickWord();
  if (!word) return;
  const p = spawnPosition(rng, CONFIG.turret, CONFIG.spawnRadius);
  state.zombies.push({
    id: state.nextId++,
    word,
    x: p.x,
    y: p.y,
    vx: 0,
    vy: 0,
    type: word.length <= 4 ? 'runner' : 'walker',
    knockback: 0,
  });
}

attachInput(window, (key) => {
  if (state.perimeter > 0) applyKey(state, key, performance.now());
});

startLoop({
  update(dt) {
    if (state.perimeter <= 0) {
      if (!overAt) overAt = performance.now();
      if (performance.now() - overAt > RESTART_AFTER_MS) {
        state = createState();
        spawnTimer = 0;
        overAt = 0;
      }
      return;
    }
    spawnTimer += dt;
    if (spawnTimer >= SPAWN_EVERY_SEC) {
      spawnTimer = 0;
      spawn();
    }
    stepZombies(state, dt);
  },
  render() {
    drawFrame(ctx, state, performance.now());
    if (state.perimeter <= 0) {
      ctx.fillStyle = 'rgba(10,14,23,0.7)';
      ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
      ctx.fillStyle = '#ff8097';
      ctx.font = '700 44px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PERIMETER BREACHED', CONFIG.width / 2, CONFIG.height / 2);
    }
  },
});
