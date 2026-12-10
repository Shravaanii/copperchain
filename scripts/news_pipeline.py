"""CopperChain daily news pipeline.

Runs on GitHub Actions 3x a day:
  1. Fetch copper headlines from the last 36 hours (GDELT DOC API + Google News RSS).
  2. Keep only copper-market stories, remove duplicates.
  3. Ask an LLM to classify each story and write a 2-sentence summary in its own words.
  4. Write web/data/news.json, which web/build.py embeds in the website.

Only headline, source, link and our own summary are published (never article text).
Env vars: LLM_API_KEY (free Groq key, optional), LLM_API_URL and LLM_MODEL (optional, any OpenAI-compatible API).
"""
import html, json, os, re, sys, time, hashlib, datetime as dt
import urllib.parse, urllib.request
import xml.etree.ElementTree as ET

OUT = os.path.join(os.path.dirname(__file__), "..", "web", "data", "news.json")
QUERY = '(copper) AND (LME OR COMEX OR SHFE OR mine OR smelter OR cathode OR tariff OR Codelco OR "Hindustan Copper" OR Hindalco)'
KEEP = re.compile(r"\bcopper\b", re.I)
DROP = re.compile(r"copper (?:color|hair|kettle|cookware|jewel|mug)", re.I)
CATS = ["Price", "Supply", "Smelting", "Policy", "Trade", "China", "India", "Demand"]
STAGES = ["Mining", "Ore & concentrate", "Smelting", "Refined cathode", "Rod & semis", "Scrap", "Price", "Inventories", "Demand"]
LINKS = {"Price": "prices", "Supply": "mining", "Smelting": "sd", "Policy": "news", "Trade": "trade", "China": "stocks", "India": "india", "Demand": "sd"}

def get(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": "CopperChainBot/1.0 (+github.com/Shravaanii)"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()

def gdelt():
    url = "https://api.gdeltproject.org/api/v2/doc/doc?" + urllib.parse.urlencode(
        {"query": QUERY + " sourcelang:english", "mode": "ArtList", "format": "json", "maxrecords": 75, "timespan": "36h", "sort": "DateDesc"})
    try:
        arts = json.loads(get(url)).get("articles", [])
    except Exception as e:
        print("GDELT failed:", e); return []
    return [{"t": a["title"], "url": a["url"], "src": a.get("domain", ""), "ts": a.get("seendate", "")} for a in arts]

def gnews():
    url = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": "copper price OR copper mine OR copper smelter when:2d", "hl": "en-IN", "gl": "IN", "ceid": "IN:en"})
    try:
        root = ET.fromstring(get(url))
    except Exception as e:
        print("Google News failed:", e); return []
    out = []
    for it in root.iter("item"):
        t = it.findtext("title", ""); src = it.findtext("source", "") or t.rsplit(" - ", 1)[-1]
        out.append({"t": t.rsplit(" - ", 1)[0], "url": it.findtext("link", ""), "src": src, "ts": it.findtext("pubDate", "")})
    return out

def norm(t):
    return re.sub(r"[^a-z0-9 ]", "", t.lower())[:80]

def dedupe(items):
    seen, out = set(), []
    for x in items:
        if not KEEP.search(x["t"]) or DROP.search(x["t"]):
            continue
        k = hashlib.md5(norm(x["t"]).encode()).hexdigest()
        if k in seen:
            continue
        seen.add(k); out.append(x)
    return out[:40]

PROMPT = """You are a copper market analyst. For each headline, return JSON with:
cat (one of {cats}), stage (one of {stages}), india (true if it directly concerns India),
importance (1-5, 5 = moves the global market), sum (max 2 short sentences, in your own words,
facts only, no price predictions; say "reported" for unconfirmed claims).
Return a JSON list in the same order. Headlines:
{items}"""

def summarise(items):
    key = os.environ.get("LLM_API_KEY")
    if not key:
        print("No LLM_API_KEY: publishing headlines without summaries")
        for x in items: x.update(cat="Price", stage="Price", india=False, importance=2, sum="")
        return items
    body = {"model": os.environ.get("LLM_MODEL", "openai/gpt-oss-120b"), "max_tokens": 4000, "temperature": 0.1,
            "messages": [{"role": "user", "content": PROMPT.format(cats=CATS, stages=STAGES,
                          items="\n".join(f"{i+1}. {x['t']} ({x['src']})" for i, x in enumerate(items)))}]}
    url = os.environ.get("LLM_API_URL", "https://api.groq.com/openai/v1/chat/completions")
    req = urllib.request.Request(url, data=json.dumps(body).encode(),
                                 headers={"Authorization": "Bearer " + key, "content-type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            text = json.loads(r.read())["choices"][0]["message"]["content"]
    except Exception as e:
        print("Summaries failed, publishing headlines only:", e)
        for x in items: x.update(cat="Price", stage="Price", india=False, importance=2, sum="")
        return items
    meta = json.loads(text[text.index("["): text.rindex("]") + 1])
    for x, m in zip(items, meta):
        x.update({k: m.get(k) for k in ("cat", "stage", "india", "importance", "sum")})
    return items

def esc(s):
    """Headlines come from outside sources: escape them so they show as text, never as page code."""
    return html.escape(str(s), quote=True)

def main():
    items = dedupe(gdelt() + gnews())
    if not items:
        print("No items; keeping previous file"); return 0
    items = summarise(items)
    items.sort(key=lambda x: (-(x.get("importance") or 0)))
    now = dt.datetime.now(dt.timezone(dt.timedelta(hours=5, minutes=30)))
    feed = {"updated": now.strftime("%-d %b %Y, %H:%M IST"), "mode": "Auto-updated 3× a day · AI summaries, check the original",
            "items": [{"d": now.strftime("%-d %b %Y"), "cat": esc(x.get("cat") or "Price"), "t": esc(x["t"]), "src": esc(x["src"]),
                       "url": x["url"] if str(x["url"]).startswith(("https://", "http://")) else "#",
                       "sum": esc(x.get("sum") or ""), "stage": esc(x.get("stage") or ""), "go": LINKS.get(x.get("cat"), "news"),
                       "india": 1 if x.get("india") else 0} for x in items[:24]]}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(feed, open(OUT, "w"), ensure_ascii=False, indent=1)
    print(f"Wrote {len(feed['items'])} items to {OUT}")
    return 0

if __name__ == "__main__":
    sys.exit(main())
