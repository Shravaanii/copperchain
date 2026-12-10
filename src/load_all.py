"""Rebuilds data/copperchain.db from scratch: schema -> seeds -> raw files -> QA checks.

    python src/load_all.py

Safe to re-run any time: it deletes the database and rebuilds it, so the database is
always a pure function of data/seed + data/raw. Missing raw files are skipped with a
message, so you can run it after every new download.
"""
import csv, datetime, json, re, sqlite3, sys
from collections import defaultdict
import pandas as pd
from config import DB, SCHEMA, SEED, RAW, CLEAN, ROOT, DATE_START, DATE_END, PROVISIONAL_MONTHS

VIEWS_V2 = ROOT / "sql" / "copperchain_views_v2.sql"
VIEWS_V3 = ROOT / "sql" / "copperchain_views_v3.sql"
LOG = []


def say(msg):
    print(msg)
    LOG.append(msg)


def read_csv(path):
    with open(path, newline="", encoding="utf-8-sig") as f:
        return [{k: (v.strip() if isinstance(v, str) else v) for k, v in r.items()}
                for r in csv.DictReader(f) if any((v or "").strip() for v in r.values())]


def num(v):
    if v is None or str(v).strip() in ("", "NA", "N/A", "-", "..", "…"):
        return None
    return float(str(v).replace(",", ""))


# ---------------------------------------------------------------- 1. schema
def build_empty():
    if DB.exists():
        DB.unlink()
    con = sqlite3.connect(DB)
    con.execute("PRAGMA foreign_keys = ON")
    con.executescript(SCHEMA.read_text(encoding="utf-8"))
    d = datetime.date.fromisoformat(DATE_START)
    end = datetime.date.fromisoformat(DATE_END)
    rows = []
    while d <= end:
        fy = d.year + 1 if d.month >= 4 else d.year
        fq = ((d.month - 4) % 12) // 3 + 1
        rows.append((d.isoformat(), d.year, d.month, fy, fq))
        d = datetime.date(d.year + (d.month == 12), d.month % 12 + 1, 1)
    con.executemany("INSERT INTO dim_date VALUES (?,?,?,?,?)", rows)
    say(f"[schema] built {DB.name}; dim_date = {len(rows)} months")
    return con


# ---------------------------------------------------------------- 2. seeds
def upsert(con, table, rows, cols):
    sql = f"INSERT OR REPLACE INTO {table} ({','.join(cols)}) VALUES ({','.join('?' * len(cols))})"
    con.executemany(sql, [[(r.get(c) if r.get(c) != "" else None) for c in cols] for r in rows])
    return len(rows)


def load_seeds(con):
    plan = [
        ("dim_source", ["source_id", "name", "publisher", "url", "accessed_date", "notes"]),
        ("dim_sector", ["sector_id", "sector_name", "in_scope", "notes"]),
        ("dim_product", ["hs_code", "hs_group", "description", "chain_stage"]),
        ("dim_company", ["company_id", "company_name", "ticker", "chain_stage", "is_listed"]),
        ("bridge_sector_company", ["sector_id", "company_id", "weight", "rationale"]),
        ("assumptions", ["assumption_id", "description", "value_low", "value_base", "value_high",
                         "unit", "source_id", "confidence", "affects"]),
        ("bridge_hs_sector", ["hs_code", "sector_id", "weight", "is_shared_use", "rationale", "assumption_id"]),
        ("dc_scenario", ["scenario_id", "scenario_name", "capacity_added_mw", "intensity_t_per_mw",
                         "horizon_years", "assumption_id"]),
        ("fact_dc_capacity", ["as_of_date", "source_id", "operational_mw", "under_construction_mw",
                              "planned_mw", "capacity_basis"]),
    ]
    files = {"fact_dc_capacity": "dc_capacity.csv"}
    for table, cols in plan:
        n = upsert(con, table, read_csv(SEED / files.get(table, f"{table}.csv")), cols)
        say(f"[seed] {table}: {n} rows")
    load_sector_demand(con)


def load_sector_demand(con):
    rows = read_csv(SEED / "sector_demand_annual.csv")
    sid = dict(con.execute("SELECT sector_name, sector_id FROM dim_sector"))
    total = {int(r["fiscal_year"]): num(r["demand_kt"]) for r in rows if r["sector_name"] == "Total"}
    by_key = {(int(r["fiscal_year"]), r["sector_name"]): num(r["demand_kt"]) for r in rows}
    out = []
    for r in rows:
        fy, name, kt = int(r["fiscal_year"]), r["sector_name"], num(r["demand_kt"])
        if name not in sid:
            sys.exit(f"sector_demand_annual.csv: unknown sector '{name}' (check dim_sector.csv)")
        share = 100.0 if name == "Total" else (round(100 * kt / total[fy], 2) if total.get(fy) else None)
        prev = by_key.get((fy - 1, name))
        yoy = round(100 * (kt - prev) / prev, 2) if prev else None
        out.append((fy, sid[name], kt, share, yoy, int(r["is_estimated"]), r["assumption_id"] or None, int(r["source_id"])))
    con.executemany("INSERT INTO fact_sector_demand_annual VALUES (?,?,?,?,?,?,?,?)", out)
    say(f"[seed] fact_sector_demand_annual: {len(out)} rows (shares and YoY computed from kt)")


# ---------------------------------------------------------------- 3. trade
def load_trade(con):
    import rawstore   # raw responses: packed archive + any new loose files
    files = [n for n, _ in rawstore.payloads()]
    if not files:
        say("[trade] no Comtrade files yet -> run: python src/fetch_comtrade.py")
        return
    names = {}
    ref = rawstore.read("partnerAreas.json")
    if ref:
        for r in ref.get("results", []):
            names[int(r["id"])] = r.get("text") or r.get("PartnerDesc")
    payloads = []
    for name, d in rawstore.payloads():
        payloads.append((d.get("_meta", {}).get("downloaded_utc", ""), name, d))
    payloads.sort()   # oldest first, so a later re-download overwrites earlier rows
    months = {r[0] for r in con.execute("SELECT month_date FROM dim_date")}
    flows = {"M": "import", "X": "export"}
    facts, world, skipped = {}, {}, defaultdict(int)
    for _, fname, d in payloads:
        for r in d.get("data") or []:
            if str(r.get("customsCode", "C00")) not in ("C00", "None") or int(r.get("motCode") or 0) != 0 \
                    or int(r.get("partner2Code") or 0) != 0:
                skipped["breakdown rows (mode/customs/partner2)"] += 1
                continue
            per = str(r["period"])
            month = f"{per[:4]}-{per[4:6]}-01"
            if month not in months:
                skipped["month outside dim_date"] += 1
                continue
            flow = flows.get(r["flowCode"])
            if flow is None:
                skipped[f"flow {r['flowCode']}"] += 1
                continue
            hs = str(r["cmdCode"])
            pc = int(r["partnerCode"])
            usd = r.get("primaryValue")
            qty, unit = r.get("netWgt"), "kg (net weight)"
            if qty is None and r.get("qty") is not None:
                qty, unit = r["qty"], r.get("qtyUnitAbbr") or f"unit code {r.get('qtyUnitCode')}"
            if pc == 0:
                world[(month, hs, flow)] = usd
                continue
            names.setdefault(pc, r.get("partnerDesc") or f"Partner {pc}")
            facts[(month, hs, pc, flow)] = (qty, unit, usd)
    if not facts:
        say("[trade] files found but no usable rows")
        return
    used = {k[2] for k in facts}
    con.executemany("INSERT INTO dim_country (country_id, country_name) VALUES (?,?)",
                    [(pc, names[pc]) for pc in sorted(used)])
    latest = max(k[0] for k in facts)
    ly, lm = int(latest[:4]), int(latest[5:7])
    cutoff_idx = ly * 12 + lm - PROVISIONAL_MONTHS
    rows = []
    for (month, hs, pc, flow), (qty, unit, usd) in facts.items():
        final = 1 if int(month[:4]) * 12 + int(month[5:7]) <= cutoff_idx else 0
        rows.append((month, hs, pc, flow, qty, unit, None if usd is None else usd / 1e6, None, final, 8))
    con.executemany("INSERT INTO fact_trade_monthly VALUES (?,?,?,?,?,?,?,?,?,?)", rows)
    CLEAN.mkdir(parents=True, exist_ok=True)
    with (CLEAN / "trade_world_totals.csv").open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["month_date", "hs_code", "flow", "world_value_usd_mn"])
        for (m, hs, fl), v in sorted(world.items()):
            w.writerow([m, hs, fl, None if v is None else v / 1e6])
    con.execute("CREATE TABLE IF NOT EXISTS ref_trade_world_total (month_date TEXT, hs_code TEXT, flow TEXT, "
                "world_value_usd_mn REAL, PRIMARY KEY (month_date, hs_code, flow))")
    con.executemany("INSERT INTO ref_trade_world_total VALUES (?,?,?,?)",
                    [(m, hs, fl, None if v is None else v / 1e6) for (m, hs, fl), v in world.items()])
    say(f"[trade] {len(rows)} rows from {len(files)} files | {len(used)} partner countries | "
        f"latest month {latest} | is_final=0 after month index {cutoff_idx // 12}-{cutoff_idx % 12 or 12:02d}")
    for k, v in skipped.items():
        say(f"[trade]   skipped {v}: {k}")


# ---------------------------------------------------------------- 4. prices
def parse_cmo(path, metal="copper"):
    """Reads one metal's monthly price (USD per tonne) from the World Bank Pink Sheet."""
    raw = pd.read_excel(path, sheet_name="Monthly Prices", header=None)
    col = None
    for i in range(min(12, len(raw))):
        for j, v in enumerate(raw.iloc[i]):
            if isinstance(v, str) and re.match(rf"^\s*{metal}\b", v, re.I):
                col = j
                break
        if col is not None:
            break
    if col is None:
        raise ValueError(f"no '{metal}' column found in sheet 'Monthly Prices'")
    out = {}
    for _, row in raw.iterrows():
        m = re.match(r"^(\d{4})M(\d{2})$", str(row.iloc[0]).strip())
        if m:
            v = pd.to_numeric(row.iloc[col], errors="coerce")
            if pd.notna(v):
                out[f"{m.group(1)}-{m.group(2)}-01"] = float(v)
    return out


def load_prices(con):
    price_dir = RAW / "price"
    fx = {}
    if (price_dir / "usd_inr_monthly.csv").exists():
        fx = {r["month_date"]: num(r["usd_inr"]) for r in read_csv(price_dir / "usd_inr_monthly.csv")}
    cmo = price_dir / "CMO-Historical-Data-Monthly.xlsx"
    if not cmo.exists():
        say(f"[price] World Bank file missing -> run: python src/fetch_prices.py  (USD/INR has {len(fx)} months ready)")
        return
    copper = parse_cmo(cmo, "copper")
    alu = parse_cmo(cmo, "aluminum")
    months = {r[0] for r in con.execute("SELECT month_date FROM dim_date")}
    rows = [(m, v, alu.get(m), fx.get(m), 3) for m, v in sorted(copper.items()) if m in months]
    con.executemany("INSERT INTO fact_price_monthly (month_date, copper_usd_t, aluminium_usd_t, usd_inr, source_id) "
                    "VALUES (?,?,?,?,?)", rows)
    rows = [(r[0], r[1], r[3]) for r in rows]
    no_fx = [r[0] for r in rows if r[2] is None]
    say(f"[price] {len(rows)} months of copper price ({rows[0][0]} to {rows[-1][0]})"
        + (f"; no USD/INR yet for {', '.join(no_fx)}" if no_fx else ""))


# ---------------------------------------------------------------- 5. companies
def load_companies(con):
    path = RAW / "company" / "company_quarterly.csv"
    rows = read_csv(path) if path.exists() else []
    if not rows:
        say("[company] company_quarterly.csv is empty -> fill it from filings (docs/DATA_GUIDE.md, Step 5)")
        return
    by_ticker = {t.upper(): i for i, t in con.execute("SELECT company_id, ticker FROM dim_company")}
    out, bad = [], []
    for n, r in enumerate(rows, start=2):
        cid = by_ticker.get(r["ticker"].upper())
        if cid is None:
            bad.append(f"line {n}: unknown ticker {r['ticker']}")
            continue
        out.append((cid, int(r["fiscal_year"]), int(r["fiscal_quarter"]), r.get("segment") or "consolidated",
                    num(r["revenue_cr"]), num(r["raw_material_cr"]), num(r["ebitda_cr"]), num(r["pat_cr"]),
                    num(r.get("volume")), r.get("volume_unit") or None, 6))
    con.executemany("INSERT INTO fact_company_quarterly VALUES (?,?,?,?,?,?,?,?,?,?,?)", out)
    say(f"[company] {len(out)} company-quarters loaded")
    for b in bad:
        say(f"[company]   {b}")


# ---------------------------------------------------------------- 6. sector metrics
def load_sector_metrics(con):
    path = RAW / "sector_metrics" / "sector_metrics.csv"
    rows = read_csv(path) if path.exists() else []
    if not rows:
        say("[metrics] sector_metrics.csv is empty -> fill it (docs/DATA_GUIDE.md, Step 6)")
        return
    sid = dict(con.execute("SELECT sector_name, sector_id FROM dim_sector"))
    data = [(sid[r["sector_name"]], r["month_date"], r["metric"], num(r["value"]), r["unit"], int(r["source_id"]))
            for r in rows]
    # derive monthly additions from cumulative series (metric names ending in _cumulative_mw)
    series = defaultdict(list)
    for s, m, met, v, u, src in data:
        if met.endswith("_cumulative_mw"):
            series[(s, met, src)].append((m, v))
    for (s, met, src), pts in series.items():
        pts.sort()
        for (m0, v0), (m1, v1) in zip(pts, pts[1:]):
            data.append((s, m1, met.replace("_cumulative_mw", "_added_mw"), round(v1 - v0, 2), "MW", src))
    con.executemany("INSERT INTO fact_sector_metric VALUES (?,?,?,?,?,?)", data)
    say(f"[metrics] {len(data)} rows (incl. monthly additions derived from cumulative series)")


# ---------------------------------------------------------------- 7. QA
QA = {
    "Q1 negative trade values": "SELECT * FROM fact_trade_monthly WHERE value_usd_mn < 0 OR quantity < 0",
    "Q2 sector shares not ~100%": """SELECT fiscal_year, ROUND(SUM(share_pct),2) FROM fact_sector_demand_annual
        WHERE sector_id <> (SELECT sector_id FROM dim_sector WHERE sector_name='Total')
        GROUP BY fiscal_year HAVING COUNT(*) > 1 AND ABS(SUM(share_pct) - 100) > 1""",
    "Q3 months with no copper price (up to latest price month)": """SELECT d.month_date FROM dim_date d
        LEFT JOIN fact_price_monthly p USING (month_date)
        WHERE p.month_date IS NULL AND d.month_date <= (SELECT MAX(month_date) FROM fact_price_monthly)""",
    "Q4 HS codes with no sector mapping": """SELECT p.hs_code FROM dim_product p
        LEFT JOIN bridge_hs_sector b USING (hs_code) WHERE b.hs_code IS NULL""",
    "Q5 EBITDA > revenue": "SELECT * FROM fact_company_quarterly WHERE ebitda_cr > revenue_cr",
    "Q6 HS sector weights not summing to 1": """SELECT hs_code, ROUND(SUM(weight),3) FROM bridge_hs_sector
        GROUP BY hs_code HAVING ABS(SUM(weight) - 1) > 0.005""",
    "Q7 companies with no sector mapping": """SELECT c.company_name FROM dim_company c
        LEFT JOIN bridge_sector_company b USING (company_id) WHERE b.company_id IS NULL""",
    "Q8 partner sum differs from Comtrade World total by >2%": """SELECT w.month_date, w.hs_code, w.flow,
            ROUND(w.world_value_usd_mn,3) AS world, ROUND(SUM(t.value_usd_mn),3) AS partners
        FROM ref_trade_world_total w JOIN fact_trade_monthly t
          ON t.month_date=w.month_date AND t.hs_code=w.hs_code AND t.flow=w.flow
        GROUP BY w.month_date, w.hs_code, w.flow
        HAVING w.world_value_usd_mn > 0 AND ABS(SUM(t.value_usd_mn) - w.world_value_usd_mn) / w.world_value_usd_mn > 0.02""",
    "Q9 trade months missing inside the loaded range (regular flows only)": """WITH r AS (
            SELECT hs_code, flow, MIN(month_date) lo, MAX(month_date) hi FROM fact_trade_monthly GROUP BY hs_code, flow
            HAVING COUNT(DISTINCT month_date) >= 0.9 * ((julianday(MAX(month_date)) - julianday(MIN(month_date))) / 30.44 + 1))
        SELECT r.hs_code, r.flow, d.month_date FROM r JOIN dim_date d ON d.month_date BETWEEN r.lo AND r.hi
        WHERE NOT EXISTS (SELECT 1 FROM fact_trade_monthly t WHERE t.hs_code=r.hs_code AND t.flow=r.flow
                          AND t.month_date=d.month_date)""",
}


def run_qa(con):
    say("\n[QA] each check should return 0 rows")
    has_world = con.execute("SELECT name FROM sqlite_master WHERE name='ref_trade_world_total'").fetchone()
    fails = 0
    for name, sql in QA.items():
        if name.startswith("Q8") and not has_world:
            say(f"  skip  {name} (no trade loaded)")
            continue
        res = con.execute(sql).fetchall()
        flag = "ok  " if not res else "FAIL"
        fails += bool(res)
        say(f"  {flag}  {name}: {len(res)} rows" + (f"  e.g. {res[:3]}" if res else ""))
    return fails


def export_clean(con):
    CLEAN.mkdir(parents=True, exist_ok=True)
    for t in ["fact_trade_monthly", "fact_price_monthly", "fact_sector_demand_annual",
              "fact_company_quarterly", "fact_sector_metric", "fact_dc_capacity", "assumptions"]:
        df = pd.read_sql(f"SELECT * FROM {t}", con)
        if len(df):
            df.to_csv(CLEAN / f"{t}.csv", index=False)


def main():
    con = build_empty()
    load_seeds(con)
    load_trade(con)
    load_prices(con)
    load_companies(con)
    load_sector_metrics(con)
    con.executescript(VIEWS_V2.read_text(encoding="utf-8"))
    con.executescript(VIEWS_V3.read_text(encoding="utf-8"))
    con.commit()
    fails = run_qa(con)
    export_clean(con)
    con.close()
    (ROOT / "docs" / "last_build_log.txt").write_text("\n".join(LOG), encoding="utf-8")
    print(f"\nDone. {fails} QA check(s) need attention. Log: docs/last_build_log.txt")


if __name__ == "__main__":
    main()
