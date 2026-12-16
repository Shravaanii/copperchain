"""Downloads the two price inputs into data/raw/price/ (files are saved untouched).

    python src/fetch_prices.py

1. World Bank Pink Sheet, monthly history  -> CMO-Historical-Data-Monthly.xlsx
2. USD/INR monthly average (FRED EXINUS, mirrored on GitHub) -> usd_inr_monthly.csv

The World Bank gives each year's files a new web address, so the script first reads the
current link from the commodity-markets page, then tries the known addresses.
Safety rule: a downloaded file is saved ONLY if its data is at least as recent as the file
already in data/raw/price. An old copy can never replace newer data (this happened on
14 Dec 2026, when an old address served the January 2025 edition).

If every download fails, download it by hand (see docs/DATA_GUIDE.md, Step 3)
and save it with the same file name. load_all.py only needs the file to be there.
"""
import csv, io, re, urllib.request
import openpyxl
from config import RAW

OUT = RAW / "price"
WB_PAGE = "https://www.worldbank.org/en/research/commodity-markets"
WB_URLS = [   # newest first; the link read from WB_PAGE is tried before these
    "https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx",
    "https://thedocs.worldbank.org/en/doc/18675f1d1639c7a34d463f59263ba0a2-0050012025/related/CMO-Historical-Data-Monthly.xlsx",
]
FX_URL = "https://raw.githubusercontent.com/datasets/exchange-rates/main/data/monthly.csv"
UA = {"User-Agent": "Mozilla/5.0 (copperchain-portfolio-project)"}


def download(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
        return r.read()


def latest_month(xlsx_bytes):
    """Last month with data in the 'Monthly Prices' sheet, e.g. '2026M11' (None if unreadable)."""
    try:
        wb = openpyxl.load_workbook(io.BytesIO(xlsx_bytes), read_only=True)
        last = None
        for (v,) in wb["Monthly Prices"].iter_rows(min_col=1, max_col=1, values_only=True):
            if isinstance(v, str) and re.fullmatch(r"\d{4}M\d{2}", v.strip()):
                last = v.strip()
        return last
    except Exception:
        return None


def candidate_urls():
    urls = []
    try:
        page = download(WB_PAGE).decode("utf-8", "ignore")
        urls += re.findall(r"https://thedocs\.worldbank\.org/[^\"'\s<>]*CMO-Historical-Data-Monthly\.xlsx", page)
    except Exception as e:
        print(f"Could not read {WB_PAGE} ({e}); trying the known addresses")
    return list(dict.fromkeys(urls + WB_URLS))   # remove duplicates, keep order


def refresh_world_bank():
    target = OUT / "CMO-Historical-Data-Monthly.xlsx"
    have = latest_month(target.read_bytes()) if target.exists() else None
    print(f"World Bank file on disk: data to {have or 'none'}")

    best, best_month, best_url = None, None, None
    for url in candidate_urls():
        try:
            data = download(url)
            if data[:2] != b"PK":   # an .xlsx file is a zip and starts with PK
                raise ValueError("response is not an Excel file")
            month = latest_month(data)
            if month is None:
                raise ValueError("no 'Monthly Prices' data found in the file")
            print(f"  {url}\n    -> data to {month}")
            if best_month is None or month > best_month:
                best, best_month, best_url = data, month, url
        except Exception as e:
            print(f"  {url}\n    -> failed: {e}")

    if best is None:
        print("-> No download worked. Keeping the file on disk. To update by hand:\n"
              f"   {WB_PAGE} -> 'Monthly prices' (Excel). Save as data/raw/price/CMO-Historical-Data-Monthly.xlsx")
    elif have and best_month < have:
        print(f"-> NOT saved: the newest download ends {best_month}, older than the file on disk ({have}).")
    else:
        target.write_bytes(best)
        print(f"World Bank prices saved: data to {best_month} ({len(best)/1e6:.1f} MB) from {best_url}")


def refresh_fx():
    try:
        text = download(FX_URL).decode("utf-8")
        rows = [r for r in csv.DictReader(io.StringIO(text)) if r["Country"] == "India"]
        path = OUT / "usd_inr_monthly.csv"
        if path.exists():
            with path.open() as f:
                old = [r["month_date"] for r in csv.DictReader(f)]
            if old and rows[-1]["Date"] < max(old):
                print(f"USD/INR NOT saved: download ends {rows[-1]['Date']}, older than the file on disk ({max(old)})")
                return
        with path.open("w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["month_date", "usd_inr", "source"])
            for r in rows:
                w.writerow([r["Date"], r["Exchange rate"], "FRED EXINUS via github.com/datasets/exchange-rates"])
        print(f"USD/INR saved: {len(rows)} months, latest {rows[-1]['Date']} = {rows[-1]['Exchange rate']}")
    except Exception as e:
        print(f"USD/INR refresh failed ({e}); the copy already in data/raw/price is still usable")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    refresh_world_bank()
    refresh_fx()


if __name__ == "__main__":
    main()
