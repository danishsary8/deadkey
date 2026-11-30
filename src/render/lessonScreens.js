import { CONFIG } from '../config.js';
import { LESSONS, allowedSet, isUnlocked, starsOf, totalStars } from '../core/lessons.js';
import { drawKeyboard, drawStar, keyboardSize } from './keyboard.js';
import { FINGER_COLORS, fingerHint, fingerOf } from '../core/keyboard.js';
import { drawText, pixelPanel, textWidth } from './pixel.js';

const W = CONFIG.width;
const DIM = '#8fa0ba';

function backdrop(ctx) {
  ctx.fillStyle = '#080c14';
  ctx.fillRect(0, 0, W, CONFIG.height);
}

/** Wraps `text` into lines no wider than maxW at scale s. */
export function wrapLines(text, s, maxW) {
  const out = [];
  let line = '';
  for (const word of text.split(' ')) {
    const t = line ? `${line} ${word}` : word;
    if (textWidth(t, s) > maxW && line) {
      out.push(line);
      line = word;
    } else line = t;
  }
  if (line) out.push(line);
  return out;
}

const COLS = 4;
const CW = 280;
const CH = 116;
const GAP = 20;

/** Screen rectangles of the 12 lesson cards (for drawing and mouse hits). */
export function lessonCardRects() {
  const x0 = (W - (COLS * CW + (COLS - 1) * GAP)) / 2;
  return LESSONS.map((_, i) => ({ x: x0 + (i % COLS) * (CW + GAP), y: 150 + Math.floor(i / COLS) * (CH + GAP), w: CW, h: CH }));
}

/** Lesson map: 12 cards with stars; locked ones are dim. */
export function drawLessons(ctx, progress, selected, hover = -1) {
  backdrop(ctx);
  drawText(ctx, 'Learn to type', 64, 52, { s: 5, color: '#ffffff' });
  drawText(ctx, `${totalStars(progress)} of ${LESSONS.length * 3} stars`, W - 64, 62, { s: 3, color: '#ffc933', align: 'right' });
  drawText(ctx, 'Finish a lesson with one star to open the next.', 64, 106, { s: 2.6, color: DIM });
  const rects = lessonCardRects();
  LESSONS.forEach((l, i) => {
    const { x, y, w, h } = rects[i];
    const open = isUnlocked(progress, i);
    const hot = open && (i === selected || i === hover);
    pixelPanel(ctx, x, y, w, h, {
      fill: hot ? '#12223c' : '#0d1424',
      border: hot ? '#22e6ff' : open ? '#22304e' : '#141c2e',
      shadow: null,
    });
    drawText(ctx, String(l.id), x + 18, y + 24, { s: 4.4, color: open ? '#22e6ff' : '#2a3550', baseline: 'middle' });
    wrapLines(l.title, 2.6, w - 100).forEach((line, n) =>
      drawText(ctx, line, x + 76, y + 22 + n * 24, { s: 2.6, color: open ? '#ffffff' : '#44516e', baseline: 'middle' }),
    );
    if (open) {
      const n = starsOf(progress, l);
      for (let k = 0; k < 3; k++) drawStar(ctx, x + 28 + k * 30, y + h - 26, 11, k < n);
      if (i === selected) drawText(ctx, 'Enter to play', x + w - 16, y + h - 26, { s: 2, color: DIM, align: 'right', baseline: 'middle' });
    } else drawText(ctx, 'Locked', x + 18, y + h - 26, { s: 2.2, color: '#44516e', baseline: 'middle' });
  });
  drawText(ctx, 'Arrow keys to move   Enter to play   Esc to go back', W / 2, 668, { s: 2.4, color: '#6f7f9c', align: 'center' });
}

/** The screen before a lesson: which keys are new, the goal, and a tip. */
export function drawLessonIntro(ctx, lesson, progress) {
  backdrop(ctx);
  drawText(ctx, `Lesson ${lesson.id}`, W / 2, 70, { s: 3, color: '#22e6ff', align: 'center' });
  drawText(ctx, lesson.title, W / 2, 112, { s: 6, color: '#ffffff', align: 'center' });
  const key = 52;
  const gap = 8;
  const size = keyboardSize(key, gap);
  const kx = (W - size.w) / 2;
  drawKeyboard(ctx, kx, 210, { key, gap, allowed: allowedSet(lesson), focus: new Set((lesson.focus ?? '').split('')) });
  if (lesson.focus) {
    drawText(ctx, `New keys: ${lesson.focus.split('').join(' ')}`, W / 2, 190, { s: 3, color: '#ffffff', align: 'center', baseline: 'middle' });
  } else drawText(ctx, 'All keys are in play', W / 2, 190, { s: 3, color: '#ffffff', align: 'center', baseline: 'middle' });
  drawText(ctx, lesson.tip, W / 2, 430, { s: 3, color: '#c9d6ea', align: 'center' });
  const goal = [
    `Stop ${lesson.count} zombies before they reach the base.`,
    `1 star: finish    2 stars: 85% accuracy    3 stars: 95% accuracy and ${lesson.target} wpm`,
  ];
  goal.forEach((g, i) => drawText(ctx, g, W / 2, 490 + i * 34, { s: 2.6, color: DIM, align: 'center' }));
  const best = starsOf(progress, lesson);
  for (let k = 0; k < 3; k++) drawStar(ctx, W / 2 - 40 + k * 40, 570, 14, k < best);
  drawText(ctx, 'Press Enter to start', W / 2, 636, { s: 3.6, color: '#ffb020', align: 'center' });
  drawText(ctx, 'H: hand guide     Esc to go back', W / 2, 678, { s: 2.4, color: '#6f7f9c', align: 'center' });
}

/** The screen after a lesson. `hasNext` says whether Enter moves on to the next lesson. */
export function drawLessonResult(ctx, lesson, result, stars, hasNext, newStars) {
  backdrop(ctx);
  const ok = result.completed;
  drawText(ctx, ok ? 'Lesson complete' : 'The base fell', W / 2, 80, { s: 6, color: ok ? '#39ff88' : '#ff8097', align: 'center' });
  drawText(ctx, `Lesson ${lesson.id}: ${lesson.title}`, W / 2, 150, { s: 3, color: DIM, align: 'center' });
  for (let k = 0; k < 3; k++) drawStar(ctx, W / 2 - 80 + k * 80, 230, 30, k < stars);
  if (ok && newStars) drawText(ctx, 'New best!', W / 2, 282, { s: 2.6, color: '#ffc933', align: 'center' });
  const cells = [
    ['Accuracy', `${result.accuracy}%`, result.accuracy >= 95],
    ['Speed', `${result.wpm} wpm`, result.wpm >= lesson.target],
    ['Stopped', `${result.kills} of ${lesson.count}`, result.kills >= lesson.count],
  ];
  cells.forEach(([label, value, good], i) => {
    const x = W / 2 - 330 + i * 230;
    pixelPanel(ctx, x, 330, 210, 100, { fill: '#0d1424', border: '#22304e', shadow: null });
    drawText(ctx, label, x + 105, 354, { s: 2.4, color: DIM, align: 'center', baseline: 'middle' });
    drawText(ctx, value, x + 105, 396, { s: 4, color: good ? '#39ff88' : '#ffffff', align: 'center', baseline: 'middle' });
  });
  const hint =
    stars >= 3 ? 'Perfect run.' : ok ? `For 3 stars: 95% accuracy and ${lesson.target} wpm. Accuracy first, speed follows.` : 'Slow down and look for the glowing key.';
  drawText(ctx, hint, W / 2, 470, { s: 2.8, color: '#c9d6ea', align: 'center' });
  drawText(ctx, hasNext ? 'Enter: next lesson' : 'Enter: play again', W / 2, 540, { s: 3.6, color: '#ffb020', align: 'center' });
  drawText(ctx, 'R: retry    Esc: all lessons', W / 2, 590, { s: 2.6, color: '#6f7f9c', align: 'center' });
}

export const LESSON_BOTTOM_Y = CONFIG.height - 136;

/** Bottom strip during a lesson: what you typed, the keyboard guide, and the lesson tip. */
export function drawLessonBottom(ctx, state, targets, nowMs) {
  const y = LESSON_BOTTOM_Y;
  ctx.fillStyle = '#0b1019';
  ctx.fillRect(0, y, W, CONFIG.height - y);
  ctx.fillStyle = '#1b2742';
  ctx.fillRect(0, y - 2, W, 2);
  drawText(ctx, 'Typing', 28, y + 26, { s: 2.2, color: DIM, baseline: 'middle' });
  const buf = state.buffer.toLowerCase();
  const flash = state.lastTypo && nowMs - state.lastTypo.atMs < 500;
  drawText(ctx, buf, 28, y + 70, { s: 5, color: '#39ff88', baseline: 'middle' });
  drawText(ctx, flash ? state.lastTypo.key.toLowerCase() : '_', 28 + textWidth(buf, 5) + 3, y + 70, {
    s: 5,
    color: flash ? '#ff3b5c' : '#e8f1ff',
    baseline: 'middle',
  });
  const key = 38;
  const gap = 6;
  const size = keyboardSize(key, gap);
  drawKeyboard(ctx, 340, y + 14, {
    key,
    gap,
    allowed: allowedSet(state.lesson),
    focus: new Set((state.lesson.focus ?? '').split('')),
    main: targets.main,
    others: targets.others,
  });
  const tx = 340 + size.w + 36;
  wrapLines(state.lesson.tip, 2.2, W - tx - 24).forEach((line, i) =>
    drawText(ctx, line, tx, y + 30 + i * 26, { s: 2.2, color: DIM, baseline: 'middle' }),
  );
  // finger coaching for the very next key
  const hint = fingerHint(targets.main);
  if (hint) drawText(ctx, hint.replace(/^.:/, `${targets.main.toLowerCase()}:`), tx, y + 108, { s: 2.6, color: FINGER_COLORS[fingerOf(targets.main)], baseline: 'middle' });
}

/** Top strip during a lesson: name, progress, accuracy and speed. */
export function drawLessonTop(ctx, state, stats) {
  const l = state.lesson;
  let x = 24;
  drawText(ctx, `Lesson ${l.id}`, x, 24, { s: 2, color: DIM, baseline: 'middle' });
  x += textWidth(`Lesson ${l.id}`, 2) + 12;
  drawText(ctx, l.title, x, 24, { s: 3, color: '#ffffff', baseline: 'middle' });
  x += textWidth(l.title, 3) + 44;
  for (const [label, value] of [
    ['Stopped', `${stats.kills}/${l.count}`],
    ['Accuracy', `${stats.accuracy}%`],
    ['Speed', `${stats.wpm}`],
  ]) {
    drawText(ctx, label, x, 24, { s: 2, color: DIM, baseline: 'middle' });
    x += textWidth(label, 2) + 8;
    drawText(ctx, value, x, 24, { s: 3, color: '#ffffff', baseline: 'middle' });
    x += textWidth(value, 3) + 28;
  }
  const bw = CONFIG.width - 48;
  ctx.fillStyle = '#1d2740';
  ctx.fillRect(24, 48, bw, 4);
  ctx.fillStyle = '#22e6ff';
  ctx.fillRect(24, 48, Math.floor(bw * Math.min(1, stats.kills / l.count)), 4);
}
