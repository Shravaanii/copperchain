"""Downloads India's monthly copper trade (imports + exports, by partner country) from UN Comtrade.

Run on YOUR computer (needs internet):
    python src/fetch_comtrade.py                  # free preview API, no key needed
    python src/fetch_comtrade.py --refresh-recent 6   # re-download the last 6 months (data gets revised)

Optional: a free Comtrade account gives a subscription key with higher limits.
    Windows (PowerShell):  $env:COMTRADE_KEY="your-key";  python src/fetch_comtrade.py
    Mac/Linux:             COMTRADE_KEY=your-key python src/fetch_comtrade.py

Every API response is saved untouched as JSON in data/raw/trade/comtrade/
(older ones are packed into data/raw/trade/comtrade_raw.zip by src/rawstore.py).
The script is resumable: files that already exist are skipped, so you can stop it
(Ctrl+C) and run it again later.
"""
import argparse, datetime, json, os, sys, time, urllib.error, urllib.parse, urllib.request
from config import RAW, INDIA_M49, HS_CODES, FLOWS, TRADE_START, TRADE_END
import rawstore

OUT = RAW / "trade" / "comtrade"
PREVIEW = "https://comtradeapi.un.org/public/v1/preview/C/M/HS"
FULL = "https://comtradeapi.un.org/data/v1/get/C/M/HS"
PARTNERS = "https://comtradeapi.un.org/files/v1/app/reference/partnerAreas.json"
PREVIEW_ROW_CAP = 500   # preview returns at most 500 rows per call
PAUSE = 1.5             # seconds between calls (be polite; avoids HTTP 429)


def month_list(start, end):
    y, m = map(int, start.split("-"))
    ey, em = map(int, end.split("-"))
    today = datetime.date.today()
    last_y, last_m = (today.year, today.month - 1) if today.month > 1 else (today.year - 1, 12)
    if (ey, em) > (last_y, last_m):
        ey, em = last_y, last_m
    out = []
    while (y, m) <= (ey, em):
        out.append(f"{y}{m:02d}")
        y, m = (y + 1, 1) if m == 12 else (y, m + 1)
    return out


def get_json(url, params, key=None, tries=5):
    full = url + "?" + urllib.parse.urlencode(params)
    headers = {"User-Agent": "copperchain-portfolio-project"}
    if key:
        headers["Ocp-Apim-Subscription-Key"] = key
    for attempt in range(1, tries + 1):
        try:
            with urllib.request.urlopen(urllib.request.Request(full, headers=headers), timeout=60) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < tries:
                wait = 20 * attempt
                print(f"    HTTP {e.code}, waiting {wait}s then retrying ({attempt}/{tries})")
                time.sleep(wait)
                continue
            body = e.read().decode("utf-8", "ignore")[:300]
            return {"_http_error": e.code, "_body": body}
        except (urllib.error.URLError, TimeoutError) as e:
            if attempt < tries:
                print(f"    network error ({e}); retrying in 15s")
                time.sleep(15)
                continue
            return {"_http_error": f"network: {e}"}
    return {"_http_error": "gave_up"}


def fetch_block(flow, hs, periods, key):
    """Fetch one block of months. Returns list of (periods, payload) actually saved."""
    params = {"reporterCode": INDIA_M49, "period": ",".join(periods), "cmdCode": hs,
              "flowCode": flow, "includeDesc": "true"}
    url = FULL if key else PREVIEW
    data = get_json(url, params, key)
    time.sleep(PAUSE)
    too_many = (not key) and isinstance(data.get("count"), int) and data["count"] >= PREVIEW_ROW_CAP
    failed = "_http_error" in data or data.get("error")
    if (too_many or failed) and len(periods) > 1:
        why = "row cap hit" if too_many else f"error {data.get('_http_error') or data.get('error')}"
        print(f"    {why}; splitting {periods[0]}-{periods[-1]} into single months")
        saved = []
        for p in periods:
            saved += fetch_block(flow, hs, [p], key)
        return saved
    if failed:
        print(f"    FAILED {flow} {hs} {periods[0]}: {data}")
        return []
    if too_many:
        print(f"    WARNING {flow} {hs} {periods[0]} returned {data['count']} rows (cap {PREVIEW_ROW_CAP}); "
              "some partners may be missing. Use a COMTRADE_KEY to be safe.")
    return [(periods, data)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--refresh-recent", type=int, default=0,
                    help="delete and re-download blocks touching the last N months")
    ap.add_argument("--block", type=int, default=0,
                    help="months per request (default 3 on preview, 12 with a key)")
    args = ap.parse_args()

    key = os.environ.get("COMTRADE_KEY", "").strip() or None
    if not key:   # also read key.txt next to RUN_ME.bat (Windows sometimes names it key.txt.txt)
        for name in ("key.txt", "key.txt.txt", "key"):
            f = RAW.parents[1] / name
            if f.is_file():
                key = f.read_text(encoding="utf-8-sig", errors="ignore").strip().strip('"') or None
                if key:
                    break
    if not key and sys.stdin.isatty():
        print("\nNo key.txt found next to RUN_ME.bat.")
        print("Paste your Comtrade Primary key here (right-click pastes in this window), then press Enter.")
        print("Or just press Enter to continue in the slow free mode.")
        key = input("Key: ").strip().strip('"') or None
        if key:
            (RAW.parents[1] / "key.txt").write_text(key, encoding="utf-8")
            print("Saved to key.txt, so you won't be asked again.")
    if key:
        print(f"Comtrade key found (ends in ...{key[-4:]}): fast mode")
    else:
        print("No key found: slow free mode. (Put your key in key.txt next to RUN_ME.bat to speed up.)")
    # the free preview rejects several months in one request (HTTP 400), so ask one month at a time there
    block = args.block or (12 if key else 1)
    OUT.mkdir(parents=True, exist_ok=True)

    ref = OUT / "partnerAreas.json"
    if "partnerAreas.json" not in rawstore.all_names():
        print("Downloading partner (country) reference table ...")
        ref.write_text(json.dumps(get_json(PARTNERS, {})), encoding="utf-8")

    months = month_list(TRADE_START, TRADE_END)
    recent = set(months[-args.refresh_recent:]) if args.refresh_recent else set()
    print(f"Mode: {'subscription key' if key else 'free preview'} | {len(months)} months "
          f"({months[0]}-{months[-1]}) | {len(HS_CODES)} HS codes | flows {list(FLOWS)}")

    last6 = set(months[-6:])
    n_calls = n_rows = 0
    for flow in FLOWS:
        for hs in HS_CODES:
            prefix = f"{FLOWS[flow]}_{hs}_"
            if recent:   # drop loose cached blocks that overlap the months being refreshed
                for p in OUT.glob(prefix + "*.json"):
                    a, b = p.stem.split("_")[-1].split("-")
                    if any(a <= m <= b for m in recent):
                        p.unlink()
            covered = set()
            for n in rawstore.all_names():   # loose files and the packed archive
                if not n.startswith(prefix):
                    continue
                a, b = n[:-5].split("_")[-1].split("-")
                span = {m for m in months if a <= m <= b}
                if recent and span & recent:   # archived copy of a month being refreshed: download again
                    continue
                covered |= span
            for i in range(0, len(months), block):
                periods = [m for m in months[i:i + block] if m not in covered]
                if not periods:
                    continue
                print(f"  {FLOWS[flow]} {hs} {periods[0]}-{periods[-1]}")
                # partly covered block -> ask month by month so file names stay contiguous ranges
                groups = [periods] if len(periods) == len(months[i:i + block]) else [[p] for p in periods]
                results = [r for g in groups for r in fetch_block(flow, hs, g, key)]
                for pers, payload in results:
                    rows = len(payload.get("data") or [])
                    if rows == 0 and set(pers) & last6:
                        print(f"    no data yet for {pers[0]}-{pers[-1]} (not released); will retry next run")
                        continue
                    n_rows += rows
                    n_calls += 1
                    name = f"{FLOWS[flow]}_{hs}_{pers[0]}-{pers[-1]}.json"
                    payload["_meta"] = {"downloaded_utc": datetime.datetime.utcnow().isoformat(timespec="seconds"),
                                        "periods": pers, "flow": flow, "hs": hs,
                                        "endpoint": "full" if key else "preview"}
                    (OUT / name).write_text(json.dumps(payload), encoding="utf-8")
    print(f"Done: {n_calls} new files, {n_rows} rows. Raw JSON is in {OUT}")
    print("Next: python src/load_all.py")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit("\nStopped. Run the same command again to resume.")
