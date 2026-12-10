# Ask CopperChain · free AI server function

The website's **SQL console and offline answers work with no server at all**: the SQLite engine and the full database are packed inside `index.html`.

This folder is only needed if you want **Ask AI** to answer *any* question in plain English (in any of the 12 site languages) on the public website.

## How it works

```
Visitor's browser                     Cloudflare Worker (free)          Groq (free AI model)
─────────────────                     ────────────────────────          ────────────────────
question + database layout  ───────▶  adds your secret API key  ─────▶  writes a SQL query
runs the SQL on the local DB ◀───────  passes the reply back    ◀─────
sends the rows back          ───────▶  ─────────────────────────────▶   writes the answer
shows answer + SQL + chart   ◀───────  ◀─────────────────────────────
```

- The API key never reaches the browser.
- The data never leaves the browser; only the query results the model asks for are sent.

## One-time setup (about 10 minutes, all free)

1. **Get a free Groq API key**
   1. Go to https://console.groq.com and sign up (no card needed).
   2. Open **API Keys** → **Create API Key**.
   3. Copy the key and keep it private. Never paste it into chat or commit it to GitHub.
2. **Create a free Cloudflare account** at https://dash.cloudflare.com/sign-up.
3. **Install Node.js 18+** from https://nodejs.org (skip if `node -v` already works).
4. **Open a terminal in this `worker` folder** and run:
   ```bash
   npx wrangler login                 # opens the browser, click "Allow"
   npx wrangler secret put API_KEY    # paste the Groq key when asked, press Enter
   npx wrangler deploy                # prints a URL like https://copperchain-ask.<you>.workers.dev
   ```
5. **Check it is alive.** Open the printed URL in the browser. You should see `{"ok":true,"service":"copperchain-ask"}`.
6. **Connect the website.**
   1. In the GitHub repo: **Settings → Secrets and variables → Actions → Variables tab → New repository variable**.
   2. **Name:** `CC_AI_URL`. **Value:** the worker URL, for example `https://copperchain-ask.shravaanii.workers.dev`.
   3. **Actions → Test and deploy → Run workflow.** The build writes the URL into the page.
   (Building locally instead? Run `CC_AI_URL=https://… python web/build.py`.)
7. **Lock it to your site.** In `wrangler.toml`, set `ALLOWED_ORIGINS` to your GitHub Pages address (already set to `https://shravaanii.github.io`), then run `npx wrangler deploy` again.

## Safety built in

| Protection | What it does |
|---|---|
| Secret key | Stored by Cloudflare (`wrangler secret`), never in code or the browser |
| Origin check | Only your website can call the worker |
| Rate limit | 12 requests per minute per visitor (change `PER_IP_PER_MIN`) |
| Tool filter | Only the `run_sql` tool is forwarded; the model and token limit are fixed by the server |
| Read-only SQL | The browser refuses anything except a single `SELECT` |

## Test it locally

```bash
node test-worker.mjs
```

This runs 11 checks: forwarding, secret key, tool filtering, CORS, blocked sites, bad input, rate limit, missing key and pre-flight.

## Changing the model

Free models change over time. If Groq retires `openai/gpt-oss-120b`:

1. Pick another tool-calling model at https://console.groq.com/docs/models.
2. Change `MODEL` in `wrangler.toml`.
3. Run `npx wrangler deploy`.

Any OpenAI-compatible provider works the same way: change `API_URL` and `MODEL`, and store that provider's key as `API_KEY`. Google AI Studio (Gemini) is another option with a free tier.
