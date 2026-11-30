// Pure prefix-fork logic. No browser code in this file.
// A zombie here is just { id: number, word: string } with an uppercase A-Z word.

/** Returns an uppercase A-Z letter, or null for anything that is not a single letter. */
export function normalizeKey(key) {
  if (typeof key !== 'string' || key.length !== 1) return null;
  const k = key.toUpperCase();
  return k >= 'A' && k <= 'Z' ? k : null;
}

/** Ids of every zombie whose word starts with the buffer. An empty buffer lights nothing. */
export function litIds(buffer, zombies) {
  if (buffer === '') return [];
  return zombies.filter((z) => z.word.startsWith(buffer)).map((z) => z.id);
}

/** For each lit zombie, the next letter the player must type. */
export function nextKeys(buffer, zombies) {
  const out = new Map();
  for (const z of zombies) {
    if (buffer !== '' && z.word.startsWith(buffer) && z.word.length > buffer.length) {
      out.set(z.id, z.word[buffer.length]);
    }
  }
  return out;
}

/**
 * Decides what a key press does. A kill happens when buffer + key equals a
 * zombie's word exactly (the word generator guarantees no word is a prefix of
 * another, so a word can always be finished).
 */
export function resolveKey(buffer, key, zombies) {
  const k = normalizeKey(key);
  if (k === null) return { kind: 'ignore' };
  const next = buffer + k;
  const done = zombies.find((z) => z.word === next);
  if (done) return { kind: 'kill', id: done.id };
  const lit = litIds(next, zombies);
  if (lit.length > 0) return { kind: 'advance', buffer: next, litIds: lit };
  return { kind: 'typo' };
}

/** Keeps the buffer only while some zombie still starts with it; otherwise clears it. */
export function revalidateBuffer(buffer, zombies) {
  if (buffer === '') return '';
  return zombies.some((z) => z.word.startsWith(buffer)) ? buffer : '';
}
