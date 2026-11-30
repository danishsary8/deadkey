// Boss phrases: every 5th wave a boss carries one of these. Each finished word breaks one piece
// of armour. No word is a prefix of another word in the same phrase, so every word can be finished.
const RAW = `
HOLD THE LINE
KEEP THE FIRE BURNING
NOBODY GETS PAST ME
STAY CALM AND TYPE
THE NIGHT IS LONG
WALLS DO NOT FALL
EVERY KEY COUNTS
FINGERS ON HOME ROW
WE SHALL NOT BREAK
LIGHT UP THE DARK
SAVE THE LAST CITY
NEVER STOP TYPING
ONE WORD EACH TIME
SPEED COMES LATER
EYES ON THE SCREEN
`;

export const BOSS_PHRASES = RAW.trim()
  .split('\n')
  .map((line) => line.trim().split(/\s+/));

export const BOSS_EVERY = 5;

export function isBossWave(wave) {
  return wave > 0 && wave % BOSS_EVERY === 0;
}
