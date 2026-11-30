// Code-drawn top-down characters. The renderer only knows the SpriteProvider
// interface { draw(ctx, kind, opts) }, so real sprite art can replace this file later.
// Local space: +x is "forward" (the way the character faces); body radius ~20 units.

const TAU = Math.PI * 2;

function disc(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function eyes(ctx, x, color, size = 2.4) {
  disc(ctx, x, -4.5, size, color);
  disc(ctx, x, 4.5, size, color);
}

const PAINT = {
  player(ctx, f) {
    // legs
    limb(ctx, -4, -6, -10, -6 + (f ? 3 : -3), 5, '#1b2a44');
    limb(ctx, -4, 6, -10, 6 + (f ? -3 : 3), 5, '#1b2a44');
    // rifle (forward) with cyan glow strip
    limb(ctx, 4, 7, 30, 3, 5, '#2b3a55');
    limb(ctx, 14, 5.5, 29, 3.2, 1.6, '#22e6ff');
    // arms
    limb(ctx, 2, -9, 14, 3, 5, '#d8b08c');
    limb(ctx, 2, 10, 12, 5, 5, '#d8b08c');
    // torso (shoulders)
    ctx.fillStyle = '#2f6fd6';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 17, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#244f9c';
    ctx.fillRect(-9, -3, 7, 6);
    // head + helmet + visor
    disc(ctx, 3, 0, 9.5, '#c9d4e6');
    disc(ctx, 3, 0, 7.5, '#8fa0ba');
    ctx.fillStyle = '#22e6ff';
    ctx.fillRect(7, -5.5, 3.2, 11);
  },
  walker(ctx, f) {
    const sw = f ? 4 : -4;
    limb(ctx, 2, -9, 20, -7 + sw, 5, '#2f9e5d');
    limb(ctx, 2, 9, 20, 7 - sw, 5, '#2f9e5d');
    disc(ctx, 20, -7 + sw, 3.4, '#8be8a8');
    disc(ctx, 20, 7 - sw, 3.4, '#8be8a8');
    ctx.fillStyle = '#3ddc84';
    ctx.beginPath();
    ctx.ellipse(-1, 0, 13, 18, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1f7a47'; // tattered shirt
    ctx.fillRect(-7, -12, 9, 6);
    ctx.fillRect(-4, 6, 8, 5);
    disc(ctx, 6, 0, 9, '#7fe3a0');
    eyes(ctx, 10, '#ff3b5c');
    limb(ctx, 11, -2, 11, 2, 1.5, '#5a1020');
  },
  runner(ctx, f) {
    const sw = f ? 5 : -5;
    limb(ctx, 0, -7, -10, -9 + sw, 4, '#d9304f'); // arms swept back
    limb(ctx, 0, 7, -10, 9 - sw, 4, '#d9304f');
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 11, 0, 0, TAU);
    ctx.fill();
    disc(ctx, 11, 0, 7.5, '#ff8097');
    eyes(ctx, 14, '#fff3a0', 1.9);
    limb(ctx, 8, -7, 17, -9, 2.2, '#ffd0d8'); // claws
    limb(ctx, 8, 7, 17, 9, 2.2, '#ffd0d8');
  },
  brute(ctx, f) {
    const sw = f ? 3 : -3;
    limb(ctx, 0, -14, 17, -12 + sw, 9, '#55627a');
    limb(ctx, 0, 14, 17, 12 - sw, 9, '#55627a');
    disc(ctx, 19, -12 + sw, 6, '#8fa0ba');
    disc(ctx, 19, 12 - sw, 6, '#8fa0ba');
    ctx.fillStyle = '#6c788c';
    ctx.beginPath();
    ctx.ellipse(-1, 0, 17, 24, 0, 0, TAU);
    ctx.fill();
    disc(ctx, -2, -17, 8, '#3a455a'); // shoulder plates
    disc(ctx, -2, 17, 8, '#3a455a');
    ctx.fillStyle = '#3a455a';
    ctx.fillRect(-12, -6, 9, 12);
    disc(ctx, 8, 0, 9.5, '#4a5670');
    ctx.fillStyle = '#ff3b5c'; // visor slit
    ctx.fillRect(11, -6, 3, 12);
  },
  bomber(ctx, f) {
    limb(ctx, 2, -9, 15, -6, 5, '#d9831a');
    limb(ctx, 2, 9, 15, 6, 5, '#d9831a');
    ctx.fillStyle = '#ff9f1a';
    ctx.beginPath();
    ctx.ellipse(-1, 0, 13, 18, 0, 0, TAU);
    ctx.fill();
    const pulse = f ? 1 : 0.8; // glowing chest charge
    disc(ctx, 1, 0, 7 * pulse + 2, 'rgba(255,230,120,0.35)');
    disc(ctx, 1, 0, 5.2 * pulse, '#fff3a0');
    disc(ctx, 6, 0, 8.5, '#ffc766');
    eyes(ctx, 10, '#3a1500', 2.2);
  },
};

const LOOK = { player: 28, walker: 20, runner: 14, brute: 32, bomber: 20 };

export function createCodeSprites() {
  return {
    /** Draws one character centred at (x, y) facing `facing` radians. */
    draw(ctx, kind, { x, y, facing, frame, lit, gold, pop = 0 }) {
      const paint = PAINT[kind] ?? PAINT.walker;
      const scale = (LOOK[kind] ?? 20) / 20;
      ctx.save();
      ctx.translate(x, y);
      // soft ground shadow, not rotated
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(2, 5, 20 * scale, 17 * scale, 0, 0, TAU);
      ctx.fill();
      if (lit || gold) {
        ctx.strokeStyle = gold ? 'rgba(255,200,40,0.8)' : 'rgba(34,230,255,0.65)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 25 * scale, 0, TAU);
        ctx.stroke();
      }
      ctx.rotate(facing);
      // squash-and-stretch pop when hit: stretches along the facing direction, eases back over ~180 ms
      ctx.scale(scale * (1 + 0.25 * pop), scale * (1 - 0.2 * pop));
      paint(ctx, frame % 2);
      ctx.restore();
    },
  };
}
