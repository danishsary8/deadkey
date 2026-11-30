// Talks to the online leaderboard (/api/scores: a Cloudflare Pages Function, or the Netlify one). Works only on the live site;
// anywhere else the calls fail quietly and the game says the leaderboard is offline.
const API = '/api/scores';

export function boardFor(state) {
  return state.daily ? `daily-${state.daily}` : `survive-${state.mode.id}`;
}

export async function submitScore({ board, name, score, wave }, fetchImpl = globalThis.fetch) {
  try {
    const res = await fetchImpl(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ board, name, score, wave }) });
    if (!res.ok) return { ok: false };
    const data = await res.json();
    return { ok: true, rank: data.rank ?? null };
  } catch {
    return { ok: false };
  }
}

export async function fetchBoard(board, fetchImpl = globalThis.fetch) {
  try {
    const res = await fetchImpl(`${API}?board=${encodeURIComponent(board)}`);
    if (!res.ok) return { ok: false };
    const data = await res.json();
    return { ok: true, entries: Array.isArray(data.entries) ? data.entries : [] };
  } catch {
    return { ok: false };
  }
}
