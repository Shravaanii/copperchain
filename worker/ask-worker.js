// CopperChain · Ask AI server function (Cloudflare Worker, free plan)
// The website sends the conversation + the run_sql tool definition here.
// This worker adds the secret API key and forwards it to a free AI model (Groq by default).
// The SQL itself always runs in the visitor's browser, never here.
const DEFAULTS = {
  API_URL: 'https://api.groq.com/openai/v1/chat/completions', // any OpenAI-compatible endpoint
  MODEL: 'openai/gpt-oss-120b',                                 // free on Groq; change in wrangler.toml if retired
  MAX_TOKENS: 1200,
  PER_IP_PER_MIN: 12,                                           // simple abuse guard
};
const hits = new Map(); // best-effort rate limit per worker instance

function cors(env, req) {
  const allow = (env.ALLOWED_ORIGINS || '*').split(',').map(s => s.trim());
  const origin = req.headers.get('Origin') || '';
  const ok = allow.includes('*') || allow.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? (allow.includes('*') ? '*' : origin) : 'null',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}
const json = (obj, status, headers) => new Response(JSON.stringify(obj), { status, headers: { ...headers, 'content-type': 'application/json' } });

export default {
  async fetch(req, env) {
    const h = cors(env, req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (req.method === 'GET') return json({ ok: true, service: 'copperchain-ask' }, 200, h);
    if (req.method !== 'POST') return json({ error: 'Use POST' }, 405, h);
    if (h['Access-Control-Allow-Origin'] === 'null') return json({ error: 'Origin not allowed' }, 403, h);
    if (!env.API_KEY) return json({ error: 'Server is missing its API key (run: wrangler secret put API_KEY)' }, 500, h);

    // rate limit
    const ip = req.headers.get('CF-Connecting-IP') || 'x', now = Date.now();
    const list = (hits.get(ip) || []).filter(t => now - t < 60000);
    const lim = +(env.PER_IP_PER_MIN || DEFAULTS.PER_IP_PER_MIN);
    if (list.length >= lim) return json({ error: 'Too many requests, wait a minute' }, 429, h);
    list.push(now); hits.set(ip, list);

    // validate input: only messages + the run_sql tool are accepted
    const raw = await req.text();
    if (raw.length > 120000) return json({ error: 'Request too large' }, 413, h);
    let body; try { body = JSON.parse(raw); } catch { return json({ error: 'Bad JSON' }, 400, h); }
    const msgs = Array.isArray(body.messages) ? body.messages : null;
    if (!msgs || !msgs.length || msgs.length > 24) return json({ error: 'messages must be a list (1-24 items)' }, 400, h);
    const roles = new Set(['system', 'user', 'assistant', 'tool']);
    if (!msgs.every(m => m && roles.has(m.role))) return json({ error: 'Bad message role' }, 400, h);
    const tools = (Array.isArray(body.tools) ? body.tools : []).filter(t => t && t.function && t.function.name === 'run_sql');

    const upstream = await fetch(env.API_URL || DEFAULTS.API_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.API_KEY },
      body: JSON.stringify({
        model: env.MODEL || DEFAULTS.MODEL,
        messages: msgs,
        tools: tools.length ? tools : undefined,
        tool_choice: tools.length ? 'auto' : undefined,
        temperature: 0.1,
        max_tokens: +(env.MAX_TOKENS || DEFAULTS.MAX_TOKENS),
      }),
    });
    const text = await upstream.text();
    if (!upstream.ok) {
      const status = upstream.status === 429 ? 429 : 502;
      return json({ error: 'AI provider error', status: upstream.status, detail: text.slice(0, 300) }, status, h);
    }
    return new Response(text, { status: 200, headers: { ...h, 'content-type': 'application/json' } });
  },
};
