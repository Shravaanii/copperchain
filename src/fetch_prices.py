"""Downloads the two price inputs into data/raw/price/ (files are saved untouched).

    python src/fetch_prices.py

1. World Bank Pink Sheet, monthly history  -> CMO-Historical-Data-Monthly.xlsx
2. USD/INR monthly average (FRED EXINUS, mirrored on GitHub) -> usd_inr_monthly.csv

If the World Bank link has moved, download it by hand (see docs/DATA_GUIDE.md, Step 3)
and save it with the same file name. load_all.py only needs the file to be there.
"""
import csv, io, urllib.request
from config import RAW

OUT = RAW / "price"
WB_URLS = [
    "https://thedocs.worldbank.org/en/doc/5d903e848db1d1b83e0ec8f744e55570-0350012021/related/CMO-Historical-Data-Monthly.xlsx",
]
FX_URL = "https://raw.githubusercontent.com/datasets/exchange-rates/main/data/monthly.csv"
UA = {"User-Agent": "Mozilla/5.0 (copperchain-portfolio-project)"}


def download(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
        return r.read()


def main():
    OUT.mkdir(parents=True, exist_ok=True)

    target = OUT / "CMO-Historical-Data-Monthly.xlsx"
    for url in WB_URLS:
        try:
            data = download(url)
            if data[:2] != b"PK":   # an .xlsx file is a zip and starts with PK
                raise ValueError("response is not an Excel file")
            target.write_bytes(data)
            print(f"World Bank prices saved: {target.name} ({len(data)/1e6:.1f} MB)")
            break
        except Exception as e:
            print(f"World Bank download failed from {url}\n  reason: {e}")
    else:
        print("-> Download it by hand: https://www.worldbank.org/en/research/commodity-markets\n"
              "   'Monthly prices' (Excel) under Historical data. Save as data/raw/price/CMO-Historical-Data-Monthly.xlsx")

    try:
        text = download(FX_URL).decode("utf-8")
        rows = [r for r in csv.DictReader(io.StringIO(text)) if r["Country"] == "India"]
        with (OUT / "usd_inr_monthly.csv").open("w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["month_date", "usd_inr", "source"])
            for r in rows:
                w.writerow([r["Date"], r["Exchange rate"], "FRED EXINUS via github.com/datasets/exchange-rates"])
        print(f"USD/INR saved: {len(rows)} months, latest {rows[-1]['Date']} = {rows[-1]['Exchange rate']}")
    except Exception as e:
        print(f"USD/INR refresh failed ({e}); the copy already in data/raw/price is still usable")


if __name__ == "__main__":
    main()
