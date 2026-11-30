import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet, onRequestPost } from '../functions/api/scores.js';

// In-memory stand-in for a Cloudflare KV namespace (only what the function uses).
function fakeKV(pageSize = 2) {
  const data = new Map();
  return {
    data,
    async put(k, v) { data.set(k, v); },
    async list({ prefix = '', cursor } = {}) {
      const all = [...data.keys()].filter((k) => k.startsWith(prefix)).sort();
      const start = cursor ? Number(cursor) : 0;
      const keys = all.slice(start, start + pageSize).map((name) => ({ name }));
      const done = start + pageSize >= all.length;
      return { keys, list_complete: done, cursor: done ? undefined : String(start + pageSize) };
    },
  };
}
const post = (body) => new Request('https://x/api/scores', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) });
const get = (board) => new Request(`https://x/api/scores?board=${board}`);

test('cloudflare: POST stores a score and returns its rank; GET lists top scores across pages', async () => {
  const env = { SCORES: fakeKV() };
  for (const [name, score] of [['Ann', 50], ['Bob', 300], ['Cat', 120]]) {
    const r = await onRequestPost({ request: post({ board: 'survive-normal', name, score, wave: 3 }), env });
    assert.equal(r.status, 200);
  }
  const r = await onRequestPost({ request: post({ board: 'survive-normal', name: 'Dan', score: 200, wave: 4 }), env });
  assert.deepEqual(await r.json(), { rank: 2, total: 4 });
  const g = await (await onRequestGet({ request: get('survive-normal'), env })).json();
  assert.deepEqual(g.entries.map((e) => e.name), ['Bob', 'Dan', 'Cat', 'Ann']);
});

test('cloudflare: bad input is refused', async () => {
  const env = { SCORES: fakeKV() };
  assert.equal((await onRequestGet({ request: get('nope'), env })).status, 400);
  assert.equal((await onRequestPost({ request: post('{bad'), env })).status, 400);
  assert.equal((await onRequestPost({ request: post({ board: 'survive-normal', name: '!', score: 5, wave: 1 }), env })).status, 400);
  assert.equal(env.SCORES.data.size, 0);
});

test('cloudflare: without the SCORES binding it answers 503 instead of crashing', async () => {
  assert.equal((await onRequestGet({ request: get('survive-normal'), env: {} })).status, 503);
});
