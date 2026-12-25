// POST /api/score { id, score, secs } -> { players, below }
// Keeps one best score per random player number in Redis (Upstash). No names, no addresses.
const env = (...k) => k.map(n => process.env[n]).find(Boolean);
const say = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export async function POST(request) {
  const url = env('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL'), token = env('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN');
  if (!url || !token) return say(503, { error: 'no score storage connected yet' }); // the game still works, it just shows no place

  const text = await request.text();
  if (text.length > 300) return say(413, {});
  let d; try { d = JSON.parse(text); } catch { return say(400, {}); }
  const fair = d && typeof d.id === 'string' && /^[0-9a-f]{24}$/.test(d.id) && Number.isInteger(d.score) && d.score >= 0 && d.score <= 200000
    && d.secs >= 0 && d.secs <= 91 && d.score <= 1500 + d.secs * 2500;
  if (!fair) return say(400, {});

  try {
    const r = await fetch(url.replace(/\/$/, '') + '/multi-exec', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify([
        ['ZSCORE', 'scores', d.id],                    // this player's old best
        ['ZCARD', 'scores'],                           // everyone
        ['ZCOUNT', 'scores', '-inf', '(' + d.score],   // everyone below this run
        ['ZADD', 'scores', 'GT', d.score, d.id],       // keep the better of old and new
      ]),
      signal: AbortSignal.timeout(4000),
    });
    const a = await r.json();
    if (!r.ok || !Array.isArray(a) || a.some(x => x.error)) throw Error(JSON.stringify(a).slice(0, 200));
    const old = a[0].result === null ? null : +a[0].result, all = +a[1].result, under = +a[2].result;
    return say(200, { players: all + (old === null ? 1 : 0), below: under - (old !== null && old < d.score ? 1 : 0) }); // never count yourself
  } catch (e) {
    console.error('score storage failed:', e.message);
    return say(502, {});
  }
}
