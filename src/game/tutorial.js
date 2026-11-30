import { litIds } from '../core/matcher.js';

const KILLS_TO_FINISH = 15;
const TYPO_HINT_MS = 3500;

/** First-run coaching state. Once done it is saved so returning players never see it again. */
export function createTutorial() {
  return { kills: 0, typoAtMs: null, forkSeen: false, done: false };
}

/** Feed every applyKey result here. */
export function tutorialOnKey(t, res, nowMs) {
  if (t.done) return;
  if (res.kind === 'kill') {
    t.kills += 1;
    if (t.kills >= KILLS_TO_FINISH) t.done = true;
  } else if (res.kind === 'typo') t.typoAtMs = nowMs;
  else if (res.kind === 'advance' && res.hitIds && res.hitIds.length >= 2) t.forkSeen = true;
}

/** The one line of coaching to show right now, or null. */
export function tutorialHint(t, state, nowMs) {
  if (t.done) return null;
  if (t.typoAtMs !== null && nowMs - t.typoAtMs < TYPO_HINT_MS) return 'Wrong key! Your combo reset. Re-type the highlighted letter.';
  if (state.buffer !== '' && litIds(state.buffer, state.zombies).length >= 2) {
    return 'These zombies share letters. Your NEXT letter chooses which one to kill.';
  }
  if (t.kills === 0) {
    return state.buffer === '' ? 'Type any word you see to lock on and shoot it.' : 'Keep typing the word. Finish it to kill the zombie.';
  }
  if (!t.forkSeen && t.kills < 5) return 'Tip: shared first letters hit every matching zombie at once.';
  if (state.overdriveReady) return 'OVERDRIVE ready! Press SPACE to blast every zombie back.';
  return null;
}

export const serializeTutorial = (t) => JSON.stringify(t);

/** Never throws; bad data means "show the tutorial". */
export function deserializeTutorial(text) {
  const t = createTutorial();
  try {
    const d = JSON.parse(text);
    if (d && typeof d === 'object' && d.done === true) t.done = true;
  } catch {
    // fresh tutorial
  }
  return t;
}
