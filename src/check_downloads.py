"""Shows what data is in place and what to do next. Also rewrites docs/download_tracker.csv.
    python src/check_downloads.py"""
import csv, json
from config import RAW, ROOT, HS_CODES, FLOWS

def rows_in(path):
    if not path.exists():
        return 0
    with path.open(newline="", encoding="utf-8-sig") as f:
        return sum(1 for r in csv.DictReader(f) if any((v or "").strip() for v in r.values()))

def main():
    ct = RAW / "trade" / "comtrade"
    files = [p for p in ct.glob("*.json") if p.name != "partnerAreas.json"]
    combos = {(p.stem.split("_")[0], p.stem.split("_")[1]) for p in files}
    want = {(fl, hs) for fl in FLOWS.values() for hs in HS_CODES}
    items = [
        ("trade", "auto: python src/fetch_comtrade.py", f"{len(combos & want)}/{len(want)} flow x HS combos, {len(files)} files",
         "done" if combos >= want else "missing"),
        ("price_copper", "auto: python src/fetch_prices.py", "CMO-Historical-Data-Monthly.xlsx",
         "done" if (RAW / "price" / "CMO-Historical-Data-Monthly.xlsx").exists() else "missing"),
        ("price_fx", "included (refresh: fetch_prices.py)", f"{rows_in(RAW / 'price' / 'usd_inr_monthly.csv')} months",
         "done" if rows_in(RAW / "price" / "usd_inr_monthly.csv") else "missing"),
        ("demand", "seeded from ICA reports", "data/seed/sector_demand_annual.csv", "done (verify FY25)"),
        ("company", "manual: BSE filings -> company_quarterly.csv", f"{rows_in(RAW / 'company' / 'company_quarterly.csv')} rows",
         "done" if rows_in(RAW / "company" / "company_quarterly.csv") else "missing"),
        ("sector_metrics", "manual: MNRE / Vahan -> sector_metrics.csv", f"{rows_in(RAW / 'sector_metrics' / 'sector_metrics.csv')} rows",
         "done" if rows_in(RAW / "sector_metrics" / "sector_metrics.csv") else "missing"),
        ("datacentre", "seeded from CBRE/JLL/Savills/Knight Frank", "data/seed/dc_capacity.csv", "done"),
    ]
    with (ROOT / "docs" / "download_tracker.csv").open("w", newline="") as f:
        w = csv.writer(f); w.writerow(["dataset", "method", "detail", "status"]); w.writerows(items)
    for ds, method, detail, status in items:
        print(f"{status:<18} {ds:<15} {detail:<45} {method}")

if __name__ == "__main__":
    main()
