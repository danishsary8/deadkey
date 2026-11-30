// Prints how far a realistic typist gets on each level: `npm run balance`.
import { runHuman } from './humanBot.js';

const CASES = [
  ['beginner', 15, 0.92],
  ['easy', 25, 0.93],
  ['normal', 35, 0.94],
  ['normal', 42, 0.95],
  ['hard', 60, 0.96],
];
const SEEDS = 6;
for (const [mode, wpm, acc] of CASES) {
  let reached = 0;
  let lost = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const r = runHuman({ wpm, acc, mode, seed, waves: 10 });
    reached += r.reached;
    if (r.wall <= 0) lost += 1;
  }
  console.log(`${mode.padEnd(9)} ${wpm} wpm, ${Math.round(acc * 100)}% accuracy: average wave ${(reached / SEEDS).toFixed(1)}, lost ${lost}/${SEEDS}`);
}
