"""Downloads WORLD copper trade (every country's imports, by partner) from UN Comtrade.

Annual data, 2019-2025, for the six copper stages:
  2603 ore & concentrate · 7402 anode/blister · 7403 refined cathode
  7404 scrap · 7407 bars/rods · 7408 wire

Run on YOUR computer (needs internet and your Comtrade key in key.txt):
    python src/fetch_global_trade.py

Needs the subscription key: the free preview mode is capped at 500 rows per call,
which is far too small for world trade. Uses about 42 calls (well inside the free
500 calls/day). Every response is saved untouched as JSON in data/raw/trade/global/.
Resumable: files that already exist are skipped, so you can stop (Ctrl+C) and rerun.
"""
import datetime, json, os, sys, time
from config import RAW
from fetch_comtrade import get_json

OUT = RAW / "trade" / "global"
URL = "https://comtradeapi.un.org/data/v1/get/C/A/HS"
HS = ["2603", "7402", "7403", "7404", "7407", "7408"]
YEARS = list(range(2019, 2026))
PAUSE = 2.0


def read_key():
    key = os.environ.get("COMTRADE_KEY", "").strip()
    if key:
        return key
    for name in ("key.txt", "key.txt.txt", "key"):
        f = RAW.parents[1] / name
        if f.is_file():
            key = f.read_text(encoding="utf-8-sig", errors="ignore").strip().strip('"')
            if key:
                return key
    if sys.stdin.isatty():
        key = input("Paste your Comtrade Primary key, then press Enter: ").strip().strip('"')
        if key:
            (RAW.parents[1] / "key.txt").write_text(key, encoding="utf-8")
            return key
    return None


def main():
    key = read_key()
    if not key:
        sys.exit("A Comtrade key is required for world trade data. Put it in key.txt next to RUN_ME.bat.")
    print(f"Comtrade key found (ends in ...{key[-4:]})")
    OUT.mkdir(parents=True, exist_ok=True)
    todo = [(y, h) for y in YEARS for h in HS if not (OUT / f"world_import_{h}_{y}.json").exists()]
    print(f"{len(YEARS) * len(HS) - len(todo)} files already downloaded, {len(todo)} to go")
    rows_total = 0
    for i, (y, h) in enumerate(todo, 1):
        print(f"  [{i}/{len(todo)}] HS {h} · {y} ...", end=" ", flush=True)
        params = {"period": str(y), "cmdCode": h, "flowCode": "M",
                  "includeDesc": "true", "maxRecords": "100000"}
        data = get_json(URL, params, key)
        time.sleep(PAUSE)
        if "_http_error" in data or data.get("error"):
            print(f"FAILED ({data.get('_http_error') or data.get('error')}). Rerun later to retry.")
            continue
        n = len(data.get("data") or [])
        if n == 0 and y >= 2025:
            print("no data yet (not released); will retry next run")
            continue
        data["_meta"] = {"downloaded_utc": datetime.datetime.utcnow().isoformat(timespec="seconds"),
                         "year": y, "hs": h, "flow": "M", "scope": "all reporters, all partners"}
        (OUT / f"world_import_{h}_{y}.json").write_text(json.dumps(data), encoding="utf-8")
        rows_total += n
        print(f"{n:,} rows")
    print(f"Done: {rows_total:,} new rows. Files are in {OUT}")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit("\nStopped. Run the same command again to resume.")
