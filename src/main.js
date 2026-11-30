import { startLoop } from './game/gameLoop.js';
import { CONFIG } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

startLoop({
  update() {},
  render() {
    ctx.fillStyle = '#0a0e17';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  },
});
