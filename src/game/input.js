import { normalizeKey } from '../core/matcher.js';

/**
 * Turns a keydown event into a game key: an uppercase letter, 'Backspace', 'Enter',
 * 'Escape' or ' ' (Space). Returns null for everything else, including held-key
 * repeats and browser shortcuts such as Ctrl+C.
 */
export function keyEventToKey(e) {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return null;
  if (e.key === 'Backspace' || e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') return e.key;
  return normalizeKey(e.key);
}

/**
 * Listens for keydown and calls onKey synchronously for each game key, so two
 * quick key presses are both handled in order and never wait for a frame.
 * Returns a function that removes the listener.
 */
export function attachInput(target, onKey) {
  function handler(e) {
    const key = keyEventToKey(e);
    if (key === null) return;
    // Space/Backspace would scroll or navigate; Esc/Enter would reach the page around the game
    // (on some hosts Esc moves keyboard focus away), so the game keeps all four.
    if (key === ' ' || key === 'Backspace' || key === 'Escape' || key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
    }
    onKey(key);
  }
  target.addEventListener('keydown', handler);
  return () => target.removeEventListener('keydown', handler);
}
