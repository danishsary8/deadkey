import { startLoop } from './game/gameLoop.js';
import { attachInput } from './game/input.js';
import { applyKey, createState } from './game/state.js';
import { stepZombies } from './game/movement.js';
import { separate } from './game/separation.js';
import { createWaveDirector } from './game/waves.js';
import { pickPlaceholderWord } from './game/placeholderWords.js';
import { createRng } from './core/rng.js';
import { drawFrame } from './render/renderer.js';
import { CONFIG } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const RESTART_AFTER_MS = 2000;

const rng = createRng(Date.now());
let state = createState();
let director = createWaveDirector({ rng, pickWord: pickPlaceholderWord });
let overAt = 0;

attachInput(window, (key) => {
  if (state.perimeter > 0) applyKey(state, key, performance.now());
});

startLoop({
  update(dt) {
    if (state.perimeter <= 0) {
      if (!overAt) overAt = performance.now();
      if (performance.now() - overAt > RESTART_AFTER_MS) {
        state = createState();
        director = createWaveDirector({ rng, pickWord: pickPlaceholderWord });
        overAt = 0;
      }
      return;
    }
    director.update(dt * 1000, state);
    stepZombies(state, dt);
    separate(state.zombies, 36, dt);
  },
  render() {
    drawFrame(ctx, state, performance.now());
    ctx.fillStyle = '#7ee8ff';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`WAVE ${director.wave}${director.phase === 'breathing' ? '  CLEAR' : ''}`, 16, 16);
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
