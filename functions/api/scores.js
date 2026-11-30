// Online leaderboard on Cloudflare Pages: GET /api/scores?board=survive-normal -> top 10;
// POST {board,name,score,wave} -> {rank,total}. Scores live in the KV namespace bound as SCORES,
// one key per score; the key itself encodes the score, so ranking never reads values.
import { validBoard, validateEntry, entryKey, topEntries } from '../../netlify/functions/lib/scoreboard.mjs';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

async function keysFor(kv, board) {
  const names = [];
  let cursor;
  do {
    const page = await kv.list({ prefix: `${board}/`, cursor });
    for (const k of page.keys) names.push(k.name);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return names;
}

export async function onRequestGet({ request, env }) {
  if (!env.SCORES) return json({ error: 'leaderboard offline' }, 503);
  const board = new URL(request.url).searchParams.get('board');
  if (!validBoard(board)) return json({ error: 'unknown board' }, 400);
  return json({ entries: topEntries(await keysFor(env.SCORES, board), 10) });
}

export async function onRequestPost({ request, env }) {
  if (!env.SCORES) return json({ error: 'leaderboard offline' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid JSON' }, 400);
  }
  const v = validateEntry(body);
  if (!v.ok) return json({ error: v.error }, 400);
  const { entry } = v;
  await env.SCORES.put(entryKey(entry.board, entry, crypto.randomUUID()), JSON.stringify({ ...entry, at: Date.now() }));
  const all = topEntries(await keysFor(env.SCORES, entry.board), Infinity);
  const rank = all.findIndex((e) => e.name === entry.name && e.score === entry.score && e.wave === entry.wave) + 1;
  return json({ rank: rank || null, total: all.length });
}
