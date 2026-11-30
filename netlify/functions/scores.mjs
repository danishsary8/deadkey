// Online leaderboard: GET /api/scores?board=survive-normal -> top 10; POST {board,name,score,wave} -> {rank}.
// Scores live in Netlify Blobs, one blob per score (see lib/scoreboard.mjs for why).
import { getStore } from '@netlify/blobs';
import { validBoard, validateEntry, entryKey, topEntries } from './lib/scoreboard.mjs';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export default async (req) => {
  const store = getStore('deadkey-scores');
  if (req.method === 'GET') {
    const board = new URL(req.url).searchParams.get('board');
    if (!validBoard(board)) return json({ error: 'unknown board' }, 400);
    const { blobs } = await store.list({ prefix: `${board}/` });
    return json({ entries: topEntries(blobs.map((b) => b.key), 10) });
  }
  if (req.method === 'POST') {
    let body;
    try {
      body = await req.json();
    } catch {
      return json({ error: 'invalid JSON' }, 400);
    }
    const v = validateEntry(body);
    if (!v.ok) return json({ error: v.error }, 400);
    const { entry } = v;
    await store.setJSON(entryKey(entry.board, entry, crypto.randomUUID()), { ...entry, at: Date.now() });
    const { blobs } = await store.list({ prefix: `${entry.board}/` });
    const all = topEntries(blobs.map((b) => b.key), Infinity);
    const rank = all.findIndex((e) => e.name === entry.name && e.score === entry.score && e.wave === entry.wave) + 1;
    return json({ rank: rank || null, total: all.length });
  }
  return json({ error: 'method not allowed' }, 405);
};

export const config = {
  path: '/api/scores',
  method: ['GET', 'POST'],
  // basic abuse protection: at most 20 requests a minute from one address
  rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 20 },
};
