import { startLoop } from './game/gameLoop.js';
import { attachInput } from './game/input.js';
import { resolveKey } from './core/matcher.js';
import { drawFrame } from './render/renderer.js';
import { CONFIG } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Throwaway prototype state (Task 4 replaces this with the real GameState).
const WORDS = ['BRAIN', 'HORDE', 'DEAD', 'TRAIN', 'FLESH', 'NIGHT', 'RUN'];
let wordIndex = 0;
let buffer = '';
let zombie = spawn();

function spawn() {
  const word = WORDS[wordIndex++ % WORDS.length];
  const angle = Math.random() * Math.PI * 2;
  return { id: wordIndex, word, x: CONFIG.turret.x + Math.cos(angle) * 240, y: CONFIG.turret.y + Math.sin(angle) * 240 };
}

attachInput(window, (key) => {
  const r = resolveKey(buffer, key, [zombie]);
  if (r.kind === 'advance') buffer = r.buffer;
  else if (r.kind === 'kill') {
    buffer = '';
    zombie = spawn();
  } else if (r.kind === 'typo') buffer = '';
});

startLoop({
  update() {},
  render() {
    drawFrame(ctx, { zombies: [{ ...zombie, typedLen: buffer.length }] });
  },
});
