// Pixel-art characters. The renderer only knows the SpriteProvider interface
// { draw(ctx, kind, opts) }, so real sprite art can replace this file later.
import { SPRITES, PALETTE } from './sprites.js';
import { drawSprite } from './pixel.js';

const px = (v) => Math.round(v);

function shadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  const h = 6;
  ctx.fillRect(px(x - w / 2), px(y - h / 2), px(w), h);
  ctx.fillRect(px(x - w / 2 + 4), px(y - h / 2 - 3), px(w - 8), 3);
  ctx.fillRect(px(x - w / 2 + 4), px(y + h / 2), px(w - 8), 3);
}

function brackets(ctx, x, y, hw, hh, color) {
  ctx.fillStyle = color;
  const t = 4;
  const l = 12;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const cx = x + sx * hw;
      const cy = y + sy * hh;
      ctx.fillRect(px(sx > 0 ? cx - l : cx), px(sy > 0 ? cy - t : cy), l, t);
      ctx.fillRect(px(sx > 0 ? cx - t : cx), px(sy > 0 ? cy - l : cy), t, l);
    }
  }
}

export function createCodeSprites() {
  return {
    /** Draws one character centred at (x, y); flips to look toward `facing`. */
    draw(ctx, kind, { x, y, facing, frame, lit, gold, pop = 0, fade = 0, colors = null }) {
      // the boss is a brute drawn 1.6x as big
      const spec = kind === 'boss' ? { ...SPRITES.brute, ps: Math.round(SPRITES.brute.ps * 1.6) } : SPRITES[kind] ?? SPRITES.walker;
      const rows = spec.frames[frame % spec.frames.length];
      const h = rows.length * spec.ps;
      const w = rows[0].length * spec.ps;
      const flip = Math.cos(facing) < 0;
      ctx.save();
      shadow(ctx, x, y + h / 2 - 2, w * 0.8);
      if (lit || gold) {
        brackets(ctx, x, y, w / 2 + 8, h / 2 + 6, gold ? '#ffc933' : '#22e6ff');
      }
      // squash-and-stretch pop when hit, anchored at the feet
      const feetY = y + h / 2;
      ctx.translate(x, feetY);
      if (fade > 0) ctx.globalAlpha *= 1 - fade; // dying: fade out while squashing flat
      ctx.scale(1 + 0.2 * pop + 0.3 * fade, (1 - 0.15 * pop) * (1 - 0.85 * fade));
      ctx.translate(-x, -feetY);
      // colors = [armour, armour shade, visor]: the soldier's unlockable colour scheme
      const pal = colors ? { ...PALETTE, b: colors[0], B: colors[1], v: colors[2] } : PALETTE;
      const id = `${kind}${frame % spec.frames.length}${colors ? colors.join('') : ''}`;
      drawSprite(ctx, rows, pal, x, feetY, spec.ps, { flip, id });
      ctx.restore();
    },
  };
}
